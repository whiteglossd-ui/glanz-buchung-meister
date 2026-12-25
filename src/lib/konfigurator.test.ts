import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { feiertag } from "./feiertage.mjs";
import { vehicleClasses } from "../data/site.ts";
import { fahrzeugliste, mitFahrzeugliste } from "./fahrzeugliste.mjs";
import { PRICE_MODEL_V10 } from "./price-engine-v10.mjs";
import {
  ABHOL_ORTE,
  ANGEBOT as EINGEBAUT,
  ANNAHME_ORTE,
  AUFBAUTEN,
  FRAGEN,
  KATALOG as EINGEBAUTER_KATALOG,
  KONFIGURATOR_SCHRITTE,
  NACH_BEGUTACHTUNG,
  PFLICHT_ZEILEN,
  STARTAUSWAHL,
  ZUSTAND_ZEILEN,
  abholungVon,
  autoFehler,
  autoGroesse,
  autoModell,
  autoLage,
  begutachtung,
  beantworte,
  beispielBild,
  bringtNach,
  empfehlung,
  eigenerPreisrechnerText,
  expressKarten,
  fahrzeugFehler,
  fragenFuer,
  fehltImAngebot,
  fehltImKonfigurator,
  heuteInDeutschland,
  istWunschtagErlaubt,
  kontaktFehler,
  mitAbholung,
  mitAuto,
  paketKarten,
  pruefeAnfrage as pruefe,
  schalte,
  uebergabeFehler,
  upgrade,
  zeigtExpress,
  zusammenfassung as fasse,
  zeileFuer,
  zusatzKarten,
  type Angebot,
  type Auswahl,
  type Katalog,
  type PaketKey,
} from "./konfigurator.model.ts";

/** Wie auf der Seite: eingebautes Angebot mit der ganzen Fahrzeugliste. */
const ANGEBOT: Angebot = mitFahrzeugliste(EINGEBAUT);
const KATALOG: Katalog = { ...EINGEBAUTER_KATALOG, angebot: ANGEBOT };
const m = PRICE_MODEL_V10;
const heuteFest = new Date("2026-12-24T10:00:00.000Z");
/** Auswahl mit Preisklasse, wie sie die Seite nach jeder Antwort bestimmt. */
const mit = (changes: Partial<Auswahl> = {}): Auswahl => {
  const a = { ...STARTAUSWAHL, marke: "Testmarke", modell: "Modell", baujahr: "2020", material: "stoff" as const, ziel: "alltag" as const, ...changes };
  return mitAuto(a, ANGEBOT, heuteFest);
};
const zusammenfassung = (a: Auswahl, kat: Katalog = KATALOG) => fasse(a, kat);
const pruefeAnfrage = (raw: unknown, kat: Katalog = KATALOG, heute?: Date) => pruefe(raw, kat, heute);
const zahl = (text: string) => (/\d/.test(text) ? Number(text.replace(/[^\d]/g, "")) : 0);
const preise = (a: Auswahl) => paketKarten(a, KATALOG).map((k) => k.preisText);
const STARK = { innen: "stark", aussen: "stark", lack: "stark", tierhaare: "stark", geruch: "stark", dachhimmel: "stark" } as const;
const MITTEL = { innen: "mittel", aussen: "mittel", lack: "mittel" } as const;

test("Ablauf: Zustand, Leistungen, Übersicht (Kontakt erst am Ende), erst das Auto, zuletzt das Ziel", () => {
  assert.deepEqual(KONFIGURATOR_SCHRITTE.map((s) => s.key), ["zustand", "leistungen", "uebersicht"]);
  assert.deepEqual(FRAGEN.map((f) => f.key), ["auto", "aufbau", "innen", "sitze", "besonderes", "aussen", "lack", "ziel"]);
});

test("VW Golf 2019: keine Frage nach der Größe, nur bei unbekannten Autos genau eine", () => {
  const fragen = (marke: string, modell: string, baujahr = "2019") => fragenFuer(mit({ marke, modell, baujahr }), ANGEBOT).map((f) => f.key);
  const ohne = ["auto", "innen", "sitze", "besonderes", "aussen", "lack", "ziel"];
  assert.deepEqual(fragen("VW", "Golf"), ohne);
  assert.deepEqual(fragen("Volkswagen", "golf 7 gti"), ohne);
  assert.deepEqual(fragen("Porsche", "911"), ohne, "Begutachtung braucht keine Größe");
  assert.deepEqual(fragen("Testmarke", "Modell", "1985"), ohne, "Oldtimer erkennen wir am Baujahr");
  for (const [marke, modell] of [["VW", "Touran"], ["VW", "Caddy"], ["VW", "Sharan"], ["Opel", "Zafira"], ["Mercedes", "B-Klasse"], ["Mazda", "MX-5"], ["Audi", "TT"]]) assert.deepEqual(fragen(marke, modell), ohne, modell);
  assert.deepEqual([mit({ marke: "VW", modell: "Touran" }), mit({ marke: "VW", modell: "Caddy Maxi" }), mit({ marke: "Audi", modell: "TT" }), mit({ marke: "BMW", modell: "Z4" })].map((a) => a.fahrzeug), ["van_transporter", "van_transporter", "mittelklasse", "mittelklasse"]);
  assert.equal(fragen("Testmarke", "Modell")[1], "aufbau");
  assert.deepEqual([mit({ marke: "Mazda", modell: "MX-5" }), mit({ marke: "VW", modell: "Golf GTI" }), mit({ marke: "VW", modell: "Golf Kombi" }), mit({ marke: "VW", modell: "Golf Cabrio" })].map((a) => a.fahrzeug), ["kompakt", "kompakt", "mittelklasse", "kompakt"], "Cabrio ist keine eigene Preisklasse");
  assert.deepEqual(autoLage(mit(), ANGEBOT).nachfrage, ["kompakt", "suv", "van"]);
  assert.deepEqual([...new Set(AUFBAUTEN.filter((x) => x.key !== "oldtimer").map((x) => x.titel))], ["Kompakt", "SUV-Limousine", "Van-Transporter"], "Klassennamen wie auf /preise");
  assert.deepEqual(vehicleClasses.map((x) => x.label), ["Kompakt", "SUV-Limousine", "Van-Transporter"]);
  // Erkanntes gilt immer, egal was vorher gewählt war. Ein Eintrag aus dem Panel geht vor.
  assert.deepEqual([mit({ marke: "VW", modell: "Tiguan", aufbau: "van", luxus: true })].map((a) => [a.aufbau, a.fahrzeug, a.luxus]), [["suv", "mittelklasse", false]]);
  const angebot: Angebot = mitFahrzeugliste({ ...EINGEBAUT, fahrzeuge: [{ id: "golf", marke: "VW", modell: "Golf", aufbau: "van" }] });
  assert.equal(mitAuto(mit({ marke: "Volkswagen", modell: "Golf 2.0 TDI" }), angebot).fahrzeug, "van_transporter");
  assert.equal(fahrzeugliste().some((x) => x.modell === "Golf" && x.aufbau === "van"), false, "die eingebaute Liste bleibt unverändert");
  assert.equal(autoGroesse(mit({ marke: "Porsche", modell: "911" }), ANGEBOT), "Luxusauto oder Luxus-Sportwagen");
});

test("Baujahr: gültiger Bereich wird genannt, Zukunft abgelehnt, Oldtimer bleiben möglich", () => {
  const text = (baujahr: string) => fahrzeugFehler({ marke: "VW", modell: "Golf", baujahr }, heuteFest)?.text ?? null;
  assert.match(text("1800")!, /1800 kann nicht stimmen.*1886 bis 2026/);
  assert.match(text("2027")!, /in der Zukunft.*1886 bis 2026/);
  for (const jahr of ["", "19", "abcd"]) assert.match(text(jahr)!, /vier Ziffern/);
  for (const jahr of ["1886", "1899", "1955", "2026"]) assert.equal(text(jahr), null, jahr);
});

test("Acht Aufbauten, Preis nur über die V10-Klassen", () => {
  assert.deepEqual(AUFBAUTEN.map((x) => x.key), ["kleinwagen", "kompakt", "mittelklasse", "limousine", "suv", "cabrio", "van", "oldtimer"]);
  for (const x of AUFBAUTEN) assert.ok(Object.hasOwn(m.vehicleClasses, x.klasse), x.key);
  assert.equal(mit({ marke: "Fiat", modell: "500" }).fahrzeug, "kompakt", "Kleinwagen heißen Kompakt und rechnen auch so");
  assert.deepEqual([mit({ aufbau: "suv" }).fahrzeug, mit({ aufbau: "van" }).fahrzeug, mit({ luxus: true }).fahrzeug], ["mittelklasse", "van_transporter", "luxus"]);
});

test("Begutachtung: jeder Bereich getrennt, jede Antwort mit Beschreibung", () => {
  assert.deepEqual(ZUSTAND_ZEILEN.map((z) => z.key), ["innen", "material", "sitze", "tierhaare", "geruch", "dachhimmel", "aussen", "lack"]);
  for (const z of ZUSTAND_ZEILEN) for (const o of z.optionen) assert.ok(o.titel && o.erklaerung.length > 10, z.key + "/" + o.key);
  assert.deepEqual(PFLICHT_ZEILEN, ["innen", "material", "sitze", "aussen", "lack"]);
});

test("Oldtimer und Luxus: nach Marke, Modell, Baujahr oder Schalter nie ein Festpreis", () => {
  const grund = (changes: Partial<Auswahl>) => begutachtung({ ...STARTAUSWAHL, ...changes }, ANGEBOT, heuteFest);
  assert.equal(grund({ marke: "VW", modell: "Golf", baujahr: "2019" }), null);
  assert.equal(grund({ marke: "VW", modell: "Golf", baujahr: "1997" }), null, "29 Jahre");
  assert.equal(grund({ marke: "VW", modell: "Golf", baujahr: "1996" }), "oldtimer", "30 Jahre");
  assert.equal(grund({ aufbau: "oldtimer", baujahr: "2019" }), "oldtimer");
  assert.equal(grund({ marke: "Rolls-Royce", modell: "Ghost", baujahr: "2020" }), "luxus");
  assert.equal(grund({ marke: "Mercedes-Benz", modell: "S-Klasse", baujahr: "2022" }), "luxus");
  assert.equal(grund({ marke: "Mercedes-Benz", modell: "C-Klasse", baujahr: "2020" }), null);
  for (const [marke, modell] of [["Porsche", "911"], ["Mercedes", "S 500"], ["BMW", "750i"], ["Audi", "R8"]]) assert.equal(grund({ marke, modell, baujahr: "2023" }), "luxus", modell);
  // Lars, 25.12.2026: Begutachtung ab rund 100.000 € Neupreis, keine Pauschalregel für Porsche. Die Grenze kommt aus dem Panel.
  for (const [marke, modell] of [["Porsche", "718 Cayman"], ["Porsche", "Macan"], ["Mercedes", "S-Klasse"], ["VW", "Golf GTI"], ["BMW", "M3"]]) assert.equal(grund({ marke, modell, baujahr: "2015" }), null, modell);
  const m5 = { ...STARTAUSWAHL, marke: "BMW", modell: "M5", baujahr: "2020" }, hoeher = { ...ANGEBOT, begutachtung: { ...ANGEBOT.begutachtung, abEur: 200_000 } };
  assert.deepEqual([begutachtung(m5, ANGEBOT, heuteFest), begutachtung(m5, hoeher, heuteFest)], ["luxus", null]);
  assert.deepEqual([fahrzeugFehler({ marke: "", modell: "x", baujahr: "2020" })?.feld, fahrzeugFehler({ marke: "VW", modell: "", baujahr: "2020" })?.feld, fahrzeugFehler({ marke: "VW", modell: "Golf", baujahr: "20" })?.feld], ["marke", "modell", "baujahr"]);
  for (const a of [mit({ luxus: true }), mit({ baujahr: "1985" }), mit({ innen: "katastrophal" }), mit({ lack: "katastrophal" }), mit({ aufbau: "van", paket: "ceramic", ...STARK })]) {
    const s = zusammenfassung(a);
    assert.deepEqual([s.rueckruf, s.preisEur, s.preisText], [true, null, NACH_BEGUTACHTUNG]);
    assert.doesNotMatch(JSON.stringify(s.posten), /\d €/);
  }
});

test("Karten zeigen den Gesamtpreis für dieses Auto: Matrix von Lars (24.12.2026, 02:04 und 02:11 Uhr)", () => {
  const richtwert = (text: string) => text.replace(/^Richtwert /, "");
  assert.deepEqual(preise(mit()), ["169 €", "379 €", "599 €", "1.199 €"]);
  assert.deepEqual(preise(mit({ aufbau: "suv" })), ["209 €", "469 €", "749 €", "1.499 €"]);
  assert.deepEqual(preise(mit({ aufbau: "van" })), ["259 €", "589 €", "929 €", "1.859 €"]);
  assert.deepEqual(preise(mit(MITTEL)).map(richtwert), ["259 €", "379 €", "659 €", "1.199 €"].map((x, i) => (i === 1 ? preise(mit(MITTEL))[1] : x)));
  assert.deepEqual(preise(mit(STARK)).map(richtwert), ["579 €", "749 €", "999 €", "1.199 €"]);
  assert.deepEqual(preise(mit({ aufbau: "van", ...STARK })).slice(2), [NACH_BEGUTACHTUNG, NACH_BEGUTACHTUNG]);
});

test("Karte gleich Preisbox, Zeilen ergeben die Summe, kein Rundungsposten, Endziffer 9, größere Pakete immer teurer", () => {
  for (const aufbau of ["kompakt", "suv", "van"] as const)
    for (const zustand of [{}, MITTEL, STARK, { tierhaare: "mittel" }, { geruch: "stark", dachhimmel: "flecken" }, { innen: "mittel", sitze: "stark" }] as Partial<Auswahl>[]) {
      let vorher = 0;
      for (const karte of paketKarten(mit({ aufbau, ...zustand }), KATALOG)) {
        const s = zusammenfassung(mit({ aufbau, ...zustand, paket: karte.key }));
        const fall = `${aufbau}/${karte.key}/${JSON.stringify(zustand)}`;
        assert.equal(s.preisText, karte.preisText, fall);
        if (s.preisEur === null) continue;
        assert.equal(s.posten.reduce((n, z) => n + zahl(z.betrag) * (z.betrag.startsWith("−") ? -1 : 1), 0), s.preisEur, fall);
        assert.equal(s.preisEur % 10, 9, fall);
        assert.ok(s.preisEur > vorher, fall);
        assert.doesNotMatch(JSON.stringify(s), /gerundet|Rundung|,\d\d €|NaN|undefined|(?<![\d.])0 €/, fall);
        vorher = s.preisEur;
      }
    }
});

test("Enthaltenes kostet nie extra: Ceramic High End deckt den ganzen Zustand ab", () => {
  const s = zusammenfassung(mit({ ...STARK, paket: "high_end", material: "leder" }));
  assert.equal(s.preisEur, 1199);
  assert.deepEqual(s.posten.map((z) => z.key), ["paket"]);
  assert.deepEqual(s.dabei.map((z) => [z.key, z.betrag]), ["innen", "aussen", "lack", "tierhaare", "geruch", "dachhimmel"].map((key) => [key, "inklusive"]));
  const inklusive = (paket: PaketKey) => zusatzKarten(mit({ paket, material: "leder", aufbau: "cabrio" }), KATALOG).filter((k) => k.inklusive).map((k) => k.key.split(":")[0]).sort();
  assert.deepEqual(inklusive("classic"), []);
  assert.deepEqual(inklusive("signature"), ["kunststoffpflege"]);
  assert.deepEqual(inklusive("ceramic"), [], "Lederpflege, Glas und Felgen nur bei High End (Lars, 01:59 Uhr)");
  assert.ok(["cabrio_reinigung", "felgen_ceramic", "glas", "klavierlack", "kunststoffpflege", "lederpflege", "motorraum"].every((x) => inklusive("high_end").includes(x)), String(inklusive("high_end")));
});

test("Geringe Verschmutzung kostet nichts, steht als „ohne Aufpreis“ dabei und ist im Panel einstellbar", () => {
  const wenig = { tierhaare: "leicht", geruch: "leicht", dachhimmel: "leicht" } as const;
  for (const paket of ["classic", "signature", "ceramic", "high_end"] as const) {
    const a = mit({ ...wenig, paket }), sauber = mit({ paket });
    const { dabei, ...rest } = zusammenfassung(a), { dabei: leer, ...ohne } = zusammenfassung(sauber);
    assert.deepEqual(rest, ohne, `${paket}: Preis und Aufpreiszeilen wie ohne Angabe`);
    assert.deepEqual([dabei, leer], [[["tierhaare", "Tierhaare: Leicht"], ["geruch", "Geruch: Leicht"], ["dachhimmel", "Dachhimmel: Leicht"]].map(([key, label]) => ({ key, label, betrag: "ohne Aufpreis" })), []], paket);
    assert.deepEqual(paketKarten(a, KATALOG).map((k) => k.preisText), paketKarten(sauber, KATALOG).map((k) => k.preisText), paket);
    assert.deepEqual(zusatzKarten(a, KATALOG), zusatzKarten(sauber, KATALOG), `${paket}: keine Karte`);
  }
  const anfrage = pruefeAnfrage(roh(wenig), KATALOG, new Date("2026-12-21T12:00:00.000Z")).inquiry;
  assert.deepEqual(anfrage.extra_ids, []);
  assert.match(anfrage.note, /Tierhaare Leicht, Geruch Leicht/, "Der Betrieb sieht die Angabe");
  assert.doesNotMatch(anfrage.note, /abgewählt/);
  // Trägt Lars im Panel einen Betrag ein, erscheint die Stufe wieder, mit Grund.
  const preise = structuredClone(KATALOG.preise);
  preise.extras.tierhaare.stages!.leicht = 20;
  const karte = zusatzKarten(mit(wenig), { ...KATALOG, preise }).filter((k) => k.weil);
  assert.deepEqual(karte.map((k) => [k.key, k.preisText, k.an]), [["tierhaare", "20 €", true]]);
});

test("Rechenbeispiel von Lars (24.12.2026, 13:57 Uhr): jede Zeile hat einen Grund, je Paket verschieden", () => {
  const golf = { marke: "VW", modell: "Golf", baujahr: "2019", innen: "mittel", sitze: "mittel", tierhaare: "leicht", geruch: "deutlich", dachhimmel: "leicht", aussen: "stark", lack: "mittel", ziel: "leasing" } as const;
  const karten = paketKarten(mit(golf), KATALOG);
  assert.deepEqual(karten.map((k) => k.preisText), ["Richtwert 359 €", "Richtwert 479 €", "Richtwert 709 €", "Richtwert 1.199 €"]);
  assert.deepEqual(karten.map((k) => k.aufstellung.posten.slice(1).map((z) => `${z.label} ${z.betrag}`)), [
    ["Innenraum: Mittel, Sitze: Einzelne Flecken 60 €", "Außen: Stark Richtwert 80 €", "Geruch: Mittel 50 €"],
    ["Außen: Stark Richtwert 50 €", "Geruch: Mittel 50 €"],
    ["Innenraum: Mittel, Sitze: Einzelne Flecken 60 €", "Geruch: Mittel 50 €"],
    [],
  ]);
  for (const k of karten) for (const z of k.aufstellung.posten) assert.ok(z.grund, `${k.key}/${z.key}`);
  const s = zusammenfassung(mit(golf));
  assert.deepEqual([s.paket, s.richtwert, s.posten], ["signature", true, karten[1].aufstellung.posten]);
  assert.deepEqual(s.dabei.map((z) => `${z.label} ${z.betrag}`), ["Innenraum: Mittel, Sitze: Einzelne Flecken inklusive", "Lack: Waschspuren inklusive", "Tierhaare: Leicht ohne Aufpreis", "Dachhimmel: Leicht ohne Aufpreis"]);
  assert.match(karten[1].aufstellung.posten[1].grund!, /Signature enthält die Arbeit bis zur mittleren Stufe/);
  assert.match(karten[0].aufstellung.posten[3].grund!, /Nicht im Preis von Classic, aber in Ceramic High End enthalten/);
});

test("Sitzbezug: Wer Stoff wählt, liest nichts über Leder. Gemischt und Weiß nicht gibt es auch", () => {
  const zeile = ZUSTAND_ZEILEN.find((z) => z.key === "sitze")!;
  const texte = (material: Auswahl["material"]) => JSON.stringify(zeileFuer(zeile, { material }).optionen);
  for (const material of ["stoff", "alcantara"] as const) assert.doesNotMatch(texte(material), /leder/i, material);
  for (const material of ["gemischt", "weiss_nicht", "leder"] as const) assert.match(texte(material), /leder/i, material);
  assert.ok(zusatzKarten(mit({ material: "gemischt" }), KATALOG).some((k) => k.key === "lederpflege"));
  assert.ok(!zusatzKarten(mit({ material: "weiss_nicht" }), KATALOG).some((k) => /leder|alcantara/.test(k.key)));
});

test("Zusätze aus dem Zustand: mit Grund, abwählbar, nur zwingende bleiben", () => {
  const a = mit({ tierhaare: "mittel", geruch: "deutlich", dachhimmel: "flecken" });
  const karten = zusatzKarten(a, KATALOG).filter((k) => k.weil);
  assert.deepEqual(karten.map((k) => [k.key, k.an, k.preisText]), [["tierhaare", true, "60 €"], ["geruch", true, "50 €"], ["dachhimmel", true, "80 €"]]);
  assert.ok(karten.every((k) => /^Wegen deiner Angabe/.test(k.weil!) && !k.zwingend));
  const ohne = schalte(a, "geruch", false);
  assert.ok(!zusammenfassung(ohne).extras.includes("geruch"));
  assert.equal(zusammenfassung(a).preisEur! - zusammenfassung(ohne).preisEur!, 50);
  assert.ok(beantworte(ohne, "geruch", "stark").extras.geruch === undefined, "neue Angabe hebt die alte Entscheidung auf");
  const extrem = schalte(mit({ tierhaare: "stark" }), "tierhaare", false);
  assert.ok(zusammenfassung(extrem).extras.includes("tierhaare"), "extreme Tierhaare gehören dazu");
  assert.ok(zusatzKarten(extrem, KATALOG).find((k) => k.key === "tierhaare")?.zwingend);
  // Leder, Alcantara und Verdeck nur, wenn das Auto sie hat.
  const keys = (changes: Partial<Auswahl>) => zusatzKarten(mit(changes), KATALOG).map((k) => k.key);
  assert.ok(!keys({}).some((k) => /leder|alcantara|cabrio/.test(k)));
  assert.ok(keys({ material: "leder" }).includes("lederpflege") && keys({ material: "alcantara" }).includes("alcantara") && keys({ aufbau: "cabrio" }).includes("cabrio_reinigung"));
  // Erkanntes Cabrio: Verdeck-Zusätze, die Preisklasse bleibt die Größe.
  assert.ok(keys({ marke: "Mazda", modell: "MX-5" }).includes("cabrio_reinigung") && !keys({ marke: "VW", modell: "Golf" }).includes("cabrio_reinigung"));
  // Unbekanntes Auto: Die Auswahl hat nur drei Fahrzeugarten, das Verdeck erkennen wir am Modell.
  assert.ok(keys({ aufbau: "suv", modell: "Modell Cabrio" }).includes("cabrio_reinigung") && !keys({ aufbau: "suv" }).includes("cabrio_reinigung"));
});

test("Innenraum und Sitze sind ein Arbeitsgang: Es zählt die höhere Stufe, nie beide", () => {
  const preis = (changes: Partial<Auswahl>) => zusammenfassung(mit({ paket: "classic", ...changes })).preisEur;
  assert.equal(preis({ innen: "mittel", sitze: "mittel" }), preis({ innen: "mittel" }));
  assert.equal(preis({ sitze: "mittel" }), preis({ innen: "mittel" }));
  assert.equal(preis({ innen: "mittel", sitze: "stark" }), preis({ innen: "stark" }));
});

test("Eine Empfehlung mit Grund, Leasingrückgabe immer Signature ohne Null-Garantie", () => {
  const rat = (changes: Partial<Auswahl>) => empfehlung(mit(changes), KATALOG);
  assert.deepEqual((["alltag", "lackglanz", "schutz", "wie_neu", "verkauf", "leasing"] as const).map((ziel) => rat({ ziel }).paket), ["classic", "signature", "ceramic", "high_end", "classic", "signature"]);
  assert.equal(rat({ ziel: "verkauf", lack: "mittel" }).paket, "signature");
  assert.equal(rat({ ziel: "verkauf", sitze: "stark" }).paket, "signature");
  const leasing = rat({ ziel: "leasing" });
  assert.equal(leasing.titel, "Empfehlung für deine Leasingrückgabe");
  assert.match(leasing.grund, /kann eine Nachzahlung verringern.*kann.*Nachzahlung anfallen/);
  assert.equal(zusammenfassung(mit({ ziel: "leasing" })).preisText, "379 €");
  for (const { id: ziel } of ANGEBOT.ziele) {
    const karten = paketKarten(mit({ ziel }), KATALOG);
    assert.equal(karten.filter((k) => k.empfohlen && k.grund).length, 1, ziel);
  }
  assert.ok(!JSON.stringify([ANGEBOT, m]).match(/leasing-paket|349/i));
});

test("Viele Zusätze: Hinweis auf das größere Paket statt still zu stapeln", () => {
  assert.equal(upgrade(mit(), KATALOG), null);
  const a = mit({ paket: "ceramic", ...STARK, material: "leder", extras: { lederpflege: true } });
  const tipp = upgrade(a, KATALOG);
  assert.equal(tipp?.paket, "high_end");
  assert.match(tipp!.text, /1\.199 €/);
});

test("Express nur bei normalem Zustand, fester Preis je Größe, Anfrage per WhatsApp (Lars, 24.12.2026, 02:11 Uhr)", () => {
  const karten = (changes: Partial<Auswahl>) => expressKarten(mit(changes), KATALOG);
  assert.deepEqual(karten({}).map((k) => k.preisText), ["39 €", "49 €", "79 €"]);
  assert.deepEqual(karten({ aufbau: "suv" }).map((k) => k.preisText), ["49 €", "59 €", "99 €"]);
  assert.deepEqual(karten({ aufbau: "van" }).map((k) => k.preisText), ["59 €", "69 €", "119 €"]);
  assert.ok(karten({}).every((k) => k.whatsapp.startsWith("https://api.whatsapp.com/send?phone=4915233540284&text=")));
  for (const changes of [{ innen: "mittel" }, { aussen: "stark" }, { sitze: "mittel" }, { tierhaare: "leicht" }, { geruch: "deutlich" }, { dachhimmel: "leicht" }, { lack: "stark" }, { luxus: true }, { baujahr: "1980" }] as Partial<Auswahl>[])
    assert.deepEqual(karten(changes), [], JSON.stringify(changes));
});

test("Leasingrückgabe: Express kommt nicht vor", () => {
  assert.equal(zeigtExpress(mit(), KATALOG), true);
  assert.equal(zeigtExpress(mit({ ziel: "leasing" }), KATALOG), false);
  assert.deepEqual(expressKarten(mit({ ziel: "leasing" }), KATALOG), []);
});

test("Hol- und Bringservice: Ort ist Pflicht, anderer Ort mit Postleitzahl und „zzgl.“", () => {
  const a = (changes: Partial<Auswahl>) => mit({ paket: "signature", ...changes });
  assert.equal(STARTAUSWAHL.abholung, "");
  assert.equal(uebergabeFehler(a({}), KATALOG), null);
  assert.equal(uebergabeFehler(a({ abholung: "offen" }), KATALOG)?.feld, "abholung");
  for (const ort of ["", "Rottweil", "78628", "786280 Rottweil", "7862 Rottweil"]) assert.equal(uebergabeFehler(a({ abholung: "andere", ort }), KATALOG)?.feld, "ort", ort);
  for (const ort of ["78628 Rottweil", "Rottweil 78628"]) assert.equal(uebergabeFehler(a({ abholung: "andere", ort }), KATALOG), null, ort);
  const s = zusammenfassung(a({ abholung: "andere", ort: "78628 Rottweil" }));
  assert.deepEqual([s.preisText, s.zuzueglich, s.uebergabe.label, s.uebergabe.betrag], ["379 €", "zzgl. Hol- und Bringservice nach 78628 Rottweil", "Hol- und Bringservice, 78628 Rottweil", "Preis nach Entfernung"]);
  assert.deepEqual([zusammenfassung(a({ abholung: "freudenstadt" })).zuzueglich, zusammenfassung(a({ abholung: "freudenstadt" })).uebergabe.betrag], [null, "kostenlos"]);
  assert.throws(() => pruefeAnfrage(roh({ paket: "signature", abholung: "offen" }), KATALOG, new Date("2026-12-21T12:00:00.000Z")), /wo wir dein Auto abholen/);
});

test("Hol- und Bringservice erst ab Signature, neun kostenlose Orte", () => {
  assert.equal(ABHOL_ORTE.length, 9);
  assert.ok(ABHOL_ORTE.some((o) => o.name === "Horb am Neckar") && ABHOL_ORTE.some((o) => o.name === "Alpirsbach"));
  assert.deepEqual((["classic", "signature", "ceramic", "high_end"] as const).map((paket) => mitAbholung(mit({ paket }), KATALOG)), [false, true, true, true]);
  assert.equal(abholungVon(mit({ paket: "classic", abholung: "freudenstadt" }), KATALOG), "");
  assert.equal(abholungVon(mit({ paket: "signature", abholung: "freudenstadt" }), KATALOG), "freudenstadt");
});

test("Garantie nur bei Ceramic High End, Standzeiten nur wie freigegeben", () => {
  const karten = paketKarten(mit(), KATALOG);
  assert.deepEqual(karten.map((k) => Boolean(k.garantie)), [false, false, false, true]);
  assert.match(karten[3].garantie!, /^3 Jahre Garantie auf die Schutzleistung.*jährlicher Kontrolle.*Unfall, Steinschlag und falsche Pflege/);
  const standzeiten = karten.map((k) => k.punkte.find((p) => p.startsWith("Standzeit")) ?? null);
  assert.deepEqual(standzeiten, [null, null, "Standzeit bis zu 1 Jahr", "Standzeit 3 bis 4 Jahre"]);
});

test("Lack „Unsicher“ und „Stark“: Richtwert, wo der Lack zählt, mit ehrlichem Hinweis", () => {
  const s = zusammenfassung(mit({ paket: "signature", lack: "unsicher" }));
  assert.equal(s.preisText, "Richtwert 379 €");
  assert.ok(s.hinweise.some((h) => /Prüfung/.test(h)));
  assert.equal(zusammenfassung(mit({ paket: "classic", lack: "unsicher" })).preisText, "169 €");
  assert.ok(zusammenfassung(mit({ paket: "signature", lack: "stark" })).hinweise.some((h) => /nicht wegpolieren/.test(h)));
  assert.ok(zusammenfassung(mit({ paket: "classic", lack: "mittel" })).hinweise.some((h) => /keine Politur/.test(h)));
});

test("Nirgends im Konfigurator stehen Arbeitszeiten", () => {
  const texte = JSON.stringify([ZUSTAND_ZEILEN, ANGEBOT, paketKarten(mit(), KATALOG), zusammenfassung(mit())]);
  assert.doesNotMatch(texte, /\b(?:Std|Stunden?|Minuten?|Arbeitszeit|Bearbeitungszeit|Dauer|Zeit)\b/i);
  for (const datei of ["src/components/konfigurator-flow.tsx", "src/routes/konfigurator.tsx"])
    assert.doesNotMatch(readFileSync(datei, "utf8").replace(/^\s*\/\/.*$/gm, ""), /zeitText|durations|\bStd\b|Stunden|Voraussichtliche Zeit/, datei);
});

test("Mehrdeutiges Modell: Ausführung ist Pflicht, Klasse und Preis folgen daraus", () => {
  const astra = { marke: "Opel", modell: "Astra", baujahr: "2023" };
  assert.equal(autoFehler(mit(astra), ANGEBOT, heuteFest)?.feld, "ausfuehrung");
  assert.equal(autoFehler({ ...mit(astra), baujahr: "" }, ANGEBOT, heuteFest)?.feld, "baujahr", "erst Marke, Modell und Baujahr");
  const preis = (changes: Partial<Auswahl>) => { const a = mit({ paket: "classic", ...changes }); assert.equal(autoFehler(a, ANGEBOT, heuteFest), null, autoModell(a, ANGEBOT)); return [autoModell(a, ANGEBOT), autoGroesse(a, ANGEBOT, heuteFest), fasse(a, KATALOG).preisEur]; };
  // Prüfautos von Lars (25.12.2026, 23:19 Uhr), Classic bei normalem Zustand.
  assert.deepEqual(preis({ ...astra, ausfuehrung: "Astra" }), ["Astra", "Kompakt", 169]);
  assert.deepEqual(preis({ ...astra, ausfuehrung: "Astra Sports Tourer" }), ["Astra Sports Tourer", "SUV-Limousine", 209]);
  assert.deepEqual(preis({ marke: "VW", modell: "Golf", baujahr: "2021", ausfuehrung: "Golf Variant" }), ["Golf Variant", "SUV-Limousine", 209]);
  assert.deepEqual(preis({ marke: "VW", modell: "Golf Variant", baujahr: "2021" }), ["Golf Variant", "SUV-Limousine", 209]);
  assert.deepEqual(preis({ marke: "VW", modell: "Passat", baujahr: "2019", ausfuehrung: "Passat Variant" }), ["Passat Variant", "SUV-Limousine", 209]);
  assert.deepEqual(preis({ marke: "BMW", modell: "320d", baujahr: "2018", ausfuehrung: "3er Touring" }), ["320d (3er Touring)", "SUV-Limousine", 209]);
  assert.deepEqual(preis({ marke: "VW", modell: "Golf GTI", baujahr: "2022" }), ["Golf GTI", "Kompakt", 169]);
  assert.deepEqual(preis({ marke: "VW", modell: "Touran", baujahr: "2020" }), ["Touran", "Van-Transporter", 259]);
  assert.deepEqual(preis({ marke: "VW", modell: "Caddy", baujahr: "2021" }), ["Caddy", "Van-Transporter", 259]);
  assert.deepEqual(preis({ marke: "Mazda", modell: "MX-5", baujahr: "2021" }), ["MX-5", "Kompakt", 169]);
  assert.equal(begutachtung(mit({ marke: "Porsche", modell: "911", baujahr: "2022" }), ANGEBOT, heuteFest), "luxus");
  // Eine Antwort, die nicht zum Auto gehört, zählt nicht.
  assert.equal(autoFehler(mit({ ...astra, ausfuehrung: "Golf Variant" }), ANGEBOT, heuteFest)?.feld, "ausfuehrung");
  // Die Ausführung bestimmt auch, ob Zusätze fürs Verdeck erscheinen.
  const zusaetze = (ausfuehrung: string) => zusatzKarten(mit({ marke: "VW", modell: "Golf", baujahr: "2014", ausfuehrung }), KATALOG).map((k) => k.key);
  assert.ok(zusaetze("Golf Cabrio").includes("cabrio_reinigung") && !zusaetze("Golf").includes("cabrio_reinigung"));
});

test("Panel: Namen, Preise, Reihenfolge, Empfehlung und Express wirken ohne Codeänderung", () => {
  const angebot = structuredClone(ANGEBOT) as Angebot;
  angebot.pakete = [angebot.pakete[1], { ...angebot.pakete[0], titel: "Basis neu" }];
  angebot.empfehlungen = [{ id: "immer", paket: "signature", wenn: {}, titel: "Tipp", text: "Weil es passt." }];
  angebot.express = [{ ...angebot.express[0], preise: { kompakt: 45, suv: 55, transporter: 65 } }];
  angebot.holBring = { pakete: ["classic"], text: "Nur Basis." };
  angebot.partner = [{ id: "dellen", label: "Dellen", text: "", preisEur: 90 }];
  const preiseNeu = modell((x) => (x.packages.classic.basePriceEur = 189));
  const kat = { preise: preiseNeu, angebot };
  assert.deepEqual(paketKarten(mit(), kat).map((k) => [k.titel, k.preisText, k.empfohlen]), [["Signature", "379 €", true], ["Basis neu", "189 €", false]]);
  assert.deepEqual(expressKarten(mit(), kat).map((k) => k.preisText), ["45 €"]);
  assert.equal(mitAbholung(mit({ paket: "classic" }), kat), true);
  assert.equal(fasse(mit({ partner: ["dellen"] }), kat).anfrage[0].betrag, "ab 90 €, auf Anfrage");
  assert.deepEqual(fehltImAngebot(angebot, preiseNeu), []);
  assert.deepEqual(fehltImAngebot({ ...angebot, pakete: [] }, preiseNeu), ["paket"]);
  assert.deepEqual(fehltImAngebot({ ...angebot, extras: [{ id: "gold", titel: "Gold", text: "" }] }, preiseNeu), ["extra:gold"]);
});

const kontaktGut = { name: "Synthetische Anfrage", email: "test@example.invalid", telefon: "", nachricht: "", wunschtag: "2027-01-20", datenschutz: true };
const roh = (auswahl: Partial<Auswahl>, kontakt: Record<string, unknown> = {}) => ({ kennung: "3f1c2b4a-5d6e-4f70-8a91-b2c3d4e5f607", website: "", auswahl: mit(auswahl), kontakt: { ...kontaktGut, ...kontakt } });

test("Anfrage-Prüfung: Server rechnet selbst, Wochenende und Fremdwerte werden abgelehnt", () => {
  const heute = new Date("2026-12-21T12:00:00.000Z");
  const gut = roh({ paket: "signature", innen: "mittel", tierhaare: "mittel", abholung: "freudenstadt" });
  const ok = pruefeAnfrage(gut, KATALOG, heute);
  assert.equal(ok.preisEur, zusammenfassung(gut.auswahl).preisEur);
  assert.equal("test" in ok.inquiry, false, "echte Anfrage, keine Testanfrage");
  assert.deepEqual([ok.inquiry.total_cents, ok.inquiry.pickup_requested, ok.inquiry.city_slug, ok.inquiry.package_id, ok.inquiry.extra_ids], [ok.preisEur! * 100, true, "freudenstadt", "signature", ["tierhaare"]]);
  assert.match(ok.inquiry.note, /^Anfrage aus dem Preis-Konfigurator\nFahrzeug: Testmarke Modell, Baujahr 2020, Kompakt\nZustand: Innenraum Mittel, Sitzbezug Stoff/);
  assert.match(ok.inquiry.note, /\nPaket: Signature \(empfohlen war Classic\)\n/);
  assert.match(ok.inquiry.note, /\nHol- und Bringservice: Freudenstadt \(kostenlos\)$/);
  // Der Browser bestimmt weder Preisklasse noch Größe, sobald wir das Auto kennen.
  assert.equal(pruefeAnfrage({ ...gut, auswahl: { ...gut.auswahl, marke: "VW", modell: "Golf", aufbau: "van", fahrzeug: "van_transporter" } }, KATALOG, heute).inquiry.class_id, "kompakt");
  assert.equal(pruefeAnfrage({ ...gut, auswahl: { ...gut.auswahl, marke: "VW", modell: "Sharan", aufbau: "kompakt" } }, KATALOG, heute).inquiry.class_id, "van_transporter");
  assert.equal(pruefeAnfrage({ ...gut, auswahl: { ...gut.auswahl, marke: "VW", modell: "Touran", aufbau: "kompakt" } }, KATALOG, heute).inquiry.class_id, "van_transporter");
  assert.equal(pruefeAnfrage({ ...gut, auswahl: { ...gut.auswahl, aufbau: "van" } }, KATALOG, heute).inquiry.class_id, "van_transporter");
  // Ausführung: steht in der Anfrage und bestimmt die Klasse. Eine alte Seite ohne das Feld geht nicht verloren, Lars sieht die offene Frage.
  const astra = { ...gut.auswahl, marke: "Opel", modell: "Astra", baujahr: "2023" };
  const kombi = pruefeAnfrage({ ...gut, auswahl: { ...astra, ausfuehrung: "Astra Sports Tourer" } }, KATALOG, heute);
  assert.deepEqual([kombi.inquiry.vehicle_model, kombi.inquiry.class_id, kombi.angaben.auswahl.ausfuehrung], ["Astra Sports Tourer", "mittelklasse", "Astra Sports Tourer"]);
  assert.match(kombi.inquiry.note, /\nFahrzeug: Opel Astra Sports Tourer, Baujahr 2023, SUV-Limousine\nAusführung: Astra Sports Tourer \(Kombi\)\n/);
  const { ausfuehrung: _ohne, ...alt } = astra;
  const alteSeite = pruefeAnfrage({ ...gut, auswahl: alt }, KATALOG, heute);
  assert.equal(alteSeite.inquiry.class_id, "kompakt");
  assert.match(alteSeite.inquiry.note, /\nAusführung: nicht angegeben \(Astra oder Astra Sports Tourer\), bitte nachfragen\n/);
  assert.equal(pruefeAnfrage({ ...gut, auswahl: { ...astra, ausfuehrung: "Fantasie" } }, KATALOG, heute).angaben.auswahl.ausfuehrung, "");
  assert.throws(() => pruefeAnfrage({ ...gut, auswahl: { ...astra, ausfuehrung: 5 as unknown as string } }, KATALOG, heute));
  for (const [aufbau, klasse] of [["kleinwagen", "kompakt"], ["limousine", "mittelklasse"], ["cabrio", "mittelklasse"]] as const)
    assert.equal(pruefeAnfrage({ ...gut, auswahl: { ...gut.auswahl, aufbau } }, KATALOG, heute).inquiry.class_id, klasse, aufbau);
  const classic = pruefeAnfrage(roh({ paket: "classic", abholung: "freudenstadt" }), KATALOG, heute).inquiry;
  assert.deepEqual([classic.city_slug, classic.pickup_requested], ["", false], "Classic ohne Hol- und Bringservice");
  assert.match(classic.note, /Selbst bringen: Horb am Neckar/);
  const a = gut.auswahl, k = gut.kontakt;
  for (const b of [
    { ...gut, kontakt: { ...k, wunschtag: "2027-01-23" } }, { ...gut, kontakt: { ...k, wunschtag: "2026-12-18" } },
    { ...gut, kontakt: { ...k, email: "kein-at" } }, { ...gut, kontakt: { ...k, email: `${"a".repeat(150)}@example.invalid` } },
    { ...gut, kontakt: { ...k, datenschutz: false } }, { ...gut, kontakt: { ...k, telefon: "abc" } }, { ...gut, kontakt: { ...k, telefon: "0745" } }, { ...gut, kontakt: { ...k, name: " x " } },
    { ...gut, preisEur: 1 }, { ...gut, kennung: "123" }, { ...gut, website: "https://spam.example" },
    ...[
      { extras: { gold: true } }, { extras: { glas: "tuer" } }, { extras: [] }, { aufbau: "lkw" }, { aufbau: "oldtimer" }, { ort: 5 }, { abholung: "berlin" }, { annahme: "berlin" }, { material: "samt" }, { material: "" }, { sitze: "egal" },
      { ziel: "egal" }, { ziel: null }, { paket: "leasing" }, { paket: "gold" }, { marke: "" }, { baujahr: "19" }, { luxus: "ja" }, { partner: ["motor"] }, { partner: ["dellen", "dellen"] }, { partner: null }, { unbekannt: 1 },
    ].map((x) => ({ ...gut, auswahl: { ...a, ...x } })),
  ]) assert.throws(() => pruefeAnfrage(b, KATALOG, heute), JSON.stringify(b).slice(0, 160));
  assert.deepEqual(ANNAHME_ORTE.map((o) => o.key), ["horb", "lossburg"]);
  // Rückruf statt Festpreis: ohne Telefonnummer geht es nicht.
  assert.throws(() => pruefeAnfrage(roh({ luxus: true }), KATALOG, heute), /zurückrufen/);
  const luxus = pruefeAnfrage(roh({ luxus: true }, { telefon: "07451 000000" }), KATALOG, heute);
  assert.match(luxus.inquiry.note, /, Luxusauto oder Luxus-Sportwagen\n[\s\S]*Preis nach Begutachtung[\s\S]*Bitte zurückrufen/);
  assert.deepEqual([luxus.preisEur, luxus.inquiry.total_cents], [null, 0]);
});

test("Anfrage-Text: alle Wünsche lesbar, Abgewähltes genannt, nie länger als das Panel erlaubt", () => {
  const heute = new Date("2026-12-21T12:00:00.000Z");
  const voll = roh({
    ...STARK, sitze: "stark", aufbau: "cabrio", material: "leder", paket: "signature", ziel: "leasing", marke: "M".repeat(60), modell: "O".repeat(60), abholung: "andere", ort: "78628 Rottweil",
    partner: ANGEBOT.partner.map((p) => p.id),
    extras: { ...Object.fromEntries(ANGEBOT.extras.filter((x) => !["glas", "tierhaare", "geruch", "dachhimmel"].includes(x.id)).map((x) => [x.id, true])), glas: "alle", geruch: false },
  }, { name: "N".repeat(120), telefon: "+49 7451 000000", nachricht: `  ${"x".repeat(1496)}  `, wunschtag: "" });
  const i = pruefeAnfrage(voll, KATALOG, heute).inquiry;
  assert.ok(i.note.length <= 2600, `${i.note.length} Zeichen`);
  assert.match(i.note, /Tierhaare Stark, Geruch Stark, Dachhimmel Stark/);
  assert.match(i.note, /Preis laut Konfigurator: Richtwert \d[\d.]* €\n/);
  assert.match(i.note, /Vom Kunden abgewählt: /);
  assert.match(i.note, /Partnerleistungen auf Anfrage: /);
  assert.match(i.note, /Hol- und Bringservice: 78628 Rottweil, Preis nach Entfernung/);
  assert.match(i.note, /\nNachricht: x{1496}$/);
  assert.deepEqual([i.vehicle_make.length, i.vehicle_model.length, i.city_slug, i.pickup_requested, i.package_id], [60, 60, "", true, "signature"]);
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
function modell(change: (model: any) => void) {
  const model = structuredClone(PRICE_MODEL_V10) as any;
  change(model);
  return model as typeof PRICE_MODEL_V10;
}

test("Fester Bedarf der Seite: Jedes fehlende Paket, jede Klasse und jede Stufe der Zustandsfragen fällt auf", () => {
  assert.deepEqual(fehltImKonfigurator(m), []);
  const gefunden: string[] = [];
  for (const key of Object.keys(m.packages)) gefunden.push(...fehltImKonfigurator(modell((x) => delete x.packages[key])));
  for (const key of Object.keys(m.vehicleClasses)) gefunden.push(...fehltImKonfigurator(modell((x) => delete x.vehicleClasses[key])));
  for (const [key, extra] of Object.entries(m.extras))
    for (const stufe of Object.keys((extra as { stages?: object }).stages ?? {}))
      gefunden.push(...fehltImKonfigurator(modell((x) => delete x.extras[key].stages[stufe])));
  // Genau das, was V10 an Paketen, Klassen und Stufen hat. „kleinwagen“ braucht die Seite nicht mehr, Kleinwagen rechnen als Kompakt. Das Panel prüft beim Speichern und Veröffentlichen dieselbe Liste.
  assert.deepEqual(gefunden, [
    "paket:classic", "paket:signature", "paket:ceramic", "paket:high_end",
    "klasse:kompakt", "klasse:mittelklasse", "klasse:van_transporter", "klasse:luxus", "klasse:oldtimer",
    "extra:tierhaare:leicht", "extra:tierhaare:mittel", "extra:tierhaare:stark",
    "extra:geruch:leicht", "extra:geruch:deutlich", "extra:geruch:stark",
    "extra:dachhimmel:leicht", "extra:dachhimmel:flecken", "extra:dachhimmel:stark",
    "extra:glas:front", "extra:glas:alle",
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
    kennung: "00000000-0000-4000-8000-000000000007", website: "", auswahl: mit({ paket: "signature", ...auswahl }),
    kontakt: { name: "Synthetische Anfrage", email: "test@example.invalid", telefon: "", nachricht: "", wunschtag, datenschutz: true },
  });
  const montagVorher = "2026-12-28";
  assert.equal(istWunschtagErlaubt(montagVorher, heute), true, "in Horb ein normaler Werktag");
  assert.throws(() => pruefeAnfrage(anfrage({ annahme: "lossburg" }, montagVorher), KATALOG, heute), /Loßburg öffnet am 1\. Januar 2027/);
  for (const [auswahl, tag] of [
    [{ annahme: "lossburg" }, "2027-01-04"], // erster Werktag nach der Eröffnung
    [{ annahme: "lossburg" }, ""], // ohne Wunschtag: Termin wird vereinbart
    [{ annahme: "horb" }, montagVorher],
    [{ annahme: "lossburg", abholung: ABHOL_ORTE[0].slug }, montagVorher], // Abholung: Der Annahmeort zählt nicht
  ] as [Partial<Auswahl>, string][]) assert.equal(pruefeAnfrage(anfrage(auswahl, tag), KATALOG, heute).inquiry.preferred_date, tag);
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
  assert.equal(bilder.length, 18);
  for (const src of [...bilder, ...AUFBAUTEN.map((x) => `/media/konfigurator/auto-${x.key}.svg`)]) assert.ok(existsSync(`public${src}`), src);
});

test("Preisrechner: unveränderter Panel-Text behält die Darstellung, nur eine echte Änderung ersetzt ihn", () => {
  // Wortlaut wie im Panel hinterlegt (white-gloss-panel, src/konfigurator-fragen.mjs).
  const text = "Dein Auto. An Marke und Modell erkennen wir die Größe. Daraus ergibt sich der Grundpreis.\nDer Zustand. Beantworte die Fragen ehrlich, dann passt auch der Preis.\nDein Paket. Wir empfehlen dir eins und fügen hinzu, was dein Auto braucht. Weitere Sonderleistungen kannst du selbst wählen.\nOldtimer, Luxusautos und Luxus-Sportwagen sehen wir uns immer persönlich an. Dafür gibt es hier keinen Festpreis.\nDer Preis gilt, wenn deine Angaben stimmen. Weicht etwas ab, besprechen wir es vorher. Ohne deine Freigabe machen wir nichts.";
  const tipp = "Was nicht geht: Tiefe Kratzer, Steinschläge und Lackschäden lassen sich nicht wegpolieren. Wir messen die Lackdicke. Ist der Lack zu dünn, polieren wir nur schonend. Bei einem sehr schlechten Zustand holen wir das Beste heraus, aber es wird kein Neuwagen. Welche Spuren bleiben, besprechen wir vorher.";
  assert.deepEqual(eigenerPreisrechnerText({}), []);
  assert.deepEqual(eigenerPreisrechnerText({ "abschnitt:preisrechner:text": text, "abschnitt:preisrechner:tipp": tipp }), []);
  const neu = eigenerPreisrechnerText({ "abschnitt:preisrechner:text": "Neuer Text von Lars.", "abschnitt:preisrechner:tipp": tipp });
  assert.deepEqual(neu, ["Neuer Text von Lars.", tipp]);
});
