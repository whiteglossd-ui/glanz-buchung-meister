import { randomInt } from "node:crypto";
import { PRICE_MODEL_V10 } from "./price-engine-v10.mjs";
import type { FassungState, PriceModel } from "./fassung.server.ts";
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

export function konfiguratorStand(env: { KONFIGURATOR_VORSCHAU?: string }, fassung: FassungState, isolatedCi?: boolean) {
  const modus = konfiguratorModus(env, fassung, isolatedCi);
  if (modus === "aus") return { modus, priceModel: null, revision: null };
  if (modus === "live" && fassung.source === "fassung")
    return { modus, priceModel: fassung.priceModel, revision: fassung.revision };
  return { modus, priceModel: PRICE_MODEL_V10 as PriceModel, revision: null };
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
