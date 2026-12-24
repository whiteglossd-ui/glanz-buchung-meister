// Paketpreise der Live-Prüfung: Preisseite und Preis-Konfigurator müssen dieselben Preise nennen.
// „High End“ steht vor „Ceramic“, weil das Paket „Ceramic High End“ heißt. Leasing läuft über Signature und hat keinen eigenen Preis.
const names = ["Classic", "Signature", "High End", "Ceramic"];

/** Preise aus den JSON-LD-Angeboten einer Seite, je Paket. */
export function packagePrices(html) {
  const found = {};
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    const spec = node.priceSpecification;
    const label = typeof node.name === "string" ? names.find((name) => node.name.includes(name)) : undefined;
    const price = Number(spec?.minPrice ?? spec?.price);
    if (label && spec && Number.isFinite(price)) (found[label] ??= new Set()).add(price);
    for (const child of Object.values(node)) walk(child);
  };
  for (const [, json] of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      walk(JSON.parse(json));
    } catch {
      // Ungültiges JSON-LD zählt als fehlender Preis.
    }
  }
  return found;
}

export function packagePriceProblems(pricePage, configurator) {
  const a = packagePrices(pricePage);
  const b = packagePrices(configurator);
  return names.flatMap((name) => {
    const left = [...(a[name] ?? [])];
    const right = [...(b[name] ?? [])];
    if (left.length !== 1 || right.length !== 1) return [`${name}: genau ein Preis je Seite erwartet, gefunden ${left.join("/") || "keiner"} und ${right.join("/") || "keiner"}`];
    if (left[0] !== right[0]) return [`${name}: Preisseite ${left[0]} €, Preis-Konfigurator ${right[0]} €`];
    return Number.isInteger(left[0]) && left[0] % 10 === 9 ? [] : [`${name}: ${left[0]} € ist kein voller Preis mit Endziffer 9`];
  });
}
