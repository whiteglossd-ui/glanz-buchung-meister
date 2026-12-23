import { PRICE_MODEL_V10 } from "./price-engine-v10.mjs";
import {
  KEINE_SEITENINHALTE,
  fassungBausteine,
  faqSchema,
  fassungInhalte,
  fassungSeitenInhalte,
  fassungServiceSchema,
  type FassungState,
  type FotoEintrag,
  type PriceModel,
} from "./fassung.server.ts";
import { probeBausteine, probeInhalte, probeSeitenInhalte } from "./fassung-probe.server.ts";
import { site } from "../data/site.ts";
import { pruefeAnfrage, type GepruefteAnfrage } from "./konfigurator.model.ts";
import type { Baustein } from "./konfigurator-bausteine.mjs";
import type { PanelHandoff } from "./panel-intake.ts";
import { isIsolatedGithubCi } from "../../scripts/hosting-policy.mjs";

/** Beispiel-Inhalte (`?probe=fassung`) gibt es nur im isolierten GitHub-Prüflauf, nie auf dem Webseiten-Server. */
export const probeErlaubt = (env: { KONFIGURATOR_PROBE?: string }, isolatedCi: boolean = isIsolatedGithubCi()) =>
  env.KONFIGURATOR_PROBE === "1" && isolatedCi;

/**
 * Stand der Seite (live seit der Freigabe von Lars, 22.12.2026). Preise, Texte, Fotos und FAQ kommen aus der im Panel
 * veröffentlichten Fassung. Ohne Fassung gelten die eingebauten V10-Preise und die eingebauten Texte.
 */
export function konfiguratorStand(
  env: { KONFIGURATOR_PROBE?: string },
  fassung: FassungState,
  isolatedCi?: boolean,
  options: { probe?: boolean; photo?: (sha256: string) => FotoEintrag | null } = {},
) {
  const probe = options.probe === true && probeErlaubt(env, isolatedCi);
  const seite = probe ? probeSeitenInhalte() : fassungSeitenInhalte(fassung);
  return {
    priceModel: fassung.source === "fassung" ? fassung.priceModel : (PRICE_MODEL_V10 as PriceModel),
    bausteine: probe ? probeBausteine() : fassungBausteine(fassung, options.photo ?? (() => null)),
    revision: fassung.source === "fassung" ? fassung.revision : null,
    inhalte: probe ? probeInhalte() : fassungInhalte(fassung, options.photo ?? (() => null)),
    schema: fassungServiceSchema(fassung, { name: site.name, url: site.origin }),
    seite: seite.faq.length || Object.keys(seite.texte).length ? seite : KEINE_SEITENINHALTE,
    // Beispiel-FAQ bekommt kein Markup.
    faqSchema: probe ? null : faqSchema(seite.faq),
  };
}

/**
 * Anfrage prüfen und übergeben. Der Server rechnet den Preis selbst neu.
 * `uebergabe` speichert zuerst dauerhaft und gibt dann den Stand der Übergabe an das Panel zurück.
 */
export async function bearbeiteKonfiguratorAnfrage(
  raw: unknown,
  options: { model: PriceModel; bausteine: readonly Baustein[]; uebergabe: (anfrage: GepruefteAnfrage) => Promise<PanelHandoff>; now?: Date },
) {
  const geprueft = pruefeAnfrage(raw, options.model, options.bausteine, options.now);
  const { reference, panelSaved, emailStatus } = await options.uebergabe(geprueft);
  return {
    referenz: reference,
    panelSaved,
    emailStatus,
    preisText: geprueft.zusammenfassung.preisText,
  };
}
