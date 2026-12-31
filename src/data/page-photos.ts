/**
 * Fotos zwischen den Textblöcken der Unterseiten (Auftrag 30.12.2026: mehr Bilder auf Ceramic usw.).
 * own-*: freigegebene Kundenfotos mit Alt-Text und Bildzeile. Alle anderen sind gestaltete
 * Stimmungsbilder; sie bleiben ohne Bildzeile und für Vorleseprogramme stumm.
 */
type Entry = readonly [base: string, large: string, smallWidth: number, width: number, height: number, alt: string];
const shots = {
  "applicator": ["/media/dark/gen/applicator", "-1600", 533, 1024, 1536, ""],
  "beads-sq": ["/media/dark/gen/beads-sq", "-1600", 800, 1254, 1254, ""],
  "chrome-curves": ["/media/dark/gen/chrome-curves", "-1600", 800, 1600, 900, ""],
  "cockpit-wide": ["/media/dark/gen/cockpit-wide", "-1600", 800, 1600, 800, ""],
  "drops-wide": ["/media/dark/gen/drops-wide", "-1600", 800, 1600, 900, ""],
  "foam-sq": ["/media/dark/gen/foam-sq", "-1600", 800, 1254, 1254, ""],
  "foamwash": ["/media/dark/gen/foamwash", "-1600", 800, 1600, 817, ""],
  "glove-towel": ["/media/dark/gen/glove-towel", "-1600", 533, 1024, 1536, ""],
  "hood-wide": ["/media/dark/gen/hood-wide", "-1600", 800, 1600, 800, ""],
  "inspection": ["/media/dark/gen/inspection", "-1600", 533, 1024, 1536, ""],
  "key": ["/media/dark/gen/key", "-1600", 533, 1024, 1536, ""],
  "leather-wide": ["/media/dark/gen/leather-wide", "-1600", 800, 1600, 900, ""],
  "polish-sq": ["/media/dark/gen/polish-sq", "-1600", 800, 1254, 1254, ""],
  "profile-wide": ["/media/dark/gen/profile-wide", "-1600", 800, 1600, 681, ""],
  "stitching": ["/media/dark/gen/stitching", "-1600", 533, 1024, 1536, ""],
  "studio-wide": ["/media/dark/gen/studio-wide", "-1600", 800, 1600, 900, ""],
  "taillight": ["/media/dark/gen/taillight", "-1600", 800, 1600, 800, ""],
  "towels": ["/media/dark/gen/towels", "-1600", 533, 1024, 1536, ""],
  "own-10": ["/media/dark/customer-selection/own-10", "-full", 800, 1148, 1530, "Helle Mittelkonsole unter vier runden Lüftungsdüsen"],
  "own-01": ["/media/dark/customer-selection/own-01", "-full", 800, 999, 1332, "Schwarzes Kundenfahrzeug schräg von vorn"],
  "own-02": ["/media/dark/customer-selection/own-02", "-full", 800, 960, 600, "Scheinwerfer, Kotflügel und Vorderrad eines schwarzen Fahrzeugs"],
  "own-03": ["/media/dark/customer-selection/own-03", "-full", 800, 1148, 1531, "Heller Fahrersitz, Lenkrad und Fußraum bei geöffneter Tür"],
  "own-04": ["/media/dark/customer-selection/own-04", "-full", 800, 1148, 718, "Lichtreflexe auf dem schwarzen Lack entlang der Beifahrerseite"],
  "own-05": ["/media/dark/customer-selection/own-05", "-full", 800, 1148, 1530, "Hinterrad und dunkel glänzender Radlauf"],
  "own-07": ["/media/dark/customer-selection/own-07", "-full", 800, 1148, 1531, "Heller gesteppter Ledersitz und Türverkleidung"],
  "own-08": ["/media/dark/customer-selection/own-08", "-full", 800, 1082, 676, "Seitliche Heckansicht eines dunklen Fahrzeugs vor einer Baumkulisse"],
  "own-09": ["/media/dark/customer-selection/own-09", "-full", 800, 1148, 1530, "Front eines schwarzen BMW mit Spiegelungen auf der Motorhaube"],
} as const satisfies Record<string, Entry>;
export type Shot = keyof typeof shots;

export function pagePhoto(name: Shot) {
  const [base, large, smallWidth, width, height, alt] = shots[name];
  return { src: base + "-800.webp", srcSet: base + "-800.webp " + smallWidth + "w, " + base + large + ".webp " + width + "w", width, height, alt };
}

/** band: breites Bild nach dem ersten Block, row: drei Bilder, end: breites Bild vor dem Schluss. */
export type PageSet = { band: Shot; row?: readonly [Shot, Shot, Shot]; end?: Shot };

export const packagePhotos: Record<"basis" | "premium" | "keramik" | "highend", PageSet> = {
  basis: { band: "foamwash", row: ["foam-sq", "own-10", "glove-towel"], end: "own-02" },
  premium: { band: "hood-wide", row: ["polish-sq", "own-03", "glove-towel"], end: "own-04" },
  keramik: { band: "drops-wide", row: ["own-09", "applicator", "polish-sq"], end: "own-04" },
  highend: { band: "beads-sq", row: ["own-07", "own-05", "applicator"], end: "chrome-curves" },
};

export const servicePhotos: Record<string, PageSet> = {
  fahrzeugaufbereitung: { band: "foamwash", row: ["own-03", "foam-sq", "own-05"], end: "own-04" },
  innenraumreinigung: { band: "leather-wide", row: ["own-03", "own-10", "own-07"] },
  lackkorrektur: { band: "chrome-curves", row: ["polish-sq", "inspection", "own-01"], end: "own-04" },
  lackdickenmessung: { band: "hood-wide", row: ["own-09", "polish-sq", "own-01"] },
  keramikversiegelung: { band: "beads-sq", row: ["own-09", "applicator", "polish-sq"], end: "own-04" },
  lederpflege: { band: "cockpit-wide", row: ["own-07", "stitching", "own-03"] },
  leasingrueckgabe: { band: "profile-wide", row: ["own-03", "inspection", "own-05"], end: "own-08" },
  lederreparatur: { band: "cockpit-wide", row: ["own-07", "stitching", "own-10"] },
  geruchsneutralisation: { band: "leather-wide", row: ["own-03", "towels", "own-10"] },
  scheinwerferaufbereitung: { band: "own-02" },
};
