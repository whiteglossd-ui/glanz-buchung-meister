/**
 * Loßburg: second workshop, opening 1 January 2027 (owner confirmation 08.12.2026).
 * Hours, phone, e-mail and prices are identical to Horb (owner confirmation).
 * The street address is not published yet: `street` stays null until the owner
 * provides it; nothing renders an invented address meanwhile.
 */
export const lossburgLocation = {
  name: "Loßburg",
  district: "Landkreis Freudenstadt",
  region: "Baden-Württemberg",
  opening: "1. Januar 2027",
  street: null as string | null,
  postalCode: null as string | null,
} as const;

export const lossburgAddressLabel = lossburgLocation.street && lossburgLocation.postalCode
  ? `${lossburgLocation.street}, ${lossburgLocation.postalCode} ${lossburgLocation.name}`
  : "Adresse folgt in Kürze";

export const lossburgHome = {
  path: "/freudenstadt-lossburg",
  title: "Fahrzeugaufbereitung Loßburg | Kreis Freudenstadt",
  description:
    "Loßburg (Kreis Freudenstadt): Neueröffnung 1. Januar 2027. Frag deinen Termin vorab an. Bis dahin fährt der Hol- und Bringservice nach Horb.",
  locationLabel: "Loßburg · Freudenstadt · Nordschwarzwald",
  heading: "Neue Werkstatt für\nFahrzeugaufbereitung in Loßburg",
  lead: "Ab 1. Januar 2027: unsere zweite Werkstatt im Landkreis Freudenstadt. Du kannst deinen Wunschtermin vorab anfragen. Bis zur Eröffnung holen wir dein Auto ab, bereiten es in Horb am Neckar auf und bringen es zurück.",
} as const;
