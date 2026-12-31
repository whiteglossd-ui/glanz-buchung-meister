import { PANEL_STAND } from "../data/panel-stand.generated.ts";
import { verifyAngebot, type FassungState } from "./fassung.server.ts";
import { validatePriceModel } from "./price-engine-v10.mjs";

type Stand = Omit<Extract<FassungState, { source: "fassung" }>, "source" | "revision" | "inhalte" | "fotos">;

/**
 * Notstand: der letzte im Panel veröffentlichte Stand, fest im Code. Reihenfolge der Quellen:
 * Panel → gespeicherte Fassung in der Datenbank → dieser Stand → eingebaute V10-Preise.
 * Die Nummer 0 liegt unter jeder echten Freigabe, das Panel ersetzt ihn also immer.
 * Passt etwas nicht zum heutigen Aufbau, gilt er nicht und die eingebauten Preise bleiben.
 */
export function panelNotstand(value: unknown = PANEL_STAND): FassungState | undefined {
  try {
    const { publishedAt, priceModel, angebot, karten, texte, faq } = structuredClone(value) as Stand;
    validatePriceModel(priceModel);
    if (!Number.isFinite(Date.parse(publishedAt))) return undefined;
    verifyAngebot(angebot, priceModel);
    return { source: "fassung", revision: 0, publishedAt, priceModel, angebot, karten, texte, faq, inhalte: {} };
  } catch (error) {
    console.warn("Panel-Notstand ungültig, eingebaute Preise gelten.", error instanceof Error ? error.message : "");
    return undefined;
  }
}
