// Typen für das byte-gleiche Modul `fahrzeugliste.mjs` (Panel und Webseite). Nur auf dem Server laden: Der Browser bekommt die Liste gepackt.
import type { AngebotFahrzeug } from "./konfigurator-angebot.mjs";
/** Die eingebaute Liste. Wird erst beim ersten Aufruf gelesen und danach behalten. */
export function fahrzeugliste(): readonly AngebotFahrzeug[];
/** Angebot mit vollständiger Fahrzeugliste, auch wenn es aus einer älteren Fassung stammt. */
export function mitFahrzeugliste<T extends { fahrzeuge?: unknown; begutachtung: { luxusMarken: string[]; oldtimerJahre: number; abEur?: number } }>(angebot: T): Omit<T, "fahrzeuge"> & { fahrzeuge: AngebotFahrzeug[] };
