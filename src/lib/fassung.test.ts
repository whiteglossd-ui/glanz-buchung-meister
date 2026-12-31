import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import { test } from "node:test";
import { mitFahrzeugliste } from "./fahrzeugliste.mjs";
import { ANGEBOT } from "./konfigurator.model.ts";
import { PRICE_MODEL_V10 } from "./price-engine-v10.mjs";
import {
  FASSUNG_MAX_BYTES,
  FASSUNG_PROTOCOL,
  FASSUNG_PROTOCOL_V5,
  FASSUNG_PROTOCOL_V6,
  FASSUNG_PROTOCOL_V7,
  createFassungReader,
  fassungAngebot,
  fassungInhalte,
  fassungOfferFacts,
  fassungSitemap,
  fetchFassungFromPanel,
  llmsPriceSection,
  offerSchema,
  verifyFassung,
} from "./fassung.server.ts";

// Etappe 3: Die Webseite liest die veröffentlichte Fassung aus der Panel-Zentrale.
// Reihenfolge: gültige Lesekopie → letzte gültige Lesekopie → eingebauter Stand (V10: 169/379/599/1.199 €).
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
  // Codex-Befund zu PR #128: Ohne ein festes Paket wäre /konfigurator beim Laden abgestürzt.
  const ohne = (change: (model: any) => void) => {
    const priceModel = structuredClone(PRICE_MODEL_V10);
    change(priceModel);
    return envelope({ live: { ...live, revision: 4, priceModel } });
  };
  const faelle: [string, RegExp][] = [
    [ohne((x) => delete x.packages.high_end), /high_end/],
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

const v5 = (changes: Record<string, unknown> = {}) =>
  envelope({ protocol: FASSUNG_PROTOCOL_V5, live: { ...live, texte: [], faq: [], inhalte: {}, angebot: ANGEBOT, fotos: [], ...changes } });
const angebot = (change: (a: any) => void) => {
  const neu = structuredClone(ANGEBOT);
  change(neu);
  return v5({ angebot: neu });
};

test("v5: Angebot, Texte und Fotos aus dem Panel wirken, das Foto erst nach der Prüfung", async () => {
  const bytes = new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3, 4, 5, 6]);
  const foto = { sha256: createHash("sha256").update(bytes).digest("hex"), mime: "image/jpeg", width: 800, height: 600, alt: "Eigenes Foto" };
  const neu = structuredClone(ANGEBOT);
  neu.pakete[0].titel = "Basis";
  neu.pakete[0].text = "Ab {preis:classic}.";
  neu.express[0].preise.kompakt = 45;
  const raw = v5({
    angebot: { ...neu, partner: [{ id: "dellen", label: "Dellen", text: null, preisEur: null }], holBring: { pakete: ["classic"], text: null } },
    karten: [{ key: "express:aussen", text: null, foto }, { key: "partner:smart-repair", text: "Kleine Schäden.", foto: null }],
    texte: [{ key: "frage:innen", text: "Eigene Frage?" }, { key: "abschnitt:express:stark", text: "Eigener Satz." }, { key: "abschnitt:express:whatsapp", text: "Eigene Nachricht." }],
    fotos: [{ key: "option:innen:stark", foto }, { key: "ziel:leasing", foto }],
  });
  for (const geladen of [true, false]) {
    const reader = createFassungReader({ secret, fetchRaw: async () => ({ raw, signature: sign(raw) }), fetchPhoto: async () => (geladen ? bytes : new Uint8Array(9)) });
    await reader.refresh();
    const stand = fassungAngebot(reader.current());
    assert.deepEqual([stand.pakete[0].titel, stand.pakete[0].text, stand.express[0].preise.kompakt, stand.partner[0].text], ["Basis", "Ab 169 €.", 45, ""]);
    assert.deepEqual(stand.holBring, { pakete: ["classic"], text: ANGEBOT.holBring.text });
    assert.equal(fassungInhalte(reader.current(), reader.photo)["option:innen:stark"]?.foto?.alt, geladen ? "Eigenes Foto" : undefined);
  }
  assert.equal(fassungAngebot({ source: "eingebaut" }), ANGEBOT);
});

test("v5: fehlerhaftes Angebot, Fotos oder Schlüssel lassen den letzten Stand online", () => {
  for (const raw of [
    angebot((a) => (a.pakete = [])),
    angebot((a) => (a.ziele = [])),
    angebot((a) => (a.pakete[0].id = "leasing")),
    angebot((a) => (a.pakete[0].preis = 1)),
    angebot((a) => (a.pakete[0].text = "Nur {kosten} heute")),
    angebot((a) => (a.express[0].preise.kompakt = 39.5)),
    angebot((a) => (a.express[0].preise.kompakt = 0)),
    angebot((a) => (a.empfehlungen[0].paket = "gold")),
    angebot((a) => a.extras.push({ id: "gold", titel: "Gold", text: null })),
    angebot((a) => (a.holBring.pakete = ["gold"])),
    angebot((a) => (a.begutachtung.oldtimerJahre = 3)),
    angebot((a) => (a.neu = true)),
    v5({ fotos: [{ key: "option:innen:stark", foto: null }] }),
    v5({ texte: [{ key: "option:innen", text: "Ohne Stufe" }] }),
  ]) assert.throws(() => verifyFassung(raw, sign(raw), secret), raw.slice(-200));
  assert.equal(verifyFassung(v5(), sign(v5()), secret).live?.angebot?.pakete.length, 4);
  const ohne = v5({ angebot: undefined, fotos: undefined });
  assert.equal(verifyFassung(ohne, sign(ohne), secret).live?.angebot, undefined, "ohne Angebot gilt der eingebaute Stand");
});

test("Die Webseite fragt das Panel nach v7 und versteht v5, v6 und v7", async (t) => {
  const gefragt: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: unknown) => {
    gefragt.push(String(url).slice(-4));
    return new Response(v5(), { headers: { "x-white-gloss-fassung": sign(v5()) } });
  });
  await fetchFassungFromPanel(secret);
  assert.deepEqual(gefragt, ["?v=7"]);
  const fahrzeuge = [{ id: "touran", marke: "VW", modell: "Touran", aufbau: "van" as const }];
  const priceModel = structuredClone(PRICE_MODEL_V10);
  priceModel.packages.signature.classPricesEur = { mittelklasse: 489 };
  const v6 = envelope({ protocol: FASSUNG_PROTOCOL_V6, live: { ...live, texte: [], faq: [], inhalte: {}, fotos: [], angebot: { ...ANGEBOT, fahrzeuge }, priceModel } });
  const gelesen = verifyFassung(v6, sign(v6), secret).live;
  assert.deepEqual([gelesen?.angebot?.fahrzeuge, gelesen?.priceModel.packages.signature.classPricesEur], [fahrzeuge, { mittelklasse: 489 }]);
  // v7: die ganze Liste mit Baujahren und die Preisgrenze. Sie passt mit Reserve in die Größengrenze.
  const angebot = mitFahrzeugliste({ ...ANGEBOT, begutachtung: { ...ANGEBOT.begutachtung, abEur: 120_000 } });
  const v7 = envelope({ protocol: FASSUNG_PROTOCOL_V7, live: { ...live, texte: [], faq: [], inhalte: {}, fotos: [], angebot, priceModel } });
  const neu = verifyFassung(v7, sign(v7), secret).live?.angebot;
  assert.deepEqual([neu?.fahrzeuge?.length, neu?.begutachtung.abEur], [angebot.fahrzeuge.length, 120_000]);
  assert.ok(Buffer.byteLength(v7) < FASSUNG_MAX_BYTES / 2, String(Buffer.byteLength(v7)));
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
      [["classic", 169, false], ["signature", 379, false], ["ceramic", 599, false], ["high_end", 1199, false]],
    );
    const schema = offerSchema(facts);
    assert.deepEqual(schema.map((o) => Number(o.priceSpecification.price)), [169, 379, 599, 1199]);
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
  assert.equal(fassungSitemap(xml, { ...state, revision: 0 }, origin), xml, "der eingebaute Panel-Stand ändert das Sitemap-Datum nicht");
  assert.equal(fassungSitemap(xml, state, origin), xml.replace("konfigurator</loc><lastmod>2026-12-01", "konfigurator</loc><lastmod>2026-12-22"));
  assert.equal(fassungSitemap(xml.replaceAll("<lastmod>2026-12-01</lastmod>", ""), state, origin).match(/<lastmod>/g)?.length, 1, "fehlendes Datum wird ergänzt");
  const neuer = xml.replaceAll("2026-12-01", "2027-01-05");
  assert.equal(fassungSitemap(neuer, state, origin), neuer, "ein neueres Datum bleibt");
});
