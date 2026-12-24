// Typen für das byte-gleiche Modul `konfigurator-angebot.mjs` (Panel und Webseite).
export type AngebotPaket = { id: string; titel: string; text: string | null; enthalten: string[]; standzeit: string | null; garantie: string | null };
export type AngebotExtra = { id: string; titel: string; text: string | null };
export type AngebotExpress = { id: string; label: string; preise: { kompakt: number; suv: number; transporter: number }; text: string | null };
export type AngebotPartner = { id: string; label: string; text: string | null; preisEur: number | null };
export type AngebotZiel = { id: string; titel: string; text: string | null };
export type AngebotEmpfehlung = { id: string; paket: string; wenn: Record<string, string[]>; titel: string; text: string };
export type FahrzeugAufbau = "kleinwagen" | "kompakt" | "mittelklasse" | "limousine" | "suv" | "cabrio" | "van" | "begutachtung";
export type AngebotFahrzeug = { id: string; marke: string; modell: string; aufbau: FahrzeugAufbau };
export type AngebotV10 = {
  pakete: AngebotPaket[];
  extras: AngebotExtra[];
  express: AngebotExpress[];
  partner: AngebotPartner[];
  ziele: AngebotZiel[];
  empfehlungen: AngebotEmpfehlung[];
  holBring: { pakete: string[]; text: string | null };
  begutachtung: { luxusMarken: string[]; oldtimerJahre: number };
  /** Vor v6 fehlt die Liste und gilt als leer. */
  fahrzeuge?: AngebotFahrzeug[];
  upgradeBisEur: number;
};
export type AngebotAngaben = Partial<Record<"ziel" | "innen" | "aussen" | "lack" | "tierhaare" | "geruch" | "dachhimmel", string | null>>;
export const ANGEBOT_FELDER: Readonly<Record<string, readonly string[]>>;
export const FAHRZEUG_AUFBAUTEN: readonly FahrzeugAufbau[];
export function fahrzeugSchluessel(value: unknown): string;
export const EXPRESS_KLASSEN: Readonly<Record<string, string>>;
export const ANGEBOT_V10: AngebotV10;
export function validateAngebot(angebot: unknown, model?: unknown): AngebotV10;
export function empfehle(angebot: AngebotV10, angaben: AngebotAngaben): AngebotEmpfehlung | null;
export function expressMoeglich(angaben: AngebotAngaben): boolean;
export function expressPreis(eintrag: AngebotExpress, klasse: string): number | null;
export function holBringMoeglich(angebot: AngebotV10, paket: string): boolean;
