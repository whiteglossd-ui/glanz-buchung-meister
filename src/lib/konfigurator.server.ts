import { randomInt } from "node:crypto";
import { PRICE_MODEL_V10 } from "./price-engine-v10.mjs";
import {
  KEINE_SEITENINHALTE,
  faqSchema,
  fassungInhalte,
  fassungSeitenInhalte,
  fassungServiceSchema,
  type FassungState,
  type FotoEintrag,
  type KarteInhalt,
  type PriceModel,
} from "./fassung.server.ts";
import { probeInhalte, probeSeitenInhalte } from "./fassung-probe.server.ts";
import { site } from "../data/site.ts";
import { pruefeAnfrage } from "./konfigurator.model.ts";
import { isIsolatedGithubCi } from "../../scripts/hosting-policy.mjs";

/**
 * Etappe 4, Server: Wann die Seite den Konfigurator zeigt und wohin eine Anfrage geht.
 * - „vorschau“: nur im isolierten Prüfserver (`KONFIGURATOR_VORSCHAU=1`), V10-Testpreise, nichts wird gesendet.
 * - „live“: erst mit einer veröffentlichten Fassung aus dem Panel (V10-Gate offen). Heute nie.
 * - „aus“: alles andere. Seite sagt „in Vorbereitung“, noindex, nicht in der Sitemap.
 */
export type KonfiguratorModus = "vorschau" | "live" | "aus";
export const PANEL_INTAKE_ENDPOINT = "https://panel.white-gloss.de/api/website/intake";

export function konfiguratorModus(
  env: { KONFIGURATOR_VORSCHAU?: string },
  fassung: FassungState,
  isolatedCi: boolean = isIsolatedGithubCi(),
): KonfiguratorModus {
  // Doppelt gesichert: Der Schalter wirkt nur im isolierten GitHub-Prüflauf, nie auf dem Webseiten-Server.
  if (env.KONFIGURATOR_VORSCHAU === "1" && isolatedCi) return "vorschau";
  return fassung.source === "fassung" ? "live" : "aus";
}

/**
 * Stand der Seite. Etappe 7: dazu Erklärungen und Fotos (`inhalte`) und das Schema, beides nur aus der Live-Fassung.
 * Vorschau zeigt Probe-Inhalte nur auf Wunsch (`probe`), damit beide Bilder entstehen: eins zu eins und mit Fassung.
 */
export function konfiguratorStand(
  env: { KONFIGURATOR_VORSCHAU?: string },
  fassung: FassungState,
  isolatedCi?: boolean,
  options: { probe?: boolean; photo?: (sha256: string) => FotoEintrag | null } = {},
) {
  const modus = konfiguratorModus(env, fassung, isolatedCi);
  const leer: Record<string, KarteInhalt> = {};
  // Etappe 7T: „seite“ = Texte, SEO und FAQ aus der Fassung (leer = eingebaute Texte), „faqSchema“ nur mit veröffentlichter FAQ.
  if (modus === "aus") return { modus, priceModel: null, revision: null, inhalte: leer, schema: null, seite: KEINE_SEITENINHALTE, faqSchema: null };
  if (modus === "live" && fassung.source === "fassung") {
    const seite = fassungSeitenInhalte(fassung);
    return {
      modus,
      priceModel: fassung.priceModel,
      revision: fassung.revision,
      inhalte: fassungInhalte(fassung, options.photo ?? (() => null)),
      schema: fassungServiceSchema(fassung, { name: site.name, url: site.origin }),
      seite,
      faqSchema: faqSchema(seite.faq),
    };
  }
  const seite = options.probe ? probeSeitenInhalte() : KEINE_SEITENINHALTE;
  return { modus, priceModel: PRICE_MODEL_V10 as PriceModel, revision: null, inhalte: options.probe ? probeInhalte() : leer, schema: null, seite, faqSchema: null };
}

/** Nummer für Testanfragen: aus der Uhrzeit, weit über den fortlaufenden echten Anfragenummern. */
export function testAnfrageNummer(now = Date.now()) {
  return now * 1000 + randomInt(1000);
}

type Sender = (url: string, init: RequestInit) => Promise<Response>;

export async function bearbeiteKonfiguratorAnfrage(
  raw: unknown,
  options: { modus: KonfiguratorModus; model: PriceModel | null; token: string; send?: Sender; now?: Date },
) {
  if (options.modus === "aus" || !options.model) throw new Error("Der Konfigurator ist noch nicht freigegeben.");
  const geprueft = pruefeAnfrage(raw, options.model, options.now);
  const antwort = { preisText: geprueft.zusammenfassung.preisText, dauerText: geprueft.zusammenfassung.dauerText };
  if (options.modus === "vorschau") return { status: "vorschau" as const, ...antwort };
  if (options.token.length < 32) throw new Error("Die Übergabe an White Gloss ist gerade nicht eingerichtet.");
  const send = options.send ?? ((url, init) => fetch(url, init));
  const response = await send(PANEL_INTAKE_ENDPOINT, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
    headers: { "content-type": "application/json", authorization: `Bearer ${options.token}` },
    body: JSON.stringify({ inquiry: { id: testAnfrageNummer(), ...geprueft.inquiry } }),
  });
  if (!response.ok) throw new Error("Die Anfrage konnte gerade nicht übergeben werden. Bitte später erneut versuchen.");
  const result = (await response.json()) as { saved?: unknown; reference?: unknown };
  if (result.saved !== true || typeof result.reference !== "string" || !/^(?:WG-\d+|TEST-[0-9a-f]{8})$/.test(result.reference))
    throw new Error("Die Anfrage konnte gerade nicht übergeben werden. Bitte später erneut versuchen.");
  return { status: "gesendet" as const, referenz: result.reference, ...antwort };
}
