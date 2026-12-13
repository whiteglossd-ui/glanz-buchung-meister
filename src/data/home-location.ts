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
    "Fahrzeugaufbereitung Loßburg: Neueröffnung 1.1.2027, Hauptstraße 45. Annahme Loßburg & Horb, Hol- und Bringservice, Pakete ab 149 €, 4,9 Sterne.",
  locationLabel: "Loßburg · Freudenstadt · Nordschwarzwald",
  heading: "Neue Werkstatt für\nFahrzeugaufbereitung in Loßburg",
  lead: "Frag deinen Wunschtermin vorab an. Bis zur Eröffnung holen wir dein Auto nach Absprache ab, bereiten es in Horb am Neckar auf und bringen es zurück.",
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
      `Die Neueröffnung ist für den ${lossburgLocation.opening} geplant. Wir bestätigen deinen Termin persönlich. Bitte bring dein Auto erst zum vereinbarten Zeitpunkt.`,
  },
  {
    question: "Wo genau befindet sich die Werkstatt in Loßburg?",
    answer:
      `${lossburgAddressLabel}. ${lossburgHandoverNote} Ab der Eröffnung gelten dieselben Werkstattzeiten wie in Horb. ${workshopCopy.compact}.`,
  },
  {
    question: `Wie läuft eine Aufbereitung vor dem ${lossburgLocation.opening} ab?`,
    answer:
      "Wir bereiten dein Fahrzeug in Horb am Neckar auf. Du kannst es selbst bringen oder die Abholung anfragen. Nenne uns dazu deine Adresse und wann du das Fahrzeug wieder brauchst. Wir stimmen den Preis und die Rückgabe mit dir ab.",
  },
  {
    question: "Gelten in Loßburg dieselben Pakete und Festpreise wie in Horb?",
    answer:
      "Ja. Für Classic, Signature und Ceramic gelten dieselben Preise wie in Horb. Den Umfang der Pflege und mögliche Zusatzarbeiten stimmen wir vorab mit dir ab.",
  },
] as const;
