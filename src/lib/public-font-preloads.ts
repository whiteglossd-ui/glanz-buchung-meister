// Vorab lädt nur, was oben im Bild steht (31.12.2026). Überschrift, Unterzeile und Fließtext kommen aus __root.tsx,
// alle übrigen Schnitte holt der Browser, sobald er sie braucht. Das macht die Seite am Handy schneller.
const preload = (names: readonly string[]) => names.map(name => ({
  rel: "preload" as const,
  href: `/fonts/de-v1/${name}.woff2`,
  as: "font" as const,
  type: "font/woff2",
  crossOrigin: "anonymous" as const,
}));

/** Startseite Horb und Loßburg: Knöpfe und Eröffnungshinweis. */
export const homeFontPreloads = preload(["barlow-500"]);
/** Paketseiten: Einleitung und Knöpfe. */
export const packageFontPreloads = preload(["barlow-300", "barlow-500"]);
