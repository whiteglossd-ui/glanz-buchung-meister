// Nur die regulären Werkstattzeiten gehören in die Öffnungszeiten bei Google.
export const openingHours = {
  opens: "09:00",
  closes: "17:00",
  daysLabel: "Montag bis Freitag",
  dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
} as const;

const range = `${openingHours.opens}–${openingHours.closes}\u00a0Uhr`;
const weekdays = `Mo–Fr ${range}`;
const weekend = "Sa & So geschlossen";
const exceptions = "Termine & Abholungen nach Absprache auch außerhalb der Zeiten & am Wochenende";

const regular = `Mo–Fr: ${openingHours.opens}–${openingHours.closes} Uhr · Sa & So: Geschlossen`;
const notice = "Termine sowie Fahrzeugabholungen und -rückgaben über unseren Hol- und Bringservice sind nach vorheriger Absprache auch außerhalb der regulären Werkstattzeiten sowie am Wochenende möglich.";

export const workshopCopy = {
  regular,
  notice,
  weekdays,
  compact: `${weekdays}\u00a0· ${weekend}\u00a0· ${exceptions}`,
  policy: "Wir bearbeiten jedes Fahrzeug einzeln in der Werkstatt und nur nach Terminvereinbarung.",
  appointments:
    "Beratung, Fahrzeugannahme und Übergabe sind nach vorheriger Absprache auch außerhalb der Werkstattzeiten und am Wochenende möglich. Das gilt auch für Abholung und Rückgabe durch unseren Hol- und Bringservice.",
  booking: `Reguläre Werkstattzeiten: ${regular}. ${notice}`,
  pickup:
    "Abholung und Rückgabe stimmen wir individuell mit dir ab. Nach vorheriger Absprache ist beides auch außerhalb der Werkstattzeiten und am Wochenende möglich.",
} as const;
