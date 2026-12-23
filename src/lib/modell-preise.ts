import { checkPriceOverrides, type PriceKey, type PriceOverrides } from "../data/prices.ts";
import type { PriceModelV10 } from "./price-engine-v10.mjs";

/**
 * Preise, die im Panel unter „Webseite & Preise“ stehen. Seiten und Preis-Konfigurator nehmen sie aus derselben
 * veröffentlichten Fassung und zeigen deshalb immer denselben Betrag.
 */
const QUELLEN = {
  basis: (m) => m.packages.classic?.basePriceEur,
  premium: (m) => m.packages.signature?.basePriceEur,
  keramik: (m) => m.packages.ceramic?.basePriceEur,
  leasing: (m) => m.packages.leasing?.basePriceEur,
  faktorKompakt: (m) => m.vehicleClasses.kompakt?.factorPercent,
  faktorSuv: (m) => m.vehicleClasses.mittelklasse?.factorPercent,
  faktorTransporter: (m) => m.vehicleClasses.van_transporter?.factorPercent,
  tierhaar: (m) => m.extras.tierhaare?.stages?.leicht,
  tierhaarMittel: (m) => m.extras.tierhaare?.stages?.mittel,
  tierhaarStark: (m) => m.extras.tierhaare?.stages?.stark,
  ozon: (m) => m.extras.geruch?.stages?.deutlich,
  ozonStark: (m) => m.extras.geruch?.stages?.stark,
  // Standard (Stufe „leicht“) ist in der Innenreinigung dabei und kostet 0 €. Der Ab-Preis beginnt bei Flecken.
  dachhimmel: (m) => m.extras.dachhimmel?.stages?.flecken,
  dachhimmelFlecken: (m) => m.extras.dachhimmel?.stages?.flecken,
  dachhimmelStark: (m) => m.extras.dachhimmel?.stages?.stark,
  leder: (m) => m.extras.lederpflege?.priceEur,
  alcantara: (m) => m.extras.alcantara?.priceEur,
  felgen: (m) => m.extras.felgen_ceramic?.priceEur,
} satisfies Partial<Record<PriceKey, (model: PriceModelV10) => number | null | undefined>>;

/** Fehlt ein Wert im Modell (zum Beispiel ein Extra „nach Prüfung“), gilt der eingebaute Ab-Preis. */
export function modellPreise(model: PriceModelV10): PriceOverrides {
  const werte = Object.entries(QUELLEN).map(([key, lesen]) => [key, lesen(model)] as const);
  return Object.fromEntries(werte.filter(([key, wert]) => checkPriceOverrides({ [key]: wert }))) as PriceOverrides;
}

/** Eine Quelle je Preis: Was im Modell steht, kommt nie aus dem zweiten Kanal (Lederreparatur und weitere Einzelpreise). */
export function seitenPreise(model: PriceModelV10 | null, einzelpreise: PriceOverrides): PriceOverrides {
  return {
    ...Object.fromEntries(Object.entries(einzelpreise).filter(([key]) => !Object.hasOwn(QUELLEN, key))),
    ...(model ? modellPreise(model) : {}),
  };
}
