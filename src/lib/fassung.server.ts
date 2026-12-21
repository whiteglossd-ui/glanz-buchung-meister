import { createHmac, timingSafeEqual } from "node:crypto";
import { validatePriceModel } from "./price-engine-v10.mjs";

/**
 * Etappe 3: veröffentlichte Fassung aus der Panel-Zentrale (Protokoll neben `white-gloss-catalog/v1`).
 * Das Panel signiert den Text mit dem Website-Schlüssel (HMAC-SHA-256, wie der Katalog-Kanal).
 * Leser-Reihenfolge: gültige Lesekopie → letzte gültige Lesekopie → eingebauter Stand.
 * Solange das V10-Gate im Panel zu ist, sendet das Panel immer „live: keiner“, die Webseite bleibt beim eingebauten Stand.
 */
export const FASSUNG_PROTOCOL = "white-gloss-fassung/v1" as const;
export const FASSUNG_MAX_BYTES = 512 * 1024;
export const FASSUNG_HEADER = "x-white-gloss-fassung";
export const FASSUNG_ENDPOINT = "https://panel.white-gloss.de/api/website/fassung";

export type PriceModel = import("./price-engine-v10.mjs").PriceModelV10;
export type FassungLive = { revision: number; payloadHash: string; publishedAt: string; priceModel: PriceModel };
export type Fassung = { protocol: typeof FASSUNG_PROTOCOL; issuedAt: string; gate: { open: boolean }; live: FassungLive | null };
export type FassungState =
  | { source: "fassung"; revision: number; publishedAt: string; priceModel: PriceModel }
  | { source: "eingebaut" };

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

/** Prüft Signatur, Größe und Aufbau. Wirft bei allem, was nicht genau dem Vertrag entspricht. */
export function verifyFassung(raw: string, signature: string, secret: string): Fassung {
  need(typeof secret === "string" && secret.length >= 32, "Website-Schlüssel fehlt oder ist zu kurz.");
  need(typeof raw === "string" && Buffer.byteLength(raw) <= FASSUNG_MAX_BYTES, "Fassung zu groß.");
  need(/^[a-f0-9]{64}$/.test(signature), "Signatur fehlt.");
  const expected = createHmac("sha256", secret).update(raw).digest();
  need(timingSafeEqual(expected, Buffer.from(signature, "hex")), "Signatur passt nicht.");
  const data = JSON.parse(raw) as Fassung;
  need(exactKeys(data, ["protocol", "issuedAt", "gate", "live"]), "Unbekannter Aufbau.");
  need(data.protocol === FASSUNG_PROTOCOL, "Falsches Protokoll.");
  need(isTimestamp(data.issuedAt), "Zeitstempel fehlt.");
  need(exactKeys(data.gate, ["open"]) && typeof data.gate.open === "boolean", "Gate-Angabe fehlt.");
  if (data.live === null) return data;
  need(data.gate.open === true, "Bei geschlossenem Gate gibt es keine Live-Fassung.");
  const live = data.live;
  need(exactKeys(live, ["revision", "payloadHash", "publishedAt", "priceModel"]), "Unbekannter Aufbau der Fassung.");
  need(Number.isSafeInteger(live.revision) && live.revision >= 1, "Freigabe-Nummer fehlt.");
  need(/^[a-f0-9]{64}$/.test(live.payloadHash), "Prüfsumme fehlt.");
  need(isTimestamp(live.publishedAt), "Freigabezeit fehlt.");
  validatePriceModel(live.priceModel);
  need(live.priceModel.version === "V10", "Nur V10-Fassungen.");
  return data;
}

type Fetcher = () => Promise<{ raw: string; signature: string }>;

/**
 * Hält die Lesekopie im Prozess. Seitenaufrufe warten nie auf das Panel (D73): `current()` antwortet sofort,
 * `maybeRefresh()` fragt höchstens einmal je Frist. Fehler, falsche Signatur oder Panel-Ausfall ersetzen nichts.
 */
export function createFassungReader(options: { secret: string; fetchRaw: Fetcher; now?: () => number; ttlMs?: number }) {
  const now = options.now ?? Date.now;
  const ttl = options.ttlMs ?? 5 * 60_000;
  let state: FassungState = { source: "eingebaut" };
  let checkedAt = Number.NEGATIVE_INFINITY;
  let running: Promise<void> | null = null;
  async function refresh() {
    checkedAt = now();
    if (options.secret.length < 32) return;
    try {
      const { raw, signature } = await options.fetchRaw();
      const fassung = verifyFassung(raw, signature, options.secret);
      state = fassung.live
        ? { source: "fassung", revision: fassung.live.revision, publishedAt: fassung.live.publishedAt, priceModel: fassung.live.priceModel }
        : { source: "eingebaut" };
    } catch {
      // Letzte gültige Lesekopie bleibt; ohne sie gilt der eingebaute Stand.
    }
  }
  return {
    current: () => state,
    refresh,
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

const PACKAGE_ORDER = ["classic", "signature", "ceramic", "leasing"] as const;
export type OfferFacts = {
  revision: number;
  publishedAt: string;
  offers: { key: (typeof PACKAGE_ORDER)[number]; label: string; priceEur: number; from: boolean }[];
};

/** Eine Quelle für Schema, llms.txt und Sitemap. `null` = eingebauter Stand gilt unverändert. */
export function fassungOfferFacts(state: FassungState): OfferFacts | null {
  if (state.source !== "fassung") return null;
  const packages = state.priceModel.packages;
  return {
    revision: state.revision,
    publishedAt: state.publishedAt,
    offers: PACKAGE_ORDER.map((key) => ({
      key,
      label: packages[key].label,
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
    `## Preise (Freigabe ${facts.revision}, ${facts.publishedAt.slice(0, 10)})`,
    ...lines,
    "- Starke Verschmutzung: Richtwert, verbindlicher Preis nach Prüfung des Fahrzeugs.",
    "- Luxusfahrzeuge und Oldtimer: Preis nach persönlicher Prüfung.",
  ].join("\n");
}

/** Der Konfigurator steht erst mit einer Live-Fassung in der Sitemap (Gate zu: Seite bleibt noindex). */
export function fassungSitemapPaths(state: FassungState) {
  return state.source === "fassung" ? ["/konfigurator"] : [];
}

/** Hängt Pfade aus der Fassung an die Sitemap an. Ohne Live-Fassung bleibt die Sitemap byte-gleich. */
export function appendFassungSitemap(xml: string, paths: string[], origin: string) {
  if (!paths.length) return xml;
  const entries = paths.filter((path) => !xml.includes(`<loc>${origin}${path}</loc>`)).map((path) => `<url><loc>${origin}${path}</loc></url>`);
  return entries.length ? xml.replace("</urlset>", `${entries.join("")}</urlset>`) : xml;
}

let shared: ReturnType<typeof createFassungReader> | null = null;
/** Prozessweiter Leser. Ohne HUB_SYNC_TOKEN fragt er nie und bleibt beim eingebauten Stand. */
export function sharedFassungReader() {
  const token = process.env.HUB_SYNC_TOKEN?.trim() ?? "";
  shared ??= createFassungReader({
    secret: process.env.KONFIGURATOR_VORSCHAU === "1" ? "" : token,
    fetchRaw: () => fetchFassungFromPanel(token),
  });
  return shared;
}
