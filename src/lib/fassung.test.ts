import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { PRICE_MODEL_V10 } from "./price-engine-v10.mjs";
import {
  FASSUNG_PROTOCOL,
  appendFassungSitemap,
  createFassungReader,
  fassungOfferFacts,
  fassungSitemapPaths,
  llmsPriceSection,
  offerSchema,
  verifyFassung,
} from "./fassung.server.ts";

// Etappe 3: Die Webseite liest die veröffentlichte Fassung aus der Panel-Zentrale.
// Reihenfolge: gültige Lesekopie → letzte gültige Lesekopie → eingebauter Stand (heute live 149/349/899 €).
const secret = "synthetic-hub-secret-with-at-least-32-characters";
const sign = (body: string, key = secret) => createHmac("sha256", key).update(body).digest("hex");
const live = {
  revision: 3,
  payloadHash: "a".repeat(64),
  publishedAt: "2026-12-22T08:00:00.000Z",
  priceModel: PRICE_MODEL_V10,
  karten: [],
};
const envelope = (changes: Record<string, unknown> = {}) =>
  JSON.stringify({ protocol: FASSUNG_PROTOCOL, issuedAt: "2026-12-22T09:00:00.000Z", gate: { open: true }, live, ...changes });
const closed = envelope({ gate: { open: false }, live: null });

test("signierte Fassung: gültig, Gate zu ergibt „live: keiner“", () => {
  assert.equal(verifyFassung(envelope(), sign(envelope()), secret).live?.revision, 3);
  assert.equal(verifyFassung(closed, sign(closed), secret).live, null);
});

test("signierte Fassung: alles Fremde wird abgelehnt", () => {
  const body = envelope();
  const bad: [string, string][] = [
    [body.replace('"revision":3', '"revision":4'), sign(body)],
    [body, sign(body, "anderer-schluessel-mit-mindestens-32-zeichen")],
    [body, "nicht-hex"],
    [envelope({ protocol: "white-gloss-catalog/v1" }), ""],
    [envelope({ gate: { open: false } }), ""],
    [envelope({ live: { ...live, priceModel: { ...PRICE_MODEL_V10, version: "V9" } } }), ""],
    [envelope({ live: { ...live, extra: true } }), ""],
    [envelope({ live: { ...live, revision: 0 } }), ""],
    ["{", ""],
  ];
  for (const [raw, signature] of bad)
    assert.throws(() => verifyFassung(raw, signature || sign(raw), secret), raw.slice(0, 80));
  assert.throws(() => verifyFassung(body, sign(body, "kurz"), "kurz"), /Schlüssel/);
});

test("Leser: Start eingebaut, dann Lesekopie, Panel-Ausfall behält letzte gültige, „live: keiner“ verwirft", async () => {
  let reply: () => Promise<{ raw: string; signature: string }> = async () => ({ raw: envelope(), signature: sign(envelope()) });
  let now = 0;
  const reader = createFassungReader({ secret, fetchRaw: () => reply(), now: () => now, ttlMs: 60_000 });
  assert.deepEqual(reader.current(), { source: "eingebaut" });
  await reader.refresh();
  assert.equal(reader.current().source, "fassung");
  // Panel aus: Webseite bleibt mit der letzten Fassung online.
  reply = async () => { throw new Error("panel down"); };
  await reader.refresh();
  assert.equal(reader.current().source, "fassung");
  reply = async () => ({ raw: envelope(), signature: "0".repeat(64) });
  await reader.refresh();
  assert.equal(reader.current().source, "fassung", "ungültige Signatur ersetzt nichts");
  // Gate-Revert: signiertes „live: keiner“ verwirft die Lesekopie (Plan 2E §5.2 Zurück).
  reply = async () => ({ raw: closed, signature: sign(closed) });
  await reader.refresh();
  assert.deepEqual(reader.current(), { source: "eingebaut" });
  // Veraltet: maybeRefresh fragt erst nach Ablauf der Frist erneut.
  let calls = 0;
  reply = async () => { calls += 1; return { raw: envelope(), signature: sign(envelope()) }; };
  now = 30_000;
  await reader.maybeRefresh();
  assert.equal(calls, 0, "innerhalb der Frist keine Anfrage");
  now = 120_000;
  await reader.maybeRefresh();
  assert.equal(calls, 1);
  now = 150_000;
  await reader.maybeRefresh();
  assert.equal(calls, 1);
  assert.equal(reader.current().source, "fassung");
});

test("Leser ohne Schlüssel fragt nie und bleibt eingebaut", async () => {
  let asked = false;
  const reader = createFassungReader({ secret: "", fetchRaw: async () => { asked = true; return { raw: closed, signature: sign(closed) }; } });
  await reader.refresh();
  assert.equal(asked, false);
  assert.deepEqual(reader.current(), { source: "eingebaut" });
});

test("Schema, llms.txt und Sitemap kommen aus derselben Quelle", () => {
  assert.equal(fassungOfferFacts({ source: "eingebaut" }), null);
  assert.deepEqual(fassungSitemapPaths({ source: "eingebaut" }), []);
  const state = { source: "fassung" as const, revision: 3, publishedAt: live.publishedAt, priceModel: PRICE_MODEL_V10, karten: [] };
  const facts = fassungOfferFacts(state);
  assert.ok(facts);
  assert.deepEqual(
    facts.offers.map((o) => [o.key, o.priceEur, o.from]),
    [["classic", 169, false], ["signature", 379, false], ["ceramic", 899, false], ["leasing", 349, true]],
  );
  const schema = offerSchema(facts);
  assert.deepEqual(schema.map((o) => Number(o.priceSpecification.price)), [169, 379, 899, 349]);
  assert.ok(schema.every((o) => o.priceCurrency === "EUR"));
  const llms = llmsPriceSection(facts);
  for (const o of facts.offers) assert.ok(llms.includes(`${o.label}: ${o.from ? "ab " : ""}${o.priceEur} €`), o.key);
  assert.match(llms, /Freigabe 3/);
  assert.deepEqual(fassungSitemapPaths(state), ["/konfigurator"]);
});

test("Sitemap: ohne Live-Fassung byte-gleich, mit Fassung genau ein Eintrag", () => {
  const xml = '<?xml version="1.0"?><urlset><url><loc>https://white-gloss.de/</loc></url></urlset>';
  assert.equal(appendFassungSitemap(xml, [], "https://white-gloss.de"), xml);
  const once = appendFassungSitemap(xml, ["/konfigurator"], "https://white-gloss.de");
  assert.equal(once.match(/konfigurator/g)?.length, 1);
  assert.equal(appendFassungSitemap(once, ["/konfigurator"], "https://white-gloss.de"), once);
});
