/** Name des geschlossenen Tages („JJJJ-MM-TT“) oder null. Wochenenden zählen hier nicht. */
export function feiertag(tag: string): string | null;
/** Vom Betreiber im Panel geschlossen: Wochentage (0 = Sonntag) und einzelne Tage mit Namen. */
export function setGeschlossen(wochentage: number[], tage: Record<string, string>): void;
