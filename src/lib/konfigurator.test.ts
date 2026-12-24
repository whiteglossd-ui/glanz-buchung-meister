import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { feiertag } from "./feiertage.mjs";
import { BAUSTEINE, VOREINSTELLUNGEN } from "./konfigurator-bausteine.mjs";
import { PRICE_MODEL_V10 } from "./price-engine-v10.mjs";
import {
  ABHOL_ORTE,
  ANNAHME_ORTE,
  AUFBAUTEN,
  KONFIGURATOR_SCHRITTE,
  PFLICHT_ZEILEN,
  STARTAUSWAHL,
  ZIELE,
  ZUSTAND_ZEILEN,
  abholungUnterMindestwert,
  bausteinKarten,
  beantworte,
  beispielBild,
  bringtNach,
  empfehlungen,
  fehltImKonfigurator,
  heuteInDeutschland,
  istWunschtagErlaubt,
  klasseFuer,
  kontaktFehler,
  mitZiel,
  pruefeAnfrage as pruefe,
  schalte,
  zusammenfassung as fasse,
  zustandPreisText,
  type Auswahl,
  type PaketKey,
} from "./konfigurator.model.ts";

const m = PRICE_MODEL_V10;
const mit = (changes: Partial<Auswahl>): Auswahl => ({ ...STARTAUSWAHL, ...changes });
/** Auswahl mit den Bausteinen eines Pakets; Tierhaare, Geruch und Dachhimmel zählen wie nach der Antwort mit. */
const wie = (paket: PaketKey, changes: Partial<Auswahl> = {}): Auswahl =>
  mit({ ...changes, bausteine: [...VOREINSTELLUNGEN[paket], ...(["tierhaare", "geruch", "dachhimmel"] as const).filter((key) => changes[key])] });
const zusammenfassung = (a: Auswahl, model = m) => fasse(a, model, BAUSTEINE);
const pruefeAnfrage = (raw: unknown, model = m, heute?: Date) => pruefe(raw, model, BAUSTEINE, heute);
const waehle = (a: Auswahl, ...ids: string[]) => ids.reduce((x, id) => schalte(x, id), a);

test("Ablauf: Zustand, Leistungen, Übersicht (Kontakt erst am Ende)", () => {
  assert.deepEqual(KONFIGURATOR_SCHRITTE.map((s) => s.key), ["zustand", "leistungen", "uebersicht"]);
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

test("Begutachtung: jeder Bereich getrennt, jede Antwort mit Beschreibung", () => {
  assert.deepEqual(ZUSTAND_ZEILEN.map((z) => z.key), ["innen", "material", "sitze", "tierhaare", "geruch", "dachhimmel", "aussen", "felgen", "lack", "versiegelung", "leasing"]);
  for (const z of ZUSTAND_ZEILEN) for (const o of z.optionen) assert.ok(o.titel && o.erklaerung.length > 10, z.key + "/" + o.key);
  assert.deepEqual(ZUSTAND_ZEILEN.find((z) => z.key === "tierhaare")?.optionen.map((o) => o.titel), ["Keine", "Wenig", "Viel", "Extrem"]);
  assert.deepEqual(ZUSTAND_ZEILEN.find((z) => z.key === "geruch")?.optionen.map((o) => o.titel), ["Keiner", "Leicht", "Stark"]);
  assert.deepEqual(PFLICHT_ZEILEN, ["innen", "material", "sitze", "aussen", "felgen", "lack", "leasing"]);
});

test("Kontrollbeispiele Grundpreis nach Zustand, von Hand gerechnet", () => {
  const preis = (a: Auswahl) => zusammenfassung(a).preisText;
  assert.equal(preis(mit({})), "129 €", "guter Zustand: 89 + 39 = 128");
  assert.equal(preis(mit({ innen: "mittel" })), "189 €", "128 + 60 = 188");
  assert.equal(preis(mit({ sitze: "mittel" })), "189 €", "Sitzflecken zählen wie Innen mittel");
  assert.equal(preis(mit({ innen: "mittel", sitze: "mittel" })), "189 €", "und nur einmal");
  assert.equal(preis(mit({ aussen: "mittel", felgen: "mittel" })), "159 €", "128 + 30, Felgen und Außen nur einmal");
  assert.equal(preis(wie("classic", { innen: "stark", aussen: "stark", tierhaare: "stark", geruch: "stark" })), "Richtwert 589 €", "89 + 39 + 39 + 140 + 80 + 99 + 99 = 585");
  assert.equal(preis(mit({ aufbau: "suv", fahrzeug: "mittelklasse", innen: "mittel" })), "239 €", "(128 + 60) × 1,25 = 235");
  assert.equal(preis(mit({ innen: "stark", bausteine: ["innenreinigung"] })), "Richtwert 229 €", "Innen stark einzeln: 89 + 140");
  assert.equal(preis(wie("signature", { fahrzeug: "mittelklasse", innen: "mittel", aussen: "mittel", lack: "mittel" })), "639 €", "(367 + 60) × 1,25 + 30 + 75 = 638,75");
  assert.equal(preis(wie("signature", { innen: "mittel", lack: "mittel", tierhaare: "leicht" })), "529 €", "367 + 60 + 75 + 30 = 532");
  assert.equal(preis(wie("leasing", { innen: "mittel", aussen: "mittel" })), "ab 439 €", "349 + 60 + 30");
});

test("Grundpreis und Bausteine stehen getrennt, die Zeilen ergeben die Summe", () => {
  const s = zusammenfassung(wie("signature", { innen: "mittel", tierhaare: "leicht" }));
  assert.equal(s.grundpreisText, "269 €", "89 + 60 + 89 + Tierhaare 30 = 268, nächste 9");
  assert.deepEqual(s.bausteine.map((z) => [z.key, z.betrag]), [["innen_intensiv", "+60 €"], ["politur_einstufig", "+129 €"], ["polymer", "inklusive"]]);
  assert.equal(s.preisText, "459 €", "268 + 60 + 129 = 457");
  assert.deepEqual(s.rundung, { zusammen: "457 €", gerundet: "459 €" }, "Die Rundung wird erklärt, nicht als Betrag aufgeschlagen");
});

test("Rundung: Zeilen ergeben die genannte Summe, der Grundpreis endet auf 9 (Lars, 24.12.2026)", () => {
  const start = zusammenfassung(mit({}));
  assert.equal(start.grundpreisText, "129 €");
  assert.deepEqual(start.rundung, { zusammen: "128 €", gerundet: "129 €" });
  assert.equal(zusammenfassung(mit({ bausteine: ["innenreinigung"] })).rundung, null, "89 endet schon auf 9");
  const zahl = (t: string) => (/\d/.test(t) ? Number(t.replace(/[^\d]/g, "")) : 0);
  for (const aufbau of ["kompakt", "suv", "van"] as const)
    for (const ziel of ZIELE) {
      const s = zusammenfassung(mitZiel(mit({ aufbau, fahrzeug: AUFBAUTEN.find((x) => x.key === aufbau)!.klasse, innen: "mittel", tierhaare: "leicht" }), ziel.key));
      const zeilen = [...s.grundpreis, ...s.bausteine].reduce((n, z) => n + zahl(z.betrag), 0);
      assert.equal(zahl(s.rundung?.zusammen ?? s.preisText), zeilen, `${aufbau}/${ziel.key}`);
      assert.match(s.preisText, /9 €$/);
      assert.match(s.grundpreisText, /9 €$/);
    }
});

test("Kartenpreise nach Lars, Kompaktklasse (24.12.2026)", () => {
  const karte = (a: Auswahl, id: string) => bausteinKarten(a, m, BAUSTEINE).find((k) => k.id === id)?.preisText;
  const leder = mit({ material: "leder" });
  assert.deepEqual(["innenreinigung", "innen_intensiv", "lederpflege", "lederfarbe", "aussenwaesche", "aussen_intensiv", "politur_einstufig", "keramik_1", "keramik"].map((id) => karte(leder, id)),
    ["89 €", "60 €", "ab 149 €", "ab 99 €", "39 €", "89 €", "129 €", "ab 649 €", "ab 899 €"]);
  assert.deepEqual((["leicht", "mittel", "stark"] as const).map((x) => karte(beantworte(mit({}), "tierhaare", x), "tierhaare")), ["30 €", "60 €", "Richtwert 99 €"]);
  assert.deepEqual((["deutlich", "stark"] as const).map((x) => karte(beantworte(mit({}), "geruch", x), "geruch")), ["50 €", "Richtwert 99 €"]);
  const suv = mit({ aufbau: "suv", fahrzeug: "mittelklasse" });
  assert.deepEqual(["keramik_1", "keramik"].map((id) => karte(suv, id)), ["ab 809 €", "ab 1.119 €"], "Gesamtpreis auf der Karte wie in der Summe");
});

test("Ziele: jedes Ziel wählt Bausteine vor, danach ist alles frei änderbar", () => {
  assert.deepEqual(ZIELE.map((z) => z.titel), ["Sauber für den Alltag", "Wie neu", "Mehr Lackglanz", "Lack schützen", "Leasingrückgabe", "Verkauf vorbereiten"]);
  const preise = ZIELE.map((z) => zusammenfassung(mitZiel(mit({}), z.key)).preisText);
  assert.deepEqual(preise, ["169 €", "369 €", "309 €", "199 €", "ab 349 €", "279 €"]);
  const a = mitZiel(beantworte(mit({}), "tierhaare", "mittel"), "wie_neu");
  assert.ok(a.bausteine.includes("tierhaare"), "Zustand bleibt beim Zielwechsel erhalten");
  const ohne = schalte(a, "innen_intensiv");
  assert.ok(!ohne.bausteine.includes("innen_intensiv") && ohne.bausteine.includes("politur_einstufig"));
  assert.match(ZIELE.find((z) => z.key === "leasing")?.text ?? "", /kann .* eine Nachzahlung anfallen/);
});

test("Antworten steuern die Vorschläge: Tierhaare, Leder, Alcantara, Leasing", () => {
  const haare = beantworte(mit({}), "tierhaare", "mittel");
  assert.ok(haare.bausteine.includes("tierhaare"));
  assert.ok(!beantworte(haare, "tierhaare", "").bausteine.includes("tierhaare"));
  assert.equal(beantworte(beantworte(haare, "tierhaare", "stark"), "tierhaare", "stark").bausteine.filter((id) => id === "tierhaare").length, 1);
  const leasing = beantworte(mit({}), "leasing", "ja");
  assert.deepEqual([leasing.ziel, zusammenfassung(leasing).preisText], ["leasing", "ab 349 €"]);
  const zurueck = beantworte(leasing, "leasing", "nein");
  assert.deepEqual([zurueck.ziel, zusammenfassung(zurueck).preisText], [null, "129 €"]);
});

test("Ratgeber: jede Empfehlung hat einen Grund, ist vorgewählt und lässt sich abwählen", () => {
  for (const b of BAUSTEINE) for (const regel of b.empfehlungen) assert.match(`Empfohlen, weil ${regel.weil}.`, /^Empfohlen, weil \p{L}.{10,90}[^.]\.$/u, b.id);
  for (const { key: ziel } of ZIELE)
    for (const material of ["stoff", "leder", "alcantara"] as const)
      for (const stufe of ["leicht", "mittel", "stark"] as const) {
        const a = mitZiel(beantworte(mit({ material, innen: stufe, lack: stufe, felgen: stufe }), "geruch", "deutlich"), ziel);
        assert.deepEqual([...a.bausteine].sort(), [...empfehlungen(a).keys()].sort(), `${ziel}/${material}/${stufe}`);
        for (const k of bausteinKarten(a, m, BAUSTEINE).filter((k) => k.rat)) {
          assert.ok(k.an && k.preisText, k.id);
          assert.ok(!schalte(a, k.id).bausteine.includes(k.id), k.id);
        }
      }
  // Gepflegtes Leder braucht keine Pflege-Empfehlung, trockenes schon. Farbauffrischung nur bei starker Abnutzung.
  const leder = (sitze: Auswahl["sitze"], ziel: "wie_neu" | "verkauf" = "wie_neu") => mitZiel(mit({ material: "leder", sitze }), ziel).bausteine;
  assert.ok(!leder("leicht").includes("lederpflege") && leder("mittel").includes("lederpflege"));
  assert.ok(!leder("mittel", "verkauf").includes("lederfarbe") && leder("stark", "verkauf").includes("lederfarbe"));
  assert.match(empfehlungen(mitZiel(mit({ material: "leder", sitze: "mittel" }), "wie_neu")).get("lederpflege") ?? "", /^Empfohlen, weil .*(Leder|Sitze)/);
  assert.equal(bausteinKarten(mitZiel(mit({ material: "leder" }), "alltag"), m, BAUSTEINE).find((k) => k.id === "lederpflege")?.passt, "Leder-Pflege separat wählbar");
});

test("Ratgeber: Eine spätere Antwort ändert nur ihre Empfehlung, eigene Klicks bleiben", () => {
  const eigene = waehle(mitZiel(mit({ material: "leder" }), "wie_neu"), "motorraum", "innen_intensiv");
  const danach = beantworte(beantworte(eigene, "material", "alcantara"), "innen", "mittel");
  assert.ok(danach.bausteine.includes("motorraum") && danach.bausteine.includes("alcantara"));
  assert.ok(!danach.bausteine.includes("innen_intensiv") && !danach.bausteine.includes("lederpflege"));
});

test("Karten: eigener Preis je Baustein für genau dieses Auto, enthaltene Leistungen „inklusive“", () => {
  const karte = (a: Auswahl, id: string) => bausteinKarten(a, m, BAUSTEINE).find((k) => k.id === id);
  assert.equal(karte(mit({}), "lederpflege")?.preisText, "ab 149 €");
  assert.equal(karte(mit({}), "alcantara")?.preisText, "ab 99 €");
  assert.equal(karte(mit({}), "motorraum")?.preisText, "ab 99 €");
  assert.equal(karte(mit({}), "polymer")?.preisText, "69 €");
  assert.equal(karte(mit({ innen: "stark" }), "innenreinigung")?.preisText.replace(/^Richtwert /, ""), "229 €");
  assert.equal(karte(mit({}), "lederreparatur")?.preisText, "Richtwert ab 139 €");
  assert.equal(karte(mit({}), "tierhaare"), undefined, "ohne Tierhaare keine Karte");
  for (const id of ["keramik_1", "keramik"]) {
    const a = waehle(mitZiel(mit({ material: "leder" }), "alltag"), id);
    assert.deepEqual(["innenreinigung", "innen_intensiv", "kunststoffpflege", "lederpflege", "lederfarbe"].map((x) => karte(a, x)?.preisText), ["inklusive", "60 €", "39 €", "ab 149 €", "ab 99 €"], id);
  }
  for (const fahrzeug of ["kompakt", "luxus"])
    for (const k of bausteinKarten(wie("classic", { fahrzeug, tierhaare: "leicht", geruch: "stark", dachhimmel: "stark" }), m, BAUSTEINE)) assert.ok(k.preisText, `${fahrzeug}/${k.id}`);
});

test("Preis der Zustandsantworten: Innen wächst mit der Größe, Lack zählt nur mit Politur", () => {
  const zeile = (key: string) => ZUSTAND_ZEILEN.find((z) => z.key === key)!;
  assert.equal(zustandPreisText(zeile("innen"), "mittel", mit({}), m), "+60 €");
  assert.equal(zustandPreisText(zeile("innen"), "mittel", mit({ fahrzeug: "mittelklasse" }), m), "+75 €");
  assert.equal(zustandPreisText(zeile("aussen"), "stark", mit({ fahrzeug: "mittelklasse" }), m), "Richtwert +80 €");
  assert.equal(zustandPreisText(zeile("lack"), "mittel", mit({}), m), "+75 €, nur wenn wir den Lack polieren");
  assert.equal(zustandPreisText(zeile("tierhaare"), "mittel", mit({}), m), "+60 €");
  assert.equal(zustandPreisText(zeile("geruch"), "deutlich", mit({}), m), "+50 €");
  assert.equal(zustandPreisText(zeile("innen"), "stark", mit({ fahrzeug: "luxus" }), m), "", "Luxus ohne Beträge");
  assert.equal(zusammenfassung(mit({ lack: "mittel" })).preisText, "129 €");
  assert.equal(zusammenfassung(wie("signature", { lack: "mittel" })).preisText, "439 €", "367 + 75 = 442");
});

test("Stark = Richtwert nach Prüfung, keine Centpreise, 9er-Endung", () => {
  assert.equal(zusammenfassung(mit({ innen: "stark" })).preisText, "Richtwert 269 €");
  for (const paket of ["classic", "signature", "ceramic", "leasing"] as const) {
    const s = zusammenfassung(wie(paket, { lack: "stark" }));
    assert.match(s.preisText, /^Richtwert /, paket);
    assert.ok(s.hinweise.some((h) => /Prüfung/.test(h)), paket);
  }
  for (const fahrzeug of ["kleinwagen", "kompakt", "mittelklasse", "van_transporter"])
    for (const ziel of ZIELE) {
      const s = zusammenfassung(mitZiel(mit({ fahrzeug, innen: "mittel" }), ziel.key));
      assert.ok(s.preisEur! % 10 === 9, `${fahrzeug}/${ziel.key}`);
      assert.doesNotMatch(JSON.stringify(s), /,\d\d|NaN|undefined|(?<!\d)0 €/, `${fahrzeug}/${ziel.key}`);
    }
});

test("Keramik (Lars, 24.12.2026): normale Innenreinigung in beiden enthalten, alles Weitere innen kostet extra", () => {
  const k = (id: string, dazu: string[] = [], changes: Partial<Auswahl> = {}) => zusammenfassung(waehle(mitZiel(mit(changes), "alltag"), id, ...dazu)).preisText;
  assert.deepEqual([k("keramik_1"), k("keramik")], ["ab 649 €", "ab 899 €"]);
  assert.deepEqual([k("keramik_1", ["innen_intensiv"]), k("keramik", ["innen_intensiv"])], ["ab 709 €", "ab 959 €"], "+60");
  assert.deepEqual([k("keramik_1", ["kunststoffpflege"]), k("keramik", ["kunststoffpflege"])], ["ab 689 €", "ab 939 €"], "+39");
  assert.deepEqual([k("keramik_1", ["lederpflege"], { material: "leder" }), k("keramik", ["lederpflege"], { material: "leder" })], ["ab 799 €", "ab 1.049 €"], "+149");
  assert.equal(k("keramik_1", [], { dachhimmel: "leicht" }), "ab 649 €", "Dachhimmel Standard inklusive");
  assert.equal(k("keramik_1", [], { dachhimmel: "flecken" }), "ab 689 €", "+39");
  assert.equal(k("keramik_1", [], { tierhaare: "leicht" }), "ab 679 €", "+30");
});

test("Lack „Unsicher“: kein Aufschlag, aber Richtwert, wo der Lack zählt", () => {
  const s = zusammenfassung(wie("signature", { lack: "unsicher" }));
  assert.equal(s.preisText, "Richtwert 369 €");
  assert.ok(s.hinweise.some((h) => /Prüfung/.test(h)));
  assert.equal(zusammenfassung(mit({ lack: "unsicher" })).preisText, "129 €");
});

test("Luxus, Oldtimer und Transporter mit Keramik und starkem Zustand: Rückruf statt Festpreis, keine Beträge", () => {
  for (const a of [
    mit({ fahrzeug: "luxus" }),
    mit({ fahrzeug: "oldtimer" }),
    wie("ceramic", { aufbau: "van", fahrzeug: "van_transporter", innen: "stark" }),
    wie("ceramic", { aufbau: "van", fahrzeug: "van_transporter", tierhaare: "stark" }),
  ]) {
    const s = zusammenfassung(a);
    assert.deepEqual([s.rueckruf, s.preisEur, s.preisText], [true, null, "Preis nach Prüfung"]);
    assert.doesNotMatch(JSON.stringify([s.grundpreisText, s.grundpreis, s.bausteine]), /\d €/);
  }
  assert.equal(zusammenfassung(wie("ceramic", { fahrzeug: "van_transporter", innen: "mittel" })).rueckruf, false);
});

test("Der Konfigurator zeigt keine Pakete: weder Auswahl noch Vergleich noch Name im Ergebnis", () => {
  const texte = JSON.stringify([ZUSTAND_ZEILEN, ZIELE, BAUSTEINE.map((b) => [b.label, b.text, b.tipp, b.details]), zusammenfassung(mitZiel(mit({}), "wie_neu"))]);
  assert.doesNotMatch(texte, /paket|classic|signature|ceramic/i);
  assert.doesNotMatch(readFileSync("src/components/konfigurator-flow.tsx", "utf8").replace(/^\/\/.*$/gm, ""), /\bPakete?s?\b|Classic|Signature|Ceramic/);
});

test("Kostenlose Abholung: Mindestwert 200 € nur bei reinen Innenarbeiten", () => {
  const faellt = (a: Auswahl) => abholungUnterMindestwert(a, zusammenfassung(a));
  assert.equal(faellt(mit({ abholung: "freudenstadt", bausteine: ["innenreinigung"] })), true, "89 €");
  assert.equal(faellt(mit({ abholung: "freudenstadt", innen: "stark", bausteine: ["innenreinigung"] })), false, "229 €");
  assert.equal(faellt(mit({ abholung: "freudenstadt" })), false, "innen und außen");
  assert.equal(faellt(mit({ abholung: "freudenstadt", bausteine: ["innenreinigung", "aussen_intensiv"] })), false, "Außen intensiv zählt auch als Außenarbeit");
  assert.equal(faellt(mit({ bausteine: ["innenreinigung"] })), false, "selbst gebracht");
});

test("Nirgends im Konfigurator stehen Arbeitszeiten", () => {
  const texte = JSON.stringify([ZUSTAND_ZEILEN, ZIELE, BAUSTEINE, ...ZIELE.map((z) => zusammenfassung(mitZiel(mit({}), z.key)))]);
  assert.doesNotMatch(texte, /\b(?:Std|Stunden?|Minuten?|Arbeitszeit|Bearbeitungszeit|Dauer|Zeit)\b/i);
  for (const datei of ["src/components/konfigurator-flow.tsx", "src/routes/konfigurator.tsx"])
    assert.doesNotMatch(readFileSync(datei, "utf8").replace(/^\s*\/\/.*$/gm, ""), /zeitText|durations|\bStd\b|Stunden|Voraussichtliche Zeit/, datei);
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
    auswahl: mit({ innen: "mittel", material: "leder", leasing: "nein", abholung: "freudenstadt", marke: "Testmarke", modell: "Modell" }),
    kontakt: { name: "Synthetische Anfrage", email: "test@example.invalid", telefon: "", nachricht: "", wunschtag: "2027-01-20", datenschutz: true },
  };
  const heute = new Date("2026-12-21T12:00:00.000Z");
  const ok = pruefeAnfrage(gut, m, heute);
  assert.equal(ok.preisEur, 189, "89 + 60 + 39 = 188");
  assert.equal("test" in ok.inquiry, false, "echte Anfrage, keine Testanfrage");
  assert.equal(ok.inquiry.total_cents, 18900);
  assert.equal(ok.inquiry.pickup_requested, true);
  assert.equal(ok.inquiry.city_slug, "freudenstadt");
  assert.doesNotMatch(ok.inquiry.note, /TEST/);
  assert.equal(
    ok.inquiry.note,
    [
      "Anfrage aus dem Preis-Konfigurator",
      "Fahrzeug: Kompaktklasse",
      "Zustand: Innenraum Mittel, Sitzbezug Leder, Ledersitze Gepflegt, Tierhaare Keine, Geruch Keiner, Dachhimmel Sauber, Außen Leicht, Felgen Leicht, Lack Gut erhalten, Vorhandener Schutz Weiß nicht, Leasingrückgabe Nein",
      "Preis laut Konfigurator: 189 €",
      "Grundpreis nach Zustand: Innenreinigung 89 €; Zustand Innenraum +60 €; Außen normal +39 €",
      "Einzelbeträge zusammen 188 €, auf die nächste 9 gerundet: 189 €",
      "Hol- und Bringservice: Freudenstadt (kostenlos)",
    ].join("\n"),
  );
  const bad = [
    { ...gut, kontakt: { ...gut.kontakt, wunschtag: "2027-01-23" } },
    { ...gut, kontakt: { ...gut.kontakt, email: "kein-at" } },
    { ...gut, kontakt: { ...gut.kontakt, datenschutz: false } },
    { ...gut, auswahl: { ...gut.auswahl, bausteine: ["gold"] } },
    { ...gut, auswahl: { ...gut.auswahl, fahrzeug: "lkw" } },
    { ...gut, auswahl: { ...gut.auswahl, abholung: "berlin" } },
    { ...gut, auswahl: { ...gut.auswahl, bausteine: [] } },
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
    { ...gut, auswahl: { ...gut.auswahl, material: "samt" } },
    { ...gut, auswahl: { ...gut.auswahl, material: "" } },
    { ...gut, auswahl: { ...gut.auswahl, ziel: "egal" } },
    { ...gut, auswahl: { ...gut.auswahl, bausteine: ["aussenwaesche", "aussenwaesche"] } },
    { ...gut, auswahl: { ...gut.auswahl, bausteine: ["politur_einstufig"] } },
    { ...gut, auswahl: { ...gut.auswahl, bausteine: ["innenreinigung", "tierhaare"] } },
  ])
    assert.throws(() => pruefeAnfrage(b, m, heute), JSON.stringify(b.auswahl).slice(0, 120));
  assert.deepEqual(ANNAHME_ORTE.map((o) => o.key), ["horb", "lossburg"]);
  const selbst = pruefeAnfrage({ ...gut, auswahl: { ...gut.auswahl, abholung: "", annahme: "lossburg", sitze: "mittel" } }, m, heute);
  assert.match(selbst.inquiry.note, /Selbst bringen: Loßburg/);
  assert.match(selbst.inquiry.note, /Ledersitze Gebrauchsspuren/);
  assert.equal(selbst.inquiry.pickup_requested, false);
  // Rückruf statt Festpreis: ohne Telefonnummer geht es nicht.
  const ohneNummer = { ...gut, auswahl: { ...gut.auswahl, fahrzeug: "luxus" } };
  assert.throws(() => pruefeAnfrage(ohneNummer, m, heute), /zurückrufen/);
  const luxus = pruefeAnfrage({ ...ohneNummer, kontakt: { ...gut.kontakt, telefon: "07451 000000" } }, m, heute);
  assert.match(luxus.inquiry.note, /Bitte zurückrufen/);
  assert.equal(luxus.preisEur, null);
  assert.equal(luxus.inquiry.total_cents, 0);
});

test("Anfrage-Text: alle Wünsche lesbar, auch ohne Online-Preis, nie länger als das Panel erlaubt", () => {
  const heute = new Date("2026-12-21T12:00:00.000Z");
  const kontakt = { name: "N".repeat(120), email: "test@example.invalid", telefon: "+49 7451 000000", nachricht: `  ${"x".repeat(1496)}  `, wunschtag: "", datenschutz: true };
  const voll = {
    ...wie("ceramic", {
      aufbau: "suv", fahrzeug: "mittelklasse", innen: "stark", sitze: "stark", aussen: "stark", felgen: "stark", lack: "stark", material: "alcantara", versiegelung: "keramik", leasing: "ja",
      tierhaare: "stark", geruch: "stark", dachhimmel: "stark", marke: "M".repeat(60), modell: "O".repeat(60), abholung: "andere", partner: ["dellen", "folierung", "lackierung", "smart-repair"], ziel: "leasing",
    }),
  };
  const alles = { kennung: "3f1c2b4a-5d6e-4f70-8a91-b2c3d4e5f607", website: "", auswahl: waehle(voll, ...BAUSTEINE.filter((b) => b.bereich !== "partner").map((b) => b.id).filter((id) => !voll.bausteine.includes(id) && !["wachs", "polymer", "politur_einstufig", "politur_mehrstufig"].includes(id))), kontakt };
  const i = pruefeAnfrage(alles, m, heute).inquiry;
  assert.ok(i.note.length <= 2600, `${i.note.length} Zeichen`);
  assert.match(i.note, /Tierhaare Extrem, Geruch Stark, Dachhimmel Stark/);
  assert.match(i.note, /Preis laut Konfigurator: Richtwert \d[\d.]* €\n/);
  assert.match(i.note, /Braucht Prüfung: Leder reparieren ab 139 €; Textil reparieren ab 119 €\nPartnerleistungen auf Anfrage: Dellenentfernung, Autofolierung, Lackierarbeiten, Smart Repair\n/);
  assert.match(i.note, /Hol- und Bringservice: anderer Ort, Preis nach Entfernung/);
  assert.match(i.note, /\nNachricht: x{1496}$/);
  assert.doesNotMatch(i.note, /Zeit laut|Std\./);
  assert.deepEqual([i.vehicle_make.length, i.vehicle_model.length, i.city_slug, i.pickup_requested, i.package_id], [60, 60, "", true, "bausteine"]);
  // Lange Namen aus dem Panel: Der Text bleibt unter der Grenze, die Nachricht des Kunden bleibt ganz.
  const lang = pruefe(alles, m, BAUSTEINE.map((b) => ({ ...b, label: b.label.padEnd(60, "x") })), heute).inquiry;
  assert.ok(lang.note.length <= 2600 && lang.note.endsWith("x".repeat(1496)), `${lang.note.length} Zeichen`);
  assert.match(lang.note, /Preis laut Konfigurator: Richtwert \d/);
  // Ohne Online-Preis fehlen die Beträge; die Wünsche müssen trotzdem im Text stehen.
  const luxus = pruefeAnfrage({ ...alles, auswahl: { ...alles.auswahl, fahrzeug: "luxus" }, kontakt: { ...kontakt, nachricht: "" } }, m, heute).inquiry;
  assert.match(luxus.note, /Fahrzeug: SUV \/ Geländewagen \(Luxusfahrzeug\)/);
  assert.match(luxus.note, /Bausteine: .*Alcantara/);
  assert.match(luxus.note, /Preis laut Konfigurator: Preis nach Prüfung$/m);
  assert.doesNotMatch(luxus.note, /Grundpreis nach Zustand|Nachricht:/);
});

test("Anfrage: Unter dem Mindestwert meldet das Panel keine kostenlose Abholung", () => {
  const anfrage = (auswahl: Partial<Auswahl>) => pruefeAnfrage({
    kennung: "00000000-0000-4000-8000-000000000008", website: "", auswahl: mit({ material: "stoff", leasing: "nein", abholung: "freudenstadt", ...auswahl }),
    kontakt: { name: "Synthetische Anfrage", email: "test@example.invalid", telefon: "", nachricht: "", wunschtag: "", datenschutz: true },
  }).inquiry;
  assert.deepEqual([anfrage({}).city_slug, anfrage({ bausteine: ["innenreinigung"] }).city_slug], ["freudenstadt", ""]);
  assert.match(anfrage({ bausteine: ["innenreinigung"] }).note, /Freudenstadt \(reine Innenarbeit unter 200 €, Abholung absprechen\)/);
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

test("Loßburg: Wunschtag erst ab der Eröffnung am 1. Januar 2027, Browser und Server gleich", () => {
  const heute = new Date("2026-12-22T10:00:00.000Z");
  const anfrage = (auswahl: Partial<Auswahl>, wunschtag: string) => ({
    kennung: "00000000-0000-4000-8000-000000000007", website: "", auswahl: mit({ material: "stoff", leasing: "nein", ...auswahl }),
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

test("Beispielbilder: jede Stufe mit Schaden hat ein Bild, jede Datei ist vorhanden", () => {
  const bilder = ZUSTAND_ZEILEN.flatMap((z) => z.optionen.map((o) => beispielBild(z, o.key)).filter((src) => src !== null));
  assert.equal(bilder.length, 21);
  for (const src of [...bilder, ...AUFBAUTEN.map((x) => `/media/konfigurator/auto-${x.key}.svg`)]) assert.ok(existsSync(`public${src}`), src);
});

test("Partnerleistungen: ohne Preis, stehen in der Anfrage, Unbekanntes und Doppeltes wird abgelehnt", () => {
  const anfrage = (partner: unknown) => ({
    kennung: "123e4567-e89b-42d3-a456-426614174000", website: "",
    auswahl: { ...mit({ material: "stoff", leasing: "nein" }), partner },
    kontakt: { name: "Test Kunde", email: "test@example.invalid", telefon: "", nachricht: "", wunschtag: "", datenschutz: true },
  });
  const r = pruefeAnfrage(anfrage(["lackierung", "dellen"]), m);
  assert.match(r.inquiry.note, /Partnerleistungen auf Anfrage: Dellenentfernung, Lackierarbeiten\n/);
  assert.equal(r.inquiry.total_cents, 12_900);
  assert.doesNotMatch(pruefeAnfrage(anfrage([]), m).inquiry.note, /Partner/);
  for (const falsch of [["motor"], ["dellen", "dellen"], "dellen", null]) assert.throws(() => pruefeAnfrage(anfrage(falsch), m), /Partnerleistung/);
});
