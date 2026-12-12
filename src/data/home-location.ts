import { workshopCopy } from "./workshop-hours.ts";

/**
 * Loßburg: second workshop, opening 1 January 2027 (owner confirmation 08.12.2026).
 * Hours, phone, e-mail and prices are identical to Horb (owner confirmation).
 * The owner confirmed the vehicle handover address on 12 December 2026.
 */
export const lossburgLocation = {
  name: "Loßburg",
  district: "Landkreis Freudenstadt",
  region: "Baden-Württemberg",
  opening: "1. Januar 2027",
  street: "Hauptstraße 45",
  postalCode: "72290",
  handover: "Tiefgarage unter dem Kasino",
} as const;

export const lossburgAddressLabel =
  `${lossburgLocation.street}, ${lossburgLocation.postalCode} ${lossburgLocation.name}`;
export const lossburgHandoverNote =
  `Fahrzeugannahme nach bestätigtem Termin: ${lossburgLocation.handover}.`;

/** A request preference is not a confirmed appointment or handover. */
export function workshopOpeningRequestNote(workshop: string | null | undefined): string {
  return workshop === "lossburg"
    ? `Standort: ${lossburgLocation.name} (Neueröffnung ${lossburgLocation.opening})`
    : "";
}

export const lossburgHome = {
  path: "/freudenstadt-lossburg",
  title: "Fahrzeugaufbereitung Loßburg | Kreis Freudenstadt",
  description:
    "Loßburg (Kreis Freudenstadt): Neueröffnung 1. Januar 2027. Frag deinen Termin vorab an. Bis dahin fährt der Hol- und Bringservice nach Horb.",
  locationLabel: "Loßburg · Freudenstadt · Nordschwarzwald",
  heading: "Neue Werkstatt für\nFahrzeugaufbereitung in Loßburg",
  lead: "Ab 1. Januar 2027: unsere zweite Werkstatt im Landkreis Freudenstadt. Du kannst deinen Wunschtermin vorab anfragen. Bis zur Eröffnung holen wir dein Auto ab, bereiten es in Horb am Neckar auf und bringen es zurück.",
} as const;

export const lossburgServiceCities = [
  "Loßburg",
  "Freudenstadt",
  "Dornstetten",
  "Schopfloch",
  "Alpirsbach",
  "Pfalzgrafenweiler",
] as const;

export const lossburgFaqs = [
  {
    question: "Wann öffnet die Werkstatt in Loßburg?",
    answer:
      "Die Neueröffnung in Loßburg (Kreis Freudenstadt) ist für den 1. Januar 2027 geplant. Deinen Wunschtermin ab der Eröffnung kannst du schon jetzt unverbindlich vorab anfragen.",
  },
  {
    question: "Wo genau befindet sich die Werkstatt in Loßburg?",
    answer:
      `${lossburgAddressLabel}. ${lossburgHandoverNote} Telefonnummer (0152 33540284), E-Mail und Werkstattzeiten sind dieselben wie in Horb am Neckar. ${workshopCopy.compact}.`,
  },
  {
    question: "Wie läuft eine Aufbereitung vor dem 1. Januar 2027 ab?",
    answer:
      "Bis zur Eröffnung nutzen Kundinnen und Kunden aus Loßburg, Freudenstadt und Umgebung unseren Hol- und Bringservice in unsere Werkstatt in Horb am Neckar. Für Freudenstadt (Ortsmitte) gilt aktuell die Abholstufe 70 €; für Loßburg nennen wir dir den genauen Betrag vorab anhand deiner Adresse. Im Paket White-Gloss Ceramic ist die Abholung bis 60 km inklusive.",
  },
  {
    question: "Gelten in Loßburg dieselben Pakete und Festpreise wie in Horb?",
    answer:
      "Ja. In Loßburg erwarten dich exakt dieselben Pakete (Classic ab 149 €, Signature ab 349 €, Ceramic ab 899 € für die Kompaktklasse inkl. 19 % MwSt.) sowie alle Zusatzleistungen und Meisterpartner-Leistungen wie in Horb am Neckar.",
  },
] as const;
