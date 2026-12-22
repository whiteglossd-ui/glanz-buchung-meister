export const vehicleFactors = { kompakt: 1, suv: 1.25, transporter: 1.55 } as const;

// Preissystem V10 (Lars, 22.12.2026). Euro inkl. MwSt., Pakete für die Kompaktklasse, Extras gleich für jede Fahrzeugklasse.
// Leasing ist ein eigener Wert und hängt nicht an Signature. Extras mit Stufen: hier der günstigste Aufpreis („ab“).
export const prices = {
  basis: 169,
  premium: 379,
  keramik: 899,
  leasing: 349,
  felgen: 119,
  ozon: 50,
  motor: 99,
  leder: 149,
  alcantara: 99,
  dachhimmel: 39,
  scheinwerfer: 99,
  glas: 99,
  keramikUltra: 699,
  cabrio: 179,
  tierhaar: 30,
  lederRepair: 139,
  stoffLoch: 119,
  naht: 159,
  lenkrad: 179,
  farbe: 189,
} as const;

export const ceramicWheels = `Felgen-Demontage und Tiefenreinigung ab ${prices.felgen} €. Felgenreinigung und Felgenversiegelung sind im Ceramic-Paket bereits enthalten.`;
/** Aufpreise mit drei Stufen, wie im Preis-Konfigurator. */
export const stufenPreise = {
  tierhaar: "30, 60 oder 99 € je nach Menge der Haare",
  ozon: "Deutlicher Geruch 50 €, starker Geruch 99 €",
  dachhimmel: "Leicht 39 €, einzelne Flecken 79 €, stark ab 139 €",
} as const;
export const surfaceNotice = "Alcantara und Dachhimmel können dieselbe Fläche betreffen. Online zählt nur der höhere der beiden Beträge, weil wir denselben Arbeitsgang nur einmal berechnen. Der verbindliche Preis steht nach der Prüfung fest.";

/** Ganze Euro mit Endziffer 9, nächstgelegen, Gleichstand nach oben. Gleiche Regel wie `roundToNine` der Preis-Engine (Test vergleicht beide). */
export function aufNeun(euro: number) {
  return Math.max(9, Math.floor((Math.round(euro * 100) - 400) / 1000) * 10 + 9);
}
/** Paketpreis je Fahrzeugklasse. */
export function klassenPreis(preis: number, faktor: number) {
  return aufNeun(preis * faktor);
}
export function priceText(template: string) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    if (!Object.hasOwn(prices, key)) throw new Error("Unbekannter Katalogpreis: " + key);
    return String(prices[key as keyof typeof prices]);
  });
}
