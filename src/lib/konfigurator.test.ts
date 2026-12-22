import assert from "node:assert/strict";
import { test } from "node:test";
import { PRICE_MODEL_V10 } from "./price-engine-v10.mjs";
import {
  ABHOL_ORTE,
  ANNAHME_ORTE,
  AUFBAUTEN,
  KONFIGURATOR_SCHRITTE,
  ZUSTAND_ZEILEN,
  klasseFuer,
  STARTAUSWAHL,
  GESCHLOSSENE_TAGE,
  extraKarten,
  fahrzeugKarten,
  heuteInDeutschland,
  istWunschtagErlaubt,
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
  assert.deepEqual(keys, ["innen", "sitze", "tierhaare", "geruch", "dachhimmel", "aussen", "lack"]);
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
  assert.equal(suv.dauerText, "ca. 7–8 Std.");
  assert.equal(preis({ paket: "ceramic" }).preisText, "899 €");
  const leasing = preis({ paket: "leasing", innen: "mittel", aussen: "mittel" });
  assert.equal(leasing.preisText, "ab 439 €");
  assert.equal(leasing.dauerText, null, "O1: Leasing ohne Dauer");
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

test("Dauer: höchste Zustandsstufe bestimmt die Dauer (O2)", () => {
  assert.equal(zusammenfassung(mit({ paket: "classic", aussen: "stark" }), m).dauerText, "ca. 5 Std.");
  assert.equal(zusammenfassung(mit({ paket: "ceramic", lack: "mittel" }), m).dauerText, "ca. 2–3 Tage");
  assert.equal(zusammenfassung(mit({ paket: null }), m).dauerText, "ca. 3 Std.");
  assert.equal(zusammenfassung(mit({ paket: null }), m).preisText, "ab 169 €", "vor der Paketwahl: Classic als Einstieg");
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
    auswahl: mit({ paket: "classic", innen: "mittel", abholung: "freudenstadt", marke: "Testmarke", modell: "Modell" }),
    kontakt: { name: "Synthetische Anfrage", email: "test@example.invalid", telefon: "", nachricht: "", wunschtag: "2027-01-20", datenschutz: true },
  };
  const heute = new Date("2026-12-21T12:00:00.000Z");
  const ok = pruefeAnfrage(gut, m, heute);
  assert.equal(ok.preisEur, 229);
  assert.equal(ok.inquiry.request_kind, "konfigurator");
  assert.equal(ok.inquiry.test, true);
  assert.equal(ok.inquiry.total_cents, 22900);
  assert.equal(ok.inquiry.pickup_requested, true);
  assert.equal(ok.inquiry.city_slug, "freudenstadt");
  assert.match(ok.inquiry.note, /TEST · Konfigurator/);
  const bad = [
    { ...gut, kontakt: { ...gut.kontakt, wunschtag: "2027-01-23" } },
    { ...gut, kontakt: { ...gut.kontakt, email: "kein-at" } },
    { ...gut, kontakt: { ...gut.kontakt, datenschutz: false } },
    { ...gut, auswahl: { ...gut.auswahl, paket: "gold" } },
    { ...gut, auswahl: { ...gut.auswahl, fahrzeug: "lkw" } },
    { ...gut, auswahl: { ...gut.auswahl, abholung: "berlin" } },
    { ...gut, auswahl: { ...gut.auswahl, extras: { polymer: "ja" } } },
    { ...gut, preisEur: 1 },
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
  assert.match(selbst.inquiry.note, /Sitzflecken mittel/);
  assert.equal(selbst.inquiry.pickup_requested, false);
  const luxus = pruefeAnfrage({ ...gut, auswahl: { ...gut.auswahl, fahrzeug: "luxus" } }, m, heute);
  assert.equal(luxus.preisEur, null);
  assert.equal(luxus.inquiry.total_cents, 0);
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

test("Loßburg: vollständige Adresse mit Annahmeort", () => {
  const lossburg = ANNAHME_ORTE.find((o) => o.key === "lossburg");
  assert.match(lossburg?.text ?? "", /Hauptstraße 45, 72290 Loßburg/);
  assert.match(lossburg?.text ?? "", /Tiefgarage unter dem Kasino/);
});

test("Wunschtag: 24.–26.12., 31.12. und 1.1. gesperrt wie das Wochenende", () => {
  const heute = new Date("2027-12-01T10:00:00.000Z");
  assert.equal(istWunschtagErlaubt("2027-12-24", heute), false, "24.12. (Freitag)");
  assert.equal(istWunschtagErlaubt("2027-12-31", heute), false, "31.12. (Freitag)");
  assert.equal(istWunschtagErlaubt("2027-12-23", heute), true, "23.12. (Donnerstag) bleibt frei");
  assert.equal(istWunschtagErlaubt("2027-12-27", heute), true, "27.12. (Montag) bleibt frei");
  assert.equal(istWunschtagErlaubt("2026-12-24", new Date("2026-12-01T10:00:00.000Z")), false, "24.12.2026 (Donnerstag)");
  assert.equal(istWunschtagErlaubt("2026-12-25", new Date("2026-12-01T10:00:00.000Z")), false);
  assert.equal(istWunschtagErlaubt("2027-01-01", new Date("2026-12-01T10:00:00.000Z")), false, "1.1.2027 (Freitag)");
  assert.deepEqual([...GESCHLOSSENE_TAGE], ["12-24", "12-25", "12-26", "12-31", "01-01"]);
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

test("Luxus, Oldtimer und Preis nach Prüfung: keine Dauer", () => {
  for (const fahrzeug of ["luxus", "oldtimer"] as const) {
    const s = zusammenfassung(mit({ fahrzeug, paket: "classic" }), m);
    assert.equal(s.preisText, "Preis nach Prüfung");
    assert.equal(s.dauerText, null, fahrzeug);
    assert.ok(s.hinweise.some((h) => /Dauer klären wir nach der Prüfung/.test(h)), fahrzeug);
  }
  assert.equal(fahrzeugKarten(mit({ paket: "classic" }), m).find((k) => k.key === "luxus")?.dauerText ?? null, null);
  const van = zusammenfassung(mit({ aufbau: "van", fahrzeug: "van_transporter", paket: "ceramic", innen: "stark" }), m);
  assert.equal(van.dauerText, null, "Transporter Ceramic stark");
});
