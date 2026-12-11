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

export const workshopCopy = {
  weekdays,
  compact: `${weekdays}\u00a0· ${weekend}\u00a0· ${exceptions}`,
  policy: "Wir bearbeiten jedes Fahrzeug einzeln in der Werkstatt und nur nach Terminvereinbarung.",
  appointments:
    "Beratung, Fahrzeugannahme und Übergabe sind nach vorheriger Absprache auch außerhalb der Werkstattzeiten und am Wochenende möglich. Das gilt auch für Abholung und Rückgabe durch unseren Hol- und Bringservice.",
  booking: `Du arbeitest tagsüber? Termine, Abgabe und Abholung sind nach vorheriger Absprache auch außerhalb unserer Werkstattzeiten (${range}) sowie samstags und sonntags möglich.`,
  pickup:
    "Abholung und Rückgabe stimmen wir individuell mit dir ab. Nach vorheriger Absprache ist beides auch außerhalb der Werkstattzeiten und am Wochenende möglich.",
} as const;
