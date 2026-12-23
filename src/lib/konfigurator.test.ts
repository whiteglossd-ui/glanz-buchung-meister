import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { feiertag } from "./feiertage.mjs";
import { PRICE_MODEL_V10 } from "./price-engine-v10.mjs";
import {
  ZEIT_MIT_TERMIN,
  ZEIT_NACH_PRUEFUNG,
  ABHOL_ORTE,
  ANNAHME_ORTE,
  AUFBAUTEN,
  KONFIGURATOR_SCHRITTE,
  PFLICHT_ZEILEN,
  ZUSTAND_ZEILEN,
  beispielBild,
  bringtNach,
  empfehlung,
  fehltImKonfigurator,
  klasseFuer,
  STARTAUSWAHL,
  extraKarten,
  heuteInDeutschland,
  istWunschtagErlaubt,
  kontaktFehler,
  paketKarten,
  pruefeAnfrage,
  stufenKarten,
  zusammenfassung,
  type Auswahl,
} from "./konfigurator.model.ts";

const m = PRICE_MODEL_V10;
const mit = (changes: Partial<Auswahl>): Auswahl => ({ ...STARTAUSWAHL, ...changes });

test("Ablauf wie Vorlage: Zustand, Leistungen, Übersicht (Kontakt erst am Ende)", () => {
  assert.deepEqual(
    KONFIGURATOR_SCHRITTE.map((s) => s.key),
    ["zustand", "leistungen", "uebersicht"],
  );
});

test("Acht Aufbauten der Vorlage, Preis nur über die V10-Klassen; Luxus als Schalter", () => {
  assert.deepEqual(AUFBAUTEN.map((x) => x.key), ["kleinwagen", "kompakt", "mittelklasse", "limousine", "suv", "cabrio", "van", "oldtimer"]);
  for (const x of AUFBAUTEN) assert.ok(Object.hasOwn(m.vehicleClasses, x.klasse), x.key);
  assert.equal(klasseFuer("suv", false), "mittelklasse");
  assert.equal(klasseFuer("van", false), "van_transporter");
  assert.equal(klasseFuer("kompakt", true), "luxus");
  assert.equal(STARTAUSWAHL.aufbau, "kompakt");
  assert.equal(STARTAUSWAHL.fahrzeug, "kompakt");
});

test("Zustand je Bereich: Sitzflecken heben den Innenraum auf die höhere Stufe, nicht doppelt", () => {
  const preis = (a: Partial<Auswahl>) => zusammenfassung(mit(a), m).preisText;
  assert.equal(preis({ paket: "classic", sitze: "mittel" }), "229 €");
  assert.equal(preis({ paket: "classic", innen: "mittel", sitze: "mittel" }), "229 €");
  assert.equal(preis({ paket: "classic", innen: "mittel", sitze: "stark" }), preis({ paket: "classic", innen: "stark" }));
  const keys = ZUSTAND_ZEILEN.map((z) => z.key);
  assert.deepEqual(keys, ["innen", "sitze", "tierhaare", "geruch", "dachhimmel", "aussen", "lack", "felgen"]);
  for (const z of ZUSTAND_ZEILEN) for (const o of z.optionen) assert.ok(o.titel && o.erklaerung.length > 10, z.key + "/" + o.key);
  // Extras aus der Zustandsabfrage kommen nur aus V10 (keine eigenen Aufschläge).
  assert.equal(preis({ paket: "signature", innen: "mittel", lack: "mittel", extras: { tierhaare: "leicht" } }), "549 €");
});

test("Kontrollbeispiele über die Seitenlogik", () => {
  const preis = (a: Partial<Auswahl>) => zusammenfassung(mit(a), m);
  assert.equal(preis({ paket: "classic" }).preisText, "169 €");
  assert.equal(preis({ paket: "classic", innen: "mittel" }).preisText, "229 €");
  assert.equal(preis({ paket: "classic", aussen: "mittel" }).preisText, "199 €");
  const suv = preis({ paket: "signature", fahrzeug: "mittelklasse", innen: "mittel", aussen: "mittel", lack: "mittel" });
  assert.equal(suv.preisText, "649 €");
  assert.equal(preis({ paket: "ceramic" }).preisText, "899 €");
  const leasing = preis({ paket: "leasing", innen: "mittel", aussen: "mittel" });
  assert.equal(leasing.preisText, "ab 439 €");
  for (const a of [
    { paket: "ceramic" as const, fahrzeug: "van_transporter", lack: "stark" as const },
    { paket: "classic" as const, fahrzeug: "luxus" },
    { paket: "signature" as const, fahrzeug: "oldtimer" },
  ]) {
    const s = preis(a);
    assert.equal(s.preisEur, null, JSON.stringify(a));
    assert.equal(s.preisText, "Preis nach Prüfung");
  }
});

test("Stark = Richtwert nach Prüfung, keine Centpreise, 9er-Endung", () => {
  const s = zusammenfassung(mit({ paket: "classic", innen: "stark" }), m);
  assert.equal(s.preisText, "Richtwert 309 €");
  assert.ok(s.hinweise.some((h) => /nach Prüfung/.test(h)));
  for (const fahrzeug of ["kleinwagen", "kompakt", "mittelklasse", "van_transporter"])
    for (const paket of ["classic", "signature", "ceramic", "leasing"] as const)
      for (const innen of ["leicht", "mittel", "stark"] as const) {
        const r = zusammenfassung(mit({ fahrzeug, paket, innen, aussen: "mittel" }), m);
        if (r.preisEur === null) continue;
        assert.ok(Number.isInteger(r.preisEur) && r.preisEur % 10 === 9, `${fahrzeug}/${paket}/${innen}`);
        assert.doesNotMatch(r.preisText, /,\d/, "keine Cent");
      }
});

test("Lack zählt nur bei Signature und Ceramic; Classic bleibt ohne Lackaufschlag", () => {
  const s = zusammenfassung(mit({ paket: "classic", lack: "stark" }), m);
  // Kein Lackaufschlag, aber Richtwert (Gegenprüfung Grok 22.12.2026).
  assert.equal(s.preisEur, 169);
  assert.equal(s.preisText, "Richtwert 169 €");
  assert.equal(zusammenfassung(mit({ paket: "classic", lack: "mittel" }), m).preisText, "169 €");
  assert.ok(s.hinweise.some((h) => /Lack/.test(h)));
});

test("Zeit neben dem Preis: Werte des Betreibers, sonst ein ehrlicher Hinweis statt einer Schätzung (Entscheidung Lars, 23.12.2026)", () => {
  const zeit = (a: Partial<Auswahl>, model = m) => zusammenfassung(mit(a), model).zeitText;
  assert.deepEqual(["leicht", "mittel", "stark"].map((innen) => zeit({ paket: "classic", innen: innen as "leicht" })), ["ca. 3 Std.", "ca. 4 Std.", "ca. 5 Std."]);
  assert.deepEqual(["leicht", "mittel", "stark"].map((aussen) => zeit({ paket: "signature", aussen: aussen as "leicht" })), ["ca. 6 Std.", "ca. 7–8 Std.", ZEIT_NACH_PRUEFUNG]);
  assert.deepEqual(["leicht", "mittel", "stark"].map((lack) => zeit({ paket: "ceramic", lack: lack as "leicht" })), ["ca. 2 Tage", "ca. 2–3 Tage", ZEIT_NACH_PRUEFUNG]);
  // Der stärkste Bereich zählt. Lack nur, wenn das Paket ihn poliert.
  assert.equal(zeit({ paket: "signature", innen: "leicht", felgen: "mittel" }), "ca. 7–8 Std.");
  assert.equal(zeit({ paket: "classic", lack: "stark" }), "ca. 3 Std.");
  assert.equal(zeit({ paket: "signature", lack: "unsicher" }), ZEIT_NACH_PRUEFUNG);
  // Leasing hat noch keinen Wert, Luxusfahrzeuge nennen wir nie vorab.
  assert.equal(zeit({ paket: "leasing" }), ZEIT_MIT_TERMIN);
  assert.equal(zeit({ paket: "signature", fahrzeug: "luxus" }), ZEIT_NACH_PRUEFUNG);
  // Trägt der Betreiber im Panel einen Wert ein, steht er sofort hier.
  assert.equal(zeit({ paket: "leasing" }, { ...m, packages: { ...m.packages, leasing: { ...m.packages.leasing, durations: { leicht: "ca. 1 Tag", mittel: "ca. 1 Tag", stark: "nach Prüfung" } } } }), "ca. 1 Tag");
  assert.equal(paketKarten(mit({}), m).find((k) => k.key === "ceramic")?.zeitText, "ca. 2 Tage");
});

test("Faktoren 1,25 und 1,55 für alle Pakete", () => {
  for (const [fahrzeug, soll] of [["mittelklasse", [209, 469, 1119]], ["van_transporter", [259, 589, 1389]]] as const)
    assert.deepEqual((["classic", "signature", "ceramic"] as const).map((paket) => zusammenfassung(mit({ paket, fahrzeug }), m).preisEur), soll, fahrzeug);
});

test("Alcantara und Dachhimmel: gleicher Arbeitsgang nur einmal", () => {
  const eur = (extras: Auswahl["extras"]) => zusammenfassung(mit({ paket: "classic", extras }), m).preisEur!;
  const beide = eur({ alcantara: true, dachhimmel: "leicht" });
  assert.ok(beide < eur({ alcantara: true }) + eur({ dachhimmel: "leicht" }) - eur({}), String(beide));
});

test("Jede Karte hat Preis, Erklärung und Tipp", () => {
  const a = mit({ paket: "signature" });
  const karten = [
    ...stufenKarten("innen", a, m),
    ...stufenKarten("aussen", a, m),
    ...stufenKarten("lack", a, m),
    ...paketKarten(a, m),
    ...extraKarten(a, m),
  ];
  assert.ok(karten.length >= 16);
  for (const k of karten) {
    assert.ok(k.titel && k.erklaerung.length > 10 && k.tipp.length > 10, k.titel);
    assert.ok(k.preisText.length > 0, k.titel);
  }
  assert.deepEqual(paketKarten(mit({}), m).map((k) => k.preisText), ["169 €", "379 €", "899 €", "ab 349 €"]);
  const ceramicExtras = extraKarten(mit({ paket: "ceramic" }), m).map((k) => k.key);
  assert.ok(ceramicExtras.includes("politur_dreistufig") && !ceramicExtras.includes("polymer"));
  const leder = extraKarten(mit({ paket: "ceramic" }), m).find((k) => k.key === "lederpflege");
  assert.equal(leder?.preisText, "inklusive");
});

test("Hol- und Bringservice: genau 9 kostenlose Orte", () => {
  assert.equal(ABHOL_ORTE.length, 9);
  assert.ok(ABHOL_ORTE.every((o) => o.kostenlos));
  assert.ok(ABHOL_ORTE.some((o) => o.name === "Horb am Neckar"));
});

test("Anfrage-Prüfung: Server rechnet selbst, Wochenende und Fremdwerte werden abgelehnt", () => {
  const gut = {
    kennung: "3f1c2b4a-5d6e-4f70-8a91-b2c3d4e5f607",
    website: "",
    auswahl: mit({ paket: "classic", innen: "mittel", abholung: "freudenstadt", marke: "Testmarke", modell: "Modell" }),
    kontakt: { name: "Synthetische Anfrage", email: "test@example.invalid", telefon: "", nachricht: "", wunschtag: "2027-01-20", datenschutz: true },
  };
  const heute = new Date("2026-12-21T12:00:00.000Z");
  const ok = pruefeAnfrage(gut, m, heute);
  assert.equal(ok.preisEur, 229);
  assert.equal("test" in ok.inquiry, false, "echte Anfrage, keine Testanfrage");
  assert.equal(ok.inquiry.total_cents, 22900);
  assert.equal(ok.inquiry.pickup_requested, true);
  assert.equal(ok.inquiry.city_slug, "freudenstadt");
  assert.doesNotMatch(ok.inquiry.note, /TEST/);
  assert.equal(
    ok.inquiry.note,
    [
      "Anfrage aus dem Preis-Konfigurator",
      "Fahrzeug: Kompaktklasse",
      "Zustand: Innenraum Mittel, Sitzflecken Keine, Tierhaare Keine, Geruch Keiner, Dachhimmel Sauber, Außenwäsche Leicht, Lack Gut erhalten, Felgen Leicht",
      "Paket: Classic",
      "Preis laut Konfigurator: 229 €",
      "Zeit laut Konfigurator: ca. 4 Std.",
      "Preis im Einzelnen: Classic im Paketpreis; Innen mittel im Paketpreis",
      "Hol- und Bringservice: Freudenstadt (kostenlos)",
    ].join("\n"),
  );
  const bad = [
    { ...gut, kontakt: { ...gut.kontakt, wunschtag: "2027-01-23" } },
    { ...gut, kontakt: { ...gut.kontakt, email: "kein-at" } },
    { ...gut, kontakt: { ...gut.kontakt, datenschutz: false } },
    { ...gut, auswahl: { ...gut.auswahl, paket: "gold" } },
    { ...gut, auswahl: { ...gut.auswahl, fahrzeug: "lkw" } },
    { ...gut, auswahl: { ...gut.auswahl, abholung: "berlin" } },
    { ...gut, auswahl: { ...gut.auswahl, extras: { polymer: "ja" } } },
    { ...gut, preisEur: 1 },
    { ...gut, kennung: "123" },
    { ...gut, website: "https://spam.example" },
    { ...gut, kontakt: { ...gut.kontakt, telefon: "abc" } },
    { ...gut, kontakt: { ...gut.kontakt, telefon: "0745" } },
    { ...gut, kontakt: { ...gut.kontakt, name: " x " } },
    { ...gut, kontakt: { ...gut.kontakt, email: `${"a".repeat(150)}@example.invalid` } },
    { ...gut, kontakt: { ...gut.kontakt, wunschtag: "2026-12-18" } },
  ];
  for (const b of bad) assert.throws(() => pruefeAnfrage(b, m, heute), JSON.stringify(b).slice(0, 120));
  for (const b of [
    { ...gut, auswahl: { ...gut.auswahl, aufbau: "lkw" } },
    { ...gut, auswahl: { ...gut.auswahl, aufbau: "suv" } },
    { ...gut, auswahl: { ...gut.auswahl, sitze: "egal" } },
    { ...gut, auswahl: { ...gut.auswahl, annahme: "berlin" } },
  ])
    assert.throws(() => pruefeAnfrage(b, m, heute), JSON.stringify(b.auswahl).slice(0, 120));
  assert.deepEqual(ANNAHME_ORTE.map((o) => o.key), ["horb", "lossburg"]);
  const selbst = pruefeAnfrage({ ...gut, auswahl: { ...gut.auswahl, abholung: "", annahme: "lossburg", sitze: "mittel" } }, m, heute);
  assert.match(selbst.inquiry.note, /Selbst bringen: Loßburg/);
  assert.match(selbst.inquiry.note, /Sitzflecken Einzelne Flecken/);
  assert.equal(selbst.inquiry.pickup_requested, false);
  const luxus = pruefeAnfrage({ ...gut, auswahl: { ...gut.auswahl, fahrzeug: "luxus" } }, m, heute);
  assert.equal(luxus.preisEur, null);
  assert.equal(luxus.inquiry.total_cents, 0);
});

test("Anfrage-Text: alle Wünsche lesbar, auch ohne Online-Preis, nie länger als das Panel erlaubt", () => {
  const heute = new Date("2026-12-21T12:00:00.000Z");
  const kontakt = { name: "N".repeat(120), email: "test@example.invalid", telefon: "+49 7451 000000", nachricht: `  ${"x".repeat(1496)}  `, wunschtag: "", datenschutz: true };
  const alles = {
    kennung: "3f1c2b4a-5d6e-4f70-8a91-b2c3d4e5f607",
    website: "",
    auswahl: mit({
      paket: "ceramic", aufbau: "suv", fahrzeug: "mittelklasse", innen: "stark", sitze: "stark", aussen: "stark", lack: "stark",
      marke: "M".repeat(60), modell: "O".repeat(60), abholung: "andere",
      extras: { tierhaare: "stark", geruch: "stark", dachhimmel: "stark", lederpflege: true, alcantara: true, felgen_ceramic: true, politur_dreistufig: true },
    }),
    kontakt,
  };
  const voll = pruefeAnfrage(alles, m, heute).inquiry;
  assert.ok(voll.note.length <= 2600, `${voll.note.length} Zeichen`);
  assert.match(voll.note, /Tierhaare Stark, Geruch Stark, Dachhimmel Stark/);
  assert.match(voll.note, /Weitere Leistungen: Lederpflege, Alcantara, Felgen \(Demontage, Tiefenreinigung\), Dreistufige Politur/);
  assert.match(voll.note, /Preis laut Konfigurator: Richtwert \d[\d.]* €\n/);
  assert.match(voll.note, /Hol- und Bringservice: anderer Ort, Preis nach Entfernung/);
  assert.match(voll.note, /\nNachricht: x{1496}$/);
  assert.deepEqual([voll.vehicle_make.length, voll.vehicle_model.length, voll.city_slug, voll.pickup_requested], [60, 60, "", true]);
  // Ohne Online-Preis fehlen die Preiszeilen; die Wünsche müssen trotzdem im Text stehen.
  const luxus = pruefeAnfrage({ ...alles, auswahl: { ...alles.auswahl, fahrzeug: "luxus" }, kontakt: { ...kontakt, nachricht: "" } }, m, heute).inquiry;
  assert.match(luxus.note, /Fahrzeug: SUV \/ Geländewagen \(Luxusfahrzeug\)/);
  assert.match(luxus.note, /Weitere Leistungen: Lederpflege/);
  assert.match(luxus.note, /Preis laut Konfigurator: Preis nach Prüfung$/m);
  assert.doesNotMatch(luxus.note, /Preis im Einzelnen|Nachricht:/);
});

test("Kontakt: Browser und Server melden denselben ersten Fehler", () => {
  const heute = new Date("2026-12-21T12:00:00.000Z");
  const ok = { name: "Synthetische Anfrage", email: "test@example.invalid", telefon: "", nachricht: "", wunschtag: "", datenschutz: true };
  assert.equal(kontaktFehler(ok, heute), null);
  assert.equal(kontaktFehler({ ...ok, name: " A " }, heute)?.feld, "name");
  assert.equal(kontaktFehler({ ...ok, email: "ohne-at" }, heute)?.feld, "email");
  assert.equal(kontaktFehler({ ...ok, telefon: "0745" }, heute)?.feld, "telefon");
  assert.equal(kontaktFehler({ ...ok, wunschtag: "2027-01-23" }, heute)?.feld, "wunschtag");
  assert.equal(kontaktFehler({ ...ok, datenschutz: false }, heute)?.feld, "datenschutz");
});

// Gegenprüfung Grok zu PR #126 (22.12.2026): echte Fehler, selbst geprüft.
test("Höchstbetrag: Alcantara und Dachhimmel werden nicht addiert, der höhere Betrag zählt", () => {
  const beide = zusammenfassung(mit({ paket: "classic", extras: { dachhimmel: "flecken", alcantara: true } }), m);
  assert.equal(beide.preisEur, 269, "169 + max(79, 99) = 268 → 269, nicht 169 + 79 + 99");
  assert.deepEqual(beide.zeilen.find((z) => z.label.startsWith("Dachhimmel"))?.betrag, "im Höchstbetrag enthalten");
  assert.ok(beide.hinweise.some((h) => /Höchstbetrag/.test(h)));
  const dachStark = zusammenfassung(mit({ paket: "classic", extras: { dachhimmel: "stark", alcantara: true } }), m);
  assert.equal(dachStark.preisEur, 309, "169 + max(139, 99) = 308 → 309");
  assert.equal(dachStark.zeilen.find((z) => z.label === "Alcantara")?.betrag, "im Höchstbetrag enthalten");
  const nurAlcantara = zusammenfassung(mit({ paket: "classic", extras: { alcantara: true } }), m);
  assert.equal(nurAlcantara.preisEur, 269);
});

test("Ohne Paketwahl: „ab“ nur ohne „stark“; bei „stark“ steht Richtwert", () => {
  assert.equal(zusammenfassung(mit({ paket: null }), m).preisText, "ab 169 €");
  const stark = zusammenfassung(mit({ paket: null, innen: "stark" }), m);
  assert.match(stark.preisText, /^Richtwert /);
  assert.doesNotMatch(stark.preisText, /^ab /);
});

test("Leasing: keine Nachzahlungsgarantie, Hinweis wie auf der Webseite", () => {
  const leasing = paketKarten(mit({}), m).find((k) => k.key === "leasing");
  assert.ok(leasing);
  assert.match(leasing.erklaerung, /Nachzahlung anfallen/);
  assert.doesNotMatch(leasing.erklaerung, /vermeiden/);
});

/** V10-Modell mit einer Änderung, wie sie das Panel veröffentlichen könnte. */
const modell = (change: (model: any) => void) => {
  const model = structuredClone(PRICE_MODEL_V10) as any;
  change(model);
  return model as typeof PRICE_MODEL_V10;
};

test("Fester Bedarf der Seite: Jedes fehlende Paket, jede Klasse und jede Stufe der Zustandsfragen fällt auf", () => {
  assert.deepEqual(fehltImKonfigurator(m), []);
  const gefunden: string[] = [];
  for (const key of Object.keys(m.packages)) gefunden.push(...fehltImKonfigurator(modell((x) => delete x.packages[key])));
  for (const key of Object.keys(m.vehicleClasses)) gefunden.push(...fehltImKonfigurator(modell((x) => delete x.vehicleClasses[key])));
  for (const [key, extra] of Object.entries(m.extras))
    for (const stufe of Object.keys((extra as { stages?: object }).stages ?? {}))
      gefunden.push(...fehltImKonfigurator(modell((x) => delete x.extras[key].stages[stufe])));
  // Genau das, was V10 an Paketen, Klassen und Stufen hat. Das Panel prüft beim Speichern und Veröffentlichen dieselbe Liste.
  assert.deepEqual(gefunden, [
    "paket:classic", "paket:signature", "paket:ceramic", "paket:leasing",
    "klasse:kleinwagen", "klasse:kompakt", "klasse:mittelklasse", "klasse:van_transporter", "klasse:luxus", "klasse:oldtimer",
    "extra:tierhaare:leicht", "extra:tierhaare:mittel", "extra:tierhaare:stark",
    "extra:geruch:leicht", "extra:geruch:deutlich", "extra:geruch:stark",
    "extra:dachhimmel:leicht", "extra:dachhimmel:flecken", "extra:dachhimmel:stark",
  ]);
  assert.deepEqual(fehltImKonfigurator(modell((x) => delete x.extras.geruch)), ["extra:geruch:leicht", "extra:geruch:deutlich", "extra:geruch:stark"]);
  // Leistungskarten sind nur an oder aus. Ein Extra mit Stufen ohne eigene Zustandsfrage könnte dort niemand richtig wählen.
  assert.deepEqual(fehltImKonfigurator(modell((x) => (x.extras.kindersitz = { label: "Kindersitz", stages: { leicht: 29, stark: 59 } }))), ["frage:kindersitz"]);
});

test("Extras der Leistungskarten dürfen fehlen oder dazukommen: Die Seite rechnet weiter", () => {
  const ohne = modell((x) => {
    for (const key of ["lederpflege", "alcantara", "felgen_ceramic", "politur_dreistufig", "polymer"]) delete x.extras[key];
    x.maxAmountGroups = [];
  });
  const mehr = modell((x) => {
    x.extras.cabrioverdeck = { label: "Cabrioverdeck", priceEur: 179 };
    x.extras.kindersitz = { label: "Kindersitz", priceEur: 0 };
    for (const stufe of Object.keys(x.extras.geruch.stages)) x.extras.geruch.stages[stufe] = 0;
  });
  for (const model of [ohne, mehr]) {
    assert.deepEqual(fehltImKonfigurator(model), []);
    for (const aufbau of AUFBAUTEN)
      for (const paket of [null, "classic", "signature", "ceramic", "leasing"] as const) {
        const a = mit({ aufbau: aufbau.key, fahrzeug: aufbau.klasse, paket });
        const karten = extraKarten(a, model);
        // Jede wählbare Leistungskarte einmal anklicken.
        const einzeln = karten.filter((k) => !k.stufen && k.preisText !== "inklusive").map((k) => zusammenfassung({ ...a, extras: { [k.key]: true } }, model));
        const text = JSON.stringify([zusammenfassung(a, model), paketKarten(a, model), karten, einzeln]);
        assert.doesNotMatch(text, /∞|NaN|undefined/, `${aufbau.key}/${paket}`);
      }
  }
  const karte = (key: string) => extraKarten(mit({ paket: "classic" }), mehr).find((k) => k.key === key)?.preisText;
  assert.deepEqual([karte("geruch"), karte("kindersitz"), karte("cabrioverdeck")], ["ohne Aufpreis", "ohne Aufpreis", "+179 €"]);
});

test("Loßburg: vollständige Adresse mit Annahmeort", () => {
  const lossburg = ANNAHME_ORTE.find((o) => o.key === "lossburg");
  assert.match(lossburg?.text ?? "", /Hauptstraße 45, 72290 Loßburg/);
  assert.match(lossburg?.text ?? "", /Tiefgarage unter dem Kasino/);
});

test("Wunschtag: Feiertage in Baden-Württemberg, 24.12. und 31.12. gesperrt wie das Wochenende", () => {
  const heute = new Date("2027-12-01T10:00:00.000Z");
  assert.equal(istWunschtagErlaubt("2027-12-24", heute), false, "24.12. (Freitag)");
  assert.equal(istWunschtagErlaubt("2027-12-31", heute), false, "31.12. (Freitag)");
  assert.equal(istWunschtagErlaubt("2027-12-23", heute), true, "23.12. (Donnerstag) bleibt frei");
  assert.equal(istWunschtagErlaubt("2027-12-27", heute), true, "27.12. (Montag) bleibt frei");
  assert.equal(istWunschtagErlaubt("2026-12-24", new Date("2026-12-01T10:00:00.000Z")), false, "24.12.2026 (Donnerstag)");
  assert.equal(istWunschtagErlaubt("2026-12-25", new Date("2026-12-01T10:00:00.000Z")), false);
  assert.equal(istWunschtagErlaubt("2027-01-01", new Date("2026-12-01T10:00:00.000Z")), false, "1.1.2027 (Freitag)");
  // Plan Lars 22.12.2026: „Feiertage und Wochenende für Wunschtermine gesperrt.“ Bewegliche Feiertage 2027 (Ostern 28.03.).
  for (const [tag, name] of [
    ["2027-01-06", "Heilige Drei Könige"], ["2027-03-26", "Karfreitag"], ["2027-03-29", "Ostermontag"], ["2027-05-06", "Christi Himmelfahrt"],
    ["2027-05-17", "Pfingstmontag"], ["2027-05-27", "Fronleichnam"], ["2027-11-01", "Allerheiligen"],
  ]) {
    assert.equal(feiertag(tag), name);
    assert.equal(istWunschtagErlaubt(tag, new Date("2026-12-22T10:00:00.000Z")), false, name);
  }
  assert.equal(istWunschtagErlaubt("2027-01-07", new Date("2026-12-22T10:00:00.000Z")), true, "Werktag nach dem Feiertag");
  assert.deepEqual([feiertag("2028-04-17"), feiertag("2026-05-14"), feiertag("2027-03-28"), feiertag("kein Datum")], ["Ostermontag", "Christi Himmelfahrt", null, null]);
});

// Codex-Befund zu PR #128: Eine Anfrage für Loßburg vor der Eröffnung führte zu einer Übergabe an einer Werkstatt, die es noch nicht gibt.
test("Loßburg: Wunschtag erst ab der Eröffnung am 1. Januar 2027, Browser und Server gleich", () => {
  const heute = new Date("2026-12-22T10:00:00.000Z");
  const anfrage = (auswahl: Partial<Auswahl>, wunschtag: string) => ({
    kennung: "00000000-0000-4000-8000-000000000007", website: "", auswahl: mit({ paket: "classic", ...auswahl }),
    kontakt: { name: "Synthetische Anfrage", email: "test@example.invalid", telefon: "", nachricht: "", wunschtag, datenschutz: true },
  });
  const montagVorher = "2026-12-28";
  assert.equal(istWunschtagErlaubt(montagVorher, heute), true, "in Horb ein normaler Werktag");
  assert.throws(() => pruefeAnfrage(anfrage({ annahme: "lossburg" }, montagVorher), m, heute), /Loßburg öffnet am 1\. Januar 2027/);
  for (const [auswahl, tag] of [
    [{ annahme: "lossburg" }, "2027-01-04"], // erster Werktag nach der Eröffnung
    [{ annahme: "lossburg" }, ""], // ohne Wunschtag: Termin wird vereinbart
    [{ annahme: "horb" }, montagVorher],
    [{ annahme: "lossburg", abholung: ABHOL_ORTE[0].slug }, montagVorher], // Abholung: Der Annahmeort zählt nicht
  ] as [Partial<Auswahl>, string][]) assert.equal(pruefeAnfrage(anfrage(auswahl, tag), m, heute).inquiry.preferred_date, tag);
  const { kontakt } = anfrage({}, montagVorher);
  assert.equal(kontaktFehler(kontakt, heute, bringtNach(mit({ annahme: "lossburg" })))?.feld, "wunschtag");
  assert.equal(kontaktFehler(kontakt, heute, bringtNach(mit({ annahme: "lossburg", abholung: ABHOL_ORTE[0].slug }))), null);
});

test("Wunschtag: „heute“ ist das deutsche Datum, auch kurz nach Mitternacht (UTC noch gestern)", () => {
  // Dienstag 12.01.2027, 00:30 Uhr in Deutschland = Montag 11.01.2027, 23:30 Uhr UTC.
  const nachMitternacht = new Date("2027-01-11T23:30:00.000Z");
  assert.equal(heuteInDeutschland(nachMitternacht), "2027-01-12");
  assert.equal(istWunschtagErlaubt("2027-01-12", nachMitternacht), false, "heute ist kein Wunschtag mehr");
  assert.equal(istWunschtagErlaubt("2027-01-13", nachMitternacht), true, "morgen ist erlaubt");
  // Sommerzeit: 01.07.2027, 01:30 Uhr in Deutschland = 30.06.2027, 23:30 Uhr UTC.
  assert.equal(heuteInDeutschland(new Date("2027-06-30T23:30:00.000Z")), "2027-07-01");
});

// Gegenprüfung Grok, Runde 2 (22.12.2026): echte Fehler, selbst geprüft.
test("Lack stark bei Classic und Leasing: Richtwert, auch wenn der Lack nicht in den Preis einfließt", () => {
  for (const paket of ["classic", "leasing"] as const) {
    const stark = zusammenfassung(mit({ paket, lack: "stark" }), m);
    assert.match(stark.preisText, /^Richtwert /, paket);
    assert.equal(stark.preisEur, zusammenfassung(mit({ paket }), m).preisEur, `${paket}: Preis selbst unverändert`);
    assert.ok(stark.hinweise.some((h) => /Richtwert/.test(h)), paket);
    assert.match(paketKarten(mit({ lack: "stark" }), m).find((k) => k.key === paket)?.preisText ?? "", /^Richtwert /);
  }
  assert.doesNotMatch(zusammenfassung(mit({ paket: "classic", lack: "mittel" }), m).preisText, /Richtwert/);
  assert.match(zusammenfassung(mit({ paket: null, lack: "stark" }), m).preisText, /^Richtwert /, "ohne Paketwahl (Classic)");
});

test("Transporter + Ceramic + Extra auf „stark“: Preis nach Prüfung", () => {
  const van = { aufbau: "van" as const, fahrzeug: klasseFuer("van", false) };
  assert.equal(van.fahrzeug, "van_transporter");
  for (const extra of ["tierhaare", "geruch", "dachhimmel"]) {
    const s = zusammenfassung(mit({ ...van, paket: "ceramic", extras: { [extra]: "stark" } }), m);
    assert.equal(s.preisText, "Preis nach Prüfung", extra);
    assert.equal(s.preisEur, null);
  }
  assert.notEqual(zusammenfassung(mit({ ...van, paket: "ceramic", extras: { tierhaare: "mittel" } }), m).preisText, "Preis nach Prüfung");
});

test("Luxus und Oldtimer: Preis nach Prüfung", () => {
  for (const fahrzeug of ["luxus", "oldtimer"] as const) {
    const s = zusammenfassung(mit({ fahrzeug, paket: "classic" }), m);
    assert.equal(s.preisText, "Preis nach Prüfung");
  }
  const van = zusammenfassung(mit({ aufbau: "van", fahrzeug: "van_transporter", paket: "ceramic", innen: "stark" }), m);
  assert.equal(van.preisText, "Preis nach Prüfung", "Transporter Ceramic stark");
});

test("Empfehlung bei Überhang: größeres Paket nur, wenn die eigene Auswahl mindestens so viel kostet", () => {
  assert.equal(empfehlung(mit({ paket: "classic", extras: { alcantara: true } }), m), null, "269 € liegt unter Signature 379 €");
  const tipp = empfehlung(mit({ paket: "classic", extras: { alcantara: true, lederpflege: true } }), m);
  assert.equal(tipp?.paket, "signature", "419 € liegt über Signature 379 €");
  assert.equal(tipp?.preisText, "379 €");
  assert.deepEqual(tipp?.fehlt.sort(), ["Alcantara", "Lederpflege"], "Nicht enthaltene Extras stehen offen dabei");
  assert.equal(tipp?.preisMitExtras, zusammenfassung(mit({ paket: "signature", extras: { alcantara: true, lederpflege: true } }), m).preisText);
  // Zustand zählt auf beiden Seiten gleich und löst allein keine Empfehlung aus.
  assert.equal(empfehlung(mit({ paket: "classic", innen: "stark", aussen: "stark", extras: { tierhaare: "stark", geruch: "stark" } }), m), null);
});

test("Empfehlung: nie ohne Paket, bei Leasing, Ceramic oder ohne Online-Preis; enthaltene Extras fehlen nicht", () => {
  const extras = { alcantara: true, lederpflege: true };
  for (const change of [{ paket: null }, { paket: "leasing" }, { paket: "ceramic" }, { paket: "classic", fahrzeug: "luxus" }] as Partial<Auswahl>[])
    assert.equal(empfehlung(mit({ ...change, extras }), m), null, JSON.stringify(change));
  // Ceramic günstiger veröffentlicht: Lederpflege ist dort enthalten, Polymer durch die Keramikversiegelung ersetzt.
  const guenstig = structuredClone(PRICE_MODEL_V10) as any;
  guenstig.packages.ceramic.basePriceEur = 500;
  const tipp = empfehlung(mit({ paket: "signature", extras: { lederpflege: true, polymer: true } }), guenstig);
  assert.equal(tipp?.paket, "ceramic");
  assert.deepEqual(tipp?.fehlt, []);
  assert.equal(tipp?.preisMitExtras, null);
});

test("Felgen: zählen mit der Außenwäsche über die höhere Stufe, nie doppelt", () => {
  const preis = (a: Partial<Auswahl>) => zusammenfassung(mit({ paket: "classic", ...a }), m).preisText;
  assert.equal(preis({ felgen: "mittel" }), preis({ aussen: "mittel" }));
  assert.equal(preis({ felgen: "mittel", aussen: "mittel" }), "199 €");
  assert.equal(preis({ felgen: "leicht", aussen: "stark" }), preis({ felgen: "stark", aussen: "stark" }));
});

test("Lack „Unsicher“: kein Aufschlag, aber Richtwert, wo der Lack zählt", () => {
  const s = zusammenfassung(mit({ paket: "signature", lack: "unsicher" }), m);
  assert.equal(s.preisText, "Richtwert 379 €");
  assert.ok(s.hinweise.some((h) => /klären den Aufwand vorab/.test(h)));
  assert.equal(zusammenfassung(mit({ paket: "classic", lack: "unsicher" }), m).preisText, "169 €");
});

test("Beispielbilder: jede Stufe mit Schaden hat ein Bild, jede Datei ist vorhanden", () => {
  const bilder = ZUSTAND_ZEILEN.flatMap((z) => z.optionen.map((o) => beispielBild(z, o.key)).filter((src) => src !== null));
  assert.equal(bilder.length, 21);
  for (const src of [...bilder, ...AUFBAUTEN.map((x) => `/media/konfigurator/auto-${x.key}.svg`)]) assert.ok(existsSync(`public${src}`), src);
  assert.deepEqual(PFLICHT_ZEILEN, ["innen", "aussen", "lack", "felgen"]);
});

test("Partnerleistungen: ohne Preis, stehen in der Anfrage, Unbekanntes und Doppeltes wird abgelehnt", () => {
  const anfrage = (partner: unknown) => ({
    kennung: "123e4567-e89b-42d3-a456-426614174000", website: "",
    auswahl: { ...mit({ paket: "classic" }), partner },
    kontakt: { name: "Test Kunde", email: "test@example.invalid", telefon: "", nachricht: "", wunschtag: "", datenschutz: true },
  });
  const r = pruefeAnfrage(anfrage(["lackierung", "dellen"]), m);
  assert.match(r.inquiry.note, /Partnerleistungen auf Anfrage: Dellenentfernung, Lackierarbeiten\n/);
  assert.equal(r.inquiry.total_cents, 16_900);
  assert.doesNotMatch(pruefeAnfrage(anfrage([]), m).inquiry.note, /Partner/);
  for (const falsch of [["motor"], ["dellen", "dellen"], "dellen", null]) assert.throws(() => pruefeAnfrage(anfrage(falsch), m), /Partnerleistung/);
});
