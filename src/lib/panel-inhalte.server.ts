import { KEINE_INHALTE, frageId, type PanelInhalte, type PanelPaket, type PanelSondertag, type PanelTag } from "../data/panel-inhalte.ts";
import { cities, services } from "../data/site.ts";
import { EXTRA_IM_MODELL, PAKET_IM_MODELL } from "./modell-preise.ts";
import type { Angebot } from "./konfigurator.model.ts";
import type { FassungState, PriceModel } from "./fassung.server.ts";
import { fassungAngebot, preisEinsetzen } from "./fassung.server.ts";
import { ANGEBOT_V10 } from "./konfigurator-angebot.mjs";
import { PRICE_MODEL_V10 } from "./price-engine-v10.mjs";

/**
 * Vertrag v3, Teil „inhalte“: Texte, Google-Angaben, Fragen, Öffnungszeiten und Abholorte aus dem Panel.
 * Übernommen wird nur, was der Betreiber wirklich geändert hat (`geaendert`). Ein unpassender Eintrag fällt einzeln weg,
 * dann gilt dort der eingebaute Text. Preise und alle anderen Einträge bleiben davon unberührt.
 */
type Eintrag = Record<string, unknown>;
const objekt = (value: unknown): Eintrag => (value && typeof value === "object" && !Array.isArray(value) ? (value as Eintrag) : {});
const geaendert = (value: unknown): Eintrag[] =>
  (Array.isArray(value) ? value : []).slice(0, 500).map(objekt).filter((eintrag) => eintrag.geaendert === true);
const steuerzeichen = (text: string) => [...text].some((char) => (char.charCodeAt(0) < 32 && char !== "\n") || char.charCodeAt(0) === 127);
const PFAD = /^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/;
const DATUM = /^\d{4}-\d{2}-\d{2}$/;
const UHR = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export function panelInhalteAus(state: FassungState): PanelInhalte {
  if (state.source !== "fassung" || !state.inhalte) return KEINE_INHALTE;
  const quelle = objekt(state.inhalte);
  /** Text mit eingesetzten Preisen derselben Fassung, sonst null. */
  const text = (value: unknown, min: number, max: number) => {
    if (typeof value !== "string" || steuerzeichen(value)) return null;
    const fertig = preisEinsetzen(value.trim(), state.priceModel);
    return fertig !== null && !/[{}]/.test(fertig) && fertig.length >= min && fertig.length <= max ? fertig : null;
  };
  const inhalte: PanelInhalte = structuredClone(KEINE_INHALTE);

  const seo = (value: unknown) => {
    const { path, title, description } = objekt(value);
    const t = text(title, 5, 70), d = text(description, 50, 180);
    if (typeof path === "string" && PFAD.test(path) && t && d) inhalte.seo[path] = { title: t, description: d };
  };
  for (const eintrag of geaendert(quelle.leistungen)) {
    if (!services.some((service) => service.slug === eintrag.id)) continue;
    const nav = text(eintrag.label, 2, 80), intro = text(eintrag.summary, 10, 600), body = text(eintrag.body, 1, 20_000);
    if (!nav || !intro || !body) continue;
    inhalte.leistungen[eintrag.id as string] = { nav, intro, body: body.split(/\n{2,}/).map((absatz) => absatz.trim()).filter(Boolean) };
    seo(eintrag.seo);
  }
  for (const eintrag of geaendert(quelle.ortsseiten)) {
    if (!cities.some((city) => city.slug === eintrag.id)) continue;
    const blurb = text(eintrag.intro, 10, 600), pickupNote = text(eintrag.body, 1, 4000);
    if (!blurb || !pickupNote) continue;
    inhalte.orte[eintrag.id as string] = { blurb, pickupNote };
    seo(eintrag.seo);
  }
  for (const eintrag of geaendert(quelle.seiten)) {
    const path = objekt(eintrag.seo).path;
    const title = text(eintrag.title, 2, 160), lead = text(eintrag.body, 1, 1000);
    if (typeof path !== "string" || !PFAD.test(path) || !title || !lead) continue;
    inhalte.seiten[path] = { title, lead };
    seo(eintrag.seo);
  }
  for (const eintrag of geaendert(quelle.faq).slice(0, 200)) {
    const q = text(eintrag.frage, 5, 300), a = text(eintrag.antwort, 1, 4000);
    if (typeof eintrag.id !== "string" || !q?.endsWith("?") || !a) continue;
    // Eingebaute Fragen tragen ihre feste Kennung; alles andere hat der Betreiber neu angelegt.
    if (eintrag.id.startsWith(FRAGE_PREFIX)) inhalte.fragen[eintrag.id.slice(FRAGE_PREFIX.length)] = { q, a };
    else {
      const seiten = (Array.isArray(eintrag.seiten) ? eintrag.seiten : []).filter((path): path is string => typeof path === "string" && PFAD.test(path));
      inhalte.neueFragen.push({ q, a, seiten });
    }
  }

  const zeiten = objekt(quelle.oeffnungszeiten);
  if (zeiten.geaendert === true) inhalte.zeiten = zeitenAus(zeiten);
  const abholorte = objekt(quelle.abholorte);
  if (abholorte.geaendert === true && Array.isArray(abholorte.orte))
    inhalte.abholorte = abholorte.orte.map((ort) => objekt(ort).id).filter((id): id is string => cities.some((city) => city.slug === id));
  inhalte.angebot = angebotAus(state);
  return JSON.stringify(inhalte) === JSON.stringify(KEINE_INHALTE) ? KEINE_INHALTE : inhalte;
}

type Fassung = Extract<FassungState, { source: "fassung" }>;
/**
 * Pakete, Express und Hol- und Bringservice für Paket- und Preisseiten: dieselbe Fassung wie im Konfigurator.
 * Ohne Änderung im Panel `null`, dann behalten die Seiten ihre eingebauten Texte.
 */
function angebotAus(state: FassungState): PanelInhalte["angebot"] {
  if (state.source !== "fassung" || !state.angebot) return null;
  const start = { ...state, angebot: ANGEBOT_V10 as Angebot, priceModel: { ...state.priceModel, extras: (PRICE_MODEL_V10 as PriceModel).extras } };
  const angebot = seitenAngebot(state);
  return JSON.stringify(angebot) === JSON.stringify(seitenAngebot(start)) ? null : angebot;
}
function seitenAngebot(state: Fassung): NonNullable<PanelInhalte["angebot"]> {
  const garantien = new Map((ANGEBOT_V10 as Angebot).pakete.map((p) => [p.id, p.garantie]));
  const eingebaut = new Map((ANGEBOT_V10 as Angebot).pakete.map((p) => [p.id, JSON.stringify([p.enthalten, p.standzeit])]));
  const geaendert = new Set(state.angebot?.pakete.filter((p) => JSON.stringify([p.enthalten, p.standzeit]) !== eingebaut.get(p.id)).map((p) => p.id));
  const { pakete, express, partner, holBring } = fassungAngebot(state);
  const extras = state.priceModel.extras as Record<string, { includedIn?: string[] } | undefined>;
  const seite = (paket: string) => (Object.keys(PAKET_IM_MODELL) as PanelPaket["id"][]).find((id) => PAKET_IM_MODELL[id] === paket);
  return {
    pakete: pakete.flatMap(({ id: paket, titel, enthalten, standzeit, garantie }) => {
      const id = seite(paket);
      const inklusive = Object.keys(EXTRA_IM_MODELL).filter((extra) => extras[EXTRA_IM_MODELL[extra]]?.includedIn?.includes(paket));
      return id ? [{ id, titel, items: geaendert.has(paket) && enthalten.length ? enthalten : null, standzeit, ...(garantie !== garantien.get(paket) && { garantie }), inklusive }] : [];
    }),
    express,
    partner,
    holBring: holBring.pakete.flatMap((paket) => seite(paket) ?? []),
  };
}

/** Kennung einer eingebauten Frage im Panel. */
export const FRAGE_PREFIX = "web-";
export const panelFrageId = (frage: string) => FRAGE_PREFIX + frageId(frage);

/** Nur eine vollständige, stimmige Woche zählt. Ganz ohne offenen Tag bleibt der eingebaute Stand. */
function zeitenAus(zeiten: Eintrag): PanelInhalte["zeiten"] {
  const woche = (Array.isArray(zeiten.week) ? zeiten.week : []).map(objekt);
  const offen = (tag: Eintrag) =>
    typeof tag.opens === "string" && typeof tag.closes === "string" && UHR.test(tag.opens) && UHR.test(tag.closes) && tag.opens < tag.closes;
  const passt = (tag: Eintrag) => tag.closed === true || (tag.closed === false && offen(tag));
  if (woche.length !== 7 || new Set(woche.map((tag) => tag.day)).size !== 7 || !woche.every(passt) || woche.every((tag) => tag.closed)) return null;
  const zeit = (tag: Eintrag) => ({
    closed: tag.closed === true,
    opens: tag.closed ? null : (tag.opens as string),
    closes: tag.closed ? null : (tag.closes as string),
  });
  return {
    week: woche.map((tag): PanelTag => ({ day: String(tag.day), ...zeit(tag) })),
    specialDays: (Array.isArray(zeiten.specialDays) ? zeiten.specialDays : [])
      .slice(0, 100)
      .map(objekt)
      .filter((tag) => typeof tag.date === "string" && DATUM.test(tag.date) && typeof tag.label === "string" && passt(tag))
      .map((tag): PanelSondertag => ({
        date: tag.date as string,
        label: tag.label as string,
        ...zeit(tag),
        note: typeof tag.note === "string" && tag.note.trim() && tag.note.length <= 300 && !steuerzeichen(tag.note) ? tag.note.trim() : null,
      })),
  };
}
