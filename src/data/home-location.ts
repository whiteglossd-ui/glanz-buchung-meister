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
  title: "Fahrzeugaufbereitung Loßburg (Kreis Freudenstadt) | Neueröffnung",
  description:
    "Fahrzeugaufbereitung in Loßburg (Kreis Freudenstadt): Neueröffnung Mitte Januar 2027. Wunschtermin vorab anfragen. Bis dahin Hol- und Bringservice zur Werkstatt in Horb.",
  locationLabel: "Loßburg · Freudenstadt · Nordschwarzwald",
  heading: "Neue Werkstatt für\nFahrzeugaufbereitung in Loßburg",
  lead: "Neueröffnung Mitte Januar 2027: unsere zweite Werkstatt im Landkreis Freudenstadt. Du kannst deinen Wunschtermin vorab anfragen. Bis zur Eröffnung holen wir dein Auto ab, bereiten es in Horb am Neckar auf und bringen es zurück.",
} as const;
