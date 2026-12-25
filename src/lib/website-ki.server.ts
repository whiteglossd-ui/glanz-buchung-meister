import { HILFE_FRAGE_MAX, sucheAntwort, type HilfeEintrag, type HilfeErgebnis } from "./hilfe.ts";
import { pruefeFotoVorschlag } from "./auto-text.ts";
import { marken } from "./fahrzeugerkennung.mjs";
import { fahrzeugliste } from "./fahrzeugliste.mjs";

/**
 * Verbindung zur KI-Zentrale im Panel. Nur vom Server, nie aus dem Browser. Der KI-Schlüssel liegt nur im Panel.
 * Fällt das Panel aus oder ist der Schalter aus, arbeitet die Hilfe allein mit der eingebauten Suche weiter.
 */
const ENDPUNKT = "https://panel.white-gloss.de/api/website/";
export type KiStand = { an: boolean; extern: boolean; foto: boolean };
/** Ohne Panel-Antwort: Die eingebaute Suche ist an, alles mit KI ist aus. */
export const OHNE_PANEL: KiStand = { an: true, extern: false, foto: false };
export const MESSWERTE = ["besuch", "konfigurator_start", "konfigurator_uebersicht", "ki_frage", "ki_ohne_antwort"] as const;
export type Messwert = (typeof MESSWERTE)[number];
export type Senden = (pfad: "ki" | "messung", body?: unknown, timeoutMs?: number) => Promise<unknown>;

export function createWebsiteKi({ senden, now = Date.now, ttlMs = 60_000 }: { senden: Senden | null; now?: () => number; ttlMs?: number }) {
  let stand = OHNE_PANEL;
  let geprueft = Number.NEGATIVE_INFINITY;
  let laeuft: Promise<void> | null = null;
  const zaehler = new Map<Messwert, number>();

  async function lade() {
    geprueft = now();
    if (!senden) return;
    try {
      const x = (await senden("ki", undefined, 4000)) as Partial<Record<"v" | "an" | "extern" | "foto", unknown>> | null;
      if (x?.v === 1) stand = { an: x.an === true, extern: x.an === true && x.extern === true, foto: x.an === true && x.extern === true && x.foto === true };
    } catch {
      // Das Panel antwortet nicht: keine KI. Ein ausgeschalteter Bereich bleibt aus.
      stand = { ...stand, extern: false, foto: false };
    }
  }
  /** Seiten warten nie auf das Panel: Sie bekommen den letzten Stand, die Abfrage läuft nebenher. */
  function aktuell(): KiStand {
    if (now() - geprueft >= ttlMs) laeuft ??= lade().finally(() => { laeuft = null; });
    return stand;
  }
  return {
    aktuell,
    lade,
    zaehle(was: Messwert) {
      zaehler.set(was, Math.min(10_000, (zaehler.get(was) ?? 0) + 1));
    },
    /** Nur Summen, keine Fragen, keine Adressen, keine Kennungen. Misslingt es, bleiben die Zahlen für den nächsten Versuch. */
    async sendeZaehler() {
      if (!senden || zaehler.size === 0) return;
      const paket = Object.fromEntries(zaehler);
      zaehler.clear();
      try {
        await senden("messung", paket, 4000);
      } catch {
        for (const [was, n] of Object.entries(paket)) zaehler.set(was as Messwert, Math.min(10_000, (zaehler.get(was as Messwert) ?? 0) + n));
      }
    },
    async frage(roh: string, liste: readonly HilfeEintrag[]): Promise<HilfeErgebnis & { ki: boolean }> {
      const frage = roh.trim().slice(0, HILFE_FRAGE_MAX);
      if (!aktuell().an) return { art: "unbekannt", eintraege: [], ki: false };
      this.zaehle("ki_frage");
      const lokal = sucheAntwort(frage, liste);
      if (lokal.art === "antwort") return { ...lokal, ki: false };
      if (stand.extern && senden && frage.length >= 3) {
        try {
          const auswahl = liste.slice(0, 200).map((x, i) => ({ id: `f${i}`, frage: x.q.slice(0, 300) }));
          const { id } = ((await senden("ki", { art: "frage", frage, liste: auswahl }, 9000)) ?? {}) as { id?: unknown };
          const treffer = typeof id === "string" && /^f\d{1,3}$/.test(id) ? liste.slice(0, 200)[Number(id.slice(1))] : undefined;
          if (treffer) return { art: "antwort", eintraege: [treffer], ki: true };
        } catch {
          // KI antwortet nicht: Es gilt das Ergebnis der eingebauten Suche.
        }
      }
      if (lokal.art === "unbekannt") this.zaehle("ki_ohne_antwort");
      return { ...lokal, ki: false };
    },
    async foto(bild: string, mime: "image/jpeg" | "image/png") {
      if (!aktuell().foto || !senden) return null;
      try {
        return pruefeFotoVorschlag(fahrzeugliste(), await senden("ki", { art: "foto", bild, mime, marken: marken(fahrzeugliste()) }, 12_000));
      } catch {
        return null;
      }
    },
  };
}

function panelSenden(token: string): Senden {
  return async (pfad, body, timeoutMs = 5000) => {
    const response = await fetch(ENDPUNKT + pfad, {
      method: body === undefined ? "GET" : "POST",
      redirect: "error",
      signal: AbortSignal.timeout(timeoutMs),
      headers: { authorization: `Bearer ${token}`, accept: "application/json", ...(body === undefined ? {} : { "content-type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`http_${response.status}`);
    return response.json();
  };
}

let gemeinsam: ReturnType<typeof createWebsiteKi> | null = null;
/** Prozessweit. Ohne HUB_SYNC_TOKEN fragt die Webseite das Panel nie. */
export function websiteKi() {
  if (!gemeinsam) {
    const token = process.env.HUB_SYNC_TOKEN?.trim() ?? "";
    const ki = createWebsiteKi({ senden: token.length >= 32 ? panelSenden(token) : null });
    setInterval(() => void ki.sendeZaehler(), 60_000).unref();
    gemeinsam = ki;
  }
  return gemeinsam;
}

/** Neuer Besuch: Jemand öffnet eine öffentliche Seite von außen im Browser. Seitenwechsel, Bots, Anmeldung und Verwaltung zählen nicht. */
export function istBesuch(request: Request) {
  const h = request.headers;
  return request.method === "GET" && h.get("sec-fetch-dest") === "document" && ["none", "cross-site"].includes(h.get("sec-fetch-site") ?? "") &&
    !/bot|crawl|spider|headless|lighthouse|preview|monitor/i.test(h.get("user-agent") ?? "") &&
    !/^\/(admin|login|api|studio|_)/.test(new URL(request.url).pathname);
}
