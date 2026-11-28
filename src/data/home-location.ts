/**
 * Loßburg: second workshop, opening mid-January 2027 (owner request 28.11.2026).
 * Hours, phone, e-mail and prices are identical to Horb (owner confirmation).
 * The street address is not published yet: `street` stays null until the owner
 * provides it; nothing renders an invented address meanwhile.
 */
export const lossburgLocation = {
  name: "Loßburg",
  district: "Landkreis Freudenstadt",
  region: "Baden-Württemberg",
  opening: "Mitte Januar 2027",
  street: null as string | null,
  postalCode: null as string | null,
} as const;

export const lossburgHome = {
  path: "/freudenstadt-lossburg",
  title: "Fahrzeugaufbereitung Loßburg & Freudenstadt | Neueröffnung | White-Gloss",
  description:
    "Fahrzeugaufbereitung in Loßburg (Kreis Freudenstadt): Neueröffnung Mitte Januar 2027. Termin jetzt vorab sichern. Gleiche Pakete und Preise wie in Horb, Hol- und Bringservice.",
  locationLabel: "Loßburg · Freudenstadt · Nordschwarzwald",
  heading: "Fahrzeugaufbereitung in\nLoßburg & Freudenstadt",
  lead: "Neueröffnung Mitte Januar 2027: unsere zweite Werkstatt im Landkreis Freudenstadt. Sichere dir schon jetzt deinen Wunschtermin. Bis zur Eröffnung holen wir dein Auto ab, bereiten es in Horb am Neckar auf und bringen es zurück.",
} as const;
