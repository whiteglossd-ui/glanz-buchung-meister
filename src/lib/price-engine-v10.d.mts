// Typen für die byte-gleiche Panel-Engine `price-engine-v10.mjs` (die Engine selbst bleibt unverändert, Prüfsummen-Test).
export type ConditionStage = "leicht" | "mittel" | "stark";
export type SurchargesV10 = Record<"innen" | "aussen" | "lack", { mittel: number; stark: number }>;
export type PackageV10 = {
  label: string;
  basePriceEur: number;
  /** Eigener Paketpreis je Fahrzeugklasse. Ohne Eintrag gilt Grundpreis × Faktor. Nie selbst auswerten, immer über `quoteV10`. */
  classPricesEur?: Record<string, number>;
  lackSurcharge: boolean;
  listedAsFrom: boolean;
  durations: Record<ConditionStage, string> | null;
  /** Eigene Zustandsaufschläge dieses Pakets. Ohne sie gelten die allgemeinen. */
  surcharges?: SurchargesV10;
};
export type VehicleClassV10 = { label: string; factorPercent: number | null; priceMode: "price" | "inspection" };
export type ExtraV10 = {
  label: string;
  stages?: Record<string, number>;
  guideStages?: string[];
  fromStages?: string[];
  /** `null`: Preis nach Prüfung, zählt nicht in der Summe. */
  priceEur?: number | null;
  from?: boolean;
  includedIn?: string[];
  onlyFor?: string[];
  kind?: string;
};
export type PriceModelV10 = {
  version: string;
  packages: Record<"classic" | "signature" | "ceramic" | "high_end" | "leasing", PackageV10>;
  surcharges: SurchargesV10;
  vehicleClasses: Record<string, VehicleClassV10>;
  extras: Record<string, ExtraV10>;
  noPriceRules: { vehicleClass: string; package: string; conditionStage: ConditionStage }[];
  maxAmountGroups: string[][];
  /** Höchstbetrag für mehrere Zusätze zusammen. */
  bundles?: { label: string; extras: string[]; maxEur: number }[];
  /** Auch die Summe mit Zusätzen auf die nächste 9 bringen. Der Paketpreis endet immer auf 9. */
  roundTotalToNine?: boolean;
};
export type QuoteLineV10 = {
  key: string;
  label: string;
  amountCents: number;
  withFactor: boolean;
  included?: boolean;
  /** Im Höchstbetrag der Gruppe enthalten (z. B. Alcantara + Dachhimmel): 0 €, der höhere Betrag zählt. */
  maxAmount?: boolean;
  onRequest?: boolean;
  kind?: string;
};
/** Zeile für den Kunden in ganzen Euro. Alle zusammen ergeben genau `totalEur`. */
export type CustomerLineV10 = { key: string; label: string; eur: number; included: boolean; maxAmount: boolean; guide: boolean; from: boolean; onRequest: boolean };
export type QuoteV10 = {
  status: "price" | "inspection";
  totalEur: number | null;
  rawCents: number | null;
  lines: QuoteLineV10[];
  customerLines: CustomerLineV10[];
  guideValue: boolean;
  fromPrice: boolean;
  maxAmount: boolean;
  notes: string[];
};
export type QuoteInputV10 = {
  package: string;
  vehicleClass: string;
  innen?: string;
  aussen?: string;
  lack?: string;
  sitzflecken?: string;
  extras?: Record<string, string | boolean>;
};
export const PRICE_MODEL_V10: PriceModelV10;
export const EXTREME_STAGE: "katastrophal";
export const FACTOR_PERCENT_RANGE: readonly [number, number];
export const MAX_AMOUNT_EUR: number;
export const PACKAGE_MIN_PRICE_EUR: number;
export const PRICE_JUMP_PERCENT: number;
export function validatePriceModel(model: unknown): PriceModelV10;
export function priceDeviations(model: PriceModelV10, reference?: PriceModelV10): unknown[];
export function roundToNine(cents: number): number;
export function quoteV10(input: QuoteInputV10, model?: PriceModelV10): QuoteV10;
