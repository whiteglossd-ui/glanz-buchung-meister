/** Require a real calendar day; Date.parse alone normalizes 31 February. */
export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Saturday or Sunday of a real calendar day; invalid values are not weekends. */
export function isWeekendCalendarDate(value: string): boolean {
  if (!isCalendarDate(value)) return false;
  const weekday = new Date(`${value}T12:00:00Z`).getUTCDay();
  return weekday === 0 || weekday === 6;
}

export function berlinCalendarDate(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
