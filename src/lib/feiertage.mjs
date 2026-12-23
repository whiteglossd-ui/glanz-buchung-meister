// Geschlossene Tage für Wunschtermine: gesetzliche Feiertage in Baden-Württemberg plus 24. und 31. Dezember.
// Reine Berechnung für jedes Jahr. Browser, Server und Prüflauf nutzen dieselbe Liste.
const FEST = {
  "01-01": "Neujahr",
  "01-06": "Heilige Drei Könige",
  "05-01": "Tag der Arbeit",
  "10-03": "Tag der Deutschen Einheit",
  "11-01": "Allerheiligen",
  "12-24": "Heiligabend",
  "12-25": "1. Weihnachtstag",
  "12-26": "2. Weihnachtstag",
  "12-31": "Silvester",
};
/** Abstand zum Ostersonntag in Tagen. */
const BEWEGLICH = { "-2": "Karfreitag", 1: "Ostermontag", 39: "Christi Himmelfahrt", 50: "Pfingstmontag", 60: "Fronleichnam" };

/** Ostersonntag im gregorianischen Kalender (Verfahren Meeus/Jones/Butcher), 12 Uhr UTC. */
function ostersonntag(jahr) {
  const a = jahr % 19;
  const b = Math.floor(jahr / 100);
  const c = jahr % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const summe = h + l - 7 * m + 114;
  return Date.UTC(jahr, Math.floor(summe / 31) - 1, (summe % 31) + 1, 12);
}

/** Vom Betreiber im Panel geschlossen: Wochentage (0 = Sonntag) und einzelne Tage mit Namen. */
let geschlossen = { wochentage: [], tage: {} };
export function setGeschlossen(wochentage, tage) {
  geschlossen = { wochentage, tage };
}

/** Name des geschlossenen Tages („JJJJ-MM-TT“) oder null. Wochenenden zählen hier nicht. */
export function feiertag(tag) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tag)) return null;
  const fest = FEST[tag.slice(5)];
  if (fest) return fest;
  if (Object.hasOwn(geschlossen.tage, tag)) return geschlossen.tage[tag];
  const wochentag = new Date(`${tag}T12:00:00Z`).getUTCDay();
  if (wochentag % 6 !== 0 && geschlossen.wochentage.includes(wochentag)) return "Geschlossen";
  const abstand = Math.round((Date.parse(`${tag}T12:00:00Z`) - ostersonntag(Number(tag.slice(0, 4)))) / 86_400_000);
  return BEWEGLICH[abstand] ?? null;
}
