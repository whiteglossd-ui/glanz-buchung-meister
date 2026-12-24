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
  highend: (m) => m.packages.high_end?.basePriceEur,
  faktorKompakt: (m) => m.vehicleClasses.kompakt?.factorPercent,
  faktorSuv: (m) => m.vehicleClasses.mittelklasse?.factorPercent,
  faktorTransporter: (m) => m.vehicleClasses.van_transporter?.factorPercent,
  basisSuv: (m) => m.packages.classic?.classPricesEur?.mittelklasse ?? 0,
  basisTransporter: (m) => m.packages.classic?.classPricesEur?.van_transporter ?? 0,
  premiumSuv: (m) => m.packages.signature?.classPricesEur?.mittelklasse ?? 0,
  premiumTransporter: (m) => m.packages.signature?.classPricesEur?.van_transporter ?? 0,
  keramikSuv: (m) => m.packages.ceramic?.classPricesEur?.mittelklasse ?? 0,
  keramikTransporter: (m) => m.packages.ceramic?.classPricesEur?.van_transporter ?? 0,
  highendSuv: (m) => m.packages.high_end?.classPricesEur?.mittelklasse ?? 0,
  highendTransporter: (m) => m.packages.high_end?.classPricesEur?.van_transporter ?? 0,
  tierhaar: (m) => m.extras.tierhaare?.stages?.leicht || m.extras.tierhaare?.stages?.mittel,
  tierhaarMittel: (m) => m.extras.tierhaare?.stages?.mittel,
  tierhaarStark: (m) => m.extras.tierhaare?.stages?.stark,
  ozon: (m) => m.extras.geruch?.stages?.deutlich,
  ozonStark: (m) => m.extras.geruch?.stages?.stark,
  // Normales Abwischen (Stufe „standard“) ist in der Innenreinigung dabei. Der Ab-Preis ist die erste Stufe, die etwas kostet.
  dachhimmel: (m) => m.extras.dachhimmel?.stages?.leicht || m.extras.dachhimmel?.stages?.flecken,
  dachhimmelFlecken: (m) => m.extras.dachhimmel?.stages?.flecken,
  dachhimmelStark: (m) => m.extras.dachhimmel?.stages?.stark,
  leder: (m) => m.extras.lederpflege?.priceEur,
  alcantara: (m) => m.extras.alcantara?.priceEur,
  felgen: (m) => m.extras.felgen_ceramic?.priceEur,
  glas: (m) => m.extras.glas?.stages?.front,
  glasAlle: (m) => m.extras.glas?.stages?.alle,
  kunststoff: (m) => m.extras.kunststoffpflege?.priceEur,
  motor: (m) => m.extras.motorraum?.priceEur,
  cabrio: (m) => m.extras.cabrio_impraegnierung?.priceEur,
  cabrioReinigung: (m) => m.extras.cabrio_reinigung?.priceEur,
  lederRepair: (m) => m.extras.lederreparatur?.priceEur,
  stoffLoch: (m) => m.extras.textilreparatur?.priceEur,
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

/** Zusatzleistung auf der Webseite ↔ Zusatz im Preismodell. */
export const EXTRA_IM_MODELL: Record<string, string> = {
  felgen: "felgen_ceramic", ozon: "geruch", motor: "motorraum", leder: "lederpflege", alcantara: "alcantara", dachhimmel: "dachhimmel",
  glas: "glas", cabrio: "cabrio_impraegnierung", tierhaar: "tierhaare", kunststoff: "kunststoffpflege", "leder-repair": "lederreparatur", "stoff-loch": "textilreparatur",
};
/** Paket auf der Webseite ↔ Paket im Preismodell. */
export const PAKET_IM_MODELL = { basis: "classic", premium: "signature", keramik: "ceramic", highend: "high_end" } as const;
