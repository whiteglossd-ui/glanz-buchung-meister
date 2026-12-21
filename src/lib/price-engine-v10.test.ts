import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { PRICE_MODEL_V10, quoteV10, roundToNine } from "./price-engine-v10.mjs";

// Byte-gleich mit dem Panel (white-gloss-panel/src/price-engine-v10.mjs, Etappe 1).
// Ändert sich die Engine, muss sie in beiden Repos gleich geändert und dieser Wert in beiden Tests nachgezogen werden.
const PANEL_ENGINE_SHA256 = "a8ee2757fabb3c88a799ac59ddf9806008b82a3292e12aae248fa24ddeb48253";

test("V10-Engine ist byte-gleich mit dem Panel", async () => {
  const bytes = await readFile(new URL("./price-engine-v10.mjs", import.meta.url));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), PANEL_ENGINE_SHA256);
});

test("V10-Grundpreise: Classic 169, Signature 379, Ceramic 899, Leasing ab 349", () => {
  const p = PRICE_MODEL_V10.packages;
  assert.deepEqual(
    [p.classic.basePriceEur, p.signature.basePriceEur, p.ceramic.basePriceEur, p.leasing.basePriceEur],
    [169, 379, 899, 349],
  );
  assert.equal(p.leasing.listedAsFrom, true);
  assert.equal(p.ceramic.listedAsFrom, false);
});

const quote = (input: Record<string, unknown>) =>
  quoteV10({ vehicleClass: "kompakt", innen: "leicht", aussen: "leicht", lack: "leicht", ...input } as never);

test("Kontrollbeispiele Lars (22.12.2026) exakt", () => {
  assert.equal(quote({ package: "classic" }).totalEur, 169);
  assert.equal(quote({ package: "classic", innen: "mittel" }).totalEur, 229);
  assert.equal(quote({ package: "classic", aussen: "mittel" }).totalEur, 199);
  assert.equal(
    quote({ package: "signature", vehicleClass: "mittelklasse", innen: "mittel", aussen: "mittel", lack: "mittel" }).totalEur,
    649,
  );
  assert.equal(quote({ package: "ceramic" }).totalEur, 899);
  const leasing = quote({ package: "leasing", innen: "mittel", aussen: "mittel" });
  assert.equal(leasing.totalEur, 439);
  assert.equal(leasing.fromPrice, true);
  const transporter = quote({ package: "ceramic", vehicleClass: "van_transporter", innen: "stark" });
  assert.equal(transporter.status, "inspection");
  assert.equal(transporter.totalEur, null);
  for (const vehicleClass of ["luxus", "oldtimer"]) {
    const luxury = quote({ package: "classic", vehicleClass });
    assert.equal(luxury.status, "inspection");
    assert.equal(luxury.totalEur, null);
  }
});

test("Stark ist Richtwert nach Prüfung, 9er-Rundung ohne Cent", () => {
  const strong = quote({ package: "classic", innen: "stark" });
  assert.equal(strong.guideValue, true);
  assert.match(strong.notes.join(" "), /Richtwert/);
  assert.equal(strong.totalEur, 309);
  assert.equal(roundToNine(65375), 649);
  assert.ok(Number.isInteger(strong.totalEur) && String(strong.totalEur).endsWith("9"));
});
