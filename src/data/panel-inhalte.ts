import { neuBauen } from "./prices.ts";

/**
 * Texte, Google-Angaben, Fragen, Öffnungszeiten und Abholorte, die der Betreiber im Panel geändert und veröffentlicht hat.
 * Enthält nur Geändertes. Leer heißt: Jede Seite zeigt Zeichen für Zeichen ihren eingebauten Text.
 */
export type PanelTag = { day: string; closed: boolean; opens: string | null; closes: string | null };
export type PanelSondertag = { date: string; label: string; closed: boolean; opens: string | null; closes: string | null; note: string | null };
/** Pakete und Express, wie der Betreiber sie im Panel pflegt. Pakete in Anzeigereihenfolge, nur aktive. `items: null` und fehlende `garantie`: nicht geändert. */
export type PanelPaket = { id: "basis" | "premium" | "keramik" | "highend"; titel: string; items: string[] | null; standzeit: string | null; garantie?: string | null; inklusive: string[] };
export type PanelExpress = { id: string; label: string; preise: { kompakt: number; suv: number; transporter: number }; text: string };
/** Partnerleistung auf Anfrage. `preisEur: null` = Preis erst nach der Prüfung. */
export type PanelPartner = { id: string; label: string; text: string; preisEur: number | null };
export type PanelInhalte = {
  leistungen: Record<string, { nav: string; intro: string; body: string[] }>;
  orte: Record<string, { blurb: string; pickupNote: string }>;
  /** Titel und Einleitung im Seitenkopf, je Adresse. */
  seiten: Record<string, { title: string; lead: string }>;
  seo: Record<string, { title: string; description: string }>;
  /** Kennung der eingebauten Frage → neuer Wortlaut. */
  fragen: Record<string, { q: string; a: string }>;
  neueFragen: { q: string; a: string; seiten: string[] }[];
  zeiten: { week: PanelTag[]; specialDays: PanelSondertag[] } | null;
  abholorte: string[] | null;
  angebot: { pakete: PanelPaket[]; express: PanelExpress[]; partner: PanelPartner[]; holBring: PanelPaket["id"][] } | null;
};

export const INHALTE_GLOBAL = "__WG_INHALTE__";
export const KEINE_INHALTE: PanelInhalte = {
  leistungen: {}, orte: {}, seiten: {}, seo: {}, fragen: {}, neueFragen: [], zeiten: null, abholorte: null, angebot: null,
};

// Im Browser steht der Stand des Servers vor allen Modulen bereit (`LivePricesScript`).
let inhalte: PanelInhalte = ((globalThis as Record<string, unknown>)[INHALTE_GLOBAL] as PanelInhalte | undefined) ?? KEINE_INHALTE;
export const panelInhalte = () => inhalte;

/** Nur auf dem Server: neuer veröffentlichter Stand. Alle daraus gebauten Texte entstehen neu. */
export function setPanelInhalte(next: PanelInhalte) {
  if (JSON.stringify(next) === JSON.stringify(inhalte)) return false;
  inhalte = next;
  neuBauen();
  return true;
}

/** Feste Kennung einer eingebauten Frage: gleich im Panel und auf der Webseite. */
export function frageId(frage: string) {
  return frage
    .toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+/, "").slice(0, 60).replace(/-+$/, "");
}

export function mitPanelFragen<T extends { q: string; a: string }>(fragen: readonly T[]): T[] {
  return fragen.map((frage) => {
    const neu = inhalte.fragen[frageId(frage.q)];
    return neu ? { ...frage, ...neu } : frage;
  });
}
/** Neu angelegte Fragen für eine Seite. */
export const neuePanelFragen = (path: string) =>
  inhalte.neueFragen.filter((frage) => frage.seiten.includes(path)).map(({ q, a }) => ({ q, a }));

export const mitPanelLeistungen = <T extends { slug: string }>(leistungen: T[]): T[] =>
  leistungen.map((leistung) => ({ ...leistung, ...inhalte.leistungen[leistung.slug] }));
export const mitPanelOrten = <T extends { slug: string }>(orte: T[]): T[] =>
  orte.map((ort) => ({ ...ort, ...inhalte.orte[ort.slug] }));

/** Adressen, deren Inhalt aus dem Panel kommt (für das Datum in der Sitemap). */
export const panelSeiten = () => [
  ...new Set([
    ...Object.keys(inhalte.seiten),
    ...Object.keys(inhalte.seo),
    ...Object.keys(inhalte.leistungen).map((slug) => `/leistungen/${slug}`),
    ...Object.keys(inhalte.orte).map((slug) => `/abholservice/${slug}`),
  ]),
];
