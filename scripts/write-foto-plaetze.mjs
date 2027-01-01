// Fotoplätze der Webseite: Welche Dateien gehören zu einem Foto, und wie groß ist jede davon?
// Ergebnis: src/data/foto-plaetze.generated.json und public/panel-fotoplaetze.json. Die zweite Datei liest das Panel
// selbst von der Webseite. Mit `--panel <Datei>` entsteht zusätzlich seine mitgelieferte Ersatzliste.
// Nicht enthalten: Logo, Videos, Showcase-Film, Scroll-Film und Karten.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const HINTERGRUND = 20; // Text steht direkt auf dem Bild: gleiche dunkle Wirkung wie die eingebauten Bilder.
const KOPFBILD = 45; // Kopfbild mit Text daneben oder darauf.
const own = "/media/dark/customer-selection/";
const gen = "/media/dark/gen/";
const pricing = "/media/pricing/";
const bg = "/media/sandbox/bg-";
const kunde = "/media/customer-photos/";

/** @typedef {{bereich:string,name:string,hell?:number,dateien:Record<string,number[]>}} Platz */

/**
 * [Kennung, Bereich, Name, Dateianfänge, höchste mittlere Helligkeit (0–255, optional)]
 * @type {[string,string,string,string[],number?][]}
 */
export const plaetze = [
  ["vorher", "Startseite", "Vorher-Foto im Vergleich", ["/media/compare-before"]],
  ["nachher", "Startseite", "Nachher-Foto im Vergleich", ["/media/compare-after"]],
  ["arbeit-01", "Startseite", "Eigene Arbeiten: Limousine von vorn", [`${own}own-01`]],
  ["arbeit-02", "Leistungen und Ratgeber", "Scheinwerfer und Felge", [`${own}own-02`]],
  ["arbeit-03", "Leistungen und Ratgeber", "Heller Innenraum", [`${own}own-03`]],
  ["arbeit-04", "Startseite", "Eigene Arbeiten: Limousine seitlich", [`${own}own-04`]],
  ["arbeit-05", "Startseite", "Eigene Arbeiten: Rad", [`${own}own-05`]],
  ["arbeit-06", "Startseite", "Eigene Arbeiten: Mittelkonsole", [`${own}own-06`]],
  ["arbeit-07", "Startseite", "Eigene Arbeiten: Ledersitz und Tür", [`${own}own-07`]],
  ["arbeit-09", "Startseite", "Eigene Arbeiten: Front", [`${own}own-09`]],
  ["arbeit-10", "Startseite", "Eigene Arbeiten: Armaturen", [`${own}own-10`]],
  ["galerie-01", "Galerie", "Silbernes Coupé außen", [`${kunde}sclass-01`]],
  ["galerie-02", "Galerie", "Schwarzer BMW im Seitenprofil", [`${kunde}customer-16`]],
  ["galerie-03", "Galerie", "Cockpit mit hellem Leder", [`${kunde}sclass-03`]],
  ["galerie-04", "Galerie", "Front mit Felge", [`${kunde}customer-09`]],
  ["galerie-05", "Galerie", "Mittelkonsole", [`${kunde}customer-14`]],
  ["galerie-06", "Galerie", "Front von unten", [`${kunde}customer-06`]],
  ["werkstatt", "Galerie", "Auto vor der Werkstatt", ["/media/atelier"]],
  ["video-abperlen", "Galerie", "Standbild Video: Wasser perlt ab", ["/media/customer-beading-poster"]],
  ["video-aussen", "Galerie", "Standbild Video: Lack und Seitenlinie", ["/media/customer-exterior-poster"]],
  ["video-glas", "Galerie", "Standbild Video: Glasversiegelung", ["/media/customer-glass-poster"]],
  ["video-innen", "Galerie", "Standbild Video: Innenraum", ["/media/customer-interior-poster"]],
  ["start-computer", "Leistungen und Ratgeber", "Heck vor Bäumen", [`${own}own-08`], KOPFBILD],
  ["leistung-limousine", "Leistungen und Ratgeber", "Limousine seitlich, hell", [`${own}own-11`]],
  ["lack", "Leistungen und Ratgeber", "Lack und Scheinwerfer", ["/media/lack"]],
  ["keramik", "Leistungen und Ratgeber", "Spiegelung im Lack", ["/media/keramik"]],
  ["leder", "Leistungen und Ratgeber", "Mittelkonsole mit Leder", ["/media/leder"]],
  ["felgen", "Leistungen und Ratgeber", "Seitenansicht mit Felgen", ["/media/felgen"]],
  ["finish", "Leistungen und Ratgeber", "Heck im Abendlicht", ["/media/finish"]],
  ["dellen", "Leistungen und Ratgeber", "Delle im Blech", ["/media/dellen"]],
  ["klassiker", "Leistungen und Ratgeber", "Klassiker im Studio", ["/media/hero-gloss"]],
  ["motiv-auftrag", "Leistungen und Ratgeber", "Versiegelung auftragen", [`${gen}applicator`], KOPFBILD],
  ["motiv-abperlen", "Leistungen und Ratgeber", "Wassertropfen auf der Haube", [`${gen}beads-sq`, `${pricing}beads-sq`], KOPFBILD],
  ["motiv-linien", "Leistungen und Ratgeber", "Karosserielinien", [`${gen}chrome-curves`], KOPFBILD],
  ["motiv-cockpit", "Leistungen und Ratgeber", "Cockpit, dunkel", [`${gen}cockpit-wide`, `${pricing}cockpit-wide`], KOPFBILD],
  ["motiv-tropfen", "Leistungen und Ratgeber", "Tropfen mit Außenspiegel", [`${gen}drops-wide`], KOPFBILD],
  ["motiv-schaum", "Leistungen und Ratgeber", "Schaum in Nahaufnahme", [`${gen}foam-sq`, `${pricing}foam-sq`], KOPFBILD],
  ["motiv-schaumwaesche", "Leistungen und Ratgeber", "Auto im Schaum", [`${gen}foamwash`], KOPFBILD],
  ["motiv-handschuh", "Leistungen und Ratgeber", "Handschuh mit Tuch", [`${gen}glove-towel`], KOPFBILD],
  ["motiv-scheinwerfer", "Leistungen und Ratgeber", "Scheinwerfer, dunkel", [`${gen}headlight-wide`], KOPFBILD],
  ["motiv-haube", "Leistungen und Ratgeber", "Motorhaube, auch im Fußbereich", [`${gen}hood-wide`], KOPFBILD],
  ["motiv-pruefung", "Leistungen und Ratgeber", "Lack prüfen", [`${gen}inspection`], KOPFBILD],
  ["motiv-schluessel", "Leistungen und Ratgeber", "Schlüsselübergabe", [`${gen}key`], KOPFBILD],
  ["motiv-ledersitz", "Leistungen und Ratgeber", "Ledersitz, dunkel", [`${gen}leather-wide`], KOPFBILD],
  ["motiv-politur", "Leistungen und Ratgeber", "Poliermaschine", [`${gen}polish-sq`, `${pricing}polish-sq`], KOPFBILD],
  ["motiv-profil", "Leistungen und Ratgeber", "Auto im Seitenprofil, auch im Menü", [`${gen}profile-wide`], KOPFBILD],
  ["motiv-studio", "Leistungen und Ratgeber", "Auto im Studio", [`${gen}studio-wide`], KOPFBILD],
  ["motiv-ruecklicht", "Leistungen und Ratgeber", "Heck mit Rücklicht", [`${gen}taillight`], KOPFBILD],
  ["motiv-pflege", "Leistungen und Ratgeber", "Tücher und Pflegemittel", [`${gen}towels`], KOPFBILD],
  ["motiv-rad", "Leistungen und Ratgeber", "Rad und Bremse", [`${gen}wheel-wide`], KOPFBILD],
  ["hintergrund-linien", "Hintergründe", "Hintergrund Karosserielinien", [`${bg}chrome-curves`], HINTERGRUND],
  ["hintergrund-cockpit", "Hintergründe", "Hintergrund Cockpit", [`${bg}cockpit-wide`], HINTERGRUND],
  ["hintergrund-tropfen", "Hintergründe", "Hintergrund Tropfen", [`${bg}drops-wide`], HINTERGRUND],
  ["hintergrund-scheinwerfer", "Hintergründe", "Hintergrund Scheinwerfer", [`${bg}headlight-wide`], HINTERGRUND],
  ["hintergrund-ledersitz", "Hintergründe", "Hintergrund Ledersitz", [`${bg}leather-wide`], HINTERGRUND],
  ["hintergrund-naehte", "Hintergründe", "Hintergrund Nähte", [`${bg}stitching`], HINTERGRUND],
  ["hintergrund-ruecklicht", "Hintergründe", "Hintergrund Rücklicht", [`${bg}taillight`], HINTERGRUND],
  ["hintergrund-rad", "Hintergründe", "Hintergrund Rad", [`${bg}wheel-wide`], HINTERGRUND],
  ["menue", "Menü und Teilen", "Bild im Menü", ["/media/private"]],
  ["teilen", "Menü und Teilen", "Vorschaubild beim Teilen (WhatsApp, Facebook)", ["/media/hero"]],
  ["beispiel-innen-leicht", "Konfigurator", "Beispiel Innenraum: leicht", ["/media/konfigurator/innen-leicht"]],
  ["beispiel-innen-mittel", "Konfigurator", "Beispiel Innenraum: mittel", ["/media/konfigurator/innen-mittel"]],
  ["beispiel-innen-stark", "Konfigurator", "Beispiel Innenraum: stark", ["/media/konfigurator/innen-stark"]],
  ["beispiel-sitze-leicht", "Konfigurator", "Beispiel Sitzflecken: keine Flecken", ["/media/konfigurator/sitze-leicht"]],
  ["beispiel-sitze-mittel", "Konfigurator", "Beispiel Sitzflecken: mittel", ["/media/konfigurator/sitze-mittel"]],
  ["beispiel-sitze-stark", "Konfigurator", "Beispiel Sitzflecken: stark", ["/media/konfigurator/sitze-stark"]],
  ["beispiel-tierhaare-leicht", "Konfigurator", "Beispiel Tierhaare: leicht", ["/media/konfigurator/tierhaare-leicht"]],
  ["beispiel-tierhaare-mittel", "Konfigurator", "Beispiel Tierhaare: mittel", ["/media/konfigurator/tierhaare-mittel"]],
  ["beispiel-tierhaare-stark", "Konfigurator", "Beispiel Tierhaare: stark", ["/media/konfigurator/tierhaare-stark"]],
  ["beispiel-dachhimmel-leicht", "Konfigurator", "Beispiel Dachhimmel: leicht", ["/media/konfigurator/dachhimmel-leicht"]],
  ["beispiel-dachhimmel-flecken", "Konfigurator", "Beispiel Dachhimmel: Flecken", ["/media/konfigurator/dachhimmel-flecken"]],
  ["beispiel-dachhimmel-stark", "Konfigurator", "Beispiel Dachhimmel: stark", ["/media/konfigurator/dachhimmel-stark"]],
  ["beispiel-aussen-leicht", "Konfigurator", "Beispiel Außenwäsche: leicht", ["/media/konfigurator/aussen-leicht"]],
  ["beispiel-aussen-mittel", "Konfigurator", "Beispiel Außenwäsche: mittel", ["/media/konfigurator/aussen-mittel"]],
  ["beispiel-aussen-stark", "Konfigurator", "Beispiel Außenwäsche: stark", ["/media/konfigurator/aussen-stark"]],
  ["beispiel-lack-leicht", "Konfigurator", "Beispiel Lack: leicht", ["/media/konfigurator/lack-leicht"]],
  ["beispiel-lack-mittel", "Konfigurator", "Beispiel Lack: mittel", ["/media/konfigurator/lack-mittel"]],
  ["beispiel-lack-stark", "Konfigurator", "Beispiel Lack: stark", ["/media/konfigurator/lack-stark"]],
  ["beispiel-felgen-leicht", "Konfigurator", "Beispiel Felgen: leicht", ["/media/konfigurator/felgen-leicht"]],
  ["beispiel-felgen-mittel", "Konfigurator", "Beispiel Felgen: mittel", ["/media/konfigurator/felgen-mittel"]],
  ["beispiel-felgen-stark", "Konfigurator", "Beispiel Felgen: stark", ["/media/konfigurator/felgen-stark"]],
];

const publicDir = fileURLToPath(new URL("../public", import.meta.url));

export async function fotoPlaetze() {
  const files = readdirSync(`${publicDir}/media`, { recursive: true, encoding: "utf8" }).map((name) => `/media/${name.replaceAll("\\", "/")}`);
  /** @type {Record<string, Platz>} */
  const result = {};
  for (const [key, bereich, name, stems, hell] of plaetze) {
    const own = files.filter((file) =>
      stems.some((stem) => file.startsWith(stem) && /^(-\d{3,4}|-full)?\.(avif|webp|jpg)$/.test(file.slice(stem.length))),
    );
    const sized = await Promise.all(own.map(/** @returns {Promise<[string,number[]]>} */ async (file) => {
      const { width, height } = await sharp(publicDir + file).metadata();
      return [file, [width, height]];
    }));
    sized.sort(([a], [b]) => (a < b ? -1 : 1));
    result[key] = { bereich, name, ...(hell ? { hell } : {}), dateien: Object.fromEntries(sized) };
  }
  return result;
}

/** Für das Panel reichen Name, Maße und ein mittelgroßes Vorschaubild. @param {Record<string, Platz>} all */
export function panelPlaetze(all) {
  return Object.entries(all).map(([key, { bereich, name, hell, dateien }]) => {
    const files = Object.entries(dateien);
    const [breite, hoehe] = files.map(([, size]) => size).sort((a, b) => b[0] - a[0])[0];
    const bild = files.filter(([file]) => !file.endsWith(".avif")).sort((a, b) => Math.abs(a[1][0] - 800) - Math.abs(b[1][0] - 800))[0][0];
    return { key, bereich, name, breite, hoehe, hell: hell ?? null, bild };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const all = await fotoPlaetze();
  writeFileSync(new URL("../src/data/foto-plaetze.generated.json", import.meta.url), `${JSON.stringify(all, null, 1)}\n`);
  writeFileSync(new URL("../public/panel-fotoplaetze.json", import.meta.url), panelText(all));
  const at = process.argv.indexOf("--panel");
  if (at > 0) writeFileSync(process.argv[at + 1], panelText(all));
  const count = Object.values(all).reduce((sum, item) => sum + Object.keys(item.dateien).length, 0);
  console.log(`${Object.keys(all).length} Fotoplätze, ${count} Dateien.`);
}

/** @param {Record<string, Platz>} all */
export function panelText(all) {
  return `[\n${panelPlaetze(all).map((item) => JSON.stringify(item)).join(",\n")}\n]\n`;
}

export const gespeichert = () => JSON.parse(readFileSync(new URL("../src/data/foto-plaetze.generated.json", import.meta.url), "utf8"));
