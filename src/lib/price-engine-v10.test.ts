import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { PRICE_MODEL_V10, quoteV10, roundToNine } from "./price-engine-v10.mjs";

// Byte-gleich mit dem Panel (white-gloss-panel/src/price-engine-v10.mjs, Etappe 1).
// Ändert sich die Engine, muss sie in beiden Repos gleich geändert und dieser Wert in beiden Tests nachgezogen werden.
const PANEL_ENGINE_SHA256 = "bff5971471d04d62060c2ccf7abbd7f7f0ea0d2232f6ac6d14b2e22be84e6516";
const PANEL_ANGEBOT_SHA256 = "d966b659ed7289a8d1b8124d40303705e7e1950583023955c478fd3065ee595b";
/** Fahrzeugliste und Erkennung, seit Vertrag v7. */
const PANEL_FAHRZEUGE_SHA256 = {
  "fahrzeugliste.mjs": "aff104f30b1e041e39f6d83588db0a271a8cf718e71cf7114251295047c98fc8",
  "fahrzeugerkennung.mjs": "8c2fc0624eeccc96a7b2a10df593844667469ff32a933c8a1c575a25cd72ae9c",
};

test("V10-Engine, Angebot und Fahrzeugliste sind byte-gleich mit dem Panel", async () => {
  const bytes = await readFile(new URL("./price-engine-v10.mjs", import.meta.url));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), PANEL_ENGINE_SHA256);
  // 18 Orte (Lars, 26.12.2026): Das Panel nennt im eingebauten Text noch „neun“. Nur diese eine Stelle darf abweichen,
  // bis das Panel nachzieht. Danach den neuen Hash eintragen und die Ersetzung entfernen.
  const webseite = await readFile(new URL("./konfigurator-angebot.mjs", import.meta.url), "utf8");
  assert.equal(webseite.split("in unseren 18 Orten kostenlos").length, 2);
  const angebot = webseite.replace("in unseren 18 Orten kostenlos", "in unseren neun Orten kostenlos");
  assert.equal(createHash("sha256").update(angebot).digest("hex"), PANEL_ANGEBOT_SHA256);
  for (const [datei, sha256] of Object.entries(PANEL_FAHRZEUGE_SHA256))
    assert.equal(createHash("sha256").update(await readFile(new URL(`./${datei}`, import.meta.url))).digest("hex"), sha256, datei);
});

/** Preis-Matrix von Lars (24.12.2026, 02:04 Uhr, Beträge für „stark“ und Endziffer 9 von 02:11 Uhr). `null` = Preis nach Begutachtung. */
const PAKETE = ["classic", "signature", "ceramic", "high_end"] as const;
const KLASSEN = ["kompakt", "mittelklasse", "van_transporter"] as const;
const LEICHT = { innen: "leicht", aussen: "leicht", lack: "leicht" };
const MITTEL = { innen: "mittel", aussen: "mittel", lack: "mittel" };
const STARK = { innen: "stark", aussen: "stark", lack: "stark", extras: { tierhaare: "stark", geruch: "stark", dachhimmel: "stark" } };
const MATRIX: [string, Record<string, unknown>, (number | null)[][]][] = [
  ["leicht", LEICHT, [[169, 379, 599, 1199], [209, 469, 749, 1499], [259, 589, 929, 1859]]],
  ["mittel", MITTEL, [[259, 379, 659, 1199], [299, 469, 809, 1499], [349, 589, 989, 1859]]],
  ["stark", STARK, [[579, 749, 999, 1199], [619, 839, 1149, 1499], [669, 959, null, null]]],
];
/** Der Lack zählt nur bei Paketen mit Politur. */
const quote = (paket: (typeof PAKETE)[number], input: Record<string, unknown>) =>
  quoteV10({ vehicleClass: "kompakt", ...LEICHT, ...input, package: paket, ...(PRICE_MODEL_V10.packages[paket].lackSurcharge ? {} : { lack: "leicht" }) } as never);

test("Preis-Matrix: vier Pakete, drei Größen, drei Zustände", () => {
  for (const [name, zustand, erwartet] of MATRIX)
    KLASSEN.forEach((vehicleClass, i) =>
      assert.deepEqual(PAKETE.map((p) => quote(p, { ...zustand, vehicleClass }).totalEur), erwartet[i], `${name}/${vehicleClass}`));
  assert.ok(!("leasing" in PRICE_MODEL_V10.packages), "Leasing läuft über Signature");
});

test("Alle 3.888 Zustände: Endziffer 9, Zeilen ergeben die Summe, größere Pakete kosten immer mehr", () => {
  const stufen = ["leicht", "mittel", "stark"];
  let geprueft = 0;
  for (const vehicleClass of KLASSEN)
    for (const innen of stufen) for (const aussen of stufen) for (const lack of stufen)
      for (const tierhaare of ["", ...stufen]) for (const geruch of ["", "deutlich", "stark"]) for (const dachhimmel of ["", "leicht", "flecken", "stark"]) {
        const extras = Object.fromEntries(Object.entries({ tierhaare, geruch, dachhimmel }).filter(([, x]) => x));
        let vorher = 0;
        for (const paket of PAKETE) {
          const q = quote(paket, { vehicleClass, innen, aussen, lack, extras });
          const fall = [paket, vehicleClass, innen, aussen, lack, tierhaare, geruch, dachhimmel].join("/");
          if (q.totalEur === null) continue;
          assert.ok(q.totalEur % 10 === 9 && q.totalEur > vorher, `${fall}: ${q.totalEur} nach ${vorher}`);
          assert.equal(q.customerLines.reduce((n, z) => n + z.eur, 0), q.totalEur, fall);
          assert.equal(q.customerLines[0].eur, quote(paket, { vehicleClass }).totalEur, `${fall}: erste Zeile ist der Paketpreis`);
          vorher = q.totalEur;
        }
        geprueft += 1;
      }
  assert.equal(geprueft, 3888);
});

test("Einzelne Zusätze und Bündel genau nach Matrix, Enthaltenes kostet nichts", () => {
  const mehr = (paket: (typeof PAKETE)[number], input: Record<string, unknown>) => quote(paket, input).totalEur! - quote(paket, {}).totalEur!;
  const reihe = (input: Record<string, unknown>) => PAKETE.map((p) => mehr(p, input));
  assert.deepEqual(reihe({ innen: "mittel" }), [60, 0, 60, 0]);
  assert.deepEqual(reihe({ innen: "stark" }), [140, 60, 140, 0]);
  assert.deepEqual(reihe({ aussen: "mittel" }), [30, 0, 0, 0]);
  assert.deepEqual(reihe({ aussen: "stark" }), [80, 50, 0, 0]);
  assert.deepEqual(reihe({ lack: "mittel" }), [0, 0, 0, 0]);
  assert.deepEqual(reihe({ lack: "stark" }), [0, 70, 70, 0]);
  for (const [extra, eur] of [
    [{ tierhaare: "leicht" }, 0], [{ tierhaare: "mittel" }, 60], [{ tierhaare: "stark" }, 100], [{ geruch: "deutlich" }, 50], [{ geruch: "stark" }, 100],
    [{ dachhimmel: "leicht" }, 0], [{ dachhimmel: "flecken" }, 80], [{ dachhimmel: "stark" }, 140], [{ tierhaare: "stark", geruch: "stark", dachhimmel: "stark" }, 190],
    [{ lederpflege: true }, 150], [{ alcantara: true }, 100], [{ felgen_ceramic: true }, 120], [{ motorraum: true }, 100], [{ glas: "front" }, 60], [{ glas: "alle" }, 130], [{ cabrio_reinigung: true }, 100],
  ] as [Record<string, unknown>, number][]) assert.deepEqual(reihe({ extras: extra }), [eur, eur, eur, 0], JSON.stringify(extra));
  assert.deepEqual(reihe({ extras: { kunststoffpflege: true } }), [40, 0, 40, 0]);
  assert.deepEqual(reihe({ extras: { cabrio_impraegnierung: true } }), [180, 180, 180, 180], "Imprägnierung kostet auch bei High End extra");
});

test("Ohne Festpreis: Luxus, Oldtimer, Transporter mit Keramik und starkem Zustand", () => {
  for (const vehicleClass of ["luxus", "oldtimer"]) for (const paket of PAKETE) assert.deepEqual([quote(paket, { vehicleClass }).status, quote(paket, { vehicleClass }).totalEur], ["inspection", null]);
  const transporter = quote("ceramic", { vehicleClass: "van_transporter", innen: "stark" });
  assert.deepEqual([transporter.status, transporter.totalEur], ["inspection", null]);
  const stark = quote("classic", { innen: "stark" });
  assert.equal(stark.guideValue, true);
  assert.match(stark.notes.join(" "), /Richtwert/);
  assert.equal(roundToNine(65375), 649);
});
