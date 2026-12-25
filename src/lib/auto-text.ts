/**
 * Auto in eigenen Worten: liest Marke, Modell, Baujahr und genannte Auffälligkeiten aus einem kurzen Text.
 * Rechnet nur im Browser, ohne KI und ohne Übertragung. Das Ergebnis ist immer ein Vorschlag: Der Kunde übernimmt ihn selbst,
 * und jede Zustandsstufe wählt er weiterhin in der passenden Frage.
 */
import { leseMarke, marken, normal, sucheModell } from "./fahrzeugerkennung.mjs";
import type { AngebotFahrzeug } from "./konfigurator-angebot.mjs";
import type { FrageKey } from "./konfigurator.model.ts";

export type AutoVorschlag = {
  marke: string;
  modell: string;
  baujahr: string;
  /** Was der Kunde zum Zustand geschrieben hat, je Frage. Kein vorgewählter Wert, nur eine Erinnerung an der Frage. */
  hinweise: Partial<Record<FrageKey, string[]>>;
  /** Pflichtangaben, die im Text fehlen. */
  fehlt: ("Marke" | "Modell" | "Baujahr")[];
};
export const AUTO_TEXT_MAX = 300;

const HINWEISE: [FrageKey, string, RegExp][] = [
  ["besonderes", "Tierhaare", /\b(tierhaare?|hundehaare?|katzenhaare?|pferdehaare?|hund|hunde|katze|katzen)\b/],
  ["besonderes", "Geruch", /\b(geruch|gerueche|riecht|stinkt|muffig|raucherauto|raucherfahrzeug|geraucht|nikotin|zigaretten?\w*)\b/],
  ["besonderes", "Dachhimmel", /\bdachhimmel\b/],
  ["sitze", "Flecken", /\b(\w*flecken|\w*fleck|kaffee|erbrochen\w*|milch)\b/],
  ["sitze", "Leder", /\b(teil|voll|kunst)?leder\w*\b/],
  ["sitze", "Alcantara", /\balcantara\b/],
  ["innen", "Sand oder Krümel", /\b(sand|sandig|kruemel|broesel|kindersitz\w*)\b/],
  ["aussen", "Baumharz, Teer oder Insekten", /\b(baumharz|harz|teer\w*|flugrost|insekten|vogelkot)\b/],
  ["lack", "Kratzer oder matter Lack", /\b(kratzer|zerkratzt|verkratzt|hologramme?|swirls?|matt|matte[rn]?|waschspuren|waschstrassen\w*|stumpf)\b/],
  ["ziel", "Leasingrückgabe", /\bleasing\w*\b/],
  ["ziel", "Verkauf", /\b(verkauf\w*|verkaufen)\b/],
];
/** „kein Hund“, „ohne Kratzer“, „keine großen Flecken“: genannt, aber gerade nicht vorhanden. */
const VERNEINT = /\b(kein|keine|keinen|keinerlei|ohne|nicht|nie|weder|noch)( \w+)? $/;
const umlaute = (text: string) => text.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, " ");

export function leseAutoText(liste: readonly AngebotFahrzeug[], roh: string, heute = new Date()): AutoVorschlag {
  const text = roh.slice(0, AUTO_TEXT_MAX);
  const worte = text.replace(/[,;!?()"„“]+/g, " , ").split(/\s+/).map((x) => x.replace(/^[.:]+|[.:]+$/g, "")).filter(Boolean);
  let marke = "";
  let modell = "";
  let benutzt = new Set<number>();
  const uebernimm = (start: number, name: string, treffer: { modell: string; worte: number }) => {
    marke = name;
    modell = treffer.modell;
    benutzt = new Set(Array.from({ length: treffer.worte }, (_, k) => start + k));
  };
  // Erst eine genannte Marke mit Modell dahinter, dann ein Modell, das es nur bei einer Marke gibt („Touran 2016“).
  for (let i = 0; i < worte.length && !modell; i += 1) {
    const m = leseMarke(liste, worte.slice(i, i + 3));
    if (!m) continue;
    if (!marke) marke = m.name;
    const ab = i + m.worte;
    const treffer = sucheModell(liste, m.name, worte.slice(ab, ab + 6));
    if (treffer) uebernimm(ab, m.name, treffer);
  }
  for (let i = 0; i < worte.length && !modell; i += 1) {
    const treffer = sucheModell(liste, marke || null, worte.slice(i, i + 6));
    if (treffer) uebernimm(i, treffer.marke, treffer);
  }
  const grenze = heute.getFullYear();
  const jahre = worte.flatMap((wort, i) => {
    if (benutzt.has(i) || /^(km|tkm|kilometer|€|euro|eur)$/i.test(worte[i + 1] ?? "")) return [];
    const jahr = /^(?:(?:0?[1-9]|1[0-2])[/.])?((?:19|20)\d\d)(?:er)?$/.exec(wort)?.[1];
    return jahr && Number(jahr) >= 1930 && Number(jahr) <= grenze ? [jahr] : [];
  });
  // Zwei verschiedene Jahre („2016, gekauft 2020“): Wir raten nicht, der Kunde trägt das Baujahr selbst ein.
  const baujahr = new Set(jahre).size === 1 ? jahre[0] : "";
  const glatt = umlaute(text);
  const hinweise: AutoVorschlag["hinweise"] = {};
  for (const [frage, name, muster] of HINWEISE) {
    const treffer = [...glatt.matchAll(new RegExp(muster, "g"))].some((x) => !VERNEINT.test(glatt.slice(0, x.index)));
    if (treffer) (hinweise[frage] ??= []).push(name);
  }
  const fehlt: AutoVorschlag["fehlt"] = [];
  if (!marke) fehlt.push("Marke");
  if (!modell) fehlt.push("Modell");
  if (!baujahr) fehlt.push("Baujahr");
  return { marke, modell, baujahr, hinweise, fehlt };
}

/** Antwort der Fotoerkennung prüfen: nur bekannte Marken, das Modell nur, wenn wir es bei dieser Marke kennen. */
export function pruefeFotoVorschlag(liste: readonly AngebotFahrzeug[], antwort: unknown): { marke: string; modell: string } | null {
  const { marke, modell } = (antwort ?? {}) as { marke?: unknown; modell?: unknown };
  if (typeof marke !== "string" || !marken(liste).includes(marke)) return null;
  const worte = typeof modell === "string" && modell.length <= 40 ? modell.split(/\s+/).filter(Boolean) : [];
  const ohneMarke = worte.length && normal(worte[0]) === normal(marke) ? worte.slice(1) : worte;
  return { marke, modell: ohneMarke.length ? sucheModell(liste, marke, ohneMarke)?.modell ?? "" : "" };
}
