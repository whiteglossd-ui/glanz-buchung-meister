// Nur der vor dem Ortswechsel verifizierte Vorgänger trägt die alte Preistabelle.
// Der reguläre Live-Test und spätere Rollbacks müssen die neue Regel erfüllen.
export function isLegacyPickupRollback(release) {
  return release === "1296933ab13277cd131bf8701587bf22e239d5cf";
}

// Unabhängige Sollwerte für den Produktionscheck, von Lars am 26.12.2026 beauftragt.
const freeCities = [
  "Alpirsbach", "Bad Rippoldsau-Schapbach", "Baiersbronn", "Dornstetten",
  "Empfingen", "Eutingen im Gäu", "Freudenstadt", "Glatten", "Grömbach",
  "Horb am Neckar", "Loßburg", "Pfalzgrafenweiler", "Schopfloch", "Seewald",
  "Waldachtal", "Wörnersberg", "Sulz am Neckar", "Vöhringen",
];

export function matchesPickupTable(table, legacyRollback) {
  const rows = [...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(([, row]) =>
    row.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(),
  );
  const text = rows.join(" ");
  if (legacyRollback) {
    return /bis 10 km um Horb kostenlos/i.test(text) &&
      /11–20 km 50\s*€/i.test(text) && /21–50 km 70\s*€/i.test(text);
  }
  const free = rows.filter((row) => / kostenlos$/i.test(row));
  // Eine Zeile je Ort oder alle Orte in einer Zeile. Es zählt, dass genau die 18 Orte dastehen.
  const listed = free.flatMap((row) => row.replace(/ kostenlos$/i, "").split(/, | und /));
  const byAddress = rows.find((row) => /nach Entfernung/i.test(row));
  return Boolean(
    listed.length === freeCities.length && freeCities.every((name) => listed.includes(name)) &&
    byAddress && /morgens in Horb am Neckar/i.test(byAddress) &&
    /Adresse.*vor der Zusage/i.test(byAddress) &&
    !/\d+\s*(?:km\b|€|Euro\b)/i.test(text),
  );
}
