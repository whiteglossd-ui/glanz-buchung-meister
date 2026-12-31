// Typen für das byte-gleiche Modul `konfigurator-angebot.mjs` (Panel und Webseite).
export type AngebotPaket = { id: string; titel: string; text: string | null; enthalten: string[]; standzeit: string | null; garantie: string | null };
export type AngebotExtra = { id: string; titel: string; text: string | null };
export type AngebotExpress = { id: string; label: string; preise: { kompakt: number; suv: number; transporter: number }; text: string | null };
export type AngebotPartner = { id: string; label: string; text: string | null; preisEur: number | null };
export type AngebotZiel = { id: string; titel: string; text: string | null };
export type AngebotEmpfehlung = { id: string; paket: string; wenn: Record<string, string[]>; titel: string; text: string };
export type FahrzeugAufbau = "kleinwagen" | "kompakt" | "mittelklasse" | "limousine" | "suv" | "cabrio" | "van" | "begutachtung";
/** `von` und `bis`: Baujahre, null = offen. `namen`: Ausführungen wie „Golf GTI“. `wertEur`: Neupreis, null = normaler Preis. */
export type AngebotFahrzeug = {
  id: string; marke: string; modell: string; aufbau: FahrzeugAufbau;
  von: number | null; bis: number | null; namen: readonly string[]; verdeck: boolean; oben: boolean; wertEur: number | null;
};
/** Form bis Vertrag v6: nur einzelne Ausnahmen, ohne Baujahre. */
export type AngebotFahrzeugV6 = Pick<AngebotFahrzeug, "id" | "marke" | "modell" | "aufbau">;
export type AngebotV10 = {
  pakete: AngebotPaket[];
  extras: AngebotExtra[];
  express: AngebotExpress[];
  partner: AngebotPartner[];
  ziele: AngebotZiel[];
  empfehlungen: AngebotEmpfehlung[];
  holBring: { pakete: string[]; text: string | null };
  /** `abEur`: ab diesem Neupreis kein Festpreis. Fehlt vor v7. */
  begutachtung: { luxusMarken: string[]; oldtimerJahre: number; abEur?: number };
  /** Vor v6 fehlt die Liste und gilt als leer, v6 schickt nur Ausnahmen. */
  fahrzeuge?: readonly (AngebotFahrzeug | AngebotFahrzeugV6)[];
  upgradeBisEur: number;
};
export type AngebotAngaben = Partial<Record<"ziel" | "innen" | "aussen" | "lack" | "tierhaare" | "geruch" | "dachhimmel", string | null>>;
export const ANGEBOT_FELDER: Readonly<Record<string, readonly string[]>>;
export const FAHRZEUG_AUFBAUTEN: readonly FahrzeugAufbau[];
export const MAX_WERT_EUR: number;
export function fahrzeugSchluessel(value: unknown): string;
export function nurBegutachtung(eintrag: Pick<AngebotFahrzeug, "aufbau" | "wertEur">, abEur?: number): boolean;
export const EXPRESS_KLASSEN: Readonly<Record<string, string>>;
export const ANGEBOT_V10: AngebotV10;
export function validateAngebot(angebot: unknown, model?: unknown): AngebotV10;
export function empfehle(angebot: AngebotV10, angaben: AngebotAngaben): AngebotEmpfehlung | null;
export function expressMoeglich(angaben: AngebotAngaben): boolean;
export function expressPreis(eintrag: AngebotExpress, klasse: string): number | null;
export function holBringMoeglich(angebot: AngebotV10, paket: string): boolean;
