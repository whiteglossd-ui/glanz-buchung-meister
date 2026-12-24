import { getStoredConsent } from "./consent.ts";

/**
 * META PIXEL (Datensatz 1057840383604376)
 * ---------------------------------------
 * Lars-Entscheidung vom 22.12.2026: Meta-Pixel auf der Webseite, aber nur nach
 * Einwilligung (§ 25 Abs. 1 TDDDG, Art. 6 Abs. 1 lit. a DSGVO).
 *
 * - Vor „Akzeptieren“ lädt die Seite kein Meta-Skript, also setzt Meta auch
 *   kein `_fbp`-Cookie. `loadMetaPixel()` ist der einzige Ladeort.
 * - Geladen wird nur auf white-gloss.de und www.white-gloss.de. Vorschau,
 *   CI und lokale Läufe senden so nie Ereignisse an den echten Datensatz.
 * - Kein Advanced Matching: `init` bekommt keine Kundendaten. `autoConfig`
 *   aus, damit das Pixel keine Klick- und Seitendaten selbst einsammelt.
 *   Der automatische erweiterte Abgleich ist zusätzlich im Events Manager
 *   auszuschalten (Einstellung bei Meta, nicht im Code steuerbar).
 * - Seitenaufrufe nach Seitenwechsel sendet Metas eigener Verlaufs-Hook.
 *   `disablePushState` bleibt aus: damit fielen laut Test alle weiteren
 *   PageViews der Sitzung weg.
 * - Keine Ereignisse auf Seiten mit Vorgangsnummer, Zugangsschlüssel oder
 *   Anmeldung (`/auftragsstatus`, `/danke`, `/login`, `/admin`).
 * - Vor einem Wechsel innerhalb der Seite auf eine dieser Seiten pausiert
 *   `pauseMetaPixel()` das Pixel mit `consent revoke`. Laut fbevents.js stellt
 *   Meta danach jeden Befehl, auch die automatische PageView, nur noch in
 *   die Warteschlange und sendet erst nach `grant`. Ein `grant` gibt es in
 *   dieser Sitzung nicht mehr, die Adresse mit Vorgangsnummer erreicht Meta nie.
 * - Ereignisse: PageView, ViewContent (Paketseiten), Lead (gespeicherte
 *   Terminanfrage), Contact (Telefon-/WhatsApp-Klick). Ohne Kontaktdaten,
 *   ohne Vorgangsnummer, ohne Ziel-Links.
 */

type MetaFbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[];
  push?: unknown;
  loaded?: boolean;
  version?: string;
  disablePushState?: boolean;
};

declare global {
  interface Window {
    fbq?: MetaFbq;
    _fbq?: MetaFbq;
  }
}

export const DEFAULT_META_PIXEL_ID = "1057840383604376";
export const META_PIXEL_SCRIPT = "https://connect.facebook.net/en_US/fbevents.js";
/** Nur die echte Webseite. Jede andere Adresse (Vorschau, CI, lokal) lädt nichts. */
export const META_PIXEL_HOSTS: readonly string[] = ["white-gloss.de", "www.white-gloss.de"];
/** Muss zu `packageSlug` in src/data/site.ts passen (Test prüft das). */
export const META_PACKAGE_SLUGS: readonly string[] = ["classic", "signature", "ceramic", "high-end"];

const PIXEL_ID_PATTERN = /^\d{15,16}$/;
const BLOCKED_PATH = /^\/(?:admin|login|auftragsstatus|danke)(?:\/|$)/;
const PACKAGE_PATH = /^\/pakete\/([a-z-]+)\/?$/;
const META_COOKIE = /^_fb[pc]$/;
// Laut unabhängiger Messung legt fbevents.js diese zwei Schlüssel im Browser ab.
const META_STORAGE_KEYS = ["lastExternalReferrer", "lastExternalReferrerTime"];

export type MetaLeadSource = "terminanfrage" | "fotoanfrage" | "rundum-service" | "konfigurator";

let pixelLoaded = false;
// Nach pauseMetaPixel(): bis zum nächsten Seitenladen gesperrt, kein grant.
let paused = false;
let viewedPackage: string | null = null;
// Kein Browser-Speicher vor der Einwilligung: offene Leads leben nur in dieser Seitensitzung.
const pendingLeads = new Map<string, MetaLeadSource>();
const sentLeads = new Set<string>();

/** Datensatz-ID aus `VITE_META_PIXEL_ID`. „off“, „false“, „0“, „none“ schalten das Pixel ab. */
export function resolveMetaPixelId(raw?: string | null): string | null {
  if (raw === "false" || raw === "0" || raw === "none" || raw === "off") return null;
  const candidate = raw ? raw.trim() : "";
  if (!candidate) return DEFAULT_META_PIXEL_ID;
  return PIXEL_ID_PATTERN.test(candidate) ? candidate : DEFAULT_META_PIXEL_ID;
}

export function metaPixelPathAllowed(pathname: string): boolean {
  return !BLOCKED_PATH.test(pathname);
}

export function isMetaPixelLoaded(): boolean {
  return pixelLoaded;
}

function canSend(): boolean {
  return (
    pixelLoaded &&
    !paused &&
    typeof window !== "undefined" &&
    getStoredConsent() === "accepted" &&
    metaPixelPathAllowed(window.location.pathname) &&
    typeof window.fbq === "function"
  );
}

function send(...args: unknown[]): boolean {
  if (!canSend()) return false;
  try {
    window.fbq?.(...args);
    return true;
  } catch {
    // Messung darf nie eine gespeicherte Anfrage oder einen Link stören.
    return false;
  }
}

/** Metas Basis-Code als Modul: Warteschlange, bis fbevents.js geladen ist. */
function ensureFbq(): MetaFbq {
  if (typeof window.fbq === "function") return window.fbq;
  const fbq: MetaFbq = function (this: unknown) {
    // Metas Protokoll erwartet Arguments-Objekte in der Warteschlange.
    // eslint-disable-next-line prefer-rest-params -- Required by Meta's base code.
    const args = arguments as unknown as unknown[];
    if (fbq.callMethod) Reflect.apply(fbq.callMethod, fbq, args);
    else fbq.queue?.push(args);
  };
  if (!window._fbq) window._fbq = fbq;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];
  window.fbq = fbq;
  return fbq;
}

function flushLeads(): void {
  for (const [reference, source] of pendingLeads) {
    if (!send("track", "Lead", { content_category: source })) return;
    pendingLeads.delete(reference);
    sentLeads.add(reference);
  }
}

/**
 * Lädt das Meta-Pixel, nur mit Einwilligung, nur auf der echten Webseite und
 * nicht auf gesperrten Seiten. Mehrfache Aufrufe laden das Skript einmal.
 */
export function loadMetaPixel(options?: { pixelId?: string | null; hostname?: string }): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  if (getStoredConsent() !== "accepted") return false;
  const pixelId =
    options && options.pixelId !== undefined
      ? options.pixelId
      : resolveMetaPixelId(import.meta.env?.VITE_META_PIXEL_ID);
  if (!pixelId) return false;
  if (!META_PIXEL_HOSTS.includes(options?.hostname ?? window.location.hostname)) return false;
  if (!metaPixelPathAllowed(window.location.pathname)) return false;
  if (paused) return false;

  if (!pixelLoaded) {
    const fbq = ensureFbq();
    const script = document.createElement("script");
    script.async = true;
    script.src = META_PIXEL_SCRIPT;
    document.head.appendChild(script);
    fbq("set", "autoConfig", false, pixelId);
    fbq("init", pixelId);
    fbq("track", "PageView");
    pixelLoaded = true;
  }
  trackMetaPackageView(window.location.pathname);
  flushLeads();
  return true;
}

/** ViewContent auf /pakete/classic, /pakete/signature, /pakete/ceramic. Einmal je Aufruf. */
export function trackMetaPackageView(pathname: string): boolean {
  const slug = PACKAGE_PATH.exec(pathname)?.[1] ?? null;
  if (!slug || !META_PACKAGE_SLUGS.includes(slug)) {
    viewedPackage = null;
    return false;
  }
  if (viewedPackage === slug) return false;
  if (!send("track", "ViewContent", { content_type: "product", content_ids: [slug], content_name: slug })) return false;
  viewedPackage = slug;
  return true;
}

/** Bei jedem Seitenwechsel: noch nicht geladen → laden versuchen, sonst Paketseite melden. */
export function syncMetaPixelRoute(pathname: string): void {
  if (paused) return;
  if (!pixelLoaded) {
    loadMetaPixel();
    return;
  }
  trackMetaPackageView(pathname);
  flushLeads();
}

/**
 * Vor einer Navigation innerhalb der Seite auf eine gesperrte Seite aufrufen
 * (z. B. /danke?vorgang=WG-…). Offene Leads vorher senden lassen.
 */
export function pauseMetaPixel(): void {
  if (!pixelLoaded || paused || typeof window === "undefined") return;
  paused = true;
  try {
    const fbq = window.fbq;
    if (fbq && !fbq.callMethod) {
      // fbevents.js lief noch nicht: Die Warteschlange würde erst auf der Danke-Seite
      // abgearbeitet, mit deren Adresse. Lieber verwerfen (auch einen offenen Lead).
      if (fbq.queue) fbq.queue.length = 0;
      return;
    }
    fbq?.("consent", "revoke");
  } catch {
    /* Die Navigation darf nicht an der Messung scheitern. */
  }
}

/** Nur nachdem der Server die Anfrage gespeichert und eine WG-Nummer geliefert hat. */
export function queueMetaLead(reference: string, source: MetaLeadSource): void {
  if (typeof window === "undefined" || !/^WG-\d+$/.test(reference)) return;
  if (getStoredConsent() === "rejected" || sentLeads.has(reference)) return;
  pendingLeads.set(reference, source);
  flushLeads();
}

/** Kontaktabsicht. Keine Nummer, kein Link, nur der Kanal. */
export function trackMetaContact(channel: "phone" | "whatsapp"): boolean {
  return send("track", "Contact", { content_category: channel });
}

/** Widerruf: Pixel stumm schalten, Meta-Cookies löschen. Der Aufrufer lädt neu, wenn `true`. */
export function stopMetaPixel(): boolean {
  pendingLeads.clear();
  if (typeof window === "undefined") return false;
  const wasLoaded = pixelLoaded;
  if (wasLoaded) {
    try {
      window.fbq?.("consent", "revoke");
    } catch {
      /* Widerruf und Neuladen müssen auch gelingen, wenn das Pixel wirft. */
    }
    window.fbq = () => {};
  }
  pixelLoaded = false;
  paused = false;
  viewedPackage = null;
  if (typeof document !== "undefined") {
    const host = window.location.hostname;
    const domains = ["", ...host.split(".").map((_, i) => host.split(".").slice(i).join("."))];
    for (const cookie of document.cookie.split(";")) {
      const name = cookie.split("=")[0].trim();
      if (!META_COOKIE.test(name)) continue;
      for (const domain of domains) {
        document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax${domain ? `; Domain=${domain}` : ""}`;
      }
    }
  }
  try {
    for (const key of META_STORAGE_KEYS) window.localStorage?.removeItem(key);
  } catch {
    /* Gesperrter Speicher darf den Widerruf nicht aufhalten. */
  }
  return wasLoaded;
}

/** Nur für Tests: setzt den internen Zustand zurück. */
export function __resetMetaPixelStateForTests(): void {
  pixelLoaded = false;
  paused = false;
  viewedPackage = null;
  pendingLeads.clear();
  sentLeads.clear();
}
