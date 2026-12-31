import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { PRICE_MODEL_V10 } from "./price-engine-v10.mjs";
import { createFassungReader, FASSUNG_PROTOCOL_V7, type FassungState } from "./fassung.server.ts";
import { modellPreise } from "./modell-preise.ts";
import { panelInhalteAus } from "./panel-inhalte.server.ts";
import { panelNotstand } from "./panel-stand.server.ts";

const secret = "test-geheimnis-test-geheimnis-1234";
const stand = panelNotstand() as Extract<FassungState, { source: "fassung" }>;
const signed = (live: unknown) => {
  const raw = JSON.stringify({ protocol: FASSUNG_PROTOCOL_V7, issuedAt: new Date().toISOString(), gate: { open: true }, live });
  return { raw, signature: createHmac("sha256", secret).update(raw).digest("hex") };
};

test("der Notstand ist gültig und liefert Preise und Angebot für alle Seiten", () => {
  assert.equal(stand?.source, "fassung");
  assert.ok(Object.keys(modellPreise(stand.priceModel)).length > 25);
  assert.equal(panelInhalteAus(stand).angebot?.pakete.length, 4);
});

test("ohne Schlüssel, bei Ausfall und bei falscher Signatur gilt der Notstand", async () => {
  for (const [key, fetchRaw] of [
    ["", async () => { throw new Error("nie"); }],
    [secret, async () => { throw new Error("Panel aus"); }],
    [secret, async () => ({ ...signed(null), signature: "0".repeat(64) })],
  ] as const) {
    const gemeldet: FassungState[] = [];
    const reader = createFassungReader({ secret: key, fetchRaw, notstand: stand, onChange: (state) => gemeldet.push(state) });
    await reader.start();
    assert.equal(reader.current(), stand);
    assert.deepEqual(gemeldet, [stand]);
  }
});

test("jede echte Freigabe aus dem Panel ersetzt den Notstand und wird gespeichert", async () => {
  const text = signed({ revision: 1, payloadHash: "a".repeat(64), publishedAt: new Date().toISOString(), priceModel: PRICE_MODEL_V10, karten: [], inhalte: {} });
  let gespeichert = 0;
  const reader = createFassungReader({ secret, fetchRaw: async () => text, notstand: stand, save: async () => void gespeichert++ });
  await reader.start();
  const jetzt = reader.current();
  assert.ok(jetzt.source === "fassung" && jetzt.revision === 1);
  assert.equal(gespeichert, 1);
});

test("ein beschädigter Notstand fällt auf die eingebauten Preise zurück", () => {
  assert.equal(panelNotstand({}), undefined);
  assert.equal(panelNotstand({ ...(stand as object), priceModel: { version: "V10" } }), undefined);
});
