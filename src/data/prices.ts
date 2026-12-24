// Preissystem V10 (Lars, 24.12.2026, 02:12 Uhr). Euro inkl. MwSt., Pakete für die Kompaktklasse, Extras gleich für jede Fahrzeugklasse.
// Zusätze sind runde Zehner, Endpreise enden auf 9. Leasing läuft über Signature. Extras mit Stufen: hier der günstigste Aufpreis („ab“).
// Eingebauter Stand. Er gilt, solange im Panel nichts für die Webseite veröffentlicht ist.
export const builtInPrices = {
  basis: 169,
  premium: 379,
  keramik: 599,
  highend: 1199,
  felgen: 120,
  ozon: 50,
  motor: 100,
  leder: 150,
  alcantara: 100,
  dachhimmel: 80,
  scheinwerfer: 99,
  glas: 60,
  glasAlle: 130,
  kunststoff: 40,
  keramikUltra: 699,
  cabrio: 180,
  cabrioReinigung: 100,
  tierhaar: 60,
  lederRepair: 140,
  stoffLoch: 120,
  naht: 159,
  lenkrad: 179,
  farbe: 189,
  // Weitere Stufen der Extras und Größenfaktoren in Prozent (Kompaktklasse = 100).
  tierhaarMittel: 60,
  tierhaarStark: 100,
  ozonStark: 100,
  dachhimmelFlecken: 80,
  dachhimmelStark: 140,
  faktorKompakt: 100,
  faktorSuv: 125,
  faktorTransporter: 155,
  // Eigener Paketpreis je Fahrzeugklasse aus dem Panel. 0 heißt: errechnet aus Grundpreis × Größenfaktor.
  basisSuv: 0,
  basisTransporter: 0,
  premiumSuv: 0,
  premiumTransporter: 0,
  keramikSuv: 0,
  keramikTransporter: 0,
  highendSuv: 0,
  highendTransporter: 0,
} as const;

export type PriceKey = keyof typeof builtInPrices;
export type Prices = Record<PriceKey, number>;
export type PriceOverrides = Partial<Prices>;

/** Der Server schreibt veröffentlichte Preise vor allen Modulen in die Seite; Browser und Server zeigen dasselbe. */
export const PRICE_GLOBAL = "__WG_PREISE__";

const NIE_NULL = new Set(["basis", "premium", "keramik", "highend", "faktorKompakt", "faktorSuv", "faktorTransporter"]);
/** Nur bekannte Preise in ganzen Euro bis 20.000. Ein Extra darf 0 € kosten, Pakete und Faktoren nicht. Alles andere ergibt `null`, dann bleibt der bisherige Stand. */
export function checkPriceOverrides(value: unknown): PriceOverrides | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  // „leasing“ schickt ein älteres Panel noch mit. Das Paket gibt es nicht mehr, der Wert zählt nicht.
  const entries = Object.entries(value).filter(([key]) => key !== "leasing");
  return entries.every(
    ([key, price]) => Object.hasOwn(builtInPrices, key) && Number.isSafeInteger(price) && price >= (NIE_NULL.has(key) ? 1 : 0) && price <= 20_000,
  )
    ? (Object.fromEntries(entries) as PriceOverrides)
    : null;
}

export const prices: Prices = {
  ...builtInPrices,
  ...checkPriceOverrides((globalThis as Record<string, unknown>)[PRICE_GLOBAL]),
};

const rebuilds: (() => void)[] = [];
/** Meldet einen aus Preisen berechneten Wert an. Reihenfolge = Ladereihenfolge, also immer nach seinen Grundlagen. */
export function onPriceChange(rebuild: () => void) {
  rebuilds.push(rebuild);
}
/** Baut alles neu, was aus Preisen oder Panel-Texten entsteht. */
export function neuBauen() {
  for (const rebuild of rebuilds) rebuild();
}
/** Liste oder Objekt mit Preisen im Text: behält seine Identität, der Inhalt wird bei neuen Preisen neu gebaut. */
export function priced<T extends object>(build: () => T): T {
  const value = build();
  onPriceChange(() => {
    const next = build();
    if (Array.isArray(value)) value.splice(0, value.length, ...(next as unknown[]));
    else Object.assign(value, next);
  });
  return value;
}
/** Nur auf dem Server: setzt den veröffentlichten Stand. Ein leeres Objekt stellt die eingebauten Preise wieder her. */
export function setPrices(overrides: PriceOverrides) {
  const next: Prices = { ...builtInPrices, ...overrides };
  if ((Object.keys(next) as PriceKey[]).every((key) => next[key] === prices[key])) return false;
  Object.assign(prices, next);
  neuBauen();
  return true;
}
/** Abweichungen vom eingebauten Stand. Leer heißt: Die Seite bleibt Byte für Byte wie gebaut. */
export function priceOverrides(): PriceOverrides {
  return Object.fromEntries(
    Object.entries(prices).filter(([key, price]) => builtInPrices[key as PriceKey] !== price),
  ) as PriceOverrides;
}

/** Größenfaktoren je Fahrzeugklasse, aus den Prozentwerten oben. */
export const vehicleFactors = priced(() => ({
  kompakt: prices.faktorKompakt / 100,
  suv: prices.faktorSuv / 100,
  transporter: prices.faktorTransporter / 100,
}));

const ceramicWheelsText = () => `Räder abnehmen, Felgen tief reinigen und versiegeln ab ${prices.felgen} €. Bei Ceramic High End ist das enthalten.`;
export let ceramicWheels = ceramicWheelsText();
onPriceChange(() => {
  ceramicWheels = ceramicWheelsText();
});
/** Aufpreise mit drei Stufen, wie im Preis-Konfigurator. */
export const stufenPreise = priced(() => ({
  // Geringe Verschmutzung kostet nichts extra (Lars, 24.12.2026, 08:52 Uhr). Trägt das Panel dafür einen Betrag ein, ist er der günstigste.
  tierhaar: prices.tierhaar < prices.tierhaarMittel
    ? `${prices.tierhaar}, ${prices.tierhaarMittel} oder ${prices.tierhaarStark} € je nach Menge der Haare`
    : `Einzelne Haare kosten nichts extra, viele Haare ${prices.tierhaarMittel} €, extrem viele ${prices.tierhaarStark} €`,
  ozon: `Deutlicher Geruch ${prices.ozon} €, starker Geruch ${prices.ozonStark} €`,
  glas: `Frontscheibe ${prices.glas} €, alle Scheiben ${prices.glasAlle} €`,
  dachhimmel: `${prices.dachhimmel < prices.dachhimmelFlecken
    ? `Normales Abwischen ist in der Innenreinigung inklusive, leichter Grauschleier ${prices.dachhimmel} €`
    : "Normales Abwischen ist in der Innenreinigung inklusive, leichter Grauschleier kostet nichts extra"}, Flecken ${prices.dachhimmelFlecken} €, stark ab ${prices.dachhimmelStark} €`,
}));
export const surfaceNotice = "Alcantara und Dachhimmel können dieselbe Fläche betreffen. Online zählt nur der höhere der beiden Beträge, weil wir denselben Arbeitsgang nur einmal berechnen. Der verbindliche Preis steht nach der Prüfung fest.";

/** Ganze Euro mit Endziffer 9, nächstgelegen, Gleichstand nach oben. Gleiche Regel wie `roundToNine` der Preis-Engine (Test vergleicht beide). */
export function aufNeun(euro: number) {
  return Math.max(9, Math.floor((Math.round(euro * 100) - 400) / 1000) * 10 + 9);
}
/** Paketpreis je Fahrzeugklasse: der eigene Preis aus dem Panel, sonst Grundpreis × Größenfaktor. Gleiche Regel wie `quoteV10`. */
export function klassenPreis(paket: "basis" | "premium" | "keramik" | "highend", klasse: "kompakt" | "suv" | "transporter") {
  const eigener = klasse === "kompakt" ? 0 : prices[`${paket}${klasse === "suv" ? "Suv" : "Transporter"}`];
  return aufNeun(eigener || prices[paket] * vehicleFactors[klasse]);
}
export function priceText(template: string) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    if (!Object.hasOwn(prices, key)) throw new Error("Unbekannter Katalogpreis: " + key);
    return String(prices[key as keyof typeof prices]);
  });
}
