import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import { test } from "node:test";
import { BAUSTEINE } from "./konfigurator-bausteine.mjs";
import { PRICE_MODEL_V10 } from "./price-engine-v10.mjs";
import {
  FASSUNG_PROTOCOL,
  FASSUNG_PROTOCOL_V4,
  createFassungReader,
  fassungBausteine,
  fassungInhalte,
  fassungOfferFacts,
  fassungSitemap,
  fetchFassungFromPanel,
  llmsPriceSection,
  offerSchema,
  verifyFassung,
} from "./fassung.server.ts";

// Etappe 3: Die Webseite liest die veröffentlichte Fassung aus der Panel-Zentrale.
// Reihenfolge: gültige Lesekopie → letzte gültige Lesekopie → eingebauter Stand (V10: 169/379/899 €).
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

test("Fassung ohne ein festes Paket, eine Klasse oder eine Zustandsstufe gilt nicht: Die Seite behält den letzten gültigen Stand", async () => {
  // Codex-Befund zu PR #128: Ohne „Leasing“ wäre /konfigurator beim Laden abgestürzt.
  const ohne = (change: (model: any) => void) => {
    const priceModel = structuredClone(PRICE_MODEL_V10);
    change(priceModel);
    return envelope({ live: { ...live, revision: 4, priceModel } });
  };
  const faelle: [string, RegExp][] = [
    [ohne((x) => delete x.packages.leasing), /paket:leasing/],
    [ohne((x) => delete x.vehicleClasses.kompakt), /klasse:kompakt/],
    [ohne((x) => delete x.extras.dachhimmel.stages.leicht), /extra:dachhimmel:leicht/],
  ];
  let body = envelope();
  const reader = createFassungReader({ secret, fetchRaw: async () => ({ raw: body, signature: sign(body) }) });
  await reader.refresh();
  for (const [raw, grund] of faelle) {
    assert.throws(() => verifyFassung(raw, sign(raw), secret), grund);
    body = raw;
    await reader.refresh();
    const state = reader.current();
    assert.equal(state.source === "fassung" && state.revision, 3, "letzte gültige Fassung bleibt");
    assert.equal(fassungOfferFacts(state).offers.length, 4);
  }
});

const v4 = (changes: Record<string, unknown> = {}) =>
  envelope({ protocol: FASSUNG_PROTOCOL_V4, live: { ...live, texte: [], faq: [], inhalte: {}, bausteine: BAUSTEINE, fotos: [], ...changes } });
const aendere = (id: string, changes: Record<string, unknown>) => BAUSTEINE.map((b) => (b.id === id ? { ...b, ...changes } : b));

test("v4: Bausteine, Texte und Fotos aus dem Panel wirken, das Foto erst nach der Prüfung", async () => {
  const bytes = new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3, 4, 5, 6]);
  const foto = { sha256: createHash("sha256").update(bytes).digest("hex"), mime: "image/jpeg", width: 800, height: 600, alt: "Eigenes Foto" };
  const raw = v4({
    bausteine: aendere("motorraum", { preisEur: 119, foto }),
    texte: [{ key: "frage:innen", text: "Eigene Frage?" }, { key: "option:geruch:keine", text: "Eigener Satz." }, { key: "ziel:wie_neu", text: "Eigenes Ziel." }],
    fotos: [{ key: "option:innen:stark", foto }],
  });
  for (const geladen of [true, false]) {
    const reader = createFassungReader({ secret, fetchRaw: async () => ({ raw, signature: sign(raw) }), fetchPhoto: async () => (geladen ? bytes : new Uint8Array(9)) });
    await reader.refresh();
    const motorraum = fassungBausteine(reader.current(), reader.photo).find((b) => b.id === "motorraum");
    assert.equal(motorraum?.preisEur, 119);
    assert.equal(motorraum?.foto?.alt, geladen ? "Eigenes Foto" : undefined);
    assert.equal(fassungInhalte(reader.current(), reader.photo)["option:innen:stark"]?.foto?.alt, geladen ? "Eigenes Foto" : undefined);
  }
  assert.equal(fassungBausteine({ source: "eingebaut" }, () => null), BAUSTEINE);
});

test("v4: fehlerhafte Bausteine, Fotos oder Schlüssel lassen den letzten Stand online", () => {
  const klein = structuredClone(PRICE_MODEL_V10);
  klein.packages.leasing.basePriceEur = 170; // Innen 89 und Außen intensiv 89 sind schon mehr.
  for (const raw of [
    v4({ bausteine: [] }),
    v4({ bausteine: aendere("motorraum", { preisEur: 99.5 }) }),
    v4({ bausteine: aendere("motorraum", { preis: 1 }) }),
    v4({ bausteine: BAUSTEINE.filter((b) => b.id !== "tierhaare") }),
    v4({ fotos: [{ key: "option:innen:stark", foto: null }] }),
    v4({ fotos: [{ key: "paket:classic", foto: null }] }),
    v4({ texte: [{ key: "option:innen", text: "Ohne Stufe" }] }),
    v4({ priceModel: klein }),
    envelope({ live: { ...live, priceModel: klein } }),
  ]) assert.throws(() => verifyFassung(raw, sign(raw), secret), raw.slice(0, 80));
  assert.equal(verifyFassung(v4(), sign(v4()), secret).live?.bausteine?.length, BAUSTEINE.length);
});

test("Älteres Panel: Kennt es v4 nicht, fragt die Webseite nach v3", async (t) => {
  const gefragt: string[] = [];
  let neu = false;
  t.mock.method(globalThis, "fetch", async (url: unknown) => {
    gefragt.push(String(url).slice(-4));
    const raw = neu ? v4() : envelope();
    return new Response(raw, { headers: { "x-white-gloss-fassung": sign(raw) } });
  });
  await fetchFassungFromPanel(secret);
  assert.deepEqual(gefragt.splice(0), ["?v=4", "?v=3"]);
  neu = true;
  await fetchFassungFromPanel(secret);
  assert.deepEqual(gefragt, ["?v=4"]);
});

test("Leser ohne Schlüssel fragt nie und bleibt eingebaut", async () => {
  let asked = false;
  const reader = createFassungReader({ secret: "", fetchRaw: async () => { asked = true; return { raw: closed, signature: sign(closed) }; } });
  await reader.refresh();
  assert.equal(asked, false);
  assert.deepEqual(reader.current(), { source: "eingebaut" });
});

test("Schema und llms.txt kommen aus derselben Quelle, ohne Fassung aus den eingebauten V10-Preisen", () => {
  const state = { source: "fassung" as const, revision: 3, publishedAt: live.publishedAt, priceModel: PRICE_MODEL_V10, karten: [] };
  for (const quelle of [state, { source: "eingebaut" as const }]) {
    const facts = fassungOfferFacts(quelle);
    assert.deepEqual(
      facts.offers.map((o) => [o.key, o.priceEur, o.from]),
      [["classic", 169, false], ["signature", 379, false], ["ceramic", 899, false], ["leasing", 349, true]],
    );
    const schema = offerSchema(facts);
    assert.deepEqual(schema.map((o) => Number(o.priceSpecification.price)), [169, 379, 899, 349]);
    assert.ok(schema.every((o) => o.priceCurrency === "EUR"));
    const llms = llmsPriceSection(facts);
    for (const o of facts.offers) assert.ok(llms.includes(`${o.label}: ${o.from ? "ab " : ""}${o.priceEur} €`), o.key);
    // Freigabe-Nummer nur, wenn es wirklich eine gibt.
    assert.equal(/Freigabe 3/.test(llms), quelle.source === "fassung");
    assert.doesNotMatch(llms, /null/);
  }
});

test("Sitemap: ohne Fassung byte-gleich, eine Veröffentlichung im Panel setzt das Datum der betroffenen Seite", () => {
  const origin = "https://white-gloss.de";
  const xml = `<urlset><url><loc>${origin}/faq</loc><lastmod>2026-12-01</lastmod></url><url><loc>${origin}/konfigurator</loc><lastmod>2026-12-01</lastmod></url></urlset>`;
  const state = { source: "fassung" as const, revision: 3, publishedAt: live.publishedAt, priceModel: PRICE_MODEL_V10, karten: [] };
  assert.equal(fassungSitemap(xml, { source: "eingebaut" }, origin), xml);
  assert.equal(fassungSitemap(xml, state, origin), xml.replace("konfigurator</loc><lastmod>2026-12-01", "konfigurator</loc><lastmod>2026-12-22"));
  assert.equal(fassungSitemap(xml.replaceAll("<lastmod>2026-12-01</lastmod>", ""), state, origin).match(/<lastmod>/g)?.length, 1, "fehlendes Datum wird ergänzt");
  const neuer = xml.replaceAll("2026-12-01", "2027-01-05");
  assert.equal(fassungSitemap(neuer, state, origin), neuer, "ein neueres Datum bleibt");
});
