import assert from "node:assert/strict";
import { test } from "node:test";
import { BAUSTEINE, BEREICHE, VOREINSTELLUNGEN, ergaenze, rechne, type BausteinEingabe } from "./konfigurator-bausteine.mjs";
import { PRICE_MODEL_V10, quoteV10 } from "./price-engine-v10.mjs";

const m = PRICE_MODEL_V10;
const GUT: BausteinEingabe = {
  fahrzeug: "kompakt", innen: "leicht", sitze: "leicht", aussen: "leicht", felgen: "leicht", lack: "leicht",
  tierhaare: "", geruch: "", dachhimmel: "", bausteine: ["innenreinigung", "aussenwaesche"],
};
const r = (changes: Partial<BausteinEingabe>, model = m) => rechne({ ...GUT, ...changes }, model, BAUSTEINE);
const PAKETE = ["classic", "signature", "ceramic", "leasing"] as const;
const STUFEN = ["leicht", "mittel", "stark"] as const;

test("Jede Paket-Voreinstellung kostet genau so viel wie das Paket: alle Klassen, Zustände und Zustands-Extras", () => {
  let verglichen = 0;
  for (const paket of PAKETE)
    for (const fahrzeug of Object.keys(m.vehicleClasses))
      for (const innen of STUFEN) for (const aussen of STUFEN) for (const lack of STUFEN)
        for (const tierhaare of ["", "leicht", "stark"]) for (const geruch of ["", "deutlich", "stark"]) for (const dachhimmel of ["", "flecken", "stark"]) {
          const extras = Object.fromEntries(Object.entries({ tierhaare, geruch, dachhimmel }).filter(([, stufe]) => stufe));
          const soll = quoteV10({ package: paket, vehicleClass: fahrzeug, innen, aussen, lack: m.packages[paket].lackSurcharge ? lack : "leicht", extras }, m);
          const ist = r({ fahrzeug, innen, aussen, lack, tierhaare, geruch, dachhimmel, bausteine: [...VOREINSTELLUNGEN[paket], ...Object.keys(extras)] });
          assert.equal(ist.totalEur, soll.totalEur, `${paket}/${fahrzeug}/${innen}/${aussen}/${lack}/${tierhaare}/${geruch}/${dachhimmel}`);
          assert.equal(ist.status, soll.status);
          assert.equal(ist.paketKey, paket);
          verglichen += 1;
        }
  assert.equal(verglichen, 4 * 6 * 27 * 27);
});

test("Voreinstellung mit weiteren Extras: gleich dem Paketpreis, enthaltene Leistungen kosten nichts", () => {
  for (const paket of PAKETE)
    for (const fahrzeug of ["kleinwagen", "kompakt", "mittelklasse", "van_transporter"])
      for (const extras of [["alcantara"], ["lederpflege"], ["alcantara", "lederpflege"], ["polymer"], ["felgen_ceramic"], ["politur_dreistufig"]]) {
        const erlaubt = extras.every((key) => !m.extras[key].onlyFor || m.extras[key].onlyFor!.includes(paket));
        if (!erlaubt) continue;
        const soll = quoteV10({ package: paket, vehicleClass: fahrzeug, extras: Object.fromEntries(extras.map((key) => [key, true])) }, m);
        const bausteine = extras.reduce((liste, dazu) => ergaenze(liste, { dazu }), VOREINSTELLUNGEN[paket]);
        assert.equal(r({ fahrzeug, bausteine }).totalEur, soll.totalEur, `${paket}/${fahrzeug}/${extras}`);
      }
});

test("Anker: Classic 169, Signature 379, Ceramic 899, Leasing 349, Innen stark einzeln 229", () => {
  assert.deepEqual(PAKETE.map((p) => r({ bausteine: VOREINSTELLUNGEN[p] }).totalEur), [169, 379, 899, 349]);
  const innenStark = r({ innen: "stark", bausteine: ["innenreinigung"] });
  assert.equal(innenStark.totalEur, 229);
  assert.equal(innenStark.richtwert, true);
});

test("Ändert der Betreiber einen Paketpreis, stimmt die Summe der Bausteine weiter", () => {
  const neu = structuredClone(m);
  neu.packages.classic.basePriceEur = 189;
  neu.packages.signature.basePriceEur = 429;
  neu.packages.ceramic.basePriceEur = 949;
  neu.packages.leasing.basePriceEur = 379;
  assert.deepEqual(PAKETE.map((p) => r({ bausteine: VOREINSTELLUNGEN[p] }, neu).totalEur), [189, 429, 949, 379]);
});

test("Zeilen und Rundung ergeben zusammen immer genau die Summe", () => {
  const ids = BAUSTEINE.map((b) => b.id);
  for (const fahrzeug of ["kompakt", "mittelklasse", "van_transporter"])
    for (const innen of STUFEN)
      for (const x of ids)
        for (const y of ids) {
          const bausteine = ergaenze(ergaenze(GUT.bausteine, { dazu: x }), { dazu: y });
          const s = r({ fahrzeug, innen, tierhaare: "mittel", geruch: "stark", dachhimmel: "stark", lack: "mittel", bausteine });
          if (s.status !== "price") continue;
          const summe = s.grundpreis.eur! + s.bausteine.reduce((n, b) => n + b.eur, 0) + s.rundungEur;
          assert.equal(summe, s.totalEur, `${fahrzeug}/${innen}/${bausteine}`);
          assert.equal(s.grundpreis.zeilen.reduce((n, z) => n + z.eur, 0), s.grundpreis.eur);
          assert.equal(s.totalEur! % 10, 9);
          for (const zahl of [s.grundpreis.eur!, s.rundungEur, ...s.bausteine.map((b) => b.eur)]) assert.ok(Number.isInteger(zahl));
        }
});

test("Abhängigkeiten: nichts doppelt, Ausschlüsse lösen sich auf, zweimal anwenden ändert nichts", () => {
  const ids = BAUSTEINE.map((b) => b.id);
  for (const x of ids) {
    const einmal = ergaenze(GUT.bausteine, { dazu: x });
    assert.ok(einmal.includes(x), x);
    assert.deepEqual(ergaenze(einmal), einmal, x);
    assert.equal(new Set(einmal).size, einmal.length);
    const ohne = ergaenze(einmal, { ohne: x });
    assert.ok(!ohne.includes(x), x);
    assert.deepEqual(ergaenze(ohne), ohne, x);
  }
  const schutz = ["wachs", "polymer", "keramik"].reduce((liste, dazu) => ergaenze(liste, { dazu }), GUT.bausteine);
  assert.deepEqual(schutz.filter((id) => ["wachs", "polymer", "keramik"].includes(id)), ["keramik"]);
  const politur = ergaenze(ergaenze(GUT.bausteine, { dazu: "politur_einstufig" }), { dazu: "politur_mehrstufig" });
  assert.ok(politur.includes("politur_mehrstufig") && politur.includes("lackreinigung") && !politur.includes("politur_einstufig"));
});

test("Alcantara und Dachhimmel: beide wählbar, gleiche Fläche zählt nur einmal", () => {
  const beide = r({ dachhimmel: "flecken", bausteine: [...GUT.bausteine, "dachhimmel", "alcantara"] });
  assert.equal(beide.totalEur, 269, "169 + höherer Betrag 99, nicht 169 + 79 + 99");
});

test("Kein Festpreis: Luxus, Oldtimer und Transporter mit Keramik und starkem Zustand", () => {
  for (const [eingabe, status] of [
    [{ fahrzeug: "luxus" }, "inspection"],
    [{ fahrzeug: "oldtimer" }, "inspection"],
    [{ fahrzeug: "van_transporter", innen: "stark", bausteine: VOREINSTELLUNGEN.ceramic }, "inspection"],
    [{ fahrzeug: "van_transporter", lack: "stark", bausteine: VOREINSTELLUNGEN.ceramic }, "inspection"],
    [{ fahrzeug: "van_transporter", innen: "mittel", bausteine: VOREINSTELLUNGEN.ceramic }, "price"],
    [{ fahrzeug: "van_transporter", innen: "stark" }, "price"],
  ] as [Partial<BausteinEingabe>, string][]) assert.equal(r(eingabe).status, status, JSON.stringify(eingabe));
});

test("Reparaturen stehen nur unter Prüfung und nie in der Summe", () => {
  const s = r({ bausteine: ["lederreparatur", "textilreparatur"].reduce((liste, dazu) => ergaenze(liste, { dazu }), GUT.bausteine) });
  assert.equal(s.totalEur, 169);
  assert.deepEqual(s.pruefung.map((p) => [p.id, p.eur]), [["lederreparatur", 139], ["textilreparatur", 119]]);
});

test("Texte: kurzer Satz, Tipp, keine Zeiten, keine Garantie, keine Haltbarkeit", () => {
  assert.deepEqual(new Set(BAUSTEINE.map((b) => b.bereich)).size, BEREICHE.length);
  for (const b of BAUSTEINE) {
    assert.ok(b.text.length > 10 && b.text.length <= 140, `${b.id}: ${b.text.length}`);
    assert.ok(b.tipp.length > 10, b.id);
    assert.doesNotMatch(JSON.stringify([b.label, b.text, b.tipp, b.details]), /\b(?:Std|Stunden?|Minuten?|Tage?n?|Monate?n?|Jahre?n?|Arbeitszeit|Dauer|Zeit|Garantie)\b/i, b.id);
  }
});
