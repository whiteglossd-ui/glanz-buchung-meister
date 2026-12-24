import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { ANGEBOT, fehltImAngebot, fehltImKonfigurator, type Angebot } from "./konfigurator.model.ts";
import { PRICE_MODEL_V10, validatePriceModel } from "./price-engine-v10.mjs";

/**
 * Etappe 3: veröffentlichte Fassung aus der Panel-Zentrale (Protokoll neben `white-gloss-catalog/v1`).
 * Das Panel signiert den Text mit dem Website-Schlüssel (HMAC-SHA-256, wie der Katalog-Kanal).
 * Leser-Reihenfolge: gültige Lesekopie → letzte gültige Lesekopie → eingebauter Stand (V10-Preise im Code).
 * Ohne Veröffentlichung im Panel sendet das Panel „live: keiner“, die Webseite bleibt beim eingebauten Stand.
 * Etappe 7 (O-6-1): v2 trägt „karten“ (Erklärung und Foto je Preis-Eintrag aus dem Panel-Editor). v1 bleibt lesbar (ohne Karten).
 */
export const FASSUNG_PROTOCOL = "white-gloss-fassung/v2" as const;
/** v3 = v2 plus „inhalte“ (siehe `panel-inhalte.server.ts`). Ein älteres Panel antwortet auf `?v=3` weiter mit v2. */
export const FASSUNG_PROTOCOL_V3 = "white-gloss-fassung/v3" as const;
/** v5 = v3 mit dem Preismodell samt Ceramic High End, dazu wahlweise „fotos“ zu Fragen, Antworten und Zielen und „angebot“ (Pakete, Express, Partner, Empfehlungen, Hol- und Bringservice). v4 (Bausteine) liest die Webseite nicht mehr. */
export const FASSUNG_PROTOCOL_V5 = "white-gloss-fassung/v5" as const;
export const FASSUNG_PROTOCOL_V1 = "white-gloss-fassung/v1" as const;
/** Kennung einer Karte wie im Panel-Editor (`preistext:<bereich>:<schlüssel>` ohne Präfix). */
export const FASSUNG_KARTE_PATTERN = /^(?:paket|klasse|aufschlag|extra):[a-z0-9_]{1,60}$/;
/** Webseite zeigt Fotos bis 3 MB (Mobil-Ladezeit); Speicher im Prozess höchstens 40 MB. */
export const FASSUNG_FOTO_MAX_BYTES = 3 * 1024 * 1024;
export const FASSUNG_FOTO_CACHE_BYTES = 40 * 1024 * 1024;
export const FASSUNG_FOTO_PFAD = "/api/fassung-bild/";
/** Längere Erklärungen passen nicht in eine Karte; dann bleibt der eingebaute Text. */
export const KARTE_TEXT_MAX = 600;
const PANEL_MEDIEN_ENDPOINT = "https://panel.white-gloss.de/api/website/medien/";
export const FASSUNG_MAX_BYTES = 512 * 1024;
export const FASSUNG_HEADER = "x-white-gloss-fassung";
export const FASSUNG_ENDPOINT = "https://panel.white-gloss.de/api/website/fassung?v=5";

export type PriceModel = import("./price-engine-v10.mjs").PriceModelV10;
export type FassungFoto = { sha256: string; mime: "image/jpeg" | "image/png"; width: number; height: number; alt: string };
export type FassungKarte = { key: string; text: string | null; foto: FassungFoto | null };
/** Etappe 7T: Seiten-, SEO- und Abschnittstexte für /konfigurator (feste Schlüssel) und FAQ, aus dem Panel-Editor. */
export const FASSUNG_TEXT_PATTERN =
  /^(?:seite:(?:h1|intro)|seo:(?:titel|beschreibung)|abschnitt:[a-z]{1,20}:(?:titel|text|tipp|preis|whatsapp)|frage:[a-z]{1,20}|option:[a-z]{1,20}:[a-z_-]{1,20}|ziel:[a-z_]{1,20})$/;
/** v5: Fotos zu Fragen, Antworten und Zielen, gleiche Schlüssel wie ihre Texte. */
export const FASSUNG_BILD_PATTERN = /^(?:frage:[a-z]{1,20}|option:[a-z]{1,20}:[a-z_-]{1,20}|ziel:[a-z_]{1,20})$/;
export type FassungBild = { key: string; foto: FassungFoto };
export type FassungText = { key: string; text: string };
export type FassungFaq = { frage: string; antwort: string };
export type FassungLive = { revision: number; payloadHash: string; publishedAt: string; priceModel: PriceModel; karten: FassungKarte[]; texte: FassungText[]; faq: FassungFaq[]; inhalte?: Record<string, unknown>; fotos?: FassungBild[]; angebot?: Angebot };
export type Fassung = {
  protocol: typeof FASSUNG_PROTOCOL_V5 | typeof FASSUNG_PROTOCOL_V3 | typeof FASSUNG_PROTOCOL | typeof FASSUNG_PROTOCOL_V1;
  issuedAt: string;
  gate: { open: boolean };
  live: FassungLive | null;
};
export type FassungState =
  | { source: "fassung"; revision: number; publishedAt: string; priceModel: PriceModel; karten: FassungKarte[]; texte?: FassungText[]; faq?: FassungFaq[]; inhalte?: Record<string, unknown>; fotos?: FassungBild[]; angebot?: Angebot }
  | { source: "eingebaut" };
export type FotoEintrag = { bytes: Uint8Array; mime: FassungFoto["mime"] };
/** Inhalt einer Karte für die Seite: nur, was die Fassung wirklich liefert (sonst gilt der eingebaute Text). */
export type KarteInhalt = { text: string | null; foto: { src: string; alt: string; width: number; height: number } | null };

function need(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}
const isTimestamp = (value: unknown) =>
  typeof value === "string" && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
const exactKeys = (value: unknown, keys: string[]) =>
  Boolean(value) &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  Object.keys(value as object).sort().join() === [...keys].sort().join();

const SHA256 = /^[a-f0-9]{64}$/;
/** Steuerzeichen außer Zeilenumbruch (Tab, Nullbyte, Escape …) haben in Karten nichts zu suchen. */
const STEUERZEICHEN = { test: (text: string) => [...text].some((char) => { const code = char.charCodeAt(0); return (code < 32 && code !== 10) || code === 127; }) };
const FOTO_TYPEN = new Set(["image/jpeg", "image/png"]);
const isSide = (value: unknown) => Number.isSafeInteger(value) && (value as number) >= 1 && (value as number) <= 20_000;

/** Karten der Fassung v2: genau der vereinbarte Aufbau, sonst gilt die ganze Fassung nicht. */
function verifyKarten(value: unknown): asserts value is FassungKarte[] {
  need(Array.isArray(value) && value.length <= 200, "Karten fehlen.");
  const seen = new Set<string>();
  for (const karte of value as FassungKarte[]) {
    need(exactKeys(karte, ["key", "text", "foto"]), "Unbekannter Aufbau einer Karte.");
    need(typeof karte.key === "string" && FASSUNG_KARTE_PATTERN.test(karte.key) && !seen.has(karte.key), "Kennung einer Karte ungültig.");
    seen.add(karte.key);
    // Panel erlaubt Texte bis 20 000 Zeichen; die Prüfung lehnt nichts ab, was das Panel gültig veröffentlicht.
    need(
      karte.text === null || (typeof karte.text === "string" && karte.text.length >= 1 && karte.text.length <= 20_000 && !STEUERZEICHEN.test(karte.text)),
      "Text einer Karte ungültig.",
    );
    verifyFoto(karte.foto);
  }
}

function verifyFoto(f: FassungFoto | null) {
  if (f === null) return;
  need(exactKeys(f, ["sha256", "mime", "width", "height", "alt"]), "Unbekannter Aufbau eines Fotos.");
  need(typeof f.sha256 === "string" && SHA256.test(f.sha256), "Prüfsumme eines Fotos fehlt.");
  need(FOTO_TYPEN.has(f.mime), "Bildtyp nicht erlaubt.");
  need(isSide(f.width) && isSide(f.height), "Bildmaße ungültig.");
  need(typeof f.alt === "string" && f.alt.trim().length >= 1 && f.alt.length <= 300 && !STEUERZEICHEN.test(f.alt), "Alt-Text fehlt.");
}

/** Prüft Signatur, Größe und Aufbau. Wirft bei allem, was nicht genau dem Vertrag entspricht. */
// Preise stehen im Panel nie im Text, nur als Platzhalter {preis:<paket>}. Andere geschweifte Klammern sind nicht erlaubt.
const PLATZHALTER = /\{preis:[a-z0-9][a-z0-9_-]{0,39}\}/g;
const nurPlatzhalter = (text: string) => !/[{}]/.test(text.replace(PLATZHALTER, ""));
const freitext = (value: unknown, max: number) =>
  typeof value === "string" && value.trim().length >= 1 && value.length <= max && !STEUERZEICHEN.test(value) && nurPlatzhalter(value);

function verifyTexte(value: unknown): asserts value is FassungText[] {
  need(Array.isArray(value) && value.length <= 200, "Texte fehlen.");
  const seen = new Set<string>();
  for (const item of value as FassungText[]) {
    need(exactKeys(item, ["key", "text"]) && FASSUNG_TEXT_PATTERN.test(item.key) && !seen.has(item.key), "Text ungültig.");
    need(freitext(item.text, 2000), "Text ungültig.");
    seen.add(item.key);
  }
}

function verifyFaq(value: unknown): asserts value is FassungFaq[] {
  need(Array.isArray(value) && value.length <= 20, "FAQ fehlt.");
  for (const item of value as FassungFaq[])
    need(exactKeys(item, ["frage", "antwort"]) && freitext(item.frage, 300) && item.frage.trim().endsWith("?") && freitext(item.antwort, 2000), "FAQ ungültig.");
}

const kennung = (value: unknown) => typeof value === "string" && /^[a-z0-9][a-z0-9_-]{0,59}$/.test(value);
const euroBetrag = (value: unknown) => Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) <= 20_000;
/** Liste mit eindeutigen Kennungen und genau diesen Feldern. */
function verifyListe<T extends { id: string }>(value: unknown, felder: string[], name: string, pruefe: (item: T) => unknown): asserts value is T[] {
  need(Array.isArray(value) && value.length <= 60 && new Set(value.map((item) => item?.id)).size === value.length, `Angebot: ${name} ungültig.`);
  for (const item of value as T[]) need(exactKeys(item, felder) && kennung(item.id) && pruefe(item), `Angebot: ${name} ungültig.`);
}
/** Angebot aus dem Panel: genau der vereinbarte Aufbau, Verweise nur auf Bekanntes. Sonst gilt die ganze Fassung nicht. */
export function verifyAngebot(value: unknown, model: PriceModel): asserts value is Angebot {
  need(exactKeys(value, ["pakete", "express", "partner", "extras", "ziele", "empfehlungen", "begutachtung", "upgradeBisEur", "holBring"]), "Angebot: unbekannter Aufbau.");
  const a = value as Angebot;
  /** Kein Text ist erlaubt, dann zeigt die Seite keinen. */
  const text = (x: unknown, max = 600) => x === null || x === "" || freitext(x, max);
  const wahlweise = (x: unknown, max: number) => x === null || freitext(x, max);
  verifyListe<Angebot["pakete"][number]>(a.pakete, ["id", "titel", "text", "enthalten", "standzeit", "garantie"], "Pakete", (p) =>
    freitext(p.titel, 80) && text(p.text) && Array.isArray(p.enthalten) && p.enthalten.length <= 30 && p.enthalten.every((x) => freitext(x, 300)) && wahlweise(p.standzeit, 80) && wahlweise(p.garantie, 1000));
  verifyListe<Angebot["express"][number]>(a.express, ["id", "label", "preise", "text"], "Express", (x) =>
    freitext(x.label, 80) && text(x.text) && exactKeys(x.preise, ["kompakt", "suv", "transporter"]) && Object.values(x.preise).every((eur) => euroBetrag(eur) && eur > 0));
  verifyListe<Angebot["partner"][number]>(a.partner, ["id", "label", "text", "preisEur"], "Partner", (p) => freitext(p.label, 80) && text(p.text) && (p.preisEur === null || (euroBetrag(p.preisEur) && p.preisEur > 0)));
  verifyListe<Angebot["extras"][number]>(a.extras, ["id", "titel", "text"], "Zusätze", (x) => freitext(x.titel, 80) && text(x.text));
  verifyListe<Angebot["ziele"][number]>(a.ziele, ["id", "titel", "text"], "Ziele", (x) => freitext(x.titel, 80) && text(x.text));
  verifyListe<Angebot["empfehlungen"][number]>(a.empfehlungen, ["id", "paket", "wenn", "titel", "text"], "Empfehlungen", (x) =>
    freitext(x.titel, 80) && text(x.text) && x.wenn && typeof x.wenn === "object" && Object.entries(x.wenn).every(([feld, werte]) => kennung(feld) && Array.isArray(werte) && werte.length > 0 && werte.every(kennung)));
  need(exactKeys(a.begutachtung, ["luxusMarken", "oldtimerJahre"]) && Array.isArray(a.begutachtung.luxusMarken) && a.begutachtung.luxusMarken.length <= 100 && a.begutachtung.luxusMarken.every((x) => freitext(x, 60)), "Angebot: Begutachtung ungültig.");
  need(Number.isSafeInteger(a.begutachtung.oldtimerJahre) && a.begutachtung.oldtimerJahre >= 10 && a.begutachtung.oldtimerJahre <= 100, "Angebot: Begutachtung ungültig.");
  need(euroBetrag(a.upgradeBisEur), "Angebot: Hinweis auf größeres Paket ungültig.");
  need(exactKeys(a.holBring, ["pakete", "text"]) && Array.isArray(a.holBring.pakete) && text(a.holBring.text), "Angebot: Hol- und Bringservice ungültig.");
  const fehlt = fehltImAngebot(a, model);
  need(fehlt.length === 0, `Angebot unvollständig: ${fehlt.join(", ")}.`);
}

export function verifyFassung(raw: string, signature: string, secret: string): Fassung {
  need(typeof secret === "string" && secret.length >= 32, "Website-Schlüssel fehlt oder ist zu kurz.");
  need(typeof raw === "string" && Buffer.byteLength(raw) <= FASSUNG_MAX_BYTES, "Fassung zu groß.");
  need(/^[a-f0-9]{64}$/.test(signature), "Signatur fehlt.");
  const expected = createHmac("sha256", secret).update(raw).digest();
  need(timingSafeEqual(expected, Buffer.from(signature, "hex")), "Signatur passt nicht.");
  const data = JSON.parse(raw) as Fassung;
  need(exactKeys(data, ["protocol", "issuedAt", "gate", "live"]), "Unbekannter Aufbau.");
  need(data.protocol === FASSUNG_PROTOCOL_V5 || data.protocol === FASSUNG_PROTOCOL_V3 || data.protocol === FASSUNG_PROTOCOL || data.protocol === FASSUNG_PROTOCOL_V1, "Falsches Protokoll.");
  need(isTimestamp(data.issuedAt), "Zeitstempel fehlt.");
  need(exactKeys(data.gate, ["open"]) && typeof data.gate.open === "boolean", "Gate-Angabe fehlt.");
  if (data.live === null) return data;
  need(data.gate.open === true, "Bei geschlossenem Gate gibt es keine Live-Fassung.");
  const live = data.live;
  const v5 = data.protocol === FASSUNG_PROTOCOL_V5;
  const v3 = v5 || data.protocol === FASSUNG_PROTOCOL_V3;
  const v2 = v3 || data.protocol === FASSUNG_PROTOCOL;
  const keys = ["revision", "payloadHash", "publishedAt", "priceModel"];
  // v2 mit „texte“ und „faq“ (Etappe 7T) oder ohne beide (Etappe 7). Nie nur eins davon.
  const mitTexten = v2 && Object.hasOwn(live, "texte");
  need(exactKeys(live, v2 ? [...keys, "karten", ...(mitTexten ? ["texte", "faq"] : []), ...(v3 ? ["inhalte"] : []), ...(v5 ? ["fotos", "angebot"].filter((key) => Object.hasOwn(live, key)) : [])] : keys), "Unbekannter Aufbau der Fassung.");
  need(Number.isSafeInteger(live.revision) && live.revision >= 1, "Freigabe-Nummer fehlt.");
  need(/^[a-f0-9]{64}$/.test(live.payloadHash), "Prüfsumme fehlt.");
  need(isTimestamp(live.publishedAt), "Freigabezeit fehlt.");
  validatePriceModel(live.priceModel);
  need(live.priceModel.version === "V10", "Nur V10-Fassungen.");
  // Ohne ein festes Paket, eine Klasse oder eine Zustandsstufe kann die Seite nicht rechnen. Das Panel lehnt das schon beim
  // Speichern ab; hier bleibt sonst der letzte gültige Stand online.
  const fehlt = fehltImKonfigurator(live.priceModel);
  need(fehlt.length === 0, `Fassung unvollständig: ${fehlt.join(", ")}.`);
  if (v3) need(live.inhalte && typeof live.inhalte === "object" && !Array.isArray(live.inhalte), "Inhalte fehlen.");
  if (v5) {
    need(live.fotos === undefined || (Array.isArray(live.fotos) && live.fotos.length <= 200), "Fotos ungültig.");
    for (const bild of live.fotos ?? []) {
      need(exactKeys(bild, ["key", "foto"]) && FASSUNG_BILD_PATTERN.test(bild.key) && bild.foto !== null, "Foto ungültig.");
      verifyFoto(bild.foto);
    }
    if (live.angebot !== undefined) verifyAngebot(live.angebot, live.priceModel);
  }
  if (v2) verifyKarten(live.karten);
  else live.karten = [];
  if (mitTexten) {
    verifyTexte(live.texte);
    verifyFaq(live.faq);
  } else {
    live.texte = [];
    live.faq = [];
  }
  return data;
}

/** Foto nur mit passender Prüfsumme, passendem Dateikopf und erlaubter Größe. */
export function fotoGueltig(bytes: Uint8Array, foto: Pick<FassungFoto, "sha256" | "mime">) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 8 || bytes.byteLength > FASSUNG_FOTO_MAX_BYTES) return false;
  const head = (...values: number[]) => values.every((value, index) => bytes[index] === value);
  const kopf = foto.mime === "image/png" ? head(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a) : head(0xff, 0xd8, 0xff);
  return kopf && createHash("sha256").update(bytes).digest("hex") === foto.sha256;
}

type Fetcher = () => Promise<{ raw: string; signature: string }>;
type PhotoFetcher = (sha256: string) => Promise<Uint8Array>;

/**
 * Hält die Lesekopie im Prozess. Seitenaufrufe warten nie auf das Panel (D73): `current()` antwortet sofort,
 * `maybeRefresh()` fragt höchstens einmal je Frist. Fehler, falsche Signatur oder Panel-Ausfall ersetzen nichts.
 */
export function createFassungReader(options: {
  secret: string;
  fetchRaw: Fetcher;
  fetchPhoto?: PhotoFetcher;
  now?: () => number;
  ttlMs?: number;
  /** Zuletzt übernommener Text aus der Datenbank: gilt nach einem Neustart, bis das Panel antwortet. */
  load?: () => Promise<{ raw: string; signature: string } | null>;
  save?: (text: { raw: string; signature: string }) => Promise<void>;
  /** Läuft bei jedem neuen Stand, bevor eine Seite ihn zeigt. */
  onChange?: (state: FassungState) => void;
}) {
  const now = options.now ?? Date.now;
  const ttl = options.ttlMs ?? 5 * 60_000;
  let state: FassungState = { source: "eingebaut" };
  let photos = new Map<string, FotoEintrag>();
  /** Holt fehlende Fotos der neuen Fassung. Ein Foto, das nicht geprüft ankommt, fehlt; die Karte zeigt dann kein Foto. */
  async function syncPhotos(karten: { foto: FassungFoto | null }[]) {
    const next = new Map<string, FotoEintrag>();
    let total = 0;
    for (const { foto } of karten) {
      if (!foto || next.has(foto.sha256)) continue;
      let entry = photos.get(foto.sha256);
      if (!entry && options.fetchPhoto) {
        try {
          const bytes = await options.fetchPhoto(foto.sha256);
          if (fotoGueltig(bytes, foto)) entry = { bytes, mime: foto.mime };
        } catch {
          // Foto fehlt: eingebauter Zustand der Karte (ohne Foto).
        }
      }
      if (entry && total + entry.bytes.byteLength <= FASSUNG_FOTO_CACHE_BYTES) {
        next.set(foto.sha256, entry);
        total += entry.bytes.byteLength;
      }
    }
    return next;
  }
  let checkedAt = Number.NEGATIVE_INFINITY;
  let running: Promise<void> | null = null;
  // Dieselbe Freigabe kann nach einem Panel-Update erstmals mit Inhalten (ab v3) kommen: auch das ist ein neuer Stand.
  const stand = (value: FassungState) => (value.source === "fassung" ? `${value.revision}${value.inhalte ? "+" : ""}` : "");
  async function uebernehmen({ raw, signature }: { raw: string; signature: string }) {
    const fassung = verifyFassung(raw, signature, options.secret);
    const live = fassung.live;
    // Erst alle Fotos prüfen, dann Fassung und Fotos zusammen tauschen: Die Seite zeigt nie ein Foto, das noch fehlt.
    const nextPhotos = live ? await syncPhotos([...live.karten, ...(live.fotos ?? [])]) : new Map<string, FotoEintrag>();
    const vorher = stand(state);
    state = live
      ? { source: "fassung", revision: live.revision, publishedAt: live.publishedAt, priceModel: live.priceModel, karten: live.karten, texte: live.texte, faq: live.faq, inhalte: live.inhalte, fotos: live.fotos, angebot: live.angebot }
      : { source: "eingebaut" };
    photos = nextPhotos;
    if (stand(state) === vorher) return false;
    options.onChange?.(state);
    return true;
  }
  async function refresh() {
    checkedAt = now();
    if (options.secret.length < 32) return;
    try {
      const text = await options.fetchRaw();
      if (await uebernehmen(text)) await options.save?.(text).catch(() => undefined);
    } catch {
      // Letzte gültige Lesekopie bleibt; ohne sie gilt der eingebaute Stand.
    }
  }
  /** Beim Start des Servers: zuerst die gespeicherte Fassung, dann das Panel. */
  async function start() {
    if (options.secret.length < 32) return;
    try {
      const saved = await options.load?.();
      if (saved) await uebernehmen(saved);
    } catch {
      // Gespeicherte Fassung unlesbar: Das Panel liefert gleich die aktuelle.
    }
    await refresh();
  }
  return {
    current: () => state,
    photo: (sha256: string): FotoEintrag | null => photos.get(sha256) ?? null,
    refresh,
    start,
    maybeRefresh() {
      if (now() - checkedAt < ttl) return running ?? Promise.resolve();
      running ??= refresh().finally(() => {
        running = null;
      });
      return running;
    },
  };
}

/** Abruf beim Panel: nur serverseitig, mit Frist; nie aus dem Browser. */
export async function fetchFassungFromPanel(token: string, endpoint = FASSUNG_ENDPOINT) {
  const response = await fetch(endpoint, {
    redirect: "error",
    signal: AbortSignal.timeout(5_000),
    headers: { authorization: `Bearer ${token}`, accept: "application/json" },
  });
  need(response.ok, `http_${response.status}`);
  const raw = await response.text();
  return { raw, signature: response.headers.get(FASSUNG_HEADER) ?? "" };
}

/** Ein Foto beim Panel: nur serverseitig, nur Karten-Fotos der Live-Fassung, mit Frist und Größengrenze. */
export async function fetchPhotoFromPanel(token: string, sha256: string, endpoint = PANEL_MEDIEN_ENDPOINT) {
  need(SHA256.test(sha256), "Prüfsumme fehlt.");
  const response = await fetch(endpoint + sha256, {
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
    headers: { authorization: `Bearer ${token}`, accept: "image/jpeg, image/png" },
  });
  need(response.ok, `http_${response.status}`);
  need(Number(response.headers.get("content-length") ?? 0) <= FASSUNG_FOTO_MAX_BYTES, "Foto zu groß.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  need(bytes.byteLength <= FASSUNG_FOTO_MAX_BYTES, "Foto zu groß.");
  return bytes;
}

/**
 * Inhalte der Karten für die Seite. Text nur bis KARTE_TEXT_MAX Zeichen, Foto nur, wenn die Bytes geprüft im Speicher sind.
 * Ohne Live-Fassung leer: Die Seite zeigt ihre eingebauten Texte und keine Fotos (eins zu eins).
 */
export function fassungInhalte(state: FassungState, photo: (sha256: string) => FotoEintrag | null): Record<string, KarteInhalt> {
  if (state.source !== "fassung") return {};
  const inhalte: Record<string, KarteInhalt> = {};
  for (const karte of state.karten) {
    const text = karte.text !== null && karte.text.length <= KARTE_TEXT_MAX ? karte.text : null;
    const f = karte.foto && photo(karte.foto.sha256) ? karte.foto : null;
    if (text === null && f === null) continue;
    inhalte[karte.key] = { text, foto: f ? { src: FASSUNG_FOTO_PFAD + f.sha256, alt: f.alt, width: f.width, height: f.height } : null };
  }
  for (const { key, foto: f } of state.fotos ?? [])
    if (photo(f.sha256)) inhalte[key] = { text: null, foto: { src: FASSUNG_FOTO_PFAD + f.sha256, alt: f.alt, width: f.width, height: f.height } };
  return inhalte;
}

/** Antwort der Bild-Route der Webseite. Adresse = Prüfsumme, daher dürfen Browser einen Tag zwischenspeichern. */
/** Platzhalter {preis:<paket>} durch den Grundpreis derselben Fassung ersetzen. Unbekanntes Paket: Text fällt weg. */
export function preisEinsetzen(text: string, model: PriceModel): string | null {
  let ok = true;
  const out = text.replace(PLATZHALTER, (match) => {
    const pkg = (model.packages as Record<string, { basePriceEur: number } | undefined>)[match.slice(7, -1)];
    if (!pkg) {
      ok = false;
      return match;
    }
    return `${pkg.basePriceEur.toLocaleString("de-DE")} €`;
  });
  return ok ? out : null;
}

export type SeitenInhalte = { texte: Record<string, string>; faq: FassungFaq[] };
export const KEINE_SEITENINHALTE: SeitenInhalte = { texte: {}, faq: [] };

/** Etappe 7T: Texte und FAQ für /konfigurator, Preise aus derselben Fassung eingesetzt. Ohne Fassung: leer (eingebaute Texte). */
export function fassungSeitenInhalte(state: FassungState): SeitenInhalte {
  if (state.source !== "fassung") return KEINE_SEITENINHALTE;
  const texte: Record<string, string> = {};
  for (const { key, text } of state.texte ?? []) {
    const value = preisEinsetzen(text, state.priceModel);
    if (value) texte[key] = value;
  }
  const faq: FassungFaq[] = [];
  for (const item of state.faq ?? []) {
    const frage = preisEinsetzen(item.frage, state.priceModel);
    const antwort = preisEinsetzen(item.antwort, state.priceModel);
    if (frage && antwort) faq.push({ frage, antwort });
  }
  return { texte, faq };
}

/** FAQPage-Markup aus der veröffentlichten FAQ (kein Review- oder Sterne-Markup). */
export function faqSchema(faq: FassungFaq[]) {
  if (faq.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((item) => ({ "@type": "Question", name: item.frage, acceptedAnswer: { "@type": "Answer", text: item.antwort } })),
  };
}

export function fassungBildResponse(sha256: string, entry: FotoEintrag | null, method: string) {
  const base = { "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin" };
  if (!SHA256.test(sha256) || !entry) return new Response(null, { status: 404, headers: { ...base, "Cache-Control": "no-store" } });
  return new Response(method === "HEAD" ? null : new Uint8Array(entry.bytes), {
    status: 200,
    headers: { ...base, "Content-Type": entry.mime, "Content-Length": String(entry.bytes.byteLength), "Cache-Control": "public, max-age=86400" },
  });
}

export type OfferFacts = {
  /** Freigabe-Nummer und Zeitpunkt der veröffentlichten Fassung; `null` = eingebauter Stand. */
  revision: number | null;
  publishedAt: string | null;
  offers: { key: Angebot["pakete"][number]["id"]; label: string; priceEur: number; from: boolean }[];
};

/** Pakete, Express und Empfehlungen aus der Fassung, sonst der eingebaute Stand. Platzhalter für Preise sind eingesetzt. */
export function fassungAngebot(state: FassungState): Angebot {
  if (state.source !== "fassung" || !state.angebot) return ANGEBOT;
  const text = (value: string | null) => (value && preisEinsetzen(value, state.priceModel)) || "";
  const { pakete, ziele, empfehlungen, express, extras, partner, holBring, ...rest } = state.angebot;
  return {
    ...rest,
    pakete: pakete.map((p) => ({ ...p, text: text(p.text), enthalten: p.enthalten.map(text).filter(Boolean) })),
    ziele: ziele.map((x) => ({ ...x, text: text(x.text) })),
    holBring: { ...holBring, text: text(holBring.text) || ANGEBOT.holBring.text },
    empfehlungen: empfehlungen.map((x) => ({ ...x, text: text(x.text) })),
    express: express.map((x) => ({ ...x, text: text(x.text) })),
    extras: extras.map((x) => ({ ...x, text: text(x.text) })),
    partner: partner.map((x) => ({ ...x, text: text(x.text) })),
  };
}

/** Eine Quelle für Schema und llms.txt: die veröffentlichte Fassung, sonst die eingebauten V10-Preise. */
export function fassungOfferFacts(state: FassungState): OfferFacts {
  const { packages } = state.source === "fassung" ? state.priceModel : (PRICE_MODEL_V10 as PriceModel);
  return {
    revision: state.source === "fassung" ? state.revision : null,
    publishedAt: state.source === "fassung" ? state.publishedAt : null,
    offers: fassungAngebot(state).pakete.map(({ id: key, titel }) => ({
      key,
      label: titel,
      priceEur: packages[key].basePriceEur,
      from: packages[key].listedAsFrom === true,
    })),
  };
}

export function offerSchema(facts: OfferFacts) {
  return facts.offers.map((offer) => ({
    "@type": "Offer",
    name: offer.label,
    priceCurrency: "EUR",
    priceSpecification: {
      "@type": "PriceSpecification",
      price: String(offer.priceEur),
      priceCurrency: "EUR",
      ...(offer.from ? { minPrice: String(offer.priceEur) } : {}),
    },
  }));
}

export function llmsPriceSection(facts: OfferFacts) {
  const lines = facts.offers.map((o) => `- ${o.label}: ${o.from ? "ab " : ""}${o.priceEur} € (Kompaktklasse, guter Zustand)`);
  return [
    facts.publishedAt ? `## Preise (Freigabe ${facts.revision}, ${facts.publishedAt.slice(0, 10)})` : "## Preise",
    ...lines,
    "- Starke Verschmutzung: Richtwert, verbindlicher Preis nach Prüfung des Fahrzeugs.",
    "- Luxusfahrzeuge und Oldtimer: Preis nach persönlicher Prüfung.",
  ].join("\n");
}

/** Schema für den Konfigurator: Angebote aus derselben Quelle wie llms.txt. */
export function fassungServiceSchema(state: FassungState, business: { name: string; url: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "Fahrzeugaufbereitung",
    serviceType: "Fahrzeugaufbereitung",
    provider: { "@type": "AutomotiveBusiness", name: business.name, url: business.url },
    offers: offerSchema(fassungOfferFacts(state)),
  };
}

/** Seiten, deren Inhalt aus der veröffentlichten Fassung kommt. */
const FASSUNG_SEITEN = new Set(["/konfigurator"]);

/** Nach einer Veröffentlichung im Panel trägt die Sitemap für diese Seiten das neue Datum. Ohne Fassung bleibt sie byte-gleich. */
export function fassungSitemap(xml: string, state: FassungState, origin: string, geaendert: string[] = []) {
  if (state.source !== "fassung") return xml;
  const seiten = new Set([...FASSUNG_SEITEN, ...geaendert]);
  const tag = state.publishedAt.slice(0, 10);
  return xml.replace(/<loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g, (eintrag, loc: string, stand: string | undefined) =>
    loc.startsWith(origin) && seiten.has(loc.slice(origin.length)) && !(stand && stand >= tag)
      ? `<loc>${loc}</loc><lastmod>${tag}</lastmod>`
      : eintrag,
  );
}

export async function fassungSitemapResponse(response: Response, state: FassungState, origin: string, geaendert: string[] = []) {
  if (state.source !== "fassung" || !response.ok) return response;
  // Kopie lesen: Geht etwas schief, bleibt die ursprüngliche Antwort unberührt.
  const xml = fassungSitemap(await response.clone().text(), state, origin, geaendert);
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(xml, { status: response.status, headers });
}

let shared: ReturnType<typeof createFassungReader> | null = null;
/** Prozessweiter Leser. Ohne HUB_SYNC_TOKEN fragt er nie und bleibt beim eingebauten Stand. */
export function sharedFassungReader(speicher: Pick<Parameters<typeof createFassungReader>[0], "load" | "save" | "onChange"> = {}) {
  const token = process.env.HUB_SYNC_TOKEN?.trim() ?? "";
  shared ??= createFassungReader({
    secret: token,
    fetchRaw: () => fetchFassungFromPanel(token),
    fetchPhoto: (sha256) => fetchPhotoFromPanel(token, sha256),
    ...speicher,
  });
  return shared;
}
