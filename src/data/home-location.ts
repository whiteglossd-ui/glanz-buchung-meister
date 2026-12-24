import { mitPanelFragen, panelInhalte } from "./panel-inhalte.ts";
import { priced, prices } from "./prices.ts";
import { workshopCopy } from "./workshop-hours.ts";

/**
 * Ab 1. Januar 2027 liegt die Werkstatt in Loßburg. Büro und Annahme
 * bleiben in Horb, die Fahrzeugannahme ist auch in Loßburg möglich.
 */
export const lossburgLocation = {
  name: "Loßburg",
  district: "Landkreis Freudenstadt",
  region: "Baden-Württemberg",
  opening: "1. Januar 2027",
  openingIso: "2027-01-01",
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

export const lossburgHome = priced(() => ({
  path: "/freudenstadt-lossburg",
  title: "Fahrzeugaufbereitung Loßburg | Kreis Freudenstadt",
  description:
    `Fahrzeugaufbereitung Loßburg: Neueröffnung 1.1.2027, Hauptstraße 45. Annahme Loßburg & Horb, Hol- und Bringservice, Pakete ab ${prices.basis} €, 4,9 Sterne.`,
  locationLabel: "Loßburg · Freudenstadt · Nordschwarzwald",
  heading: panelInhalte().seiten["/freudenstadt-lossburg"]?.title ?? "Neue Werkstatt für\nFahrzeugaufbereitung in Loßburg",
  lead: panelInhalte().seiten["/freudenstadt-lossburg"]?.lead ?? "Frag deinen Wunschtermin vorab an. In Loßburg und Freudenstadt holen wir dein Auto ab dem Paket Signature kostenlos ab und bringen es dir zurück.",
} as const));

export const lossburgServiceCities = [
  "Loßburg",
  "Freudenstadt",
  "Dornstetten",
  "Schopfloch",
  "Alpirsbach",
  "Pfalzgrafenweiler",
] as const;

export const lossburgFaqs = priced(() => mitPanelFragen([
  {
    q: "Wann öffnet die Werkstatt in Loßburg?",
    a:
      `Die Neueröffnung ist für den ${lossburgLocation.opening} geplant. Wir bestätigen deinen Termin persönlich. Bitte bring dein Auto erst zum vereinbarten Zeitpunkt.`,
  },
  {
    q: "Wo genau befindet sich die Werkstatt in Loßburg?",
    a:
      `${lossburgAddressLabel}. ${lossburgHandoverNote} Am 1. Januar ist wegen des Feiertags geschlossen. Unsere regulären Werkstattzeiten gelten ab der Eröffnung. ${workshopCopy.compact}.`,
  },
  {
    q: `Wie läuft eine Aufbereitung vor dem ${lossburgLocation.opening} ab?`,
    a:
      "In Loßburg und Freudenstadt ist die Abholung ab dem Paket Signature kostenlos. Sag uns, wo dein Auto steht und wann du es wieder brauchst. Alternativ kannst du es nach Termin bei unserer Fahrzeugannahme in Horb am Neckar abgeben.",
  },
  {
    q: "Gelten in Loßburg dieselben Pakete und Einstiegspreise wie in Horb?",
    a:
      "Ja. Für Classic, Signature und Ceramic gelten dieselben Preise wie in Horb. Den Umfang der Pflege und mögliche Zusatzarbeiten stimmen wir vorab mit dir ab.",
  },
]).map(({ q, a }) => ({ question: q, answer: a })));
