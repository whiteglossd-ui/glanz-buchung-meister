import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import { test } from "node:test";
import { PRICE_MODEL_V10 } from "./price-engine-v10.mjs";
import {
  FASSUNG_FOTO_MAX_BYTES,
  FASSUNG_FOTO_PFAD,
  FASSUNG_PROTOCOL,
  FASSUNG_PROTOCOL_V1,
  createFassungReader,
  fassungBildResponse,
  fassungInhalte,
  fassungServiceSchema,
  fassungSitemapResponse,
  verifyFassung,
  type FassungKarte,
} from "./fassung.server.ts";
import { extraKarten, paketKarten, STARTAUSWAHL, zeilenInhalt, type Inhalte } from "./konfigurator.model.ts";
import { konfiguratorStand } from "./konfigurator.server.ts";

// Etappe 7 (O-6-1): Erklärungen und Fotos aus der veröffentlichten Panel-Fassung.
// Ohne Fassung bleibt alles eins zu eins (eingebaute Texte, keine Fotos). Fotos nur geprüft (Prüfsumme, Dateikopf, Größe).
const secret = "synthetic-hub-secret-with-at-least-32-characters";
const sign = (body: string) => createHmac("sha256", secret).update(body).digest("hex");
const sha = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 9, 9, 9]);
const foto = (bytes: Uint8Array, mime: "image/png" | "image/jpeg" = "image/png") => ({
  sha256: sha(bytes),
  mime,
  width: 1200,
  height: 800,
  alt: "Innenraum eines Kombis nach der Aufbereitung",
});
const karten: FassungKarte[] = [
  { key: "aufschlag:innen", text: "So sieht der Innenraum je Stufe aus.", foto: foto(JPEG, "image/jpeg") },
  { key: "extra:lederpflege", text: null, foto: foto(PNG) },
  { key: "paket:signature", text: "Innen und außen gründlich, mit Lackpflege und Wachs.", foto: null },
];
const live = (k: unknown = karten) => ({
  revision: 5,
  payloadHash: "a".repeat(64),
  publishedAt: "2026-12-22T08:00:00.000Z",
  priceModel: PRICE_MODEL_V10,
  karten: k,
});
const envelope = (liveValue: unknown = live(), protocol: string = FASSUNG_PROTOCOL) =>
  JSON.stringify({ protocol, issuedAt: "2026-12-22T09:00:00.000Z", gate: { open: liveValue !== null }, live: liveValue });

test("v2: Karten werden genau geprüft; Fremdes verwirft die ganze Fassung", () => {
  assert.equal(FASSUNG_PROTOCOL, "white-gloss-fassung/v2");
  assert.deepEqual(verifyFassung(envelope(), sign(envelope()), secret).live?.karten, karten);
  const bad: unknown[] = [
    "keine-liste",
    [{ ...karten[0], key: "seite:start" }],
    [{ ...karten[0], key: "paket:Classic" }],
    [karten[0], karten[0]],
    [{ ...karten[0], extra: 1 }],
    [{ ...karten[0], text: "a".repeat(20_001) }],
    [{ ...karten[0], text: "Steuerzeichen \u0007" }],
    [{ ...karten[0], foto: { ...karten[0].foto, mime: "image/gif" } }],
    [{ ...karten[0], foto: { ...karten[0].foto, sha256: "kurz" } }],
    [{ ...karten[0], foto: { ...karten[0].foto, width: 0 } }],
    [{ ...karten[0], foto: { ...karten[0].foto, alt: "" } }],
    [{ ...karten[0], foto: { ...karten[0].foto, src: "https://example.invalid/x.png" } }],
    Array.from({ length: 201 }, (_, i) => ({ key: `extra:x${i}`, text: "t", foto: null })),
  ];
  for (const value of bad) {
    const raw = envelope(live(value));
    assert.throws(() => verifyFassung(raw, sign(raw), secret), JSON.stringify(value).slice(0, 80));
  }
});

test("v1 (ohne Karten) wird weiter gelesen: Preise ja, Texte und Fotos bleiben eingebaut", () => {
  const { karten: _omit, ...v1 } = live();
  const raw = envelope(v1, FASSUNG_PROTOCOL_V1);
  assert.deepEqual(verifyFassung(raw, sign(raw), secret).live?.karten, []);
  const raw2 = envelope(live(), FASSUNG_PROTOCOL_V1);
  assert.throws(() => verifyFassung(raw2, sign(raw2), secret), /Aufbau/, "v1 mit Karten ist kein gültiger Aufbau");
});

test("Leser mit Fotos: nur geprüfte Bytes, Panel-Ausfall behält letzte gültige Fassung samt Fotos, Gate zu leert alles", async () => {
  let reply = async () => ({ raw: envelope(), signature: sign(envelope()) });
  const served = new Map<string, Uint8Array>([[sha(PNG), PNG], [sha(JPEG), new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0])]]);
  const asked: string[] = [];
  const reader = createFassungReader({
    secret,
    fetchRaw: () => reply(),
    fetchPhoto: async (hash) => {
      asked.push(hash);
      const bytes = served.get(hash);
      if (!bytes) throw new Error("fehlt");
      return bytes;
    },
  });
  await reader.refresh();
  assert.equal(reader.current().source, "fassung");
  assert.deepEqual(reader.photo(sha(PNG)), { bytes: PNG, mime: "image/png" });
  assert.equal(reader.photo(sha(JPEG)), null, "falsche Bytes (Prüfsumme) werden nicht gezeigt");
  const inhalte = fassungInhalte(reader.current(), reader.photo);
  assert.deepEqual(inhalte, {
    "aufschlag:innen": { text: "So sieht der Innenraum je Stufe aus.", foto: null },
    "extra:lederpflege": {
      text: null,
      foto: { src: `${FASSUNG_FOTO_PFAD}${sha(PNG)}`, alt: "Innenraum eines Kombis nach der Aufbereitung", width: 1200, height: 800 },
    },
    "paket:signature": { text: "Innen und außen gründlich, mit Lackpflege und Wachs.", foto: null },
  });
  // Panel aus: letzte gültige Fassung und ihre Fotos bleiben.
  reply = async () => {
    throw new Error("panel down");
  };
  await reader.refresh();
  assert.equal(reader.current().source, "fassung");
  assert.ok(reader.photo(sha(PNG)));
  // Erneut dieselbe Fassung: vorhandene Fotos werden nicht neu geholt.
  reply = async () => ({ raw: envelope(), signature: sign(envelope()) });
  const before = asked.filter((hash) => hash === sha(PNG)).length;
  await reader.refresh();
  assert.equal(asked.filter((hash) => hash === sha(PNG)).length, before);
  // Neue Fassung ohne das Foto: es verschwindet aus dem Speicher.
  const ohne = envelope(live([karten[2]]));
  reply = async () => ({ raw: ohne, signature: sign(ohne) });
  await reader.refresh();
  assert.equal(reader.photo(sha(PNG)), null);
  // Gate zu (signiert „live: keiner“): eingebaut, keine Inhalte.
  const closed = envelope(null);
  reply = async () => ({ raw: closed, signature: sign(closed) });
  await reader.refresh();
  assert.deepEqual(reader.current(), { source: "eingebaut" });
  assert.deepEqual(fassungInhalte(reader.current(), reader.photo), {});
});

test("Fotos: zu groß oder falscher Dateikopf werden nicht gezeigt, der Text gilt trotzdem", async () => {
  const big = new Uint8Array(FASSUNG_FOTO_MAX_BYTES + 1);
  big.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const gif = new Uint8Array([0x47, 0x49, 0x46, 0x38, 1]);
  const list: FassungKarte[] = [
    { key: "paket:classic", text: "Handwäsche und Innenraum.", foto: foto(big) },
    { key: "paket:ceramic", text: null, foto: foto(gif) },
  ];
  const raw = envelope(live(list));
  const bytes = new Map([[sha(big), big], [sha(gif), gif]]);
  const reader = createFassungReader({
    secret,
    fetchRaw: async () => ({ raw, signature: sign(raw) }),
    fetchPhoto: async (hash) => bytes.get(hash) ?? new Uint8Array(),
  });
  await reader.refresh();
  assert.equal(reader.photo(sha(big)), null);
  assert.equal(reader.photo(sha(gif)), null);
  assert.deepEqual(fassungInhalte(reader.current(), reader.photo), { "paket:classic": { text: "Handwäsche und Innenraum.", foto: null } });
});

test("Sehr lange Erklärung (über 600 Zeichen) passt nicht in die Karte: eingebauter Text bleibt", () => {
  const state = { source: "fassung" as const, revision: 5, publishedAt: live().publishedAt, priceModel: PRICE_MODEL_V10, karten: [{ key: "paket:classic", text: "a".repeat(601), foto: null }] };
  assert.deepEqual(fassungInhalte(state, () => null), {});
});

const inhalte: Inhalte = {
  "paket:signature": { text: "Text aus der Fassung.", foto: { src: "/api/fassung-bild/x", alt: "Signature-Ergebnis", width: 1200, height: 800 } },
  "extra:lederpflege": { text: null, foto: { src: "/api/fassung-bild/y", alt: "Lederpflege am Sitz", width: 1200, height: 800 } },
  "aufschlag:innen": { text: "Innenraum je Stufe.", foto: null },
  "extra:tierhaare": { text: "Tierhaare.", foto: null },
};

test("Karten im Konfigurator: ohne Inhalte eins zu eins, mit Inhalten Text und Foto aus der Fassung", () => {
  const a = { ...STARTAUSWAHL, paket: "signature" as const };
  assert.deepEqual(paketKarten(a, PRICE_MODEL_V10, {}), paketKarten(a, PRICE_MODEL_V10));
  assert.ok(paketKarten(a, PRICE_MODEL_V10).every((k) => !("foto" in k)), "ohne Fassung kein Foto-Feld");
  const mit = paketKarten(a, PRICE_MODEL_V10, inhalte);
  const signature = mit.find((k) => k.key === "signature");
  assert.equal(signature?.erklaerung, "Text aus der Fassung.");
  assert.equal(signature?.foto?.alt, "Signature-Ergebnis");
  assert.equal(signature?.tipp, paketKarten(a, PRICE_MODEL_V10).find((k) => k.key === "signature")?.tipp, "Tipp bleibt eingebaut");
  assert.deepEqual(mit.find((k) => k.key === "classic"), paketKarten(a, PRICE_MODEL_V10).find((k) => k.key === "classic"));
  const leder = extraKarten(a, PRICE_MODEL_V10, inhalte).find((k) => k.key === "lederpflege");
  assert.equal(leder?.erklaerung, extraKarten(a, PRICE_MODEL_V10).find((k) => k.key === "lederpflege")?.erklaerung, "ohne Text bleibt der eingebaute");
  assert.equal(leder?.foto?.src, "/api/fassung-bild/y");
  assert.deepEqual(extraKarten(a, PRICE_MODEL_V10, {}), extraKarten(a, PRICE_MODEL_V10));
  assert.equal(zeilenInhalt("innen", inhalte)?.text, "Innenraum je Stufe.");
  assert.equal(zeilenInhalt("tierhaare", inhalte)?.text, "Tierhaare.");
  assert.equal(zeilenInhalt("sitze", inhalte), null, "Sitzflecken haben keinen eigenen Eintrag im Editor");
  assert.equal(zeilenInhalt("aussen", inhalte), null);
});

test("Stand der Seite: aus ohne Inhalte, live mit Fassung-Inhalten und Schema, Vorschau nur mit Probe", () => {
  const state = { source: "fassung" as const, revision: 5, publishedAt: live().publishedAt, priceModel: PRICE_MODEL_V10, karten };
  const aus = konfiguratorStand({}, { source: "eingebaut" }, false);
  assert.deepEqual([aus.modus, aus.inhalte, aus.schema], ["aus", {}, null]);
  const ausProbe = konfiguratorStand({}, { source: "eingebaut" }, false, { probe: true });
  assert.deepEqual(ausProbe.inhalte, {}, "Probe wirkt nur in der Vorschau des isolierten Prüfservers");
  const liveStand = konfiguratorStand({}, state, false, { photo: () => null, probe: true });
  assert.equal(liveStand.modus, "live");
  assert.equal(liveStand.inhalte["paket:signature"]?.text, "Innen und außen gründlich, mit Lackpflege und Wachs.");
  assert.equal(Object.values(liveStand.inhalte).some((item) => item.text?.startsWith("Beispieltext")), false, "keine Probe-Texte live");
  assert.equal(liveStand.schema?.["@type"], "Service");
  const vorschau = konfiguratorStand({ KONFIGURATOR_VORSCHAU: "1" }, { source: "eingebaut" }, true);
  assert.deepEqual(vorschau.inhalte, {});
  const probe = konfiguratorStand({ KONFIGURATOR_VORSCHAU: "1" }, { source: "eingebaut" }, true, { probe: true });
  assert.ok(probe.inhalte["paket:signature"]?.foto?.src.startsWith(FASSUNG_FOTO_PFAD));
  assert.equal(probe.schema, null, "Vorschau hat kein Schema");
});

test("Schema und Sitemap: ohne Live-Fassung unverändert, mit Fassung aus derselben Quelle", async () => {
  const state = { source: "fassung" as const, revision: 5, publishedAt: live().publishedAt, priceModel: PRICE_MODEL_V10, karten };
  assert.equal(fassungServiceSchema({ source: "eingebaut" }, { name: "White-Gloss Detailing", url: "https://white-gloss.de" }), null);
  const schema = fassungServiceSchema(state, { name: "White-Gloss Detailing", url: "https://white-gloss.de" });
  assert.equal(schema?.["@context"], "https://schema.org");
  assert.deepEqual(schema?.offers.map((o) => o.priceSpecification.price), ["169", "379", "899", "349"]);
  const xml = '<?xml version="1.0"?><urlset><url><loc>https://white-gloss.de/</loc></url></urlset>';
  const original = new Response(xml, { status: 200, headers: { "content-type": "application/xml; charset=utf-8", "content-length": String(xml.length) } });
  assert.equal(await fassungSitemapResponse(original, { source: "eingebaut" }, "https://white-gloss.de"), original, "ohne Fassung dieselbe Antwort");
  const withPage = await fassungSitemapResponse(new Response(xml, original), state, "https://white-gloss.de");
  const text = await withPage.text();
  assert.equal(text.match(/<loc>https:\/\/white-gloss\.de\/konfigurator<\/loc>/g)?.length, 1);
  assert.equal(withPage.headers.get("content-type"), "application/xml; charset=utf-8");
  assert.equal(withPage.headers.get("content-length"), null, "Länge stimmt nach dem Anhängen nicht mehr, also weg");
});

test("Bild-Route: nur geprüfte Fotos, sonst 404; sichere Kopfzeilen; HEAD ohne Inhalt", async () => {
  const hash = sha(PNG);
  const ok = fassungBildResponse(hash, { bytes: PNG, mime: "image/png" }, "GET");
  assert.equal(ok.status, 200);
  assert.deepEqual(new Uint8Array(await ok.arrayBuffer()), PNG);
  assert.equal(ok.headers.get("content-type"), "image/png");
  assert.equal(ok.headers.get("x-content-type-options"), "nosniff");
  assert.equal(ok.headers.get("cache-control"), "public, max-age=86400");
  const head = fassungBildResponse(hash, { bytes: PNG, mime: "image/png" }, "HEAD");
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
  assert.equal(fassungBildResponse(hash, null, "GET").status, 404);
  assert.equal(fassungBildResponse("../etc", { bytes: PNG, mime: "image/png" }, "GET").status, 404);
  assert.equal(fassungBildResponse(hash, null, "GET").headers.get("cache-control"), "no-store");
});

// Etappe 7T (Gegenprüfung Grok): Texte, FAQ und SEO aus dem Textpaket #125 über Panel-Editor und Fassung.
test("7T: Texte und FAQ werden genau geprüft; Platzhalter statt Preise; Fremdes verwirft die ganze Fassung", async () => {
  const { fassungSeitenInhalte, faqSchema, preisEinsetzen } = await import("./fassung.server.ts");
  const texte = [
    { key: "abschnitt:innen:tipp", text: "„Stark“ ist ein Richtwert, kein Festpreis." },
    { key: "seite:h1", text: "Fahrzeugaufbereitung in Horb und Loßburg konfigurieren" },
    { key: "seo:titel", text: "Fahrzeugaufbereitung Horb ab {preis:classic}" },
  ];
  const faq = [{ frage: "Was kostet die Keramikversiegelung?", antwort: "White-Gloss Ceramic beginnt ab {preis:ceramic}." }];
  const mit = (t: unknown = texte, f: unknown = faq) => ({ ...live(), texte: t, faq: f });
  const ok = verifyFassung(envelope(mit()), sign(envelope(mit())), secret);
  assert.deepEqual([ok.live?.texte, ok.live?.faq], [texte, faq]);
  // Ohne beide Felder (Panel Etappe 7) weiter lesbar; nur eins davon nicht.
  assert.deepEqual(verifyFassung(envelope(), sign(envelope()), secret).live?.texte, []);
  const { faq: _ohneFaq, ...nurTexte } = mit();
  for (const bad of [
    nurTexte,
    mit([{ key: "abschnitt:fremd:text", text: "x" }]),
    mit([{ key: "seite:h1", text: "doppelt" }, { key: "seite:h1", text: "doppelt" }]),
    mit([{ key: "seite:h1", text: "Classic {kosten} 169" }]),
    mit([{ key: "seite:h1", text: "Steuer\u0007zeichen" }]),
    mit([{ key: "seite:h1", text: "  " }]),
    mit(texte, [{ frage: "Ohne Fragezeichen", antwort: "x" }]),
    mit(texte, [{ frage: "Frage?", antwort: "x", extra: 1 }]),
  ])
    assert.throws(() => verifyFassung(envelope(bad), sign(envelope(bad)), secret), JSON.stringify(bad).slice(0, 160));
  // Preise aus derselben Fassung eingesetzt, unbekanntes Paket lässt den Text weg.
  assert.equal(preisEinsetzen("ab {preis:classic}", PRICE_MODEL_V10), "ab 169 €");
  assert.equal(preisEinsetzen("ab {preis:gold}", PRICE_MODEL_V10), null);
  const state = { source: "fassung" as const, revision: 5, publishedAt: "2026-12-22T08:00:00.000Z", priceModel: PRICE_MODEL_V10, karten: [], texte, faq };
  const seite = fassungSeitenInhalte(state);
  assert.equal(seite.texte["seo:titel"], "Fahrzeugaufbereitung Horb ab 169 €");
  assert.equal(seite.faq[0].antwort, "White-Gloss Ceramic beginnt ab 899 €.");
  const schema = faqSchema(seite.faq) as { "@type": string; mainEntity: { name: string }[] };
  assert.equal(schema["@type"], "FAQPage");
  assert.equal(schema.mainEntity[0].name, "Was kostet die Keramikversiegelung?");
  assert.doesNotMatch(JSON.stringify(schema), /Review|Rating/);
  assert.equal(faqSchema([]), null);
  // Stand: live mit Fassung trägt Texte und FAQ; ohne Fassung bleibt alles eingebaut (leer).
  const stand = konfiguratorStand({}, state);
  assert.equal(stand.seite.texte["seite:h1"], "Fahrzeugaufbereitung in Horb und Loßburg konfigurieren");
  assert.ok(stand.faqSchema);
  const ohne = konfiguratorStand({ KONFIGURATOR_VORSCHAU: "true" }, { source: "eingebaut" }, true);
  assert.deepEqual([ohne.seite, ohne.faqSchema], [{ texte: {}, faq: [] }, null]);
});
