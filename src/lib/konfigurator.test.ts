import assert from "node:assert/strict";
import { test } from "node:test";
import { feiertag } from "./feiertage.mjs";
import { eur } from "./utils.ts";
import { prices, surfaceNotice, vehicleFactors } from "../data/prices.ts";
import { extras, leasingFromPrice, packages, quoteTotal, vehicleClasses } from "../data/site.ts";
import {
  ABHOL_ORTE,
  ANNAHME_ORTE,
  AUFBAUTEN,
  KONFIGURATOR_SCHRITTE,
  PREISKLASSE,
  STARTAUSWAHL,
  ZUSTAND_ZEILEN,
  extraKarten,
  heuteInDeutschland,
  istWunschtagErlaubt,
  klasseFuer,
  kontaktFehler,
  paketKarten,
  paketPunkte,
  pruefeAnfrage,
  zusammenfassung,
  zustandPreisText,
  type Auswahl,
} from "./konfigurator.model.ts";

const mit = (changes: Partial<Auswahl>): Auswahl => ({ ...STARTAUSWAHL, ...changes });
/** Preistext mit normalem Leerzeichen, damit die Erwartung lesbar bleibt. */
const preis = (changes: Partial<Auswahl>) => zusammenfassung(mit(changes)).preisText.replaceAll("\u00a0", " ");
const suv = { aufbau: "suv", fahrzeug: "mittelklasse" } as const;
const van = { aufbau: "van", fahrzeug: "van_transporter" } as const;

test("Drei Schritte, Kontakt erst am Ende", () => {
  assert.deepEqual(KONFIGURATOR_SCHRITTE.map((s) => s.key), ["zustand", "leistungen", "uebersicht"]);
});

test("Der Rechner zeigt genau die heutigen Preise der Webseite, für jede Klasse und jedes Paket", () => {
  assert.deepEqual(paketKarten(mit({})).map((k) => k.preisText.replaceAll("\u00a0", " ")), ["ab 149 €", "ab 349 €", "ab 899 €", "ab 349 €"]);
  const katalog = { classic: "basis", signature: "premium", ceramic: "keramik" } as const;
  for (const [fahrzeug, classId] of Object.entries(PREISKLASSE)) {
    if (!classId) continue;
    const factor = vehicleClasses.find((c) => c.id === classId)!.factor;
    for (const [paket, packageId] of Object.entries(katalog) as [keyof typeof katalog, "basis" | "premium" | "keramik"][]) {
      const extraIds = ["felgen", "glas", "leder", "tierhaar"];
      const erwartet: number = quoteTotal({ packageId, classId, extraIds }).total;
      const s = zusammenfassung(mit({ fahrzeug, paket, extras: extraIds }));
      assert.equal(s.preisCent, Math.round(erwartet * 100), `${fahrzeug}/${paket}`);
      assert.equal(s.preisText, `ab ${eur(erwartet)}`);
      assert.equal(s.dauerText, packages.find((p) => p.id === packageId)!.duration);
    }
    assert.equal(zusammenfassung(mit({ fahrzeug, paket: "leasing" })).preisCent, Math.round(leasingFromPrice * factor * 100));
  }
  assert.equal(preis({ paket: "classic", ...suv }), "ab 186,25 €");
  assert.equal(preis({ paket: null }), "ab 149 €", "vor der Paketwahl: Classic als Einstieg");
  assert.equal(vehicleFactors.suv, 1.25);
});

test("Aufbauten und Klassen passen zusammen; Luxus als Schalter", () => {
  assert.equal(AUFBAUTEN.length, 8);
  for (const x of AUFBAUTEN) assert.ok(Object.hasOwn(PREISKLASSE, x.klasse), x.key);
  assert.equal(PREISKLASSE[klasseFuer("suv", false)], "suv");
  assert.equal(PREISKLASSE[klasseFuer("van", false)], "transporter");
  assert.equal(PREISKLASSE[klasseFuer("kompakt", true)], null);
});

test("Zustandsstufen haben heute keinen Preis: Betrag bleibt gleich, der Aufpreis steht als offen da", () => {
  for (const feld of ["innen", "sitze", "aussen", "lack"] as const) {
    const s = zusammenfassung(mit({ paket: "signature", [feld]: "mittel" }));
    assert.equal(s.preisCent, prices.premium * 100, feld);
    assert.match(s.preisText, /^ab /);
    assert.equal(s.zeilen.at(-1)?.betrag, "nach Prüfung", feld);
    assert.ok(s.hinweise.some((h) => h.startsWith("Aufpreis nach Prüfung")), feld);
    const zeile = ZUSTAND_ZEILEN.find((z) => z.key === feld)!;
    assert.equal(zustandPreisText(zeile, mit({ paket: "signature", [feld]: "mittel" })), "Aufpreis nach Prüfung");
    assert.equal(zustandPreisText(zeile, mit({})), "");
  }
  assert.equal(zusammenfassung(mit({ paket: "signature" })).hinweise.length, 0);
});

test("Stark ist immer ein Richtwert, auch beim Lack ohne Politur und ohne Paketwahl", () => {
  for (const paket of ["classic", "signature", "ceramic", "leasing", null] as const)
    for (const feld of ["innen", "sitze", "aussen", "lack"] as const)
      assert.match(preis({ paket, [feld]: "stark" }), /^Richtwert ab \d/, `${paket}/${feld}`);
  const lack = zusammenfassung(mit({ paket: "classic", lack: "stark" }));
  assert.ok(lack.hinweise.some((h) => /enthält keine Politur/.test(h)));
  assert.equal(lack.zeilen.length, 1, "kein offener Aufpreis für den Lack ohne Politur");
  const offen = zusammenfassung(mit({ paket: null, lack: "mittel" }));
  assert.ok(!offen.hinweise.some((h) => /keine Politur/.test(h)) && offen.zeilen.length === 2, "vor der Paketwahl bleibt der Lackaufpreis offen");
});

test("Kein Online-Preis und keine Dauer: Luxus, Oldtimer, Transporter mit Ceramic und starkem Zustand", () => {
  for (const a of [
    { paket: "classic", fahrzeug: "luxus" },
    { paket: "signature", aufbau: "oldtimer", fahrzeug: "oldtimer" },
    { paket: "ceramic", ...van, lack: "stark" },
    { paket: "ceramic", ...van, sitze: "stark" },
  ] as Partial<Auswahl>[]) {
    const s = zusammenfassung(mit(a));
    assert.deepEqual([s.preisCent, s.preisText, s.dauerText], [null, "Preis nach Prüfung", null], JSON.stringify(a));
  }
  assert.equal(preis({ paket: "ceramic", ...van }), "ab 1.393,45 €");
});

test("Alcantara und Dachhimmel: Höchstbetrag mit dem Hinweis der Webseite", () => {
  const extraIds = ["alcantara", "dachhimmel"];
  assert.equal(preis({ paket: "classic", extras: extraIds }), "Höchstbetrag 387 €");
  assert.ok(zusammenfassung(mit({ paket: "classic", extras: extraIds })).hinweise.includes(surfaceNotice));
  assert.equal(preis({ paket: "classic", extras: extraIds, innen: "mittel" }), "Richtwert 387 €", "mit offenem Aufpreis kein Höchstbetrag");
});

test("Zusatzleistungen: nur heute anfragbare, mit heutigem Preis; Enthaltenes ist inklusive", () => {
  const karten = extraKarten(mit({ paket: "classic" }));
  assert.deepEqual(karten.map((k) => k.key), ["felgen", "motor", "leder", "alcantara", "glas", "leder-repair", "stoff-loch"]);
  for (const k of karten) {
    assert.equal(k.preisText, `+ ab ${eur(extras.find((e) => e.id === k.key)!.price)}`);
    assert.ok(k.erklaerung.length > 10 && k.tipp.length > 10, k.key);
  }
  assert.ok(extraKarten(mit({ aufbau: "cabrio" })).some((k) => k.key === "cabrio"));
  const ceramic = Object.fromEntries(extraKarten(mit({ paket: "ceramic" })).map((k) => [k.key, k]));
  assert.deepEqual([ceramic.leder.preisText, ceramic.glas.preisText, ceramic.felgen.titel], ["inklusive", "inklusive", "Felgen-Demontage und Tiefenreinigung"]);
  assert.equal(preis({ paket: "ceramic", extras: ["leder", "glas"] }), "ab 899 €");
  assert.equal(preis({ paket: "classic", extras: ["cabrio"] }), "ab 149 €", "Verdeckpflege zählt nach dem Wechsel weg vom Cabrio nicht mehr");
});

test("Paketkarten: Erklärung, Tipp und Umfang; Leasing ohne Dauer und ohne Nachzahlungsgarantie", () => {
  for (const k of paketKarten(mit({}))) {
    assert.ok(k.erklaerung.length > 10 && k.tipp.length > 10, k.key);
    assert.ok(paketPunkte(k.key as "classic").length >= 3, k.key);
  }
  const leasing = paketKarten(mit({})).find((k) => k.key === "leasing")!;
  assert.equal(leasing.dauerText, null);
  assert.match(leasing.erklaerung, /Nachzahlung anfallen/);
});

test("Hol- und Bringservice: genau 9 kostenlose Orte", () => {
  assert.equal(ABHOL_ORTE.length, 9);
  assert.ok(ABHOL_ORTE.some((o) => o.name === "Horb am Neckar"));
});

const heute = new Date("2026-12-21T12:00:00.000Z");
const gut = {
  kennung: "3f1c2b4a-5d6e-4f70-8a91-b2c3d4e5f607",
  website: "",
  auswahl: mit({ paket: "classic", innen: "mittel", abholung: "freudenstadt", marke: "Testmarke", modell: "Modell", extras: ["tierhaar", "motor"] }),
  kontakt: { name: "Synthetische Anfrage", email: "test@example.invalid", telefon: "", nachricht: "", wunschtag: "2027-01-20", adresse: "Musterstraße 1", datenschutz: true },
};

test("Anfrage: Der Server rechnet selbst, der Text ist für die Werkstatt lesbar", () => {
  const { inquiry } = pruefeAnfrage(gut, heute);
  assert.equal(inquiry.total_cents, (149 + 99 + 99) * 100);
  assert.deepEqual([inquiry.package_id, inquiry.class_id, inquiry.city_slug, inquiry.pickup_requested], ["classic", "kompakt", "freudenstadt", true]);
  assert.deepEqual(inquiry.extra_ids, ["Motorraumreinigung", "Tierhaarentfernung"]);
  assert.equal(
    inquiry.note,
    [
      "Anfrage aus dem Preis-Konfigurator",
      "Fahrzeug: Kompaktklasse",
      "Zustand: Innenraum Mittel, Sitzflecken Keine, Tierhaare Vorhanden, Geruch Keiner, Dachhimmel Sauber, Außenwäsche Leicht, Lack Gut erhalten",
      "Paket: White-Gloss Classic",
      "Preis laut Konfigurator: ab 347 €, Dauer ca. 3 Std.",
      "Preis im Einzelnen: White-Gloss Classic · Kompaktklasse ab 149 €; Motorraumreinigung + ab 99 €; Tierhaarentfernung + ab 99 €; Innenraum: Mittel nach Prüfung",
      "Hol- und Bringservice: Musterstraße 1, Freudenstadt (kostenlos)",
    ].join("\n"),
  );
  const luxus = pruefeAnfrage({ ...gut, auswahl: { ...gut.auswahl, fahrzeug: "luxus" } }, heute).inquiry;
  assert.equal(luxus.total_cents, 0);
  assert.match(luxus.note, /Preis laut Konfigurator: Preis nach Prüfung$/m);
  assert.match(luxus.note, /Weitere Leistungen: Motorraumreinigung/);
  const selbst = pruefeAnfrage({ ...gut, auswahl: { ...gut.auswahl, abholung: "", annahme: "lossburg" } }, heute).inquiry;
  assert.match(selbst.note, /Selbst bringen: Loßburg/);
  assert.equal(selbst.pickup_requested, false);
});

test("Anfrage: Wochenende, Fremdwerte und Spam werden abgelehnt", () => {
  for (const kontakt of [
    { wunschtag: "2027-01-23" }, { wunschtag: "2026-12-18" }, { email: "kein-at" }, { email: `${"a".repeat(150)}@example.invalid` },
    { datenschutz: false }, { telefon: "abc" }, { telefon: "0745" }, { name: " x " },
  ]) assert.throws(() => pruefeAnfrage({ ...gut, kontakt: { ...gut.kontakt, ...kontakt } }, heute), JSON.stringify(kontakt).slice(0, 80));
  for (const auswahl of [
    { paket: "gold" }, { paket: null }, { fahrzeug: "lkw" }, { fahrzeug: "constructor" }, { aufbau: "lkw" }, { aufbau: "suv" }, { sitze: "egal" },
    { annahme: "berlin" }, { abholung: "berlin" }, { extras: ["polymer"] }, { extras: ["scheinwerfer"] }, { extras: ["motor", "motor"] }, { extras: { motor: true } },
  ]) assert.throws(() => pruefeAnfrage({ ...gut, auswahl: { ...gut.auswahl, ...auswahl } }, heute), JSON.stringify(auswahl));
  for (const rest of [{ preisCent: 1 }, { kennung: "123" }, { website: "https://spam.example" }]) assert.throws(() => pruefeAnfrage({ ...gut, ...rest }, heute));
});

test("Anfragetext bleibt auch mit allen Wünschen in der Grenze des Panels (2600 Zeichen)", () => {
  const voll = pruefeAnfrage({
    ...gut,
    auswahl: mit({
      paket: "leasing", aufbau: "cabrio", fahrzeug: "mittelklasse", innen: "stark", sitze: "stark", aussen: "stark", lack: "stark",
      marke: "M".repeat(60), modell: "O".repeat(60), abholung: "andere", extras: extras.filter((e) => e.requestable !== false).map((e) => e.id),
    }),
    kontakt: { ...gut.kontakt, nachricht: "x".repeat(1500), wunschtag: "", adresse: "O".repeat(120) },
  }, heute).inquiry;
  assert.ok(voll.note.length <= 2600, `${voll.note.length} Zeichen`);
  assert.match(voll.note, /\nNachricht: x{1500}$/);
  assert.match(voll.note, /Hol- und Bringservice: O{120}, Preis nach Entfernung/);
});

test("Kontakt: Browser und Server melden denselben ersten Fehler", () => {
  const heute = new Date("2026-12-21T12:00:00.000Z");
  const ok = { name: "Synthetische Anfrage", email: "test@example.invalid", telefon: "", nachricht: "", wunschtag: "", adresse: "Musterstraße 1", datenschutz: true };
  assert.equal(kontaktFehler(ok, heute), null);
  assert.equal(kontaktFehler({ ...ok, name: " A " }, heute)?.feld, "name");
  assert.equal(kontaktFehler({ ...ok, email: "ohne-at" }, heute)?.feld, "email");
  assert.equal(kontaktFehler({ ...ok, telefon: "0745" }, heute)?.feld, "telefon");
  assert.equal(kontaktFehler({ ...ok, wunschtag: "2027-01-23" }, heute)?.feld, "wunschtag");
  assert.equal(kontaktFehler({ ...ok, datenschutz: false }, heute)?.feld, "datenschutz");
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
  // Bewegliche Feiertage 2027 (Ostern 28.03.).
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

test("Loßburg: Wunschtag erst ab der Eröffnung am 1. Januar 2027, Browser und Server gleich", () => {
  const heute = new Date("2026-12-22T10:00:00.000Z");
  const anfrage = (auswahl: Partial<Auswahl>, wunschtag: string) => ({
    kennung: "00000000-0000-4000-8000-000000000007", website: "", auswahl: mit({ paket: "classic", ...auswahl }),
    kontakt: { name: "Synthetische Anfrage", email: "test@example.invalid", telefon: "", nachricht: "", wunschtag, adresse: "Musterstraße 1", datenschutz: true },
  });
  const montagVorher = "2026-12-28";
  assert.equal(istWunschtagErlaubt(montagVorher, heute), true, "in Horb ein normaler Werktag");
  assert.throws(() => pruefeAnfrage(anfrage({ annahme: "lossburg" }, montagVorher), heute), /Loßburg öffnet am 1\. Januar 2027/);
  for (const [auswahl, tag] of [
    [{ annahme: "lossburg" }, "2027-01-04"], // erster Werktag nach der Eröffnung
    [{ annahme: "lossburg" }, ""], // ohne Wunschtag: Termin wird vereinbart
    [{ annahme: "horb" }, montagVorher],
    [{ annahme: "lossburg", abholung: ABHOL_ORTE[0].slug }, montagVorher], // Abholung: Der Annahmeort zählt nicht
  ] as [Partial<Auswahl>, string][]) assert.equal(pruefeAnfrage(anfrage(auswahl, tag), heute).inquiry.preferred_date, tag);
  const { kontakt } = anfrage({}, montagVorher);
  assert.equal(kontaktFehler(kontakt, heute, mit({ annahme: "lossburg" }))?.feld, "wunschtag");
  assert.equal(kontaktFehler(kontakt, heute, mit({ annahme: "lossburg", abholung: ABHOL_ORTE[0].slug })), null);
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

test("Abholung: Die Adresse ist Pflicht und steht in der Anfrage; ohne Abholung wird sie nicht übernommen", () => {
  const anfrage = (abholung: string, adresse: string) => ({ ...gut, auswahl: { ...gut.auswahl, abholung }, kontakt: { ...gut.kontakt, adresse } });
  for (const abholung of ["andere", "freudenstadt"]) {
    assert.throws(() => pruefeAnfrage(anfrage(abholung, " "), heute), /wo wir dein Auto abholen/);
    assert.equal(kontaktFehler({ ...gut.kontakt, adresse: "" }, heute, mit({ abholung }))?.feld, "adresse");
  }
  const andere = pruefeAnfrage(anfrage("andere", " Musterweg 2, 72202 Nagold "), heute).inquiry;
  assert.match(andere.note, /Hol- und Bringservice: Musterweg 2, 72202 Nagold, Preis nach Entfernung/);
  assert.deepEqual([andere.pickup_requested, andere.city_slug, andere.customer_street, andere.customer_city], [true, "", "Musterweg 2, 72202 Nagold", ""]);
  const selbst = pruefeAnfrage(anfrage("", "Rest aus vorheriger Wahl"), heute);
  assert.deepEqual([selbst.angaben.kontakt.adresse, selbst.inquiry.customer_street], ["", ""]);
});
