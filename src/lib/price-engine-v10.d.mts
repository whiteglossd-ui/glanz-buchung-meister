// Typen für die byte-gleiche Panel-Engine `price-engine-v10.mjs` (die Engine selbst bleibt unverändert, Prüfsummen-Test).
export type ConditionStage = "leicht" | "mittel" | "stark";
export type PackageV10 = {
  label: string;
  basePriceEur: number;
  lackSurcharge: boolean;
  listedAsFrom: boolean;
  durations: Record<ConditionStage, string> | null;
};
export type VehicleClassV10 = { label: string; factorPercent: number | null; priceMode: "price" | "inspection" };
export type ExtraV10 = {
  label: string;
  stages?: Record<string, number>;
  guideStages?: string[];
  fromStages?: string[];
  priceEur?: number;
  from?: boolean;
  includedIn?: string[];
  onlyFor?: string[];
  kind?: string;
};
export type PriceModelV10 = {
  version: string;
  packages: Record<"classic" | "signature" | "ceramic" | "leasing", PackageV10>;
  surcharges: Record<"innen" | "aussen" | "lack", { mittel: number; stark: number }>;
  vehicleClasses: Record<string, VehicleClassV10>;
  extras: Record<string, ExtraV10>;
  noPriceRules: { vehicleClass: string; package: string; conditionStage: ConditionStage }[];
  maxAmountGroups: string[][];
};
export type QuoteLineV10 = {
  key: string;
  label: string;
  amountCents: number;
  withFactor: boolean;
  included?: boolean;
  /** Im Höchstbetrag der Gruppe enthalten (z. B. Alcantara + Dachhimmel): 0 €, der höhere Betrag zählt. */
  maxAmount?: boolean;
  kind?: string;
};
export type QuoteV10 = {
  status: "price" | "inspection";
  totalEur: number | null;
  rawCents: number | null;
  lines: QuoteLineV10[];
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
export const FACTOR_PERCENT_RANGE: readonly [number, number];
export const MAX_AMOUNT_EUR: number;
export const PACKAGE_MIN_PRICE_EUR: number;
export const PRICE_JUMP_PERCENT: number;
export function validatePriceModel(model: unknown): PriceModelV10;
export function priceDeviations(model: PriceModelV10, reference?: PriceModelV10): unknown[];
export function roundToNine(cents: number): number;
export function quoteV10(input: QuoteInputV10, model?: PriceModelV10): QuoteV10;
