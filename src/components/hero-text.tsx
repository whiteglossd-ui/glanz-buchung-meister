import type { ReactNode } from "react";

// Only the stylesheet supplies discretionary hyphens. Copying a heading,
// searching it or reading its textContent still yields the original wording.
const heroBreaks = new Map(
  [
    "Fahrzeug-auf-bereitung", "Auto-auf-bereitung", "Auf-bereitung", "Fahrzeug-pflege",
    "Fahrzeug-zustand", "Freuden-stadt", "Lack-dicken-messung", "Lack-korrektur", "Keramik-ver-siegelung",
    "keramik-ver-siegelten", "Innenraum-reinigung", "Schein-werfer-prüfung", "Schein-werfer",
    "Geruchs-neutra-lisation", "Geruchs-behandlung", "Ozon-behandlung", "Leder-reparatur",
    "Leasing-auf-bereitung", "Leasing-rückgabe", "Sammler-fahrzeuge", "Luxus-fahrzeuge",
    "Lackier-arbeiten", "Dellen-entfernung", "Auto-folierung", "Erst-einschätzung",
    "Partner-leistungen", "Geschäfts-kunden", "Firmen-kunden", "Preis-übersicht",
    "Lack-auf-bereitung", "Innenraum-auf-bereitung", "Außen-auf-bereitung", "Fahrzeug-wäsche",
    "Glas-ver-siegelung", "Zusatz-leistungen", "Partner-betrieben",
    "Felgen-reinigung", "Motorraum-reinigung", "Dach-himmel-reinigung", "Scheiben-ver-siegelung",
    "Wischer-geräusche", "Tierhaar-entfernung", "Felgen-reparatur", "Rückgabe-terminen",
    "Außen-reinigung", "Tiefen-reinigung", "Lack-politur", "mehr-stufige", "Ein-schät-zung",
    "Kunden-fahrzeuge", "Fahrzeug-größe", "Beispiel-preise", "Leistungs-umfang",
    "Vertrags-schluss", "Wider-rufs-recht", "Schluss-bestimmungen", "Verant-wortlicher",
    "Buchungs-anfragen", "Anzeigen-messung", "Zustands-meldungen", "Pflege-produkte",
    "Verbraucher-streit-beilegung", "Fahrzeug-fotos",
    "Termin-anfrage", "Bring-service", "Abhol-service", "Geschäfts-bedin-gungen",
    "Widerrufs-belehrung", "Barriere-freiheit", "Daten-schutz-erklärung", "Daten-löschung",
  ].map((word) => [word.replaceAll("-", ""), word.split("-").slice(0, -1)]),
);

export function heroText(text: string) {
  const parts: ReactNode[] = [];
  let start = 0;
  for (const match of text.matchAll(/\p{L}+/gu)) {
    let end = match.index;
    for (const part of heroBreaks.get(match[0]) ?? []) {
      end += part.length;
      parts.push(text.slice(start, end), <span key={end} className="wg-break" aria-hidden="true" />);
      start = end;
    }
  }
  return start ? [...parts, text.slice(start)] : text;
}
