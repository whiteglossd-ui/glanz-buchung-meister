export const vehicleFactors = { kompakt: 1, suv: 1.25, transporter: 1.55 } as const;

// Euro, Kompaktklasse. Gleiche Beträge für verschiedene Arbeiten bleiben unabhängig.
export const prices = {
  basis: 149,
  premium: 349,
  keramik: 899,
  felgen: 119,
  ozon: 99,
  motor: 99,
  leder: 149,
  alcantara: 99,
  dachhimmel: 139,
  scheinwerfer: 99,
  glas: 99,
  keramikUltra: 699,
  cabrio: 179,
  tierhaar: 99,
  lederRepair: 139,
  stoffLoch: 119,
  naht: 159,
  lenkrad: 179,
  farbe: 189,
} as const;

export const ceramicWheels = `Felgen-Demontage und Tiefenreinigung ab ${prices.felgen} €. Felgenreinigung und Felgenversiegelung sind im Ceramic-Paket bereits enthalten.`;
export const surfaceNotice = "Alcantara und Dachhimmel können dieselbe Fläche betreffen. Die Online-Summe ist der Höchstbetrag; derselbe Arbeitsgang wird nur einmal berechnet, der verbindliche Preis steht nach der Prüfung fest.";
export function priceText(template: string) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    if (!Object.hasOwn(prices, key)) throw new Error("Unbekannter Katalogpreis: " + key);
    return String(prices[key as keyof typeof prices]);
  });
}
