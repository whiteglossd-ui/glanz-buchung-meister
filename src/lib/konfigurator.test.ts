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
  extraKarten,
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
  assert.equal(s.preisText, "169 €");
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
