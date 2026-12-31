// Typen für das byte-gleiche Modul `fahrzeugerkennung.mjs` (Panel und Webseite).
import type { AngebotFahrzeug } from "./konfigurator-angebot.mjs";
type Liste = readonly AngebotFahrzeug[];
export type Aufbau = "kleinwagen" | "kompakt" | "mittelklasse" | "limousine" | "suv" | "van";
export type Erkennung =
  /** Größe steht fest. `verdeck`: Cabrio, dafür gibt es eigene Zusätze. */
  | { art: "erkannt"; aufbau: Aufbau; verdeck: boolean; name: string; marke: string }
  /** Kein Festpreis, persönliche Begutachtung. */
  | { art: "begutachtung"; verdeck: boolean; name: string; marke: string }
  /** Steht nicht in der Liste: Die Seite fragt einmal nach der Fahrzeugart. */
  | { art: "unbekannt"; vorschlag: { marke: string; modell: string } | null };
export const MARKEN_NAMEN: Readonly<Record<string, readonly string[]>>;
export const MARKEN_OBEN: readonly string[];
export function markeOffiziell(marke: string): string;
export function normal(text: string): string;
export function nenntCabrio(modell: string): boolean;
export function erkenneFahrzeug(liste: Liste, marke: string, modell: string, optionen?: { baujahr?: string | number | null; abEur?: number }): Erkennung;
/** Ausführungen eines mehrdeutigen Modells („Astra“: Schrägheck oder Sports Tourer) oder null. `gewaehlt` steht nur, wenn die Eingabe sie schon nennt. */
export type Ausfuehrungen = { modell: string; wahl: { modell: string; hinweis: string }[]; gewaehlt: string | null };
export function ausfuehrungen(liste: Liste, marke: string, modell: string, optionen?: { baujahr?: string | number | null; abEur?: number }): Ausfuehrungen | null;
export function marken(liste: Liste): string[];
export function markenAuswahl(liste: Liste, eingabe: string, baujahr?: string): string[];
export function modelleAuswahl(liste: Liste, marke: string, eingabe: string, baujahr?: string): string[];
export function jahreAuswahl(liste: Liste, marke: string, modell: string, heute: number): string[];
export function leseMarke(liste: Liste, worte: string[]): { name: string; worte: number } | null;
export function sucheModell(liste: Liste, marke: string | null, worte: string[]): { marke: string; modell: string; worte: number } | null;
export function packeFahrzeuge(liste: Liste): string;
export function entpackeFahrzeuge(text: string): AngebotFahrzeug[];
