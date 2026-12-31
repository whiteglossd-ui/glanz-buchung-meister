import { createHmac, timingSafeEqual } from "node:crypto";
import { checkPriceOverrides, setPrices, type PriceOverrides } from "../data/prices.ts";
import { setPhotoAlts } from "../data/foto-alt.ts";
import { setPanelInhalte } from "../data/panel-inhalte.ts";
import type { Sql } from "./db.ts";
import { sharedFassungReader } from "./fassung.server.ts";
import { panelInhalteAus } from "./panel-inhalte.server.ts";
import { panelNotstand } from "./panel-stand.server.ts";
import { seitenPreise } from "./modell-preise.ts";
import type { PriceModelV10 } from "./price-engine-v10.mjs";
import { FOTO_MAX_BYTES, checkFotos, createFotoSync, fotoTexte, type Fotos } from "./webseite-fotos.server.ts";

/**
 * Preise und Fotos, die der Betreiber im Panel für die Webseite veröffentlicht hat.
 * Reihenfolge: gültige Antwort des Panels → zuletzt gespeicherte Fassung in der Datenbank → eingebauter Stand.
 * Das Panel signiert den genauen Text (HMAC-SHA-256 mit dem Website-Schlüssel). Alles, was nicht genau passt,
 * wird verworfen; die Webseite behält dann ihren letzten gültigen Stand.
 */
export const LIVE_PROTOCOL = "white-gloss-webseite/v1";
export const LIVE_ENDPOINT = "https://panel.white-gloss.de/api/website/live";
export const FOTO_ENDPOINT = "https://panel.white-gloss.de/api/website/foto/";
export const LIVE_SIGNATURE_HEADER = "x-white-gloss-signatur";
/** Die Webseite meldet mit jedem Abruf, welche Fassung sie gerade vollständig zeigt. */
export const LIVE_REVISION_HEADER = "x-white-gloss-revision";
export const LIVE_MAX_BYTES = 256 * 1024;

export type LiveFassung = { revision: number; publishedAt: string; preise: PriceOverrides; fotos: Fotos };
export type SignedText = { raw: string; signature: string };

function need(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}

/** Prüft Signatur, Größe und Aufbau. `null` heißt: Im Panel ist noch nichts für die Webseite veröffentlicht. */
export function verifyLive({ raw, signature }: SignedText, secret: string): LiveFassung | null {
  need(secret.length >= 32, "Website-Schlüssel fehlt.");
  need(Buffer.byteLength(raw) <= LIVE_MAX_BYTES, "Fassung zu groß.");
  need(/^[a-f0-9]{64}$/.test(signature), "Signatur fehlt.");
  need(
    timingSafeEqual(createHmac("sha256", secret).update(raw).digest(), Buffer.from(signature, "hex")),
    "Signatur passt nicht.",
  );
  const data = JSON.parse(raw) as { protocol?: unknown; live?: Record<string, unknown> | null };
  need(data?.protocol === LIVE_PROTOCOL && data.live !== undefined, "Falsches Protokoll.");
  if (data.live === null) return null;
  const { revision, publishedAt, preise, fotos } = data.live;
  need(Number.isSafeInteger(revision) && (revision as number) >= 1, "Fassungsnummer fehlt.");
  need(typeof publishedAt === "string" && Number.isFinite(Date.parse(publishedAt)), "Zeitpunkt fehlt.");
  const prices = checkPriceOverrides(preise);
  need(prices, "Preise ungültig.");
  const photos = checkFotos(fotos);
  need(photos, "Fotos ungültig.");
  return { revision: revision as number, publishedAt, preise: prices, fotos: photos };
}

export function createLiveReader(options: {
  secret: string;
  fetchSigned: (revision: number) => Promise<SignedText>;
  load?: () => Promise<SignedText | null>;
  save?: (text: SignedText, revision: number) => Promise<void>;
  apply?: (live: LiveFassung) => void;
  /** Fotos bereitstellen. `false`: noch nicht vollständig, beim nächsten Abruf erneut. */
  syncFotos?: (fotos: Fotos) => Promise<boolean>;
}) {
  const apply = options.apply ?? ((live) => void setPrices(live.preise));
  let current: LiveFassung | null = null;
  let shown = 0;
  let running: Promise<void> | null = null;

  async function pull() {
    const text = await options.fetchSigned(shown);
    const next = verifyLive(text, options.secret);
    // Ein leeres Panel nimmt nichts zurück: Einmal Veröffentlichtes ersetzt nur eine neue Veröffentlichung.
    if (!next) return false;
    if (next.revision !== current?.revision) {
      apply(next);
      current = next;
      await options.save?.(text, next.revision).catch(() => undefined);
    }
    return complete();
  }
  /** Preise gelten sofort, die Fassung gilt erst mit allen Fotos als übernommen. */
  async function complete() {
    if (!current || shown === current.revision) return false;
    const { revision, fotos } = current;
    if (options.syncFotos && !(await options.syncFotos(fotos))) return false;
    shown = revision;
    return true;
  }
  /** Fehler und Ausfälle ändern nichts. Nach einer Übernahme folgt ein zweiter Abruf als Rückmeldung ans Panel. */
  function refresh() {
    if (options.secret.length < 32) return Promise.resolve();
    running ??= pull()
      .then((changed) => (changed ? pull() : false))
      .then(() => undefined, () => undefined)
      .finally(() => {
        running = null;
      });
    return running;
  }
  return {
    current: () => current,
    refresh,
    /** Beim Start: zuerst die gespeicherte Fassung, dann das Panel. */
    async start() {
      if (options.secret.length < 32) return;
      try {
        const saved = await options.load?.();
        const live = saved && verifyLive(saved, options.secret);
        if (live) {
          apply(live);
          current = live;
          // Schon umgerechnete Fotos liegen im Zwischenspeicher und stehen auch ohne Panel bereit.
          await complete().catch(() => false);
        }
      } catch {
        // Gespeicherte Fassung unlesbar: Das Panel liefert gleich die aktuelle.
      }
      await refresh();
    },
  };
}

export async function fetchLiveFromPanel(token: string, revision: number, endpoint = LIVE_ENDPOINT): Promise<SignedText> {
  const response = await fetch(endpoint, {
    redirect: "error",
    signal: AbortSignal.timeout(5_000),
    headers: { authorization: `Bearer ${token}`, accept: "application/json", [LIVE_REVISION_HEADER]: String(revision) },
  });
  need(response.ok, `http_${response.status}`);
  return { raw: await response.text(), signature: response.headers.get(LIVE_SIGNATURE_HEADER) ?? "" };
}

export async function fetchFotoFromPanel(token: string, sha256: string, endpoint = FOTO_ENDPOINT): Promise<Uint8Array> {
  const response = await fetch(endpoint + sha256, {
    redirect: "error",
    signal: AbortSignal.timeout(30_000),
    headers: { authorization: `Bearer ${token}`, accept: "image/jpeg" },
  });
  need(response.ok, `http_${response.status}`);
  need(Number(response.headers.get("content-length") ?? 0) <= FOTO_MAX_BYTES, "Foto zu groß.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  need(bytes.byteLength <= FOTO_MAX_BYTES, "Foto zu groß.");
  return bytes;
}

const AREA = "webseite";
const EVENT = "panel_fassung_uebernommen";
/** Fassung aus „Webseite & Preise“: Preismodell, Texte und Fotos des Preis-Konfigurators. */
export const MODELL_EVENT = "preis_fassung_uebernommen";

/** Eine Zeile je übernommener Fassung im vorhandenen Ereignisprotokoll. Dafür ist keine neue Tabelle nötig. */
export async function saveLive(sql: Sql, { raw, signature }: SignedText, event = EVENT) {
  await sql`insert into automation_events(area,event,context) values(${AREA},${event},${JSON.stringify({ raw, signature })})`;
}
export async function loadLive(sql: Sql, event = EVENT): Promise<SignedText | null> {
  const [row] = await sql<{ context: string }>`
    select context from automation_events where shop_id='white-gloss' and area=${AREA} and event=${event} order by id desc limit 1`;
  return row ? (JSON.parse(row.context) as SignedText) : null;
}

const POLL_MS = 60_000;
/** Länger wartet kein Besucher nach einem Neustart auf das Panel. */
const START_WAIT_MS = 2_500;
let reader: ReturnType<typeof createLiveReader> | undefined;
let started: Promise<void> | undefined;
let modellStand: string | null = null;

/** Vor jeder Antwort des Servers. Wartet nur beim allerersten Aufruf, danach fragt ein Zeitgeber im Hintergrund. */
export function webseiteLiveReady(): Promise<void> {
  if (started) return started;
  const secret = (process.env.HUB_SYNC_TOKEN ?? "").trim();
  const sql = async () => (await import("./db.ts")).getSql();
  let einzelpreise: PriceOverrides = {};
  let modell: PriceModelV10 | null = null;
  const preiseSetzen = () => void setPrices(seitenPreise(modell, einzelpreise));
  const konfigurator = sharedFassungReader({
    notstand: panelNotstand(),
    load: async () => loadLive(await sql(), MODELL_EVENT),
    save: async (text) => saveLive(await sql(), text, MODELL_EVENT),
    onChange: (state) => {
      modell = state.source === "fassung" ? state.priceModel : null;
      modellStand = state.source === "fassung" ? state.publishedAt : null;
      preiseSetzen();
      setPanelInhalte(panelInhalteAus(state));
    },
  });
  const live = (reader = createLiveReader({
    secret,
    fetchSigned: (revision) => fetchLiveFromPanel(secret, revision),
    load: async () => loadLive(await sql()),
    save: async (text) => saveLive(await sql(), text),
    apply: (next) => {
      einzelpreise = next.preise;
      preiseSetzen();
      setPhotoAlts(fotoTexte(next.fotos));
    },
    syncFotos: createFotoSync({ fetchFoto: (sha256) => fetchFotoFromPanel(secret, sha256) }),
  }));
  if (secret.length >= 32) setInterval(() => void Promise.all([live.refresh(), konfigurator.refresh()]), POLL_MS).unref();
  started = Promise.race([
    Promise.all([live.start(), konfigurator.start()]).then(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, START_WAIT_MS).unref()),
  ]);
  return started;
}
/** Zeitpunkt der letzten übernommenen Veröffentlichung, `null` ohne Veröffentlichung im Panel. */
export const webseiteStand = () =>
  [reader?.current()?.publishedAt, modellStand].filter((zeit) => typeof zeit === "string").sort((a, b) => Date.parse(a) - Date.parse(b)).at(-1) ?? null;
