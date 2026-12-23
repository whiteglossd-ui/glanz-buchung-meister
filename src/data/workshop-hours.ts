import { setGeschlossen } from "../lib/feiertage.mjs";
import { panelInhalte, type PanelSondertag, type PanelTag } from "./panel-inhalte.ts";
import { priced } from "./prices.ts";

const TAGE = [
  ["mo", "Mo", "Montag", "Monday"],
  ["di", "Di", "Dienstag", "Tuesday"],
  ["mi", "Mi", "Mittwoch", "Wednesday"],
  ["do", "Do", "Donnerstag", "Thursday"],
  ["fr", "Fr", "Freitag", "Friday"],
  ["sa", "Sa", "Samstag", "Saturday"],
  ["so", "So", "Sonntag", "Sunday"],
] as const;
/** Eingebaute Werkstattzeiten. Der Betreiber kann sie im Panel ändern. */
const EINGEBAUT: PanelTag[] = TAGE.map(([day], i) =>
  i < 5 ? { day, closed: false, opens: "09:00", closes: "17:00" } : { day, closed: true, opens: null, closes: null },
);

const liste = (teile: string[], und: string) =>
  teile.length < 2 ? (teile[0] ?? "") : `${teile.slice(0, -1).join(", ")} ${und} ${teile.at(-1)}`;
/** [0,1,2,3,4] → „Mo–Fr“, [5,6] → „Sa & So“, [0,1,3] → „Mo, Di & Do“. */
function tageText(tage: number[], lang: boolean) {
  const name = (i: number) => TAGE[i][lang ? 2 : 1];
  const folge = tage.length > 2 && tage.every((tag, i) => i === 0 || tag === tage[i - 1] + 1);
  if (folge) return lang ? `${name(tage[0])} bis ${name(tage.at(-1)!)}` : `${name(tage[0])}–${name(tage.at(-1)!)}`;
  return liste(tage.map(name), lang ? "und" : "&");
}

function zeiten() {
  const week = panelInhalte().zeiten?.week ?? EINGEBAUT;
  const gruppen = new Map<string, { opens: string; closes: string; tage: number[] }>();
  const zu: number[] = [];
  TAGE.forEach(([day], i) => {
    const tag = week.find((eintrag) => eintrag.day === day);
    if (!tag || tag.closed || !tag.opens || !tag.closes) return void zu.push(i);
    const key = `${tag.opens}-${tag.closes}`;
    const gruppe = gruppen.get(key) ?? { opens: tag.opens, closes: tag.closes, tage: [] };
    gruppe.tage.push(i);
    gruppen.set(key, gruppe);
  });
  return { offen: [...gruppen.values()], zu };
}

/** Öffnungszeiten für Schema.org, je Gruppe gleicher Zeiten ein Eintrag. */
export const openingHours: { opens: string; closes: string; dayOfWeek: string[] }[] = priced(() =>
  zeiten().offen.map(({ opens, closes, tage }) => ({ opens, closes, dayOfWeek: tage.map((i) => TAGE[i][3]) })),
);

const EINGEBAUTE_SONDERTAGE = ["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-31", "2027-01-01"];
/** Tage, an denen geschlossen ist (für Schema.org und die Terminwahl). */
export const closedDays: string[] = priced(() =>
  panelInhalte().zeiten?.specialDays.filter((tag) => tag.closed).map((tag) => tag.date) ?? EINGEBAUTE_SONDERTAGE,
);

// Terminwahl: Was der Betreiber im Panel schließt, lässt sich nicht mehr als Wunschtag wählen.
priced(() => {
  const eigene = panelInhalte().zeiten;
  setGeschlossen(
    eigene ? zeiten().zu.map((i) => (i + 1) % 7) : [],
    Object.fromEntries((eigene?.specialDays ?? []).filter((tag) => tag.closed).map((tag) => [tag.date, tag.label])),
  );
  return {};
});

// Feiertage 2026/27: nur Hinweistext, die Öffnungszeiten bei Google bleiben unverändert.
const holidays =
  "24., 25., 26. und 31. Dezember 2026 sowie 1. Januar 2027 geschlossen. Telefonisch tagsüber trotzdem erreichbar, Anfragen werden bearbeitet.";
// Ende des Hinweises: 2. Januar 2027, 00:00 Uhr in Berlin (MEZ, UTC+1).
const holidaysUntil = Date.parse("2027-01-01T23:00:00Z");

const VORLAUF_TAGE = 45;
/** Hinweis aus den Sondertagen des Panels: nur kommende Tage der nächsten Wochen. */
function eigenerHinweis(tage: PanelSondertag[], now: Date) {
  const heute = now.toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
  const bis = new Date(now.getTime() + VORLAUF_TAGE * 86_400_000).toISOString().slice(0, 10);
  const naechste = tage.filter((tag) => tag.date >= heute && tag.date <= bis).sort((a, b) => a.date.localeCompare(b.date));
  if (naechste.length === 0) return null;
  const datum = (tag: PanelSondertag) => tag.date.split("-").reverse().join(".");
  const zu = naechste.filter((tag) => tag.closed).map(datum);
  const anders = naechste.filter((tag) => !tag.closed && tag.opens && tag.closes).map((tag) => `${datum(tag)} von ${tag.opens} bis ${tag.closes} Uhr geöffnet.`);
  const notizen = [...new Set(naechste.map((tag) => tag.note?.trim()).filter(Boolean))];
  return [zu.length ? `${liste(zu, "und")} geschlossen.` : "", ...anders, ...notizen].filter(Boolean).join(" ") || null;
}

/** Feiertagshinweis bis einschließlich 1. Januar 2027, danach leer. Eigene Sondertage aus dem Panel gehen vor. */
export function holidayNotice(now: Date = new Date()): string | null {
  const eigene = panelInhalte().zeiten;
  if (eigene) return eigenerHinweis(eigene.specialDays, now);
  return now.getTime() < holidaysUntil ? holidays : null;
}

export const workshopCopy = priced(() => {
  const { offen, zu } = zeiten();
  const kurz = (sep: string, uhr: string) => offen.map((g) => `${tageText(g.tage, false)}${sep}${g.opens}–${g.closes}${uhr}`).join(" · ");
  /** „Montag bis Freitag von 09:00 bis 17:00 Uhr“ */
  const lang = liste(offen.map((g) => `${tageText(g.tage, true)} von ${g.opens} bis ${g.closes} Uhr`), "sowie");
  const zuKurz = tageText(zu, false);
  const weekdays = kurz(" ", "\u00a0Uhr");
  const regular = [kurz(": ", " Uhr"), ...(zu.length ? [`${zuKurz}: Geschlossen`] : [])].join(" · ");
  const wochenendeZu = zu.includes(5) && zu.includes(6);
  const notice = `Termine sowie Fahrzeugabholungen und -rückgaben über unseren Hol- und Bringservice sind nur nach vorheriger Absprache innerhalb der Öffnungszeiten ${lang} möglich.${wochenendeZu ? " Wochenendtermine und Abholung am Wochenende bieten wir nicht an." : ""}`;
  const werktage = offen.flatMap((g) => g.tage).filter((i) => i < 5).sort();
  return {
    lang,
    /** Tage, an denen ein Wunschtermin möglich ist: „Montag bis Freitag“ */
    tage: tageText(werktage, true),
    /** „09:00–17:00 Uhr“ */
    uhr: offen.length === 1 ? `${offen[0].opens}–${offen[0].closes} Uhr` : kurz(" ", " Uhr"),
    /** „Samstag und Sonntag“ */
    zuLang: tageText(zu, true),
    regular,
    notice,
    weekdays,
    compact: [weekdays, ...(zu.length ? [`${zuKurz} geschlossen`] : []), "Termine & Abholungen nur nach Absprache innerhalb der Öffnungszeiten"].join("\u00a0· "),
    policy: "Wir bearbeiten jedes Fahrzeug einzeln in der Werkstatt und nur nach Terminvereinbarung.",
    appointments:
      `Beratung, Fahrzeugannahme und Übergabe sind nur nach vorheriger Absprache innerhalb der Öffnungszeiten ${lang} möglich. Das gilt auch für Abholung und Rückgabe durch unseren Hol- und Bringservice.`,
    booking: `Reguläre Werkstattzeiten: ${regular}. ${notice}`,
    pickup:
      `Abholung und Rückgabe stimmen wir individuell mit dir ab. Beides ist nur nach vorheriger Absprache innerhalb der Öffnungszeiten ${lang} möglich.`,
  };
});
