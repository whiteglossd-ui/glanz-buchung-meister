import { eur, money } from "../lib/utils.ts";
import { lossburgLocation } from "./home-location.ts";
import { openingHours, workshopCopy } from "./workshop-hours.ts";

export { openingHours };

// OpenStreetMap building way 425076932 resolves Arnistal 27, Dettingen,
// 72160 Horb am Neckar to this exact building (Nominatim, 27.11.2026).
const locationLat = 48.4155662;
const locationLng = 8.6249998;
const osmBBox = [locationLng - 0.02, locationLat - 0.01, locationLng + 0.02, locationLat + 0.01]
  .map((coordinate) => coordinate.toFixed(7)).join("%2C");

export const site = {
  name: "White-Gloss Detailing",
  shortName: "White Gloss",
  /** Spelled exactly like the Google Business Profile; keep NAP data identical everywhere. */
  legalName: "White-Gloss Detailing",
  tagline: "Fahrzeugaufbereitung in Horb am Neckar.",
  owner: "Lars Hägele",
  /** Full legal name of the sole proprietor, required on invoices (§ 14 UStG). */
  ownerLegalName: "Lars Marco Hägele",
  street: "Arnistal 27",
  postalCode: "72160",
  city: "Horb am Neckar",
  region: "Baden-Württemberg",
  country: "Deutschland",
  origin: "https://white-gloss.de",
  phoneDisplay: "0152 33540284",
  phoneHref: "tel:+4915233540284",
  email: "info@white-gloss.de",
  paymentAccepted: "EC-Karte, Debitkarte, Kreditkarte (Visa, Mastercard, American Express), NFC-Zahlung",
  bookingEmail: "buchung@white-gloss.de",
  instagram: "https://www.instagram.com/white_gloss.detailing",
  instagramHandle: "white_gloss.detailing",
  whatsapp:
    "https://api.whatsapp.com/send?phone=4915233540284&text=Hallo%20White%20Gloss%2C%20ich%20interessiere%20mich%20f%C3%BCr%20eine%20Fahrzeugaufbereitung.",
  whatsappHref: "https://api.whatsapp.com/send?phone=4915233540284",
  vatNote: "inkl. 19 % MwSt.",
  vatRate: 0.19,
  vatId: "DE465024196",
  hoursLabel: workshopCopy.weekdays,
  lat: locationLat,
  lng: locationLng,
  mapsGoogle:
    "https://www.google.com/maps/search/?api=1&query=Arnistal%2027%2C%2072160%20Horb%20am%20Neckar",
  mapsGoogleEmbed:
    "https://www.google.com/maps?q=Arnistal+27,+72160+Horb+am+Neckar&hl=de&z=16&output=embed",
  mapsOsmEmbed:
    `https://www.openstreetmap.org/export/embed.html?bbox=${osmBBox}&layer=mapnik&marker=${locationLat}%2C${locationLng}`,
};

export const atelierPhotos = {
  caption:
    "Die Bilder zeigen ein freigegebenes Kundenfahrzeug nach der Aufbereitung in Horb am Neckar. Das Kennzeichen ist in den veröffentlichten Motiven nicht sichtbar.",
  invite:
    "Bilder von Kundenfahrzeugen veröffentlichen wir nur mit Zustimmung und ohne sichtbare Kennzeichen.",
};

export const paymentNote = "Deine Terminanfrage ist unverbindlich. Es ist keine Anzahlung erforderlich. Zahlung fällig nach erbrachter Dienstleistung. Es erfolgt kein automatischer Einzug.";

export const timeSlots = ["09:00", "11:00", "13:00", "15:00"];

export type VehicleClass = {
  id: "kompakt" | "suv" | "transporter";
  label: string;
  hint: string;
  factor: number;
};

export const vehicleClasses: VehicleClass[] = [
  {
    id: "kompakt",
    label: "Kompaktklasse",
    hint: "Kleinwagen und Kompaktwagen bis 4,30 m",
    factor: 1,
  },
  {
    id: "suv",
    label: "SUV / Limousine",
    hint: "Mittelklasse, Kombi, SUV bis 5,00 m",
    factor: 1.25,
  },
  {
    id: "transporter",
    label: "Transporter",
    hint: "Vans und Nutzfahrzeuge über 5,00 m; Grenzfälle klären wir vor Auftragsannahme",
    factor: 1.55,
  },
];

export type PackageId = "basis" | "premium" | "keramik";

export type Package = {
  id: PackageId;
  kicker: string;
  name: string;
  searchLabel: string;
  seoName: string;
  body: string;
  price: number;
  duration: string;
  featured?: boolean;
  items: string[];
  includesPickup?: boolean;
};

export const packages: Package[] = [
  {
    id: "basis",
    kicker: "Innen- und Außenreinigung",
    name: "White-Gloss Classic",
    searchLabel: "Reinigung innen und außen",
    seoName: "White-Gloss Classic – Innenraum- und Außenreinigung in Horb am Neckar",
    body: "Für ein gepflegtes Auto im Alltag: Wir waschen dein Fahrzeug von Hand und reinigen Innenraum, Felgen, Reifen und Scheiben. Eine Sprühversiegelung rundet die Pflege ab. Ohne Lackpolitur; ab 149 € inkl. MwSt. für die Kompaktklasse, Dauer ca. 3 Std.",
    price: 149,
    duration: "ca. 3 Std.",
    items: [
      "Handwäsche mit pH-neutralem Shampoo",
      "Felgen- und Reifenreinigung",
      "Innenraum: saugen, entstauben, materialgerecht reinigen",
      "Scheiben innen und außen",
      "Sprühversiegelung, Haltbarkeit ca. 3 Monate",
    ],
  },
  {
    id: "premium",
    kicker: "Tiefenreinigung & Lackpolitur – ideal zur Leasingrückgabe",
    name: "White-Gloss Signature",
    searchLabel: "Reinigung und Lackpflege",
    seoName: "White-Gloss Signature – Lackpolitur und Innenraumreinigung Horb",
    body: "Wenn Innenraum und Lack mehr Zuwendung brauchen: Zu den Leistungen von White-Gloss Classic kommen eine gründliche Lackreinigung, eine einstufige Politur und die Tiefenreinigung von Innenraum und Textilien. Anschließend tragen wir Wachs auf. Ab 349 € inkl. MwSt. für die Kompaktklasse, Dauer ca. 6 Std.",
    price: 349,
    duration: "ca. 6 Std.",
    featured: true,
    items: [
      "Alle Leistungen des Pakets White-Gloss Classic",
      "Entfernung von Lackablagerungen mit Reinigungsknete und Eisenentferner",
      "Einstufige Lackpolitur für gleichmäßigen Glanz",
      "Tiefenreinigung von Innenraum und Textilien",
      "Wachs, Haltbarkeit ca. 6 Monate",
    ],
  },
  {
    id: "keramik",
    kicker: "Tiefenreinigung, mehrstufige Lackkorrektur & Keramikversiegelung",
    name: "White-Gloss Ceramic",
    searchLabel: "Lackkorrektur und Versiegelung",
    seoName: "White-Gloss Ceramic – Keramikversiegelung inkl. Lackkorrektur in Horb",
    body: "Sorgfältig vorbereiteter Lack, anschließend mit Keramik versiegelt: Das Paket umfasst eine mehrstufige Lackkorrektur, Glas- und Felgenversiegelung sowie Lederpflege. Der Hol- und Bringservice bis 60 km ist inklusive. Standzeit und Pflege richten sich nach der verwendeten Beschichtung und der Fahrzeugnutzung. Ab 899 € inkl. MwSt. für die Kompaktklasse, Dauer ca. 2 Tage.",
    price: 899,
    duration: "ca. 2 Tage",
    includesPickup: true,
    items: [
      "Reinigung und Innenraumpflege wie im Paket White-Gloss Signature; Keramikversiegelung ersetzt den Wachsauftrag",
      "Mehrstufige Lackkorrektur zur Reduzierung feiner Waschkratzer und Hologramme, soweit der Lackzustand es zulässt",
      "Keramikversiegelung mit Abperleffekt und passenden Pflegehinweisen",
      "Glas- und Felgenversiegelung für Rundumschutz",
      "Lederpflege und Tiefenimprägnierung im Innenraum",
      "Hol- und Bringservice bis 60 km inklusive",
    ],
  },
];

export const packageSearchAlias: Record<string, PackageId> = {
  basis: "basis",
  classic: "basis",
  "white-gloss classic": "basis",
  pur: "basis",
  basisreinigung: "basis",
  premium: "premium",
  signature: "premium",
  "white-gloss signature": "premium",
  "reinigung & politur": "premium",
  "reinigung-politur": "premium",
  glanz: "premium",
  keramik: "keramik",
  ceramic: "keramik",
  "white-gloss ceramic": "keramik",
  keramikschutz: "keramik",
  "high-end": "keramik",
  highend: "keramik",
};

export function parsePackageSearch(raw: unknown): PackageId | undefined {
  const key = String(raw ?? "")
    .trim()
    .toLowerCase();
  return Object.hasOwn(packageSearchAlias, key) ? packageSearchAlias[key] : undefined;
}

export const packageServiceSlug: Record<PackageId, string> = {
  basis: "innenraumreinigung",
  premium: "lackkorrektur",
  keramik: "keramikversiegelung",
};

export function packageAnchor(id: PackageId) {
  return `paket-${id}`;
}

export type Extra = {
  id: string;
  name: string;
  hint: string;
  price: number;
  group: "pflege" | "reparatur";
  inspect?: boolean;
  requestable?: boolean;
  retired?: boolean;
};

export const extras: Extra[] = [
  {
    id: "felgen",
    name: "Felgenreinigung und Versiegelung",
    hint: "Felgen demontiert, tiefengereinigt und versiegelt",
    price: 119,
    group: "pflege",
  },
  {
    id: "ozon",
    name: "Geruchsbehandlung mit Ozon",
    hint: "Ozonbehandlung gegen Nikotin-, Tier- und Feuchtigkeitsgerüche",
    price: 99,
    group: "pflege",
  },
  {
    id: "motor",
    name: "Motorraumreinigung",
    hint: "Schonende Nassreinigung des Motorraums mit anschließender Kunststoffpflege",
    price: 99,
    group: "pflege",
  },
  {
    id: "leder",
    name: "Lederpflege",
    hint: "Tiefenreinigung und Imprägnierung aller Lederflächen",
    price: 149,
    group: "pflege",
  },
  {
    id: "alcantara",
    name: "Alcantara-Reinigung",
    hint: "Faserschonende Reinigung von Sitzen, Lenkrad und Dachhimmel",
    price: 99,
    group: "pflege",
  },
  {
    id: "dachhimmel",
    name: "Dachhimmelreinigung",
    hint: "Entfernung von Flecken und Grauschleiern, soweit der Materialzustand es zulässt",
    price: 139,
    group: "pflege",
    inspect: true,
  },
  {
    id: "scheinwerfer",
    name: "Scheinwerferaufbereitung",
    hint: "Derzeit nicht buchbar: Verfahren und Zulässigkeit müssen geklärt werden.",
    requestable: false,
    price: 99,
    group: "pflege",
  },
  {
    id: "glas",
    name: "Scheibenversiegelung",
    hint: "Versiegelung von Front- und Seitenscheiben für besseres Abperlen und weniger Wischergeräusche",
    price: 99,
    group: "pflege",
  },
  {
    id: "keramik-ultra",
    name: "Zusätzliche Keramikschichten",
    hint: "Zusätzlicher Schichtaufbau, nur nach Prüfung des Lacks",
    price: 699,
    group: "pflege",
    inspect: true,
    requestable: false,
    retired: true,
  },
  {
    id: "cabrio",
    name: "Cabrio-Verdeckpflege",
    hint: "Reinigung und Imprägnierung von Stoff- oder Vinylverdecken",
    price: 179,
    group: "pflege",
    inspect: true,
  },
  {
    id: "tierhaar",
    name: "Tierhaarentfernung",
    hint: "Zusätzliche Entfernung von Tierhaaren aus Polstern, Teppichen und Kofferraum",
    price: 99,
    group: "pflege",
  },
  {
    id: "leder-repair",
    name: "Lederreparatur",
    hint: "Reparatur von Brandlöchern, Rissen und kleinen Löchern nach Materialprüfung",
    price: 139,
    group: "reparatur",
    inspect: true,
  },
  {
    id: "stoff-loch",
    name: "Textilreparatur",
    hint: "Reparatur an Sitz, Teppich oder Dachhimmel, sofern das Gewebe geeignet ist",
    price: 119,
    group: "reparatur",
    inspect: true,
  },
];

export type City = {
  slug: string;
  name: string;
  /** Null means the exact pickup address still needs a distance/price confirmation. Values are rounded-up Google Maps route distances to the town centre (measured 03.11.2026). */
  km: number | null;
  minutes: number | null;
  /** Fixed pickup price in EUR set by the operator for this area; replaces the distance tier (package Keramik stays included). */
  pickupFlat?: number;
  blurb: string;
  pickupNote?: string;
};

export const cities: City[] = [
  {
    slug: "horb-am-neckar",
    name: "Horb am Neckar",
    km: 0,
    minutes: 10,
    blurb: "Bring dein Auto nach Terminvereinbarung zu uns ins Arnistal oder lass es in Horb abholen. Wir stimmen die Pflege vorab mit dir ab.",
  },
  {
    slug: "sulz-am-neckar",
    name: "Sulz am Neckar",
    km: 12,
    minutes: 13,
    pickupFlat: 30,
    blurb: "Wir holen dein Auto in Sulz am Neckar ab und bringen es nach der Aufbereitung in Horb zurück. Nenne uns dazu bitte auch deinen Teilort.",
    pickupNote: "Bitte gib Straße, Hausnummer und Teilort an, etwa Fischingen, Glatt oder Holzhausen. Die Strecke ab der Ortsmitte dient als Richtwert. Wir bestätigen den Preis für deine Adresse vor dem Termin.",
  },
  {
    slug: "empfingen",
    name: "Empfingen",
    km: 10,
    minutes: 12,
    blurb: "Wir holen dein Auto in Empfingen ab, bereiten es in Horb auf und bringen es zum vereinbarten Zeitpunkt zurück.",
    pickupNote: "In Wiesenstetten oder Dommelsberg kann der Weg länger sein als ab der Ortsmitte von Empfingen. Nenne uns den Ortsteil und die genaue Adresse. So können wir dir den Abholpreis vorab bestätigen.",
  },
  {
    slug: "voehringen",
    name: "Vöhringen",
    km: 17,
    minutes: 19,
    pickupFlat: 30,
    blurb: "Wir holen dein Fahrzeug in Vöhringen im Landkreis Rottweil ab. Die Aufbereitung übernehmen wir in unserer Werkstatt in Horb.",
    pickupNote: "Gib für die Übergabe in Vöhringen oder Wittershausen bitte Straße, Hausnummer und Ortsteil an. Die Entfernung ab Ortsmitte kann abweichen. Wir bestätigen den Preis vorab.",
  },
  {
    slug: "dornhan",
    name: "Dornhan",
    km: 20,
    minutes: 23,
    blurb: "Die Abholung in Dornhan und die Rückgabe planen wir passend zu deinem Alltag. Dein Fahrzeug bereiten wir in Horb auf.",
    pickupNote: "Für Leinstetten, Bettenhausen oder Marschalkenzimmern gib bitte den Stadtteil mit an. Die Strecke ab der Ortsmitte ist ein Richtwert. Preis und Uhrzeit stimmen wir anhand deiner Adresse mit dir ab.",
  },
  {
    slug: "dornstetten",
    name: "Dornstetten",
    km: 19,
    minutes: 19,
    blurb: "Du kannst dein Auto zur Aufbereitung nach Horb bringen oder es in Dornstetten, Aach oder Hallwangen abholen lassen.",
    pickupNote: "Gib bei der Anfrage Straße, Hausnummer und Ortsteil an. Für Aach und Hallwangen kann die Strecke von der Angabe ab Ortsmitte abweichen. Den Preis bestätigen wir vorab.",
  },
  {
    slug: "schopfloch",
    name: "Schopfloch",
    km: 11,
    minutes: 11,
    pickupFlat: 30,
    blurb: "Wir holen dein Auto in Schopfloch im Landkreis Freudenstadt ab und bringen es nach der Aufbereitung in Horb zurück.",
    pickupNote: "Nenne uns Schopfloch, Oberiflingen oder Unteriflingen sowie Straße und Hausnummer. Die Entfernung ab Ortsmitte ist ein Richtwert. Wir prüfen die Adresse und bestätigen den Abholpreis vor dem Termin.",
  },
  {
    slug: "nagold",
    name: "Nagold",
    km: 20,
    minutes: 25,
    blurb: "Von Nagold fahren wir über die B28 zur Werkstatt in Horb. Wir vereinbaren mit dir, wann wir dein Auto holen und zurückbringen.",
  },
  {
    slug: "rottenburg-am-neckar",
    name: "Rottenburg am Neckar",
    km: 25,
    minutes: 30,
    blurb: "Wir holen dein Auto in Rottenburg am Neckar ab. Nach der Pflege in unserer Horber Werkstatt bringen wir es dir zurück.",
  },
  {
    slug: "freudenstadt",
    name: "Freudenstadt",
    km: 30,
    minutes: 35,
    blurb: "Wir holen dein Auto in Freudenstadt ab und bringen es nach der Aufbereitung zurück. Bis zur Eröffnung in Loßburg arbeiten wir in Horb am Neckar.",
  },
  {
    slug: "lossburg",
    name: "Loßburg",
    km: null,
    minutes: null,
    blurb: `Bis zur Eröffnung unserer Werkstatt in Loßburg am ${lossburgLocation.opening} bereiten wir dein Auto in Horb auf. Frag die Abholung für deine Adresse an.`,
  },
  {
    slug: "oberndorf-am-neckar",
    name: "Oberndorf am Neckar",
    km: 30,
    minutes: 35,
    blurb: "Du übergibst uns den Schlüssel in Oberndorf am Neckar. Nach der Aufbereitung und Endkontrolle in Horb bringen wir dein Fahrzeug zurück.",
  },
  {
    slug: "herrenberg",
    name: "Herrenberg",
    km: 35,
    minutes: 40,
    blurb: "Wir holen dein Auto in Herrenberg ab und bringen es nach der Aufbereitung in Horb zurück. Die Rückgabe stimmen wir vorab mit dir ab.",
  },
  {
    slug: "tuebingen",
    name: "Tübingen",
    km: 35,
    minutes: 40,
    blurb: "Wir holen dein Auto in Tübingen ab und bringen es zur Aufbereitung in unsere Werkstatt in Horb. Den Treffpunkt für die Rückgabe vereinbaren wir mit dir.",
  },
  {
    slug: "calw",
    name: "Calw",
    km: 40,
    minutes: 45,
    blurb: "Du kannst dein Fahrzeug selbst zur Werkstatt in Horb bringen oder den Hol- und Bringservice für Calw nutzen.",
  },
  {
    slug: "balingen",
    name: "Balingen",
    km: 45,
    minutes: 50,
    blurb: "Steht der Verkauf oder die Leasingrückgabe an? Wir holen dein Auto in Balingen ab und klären vorab, welche Arbeiten in Horb sinnvoll sind.",
  },
  {
    slug: "rottweil",
    name: "Rottweil",
    km: 45,
    minutes: 50,
    blurb: "Wir holen dein Auto in Rottweil ab, pflegen es in unserer Werkstatt in Horb und bringen es zur vereinbarten Adresse zurück.",
  },
  {
    slug: "boeblingen",
    name: "Böblingen",
    km: 50,
    minutes: 55,
    blurb: "Böblingen liegt am Rand unseres festen Abholgebiets. Gib uns deine genaue Adresse, damit wir die Fahrt nach Horb und zurück planen können.",
  },
  {
    slug: "reutlingen",
    name: "Reutlingen",
    km: 50,
    minutes: 55,
    blurb: "Wir holen dein Auto in Reutlingen ab, bereiten es in Horb auf und bringen es zum vereinbarten Treffpunkt zurück.",
  },
  {
    slug: "sindelfingen",
    name: "Sindelfingen",
    km: 52,
    minutes: 60,
    blurb: "Für Sindelfingen hängt der Abholpreis vom Paket und deiner Adresse ab. Die Aufbereitung erfolgt in unserer Werkstatt in Horb.",
  },
];

export const pickupPricing = {
  tiers: [
    { id: "tier_10", maxKm: 10, amount: 0, label: "Abholung bis 10 km" },
    { id: "tier_20", maxKm: 20, amount: 50, label: "Abholung bis 20 km" },
    { id: "tier_50", maxKm: 50, amount: 70, label: "Abholung bis 50 km" },
  ],
  maxKm: 50,
  freeWithPackageId: "keramik" as PackageId,
  freeUpToKm: 60,
};

export function pickupFee(km: number | null, packageId?: PackageId) {
  if (km === null || !Number.isFinite(km) || km < 0) return null;
  if (packageId === pickupPricing.freeWithPackageId && km <= pickupPricing.freeUpToKm) return 0;
  const tiers = [...pickupPricing.tiers].sort((a, b) => a.maxKm - b.maxKm);
  for (const tier of tiers) {
    if (km <= tier.maxKm) return tier.amount;
  }
  return null;
}

export function pickupPriceText(km: number | null, packageId?: PackageId) {
  if (km !== null && km >= 0 && packageId === pickupPricing.freeWithPackageId && km <= pickupPricing.freeUpToKm) {
    return `inklusive bis ${pickupPricing.freeUpToKm} km`;
  }
  const fee = pickupFee(km, packageId ?? "basis");
  if (fee === null) return "auf Anfrage";
  if (fee === 0) return "kostenlos";
  return eur(fee);
}

type PickupCity = Pick<City, "km" | "pickupFlat">;

/** Pickup price for a city: the operator's fixed price if set, otherwise the distance tier. */
export function cityPickupFee(city: PickupCity, packageId?: PackageId) {
  const fee = pickupFee(city.km, packageId);
  if (fee !== null && fee > 0 && city.pickupFlat !== undefined) return city.pickupFlat;
  return fee;
}

export function cityPickupPriceText(city: PickupCity, packageId?: PackageId) {
  if (city.pickupFlat === undefined) return pickupPriceText(city.km, packageId);
  if (city.km !== null && packageId === pickupPricing.freeWithPackageId && city.km <= pickupPricing.freeUpToKm) {
    return pickupPriceText(city.km, packageId);
  }
  const fee = cityPickupFee(city, packageId ?? "basis");
  if (fee === null) return "auf Anfrage";
  return fee === 0 ? "kostenlos" : eur(fee);
}

export function pickupTierSummary({ includeCityExceptions = true } = {}): string {
  const parts = [...pickupPricing.tiers]
    .sort((a, b) => a.maxKm - b.maxKm)
    .map((t) => `bis ${t.maxKm} km ${t.amount === 0 ? "kostenlos" : eur(t.amount)}`);
  const text = `${parts.join(", ")}, darüber auf Anfrage`;
  const summary = text.charAt(0).toUpperCase() + text.slice(1);
  if (!includeCityExceptions) return summary;

  const fixedPrices = new Map<number, string[]>();
  for (const city of cities) {
    const price = city.pickupFlat;
    if (price === undefined || price <= 0 || cityPickupFee(city, "basis") !== price) continue;
    const names = fixedPrices.get(price) ?? [];
    names.push(city.name);
    fixedPrices.set(price, names);
  }
  const cityList = new Intl.ListFormat("de-DE");
  const exceptions = [...fixedPrices].map(
    ([price, names]) =>
      `Mit Classic oder Signature gilt in ${cityList.format(names)} ein Festpreis von ${eur(price)}`,
  );
  return [summary, ...exceptions].join(". ");
}

export function pickupKeramikNote(): string {
  return `Im Paket White-Gloss Ceramic ist die Abholung bis ${pickupPricing.freeUpToKm} km enthalten`;
}

export function extraIncluded(packageId: PackageId | undefined, extraId: string) {
  return packageId === "keramik" && (extraId === "glas" || extraId === "leder");
}

export function quoteTotal(opts: {
  packageId: PackageId;
  classId: VehicleClass["id"];
  extraIds: string[];
  citySlug?: string;
}) {
  const pack = packages.find((p) => p.id === opts.packageId)!;
  const klass = vehicleClasses.find((c) => c.id === opts.classId)!;
  const extrasSum = extras
    .filter((e) => e.requestable !== false && opts.extraIds.includes(e.id) && !extraIncluded(opts.packageId, e.id))
    .reduce((s, e) => s + e.price, 0);
  const city = opts.citySlug ? cities.find((c) => c.slug === opts.citySlug) : undefined;
  const pickup = city ? cityPickupFee(city, opts.packageId) : opts.citySlug ? null : 0;
  const scaled = (pack.price + extrasSum) * klass.factor;
  const pickupValue = pickup === null ? 0 : pickup;
  return {
    pack,
    klass,
    city,
    pickup,
    extrasSum: extrasSum * klass.factor,
    subtotal: scaled,
    total: scaled + pickupValue,
    pickupOnRequest: pickup === null,
  };
}

export type ServicePage = {
  /** Descriptive service label used consistently in local landing pages. */
  seoNav: string;
  slug: string;
  title: string;
  nav: string;
  metaTitle: string;
  description: string;
  teaser: string;
  /** Lead paragraph below the H1 of the service page; the shorter teaser stays on overview cards. */
  intro?: string;
  group: "atelier" | "finish";
  fromPrice?: number;
  image: string;
  imageAlt: string;
  bullets: string[];
  body: string[];
  steps?: { title: string; text: string }[];
  priceRows?: { name: string; price: number; note?: string }[];
  honestNote?: string;
  pendingApproval?: boolean;
  /** Explains a step in other services without offering a separate booking. */
  advisoryOnly?: boolean;
  /** Typical vehicles and starting situations for this service. */
  suitedFor?: string[];
  /** Realistic outcome without guarantees. */
  outcome?: string;
  /** Side-by-side overview of related offers, e.g. the paint protection options. */
  comparison?: { heading: string; items: { name: string; text: string }[] };
  /** What customers should know before booking. */
  beforeBooking?: string[];
  /** Details that help with a first estimate; falls back to `defaultRequestDetails`. */
  requestDetails?: string[];
  /** Service pages linked from this page with descriptive anchors (slugs from `services`). */
  relatedServices?: string[];
  /** Guide slugs (`/ratgeber/$slug`) listed before the guides mapped in article navigation. */
  guideSlugs?: string[];
};

/** Asked on every bookable service page so a first estimate needs no follow-up questions. */
export const defaultRequestDetails = [
  "Fahrzeugmarke und Modell",
  "Gewünschte Leistung und was dir am Fahrzeug auffällt",
  "Wenn möglich 2–3 Fotos der betroffenen Stellen bei Tageslicht",
];

const packageById = (id: PackageId) => packages.find((p) => p.id === id)!;
const packageFrom = (id: PackageId) => `${packageById(id).name} ab ${eur(packageById(id).price)}`;
const extraPrice = (id: string) => eur(extras.find((e) => e.id === id)!.price);

export const services: ServicePage[] = [
  {
    slug: "fahrzeugaufbereitung",
    seoNav: "Fahrzeugaufbereitung",
    title: "Autoaufbereitung in Horb: innen, außen und Lack",
    nav: "Fahrzeugaufbereitung",
    metaTitle: `Autoaufbereitung Horb ab ${eur(packageById("basis").price)} | White-Gloss Detailing`,
    description: `Autoaufbereitung in Horb am Neckar ab ${eur(packageById("basis").price)}: Handwäsche, Innenraum & Lackpflege, Hol- und Bringservice. 4,9 Sterne. Preis nach Prüfung, keine Anzahlung.`,
    teaser: "Handwäsche, Innenraumreinigung und Lackpflege passend zu deinem Fahrzeug.",
    intro: `Autoaufbereitung in Horb ab ${eur(packageById("basis").price)} für die Kompaktklasse. Wir waschen dein Auto von Hand, reinigen den Innenraum und stimmen die Lackpflege auf den Zustand ab.`,
    group: "atelier",
    fromPrice: 149,
    image: "/media/dark/customer-selection/own-11-full.webp",
    imageAlt: "Schwarze Mercedes S-Klasse nach der Autoaufbereitung: spiegelnder Lack und gereinigte Felgen",
    bullets: [
      "Handwäsche und Innenraumreinigung aus einer Hand",
      "Prüfung von Lack, Materialien und Verschmutzung vor Beginn",
      "Individuelle Aufbereitung unter Werkstattlicht",
      "Abschließende Kontrolle vor der Fahrzeugübergabe",
    ],
    body: [
      "Ob regelmäßige Pflege, Fahrzeugverkauf, Leasingrückgabe oder umfangreiche Aufbereitung: Gemeinsam wählen wir die Leistungen, die für dein Fahrzeug sinnvoll sind.",
      "Zum Detailing gehören die Handwäsche mit Felgen, Reifen und Scheiben sowie die Reinigung von Fußräumen, Sitzen und Verkleidungen. Bei Classic schützen wir den Lack mit einer Sprühversiegelung ohne vorherige Politur. Bei Signature polieren wir den Lack und tragen Wachs auf. Ceramic verbindet die mehrstufige Lackkorrektur mit einer Keramikversiegelung. Je nach Paket kannst du Motorraumreinigung, Ozonbehandlung oder Lederpflege ergänzen.",
      "Auf Wunsch holen wir das Auto ab und bringen es nach der Aufbereitung zurück.",
    ],
    suitedFor: [
      "Alltagsfahrzeuge, die innen und außen gründlich gereinigt werden sollen",
      "Gebrauchtwagen vor dem Verkauf oder vor einer Leasingrückgabe",
      "Fahrzeuge mit stumpfem oder fein verkratztem Lack, bei denen eine Politur infrage kommt",
      "Kleinwagen bis Transporter; die Fahrzeugklasse bestimmt den Endpreis",
    ],
    outcome:
      "Ziel ist ein sauberer Innenraum und ein gleichmäßig gepflegter Lack. Wie weit sich Flecken, Gebrauchsspuren oder Kratzer reduzieren lassen, hängt vom Zustand des Fahrzeugs ab. Was erreichbar ist, sagen wir dir nach der Prüfung und vor Beginn der Arbeiten.",
    comparison: {
      heading: "Pakete und Preise im Überblick",
      items: [
        {
          name: packageFrom("basis"),
          text: `Handwäsche, Felgen, Reifen und Scheiben, Innenraum saugen und materialgerecht reinigen, Sprühversiegelung. Ohne Politur. Dauer ${packageById("basis").duration.replace(/\.$/, "")}.`,
        },
        {
          name: packageFrom("premium"),
          text: `Alles aus ${packageById("basis").name}, dazu Lackreinigung mit Knete und Eisenentferner, einstufige Politur, Tiefenreinigung der Textilien und Wachs. Dauer ${packageById("premium").duration.replace(/\.$/, "")}.`,
        },
        {
          name: packageFrom("keramik"),
          text: `Mehrstufige Lackkorrektur, Keramikversiegelung, Glas- und Felgenversiegelung, Lederpflege und Hol- und Bringservice bis ${pickupPricing.freeUpToKm} km. Dauer ${packageById("keramik").duration.replace(/\.$/, "")}.`,
        },
        {
          name: "Fahrzeugklasse",
          text: `Die Preise gelten für die ${vehicleClasses[0].label} inkl. MwSt. ${vehicleClasses
            .slice(1)
            .map((klass) => `${klass.label}: Faktor ${money(klass.factor)}`)
            .join(", ")}.`,
        },
      ],
    },
    relatedServices: ["innenraumreinigung", "lackkorrektur", "keramikversiegelung", "leasingrueckgabe"],
    guideSlugs: ["fahrzeugaufbereitung-kosten", "auto-vor-dem-verkauf-aufbereiten"],
    beforeBooking: [
      `Plane je nach Paket ${packageById("basis").duration} bis ${packageById("keramik").duration} ein; bei starker Verschmutzung kann mehr Zeit nötig sein.`,
      "Die Terminanfrage ist unverbindlich. Den verbindlichen Preis nennen wir, nachdem wir das Fahrzeug gesehen haben.",
      "Du bringst das Fahrzeug nach Absprache selbst nach Horb oder nutzt den Hol- und Bringservice.",
      "Bitte nimm Wertsachen und persönliche Gegenstände vor der Abgabe aus dem Fahrzeug.",
    ],
    requestDetails: [
      "Fahrzeugmarke, Modell und Fahrzeugart, zum Beispiel Kombi, SUV oder Transporter",
      "Gewünschte Arbeiten: innen, außen, Politur oder Lackschutz",
      "Auffälligkeiten wie Flecken, Tierhaare, Gerüche oder Kratzer",
      "Wenn möglich 2–3 Fotos von Lack und Innenraum",
      "Ob du den Hol- und Bringservice nutzen möchtest",
    ],
    steps: [
      {
        title: "Fahrzeug prüfen",
        text: "Wir prüfen Lack, Innenraum und Felgen und erklären, welche Gebrauchsspuren sich behandeln lassen.",
      },
      {
        title: "Umfang",
        text: "Wir wählen mit dir das passende Paket: White-Gloss Classic, White-Gloss Signature oder White-Gloss Ceramic.",
      },
      {
        title: "Werkstatt",
        text: "Wir bereiten dein Fahrzeug einzeln in unserer Werkstatt unter geeigneter Beleuchtung auf.",
      },
      {
        title: "Übergabe",
        text: "Vor der Übergabe kontrollieren wir das Ergebnis und bessern bei Bedarf nach.",
      },
    ],
  },
  {
    slug: "innenraumreinigung",
    seoNav: "Innenraumreinigung",
    title: "Innenraumreinigung für dein Auto",
    nav: "Innenraumreinigung",
    metaTitle: "Innenraumreinigung Auto Horb | White-Gloss Detailing",
    description:
      "Innenraumreinigung in Horb für Sitze, Teppiche und Kunststoffe. Wir prüfen Flecken und Gerüche und stimmen die Pflege auf das Material ab.",
    teaser: "Saugen und Oberflächenpflege mit Classic, textile Tiefenreinigung mit Signature.",
    intro:
      "In Horb reinigen wir Sitze, Teppiche und Verkleidungen bis in die Fugen. Auf Wunsch holen wir dein Auto ab und bringen es zurück.",
    group: "atelier",
    fromPrice: 149,
    image: "/media/leder.webp",
    imageAlt: "Gereinigte Mittelkonsole mit Schaltknauf und Lederarmlehne",
    bullets: [
      "White-Gloss Classic: Innenraum saugen und Oberflächen abwischen",
      "Kunststoff und Verkleidungen passend zum Material",
      `Textile Tiefenreinigung im Paket White-Gloss Signature ab ${eur(packageById("premium").price)}`,
      `Prüfung der Geruchsursache und bei Bedarf Ozonbehandlung ab ${extraPrice("ozon")}`,
    ],
    body: [
      "Die Auto-Innenreinigung umfasst Fußräume und Teppiche, Sitze, Armaturen, Mittelkonsole und Verkleidungen sowie die Scheiben von innen. Dachhimmel, Alcantara- und Lederflächen sowie die Entfernung von Tierhaaren bieten wir als Zusatzleistungen an.",
      "Zur textilen Tiefenreinigung im Paket White-Gloss Signature gehören Sitze und Teppiche. Für beide Pakete gilt der Einstiegspreis für die Kompaktklasse inklusive Mehrwertsteuer.",
      "Bei Gerüchen behandeln wir zuerst die Ursache. Falls nötig, kann eine zusätzliche Ozonbehandlung geruchsbildende Moleküle abbauen.",
    ],
    suitedFor: [
      "Alltagsautos mit Staub, Krümeln und Gebrauchsspuren im Innenraum",
      "Familien- und Hundeautos mit Flecken oder Tierhaaren",
      "Fahrzeuge mit Gerüchen, etwa nach Rauch, Tieren oder Feuchtigkeit",
      "Fahrzeuge vor dem Verkauf oder vor der Leasingrückgabe",
    ],
    outcome:
      "Ziel ist ein sauberer, gepflegter Innenraum. Ob sich ältere Flecken, Verfärbungen oder Gerüche vollständig entfernen lassen, hängt von Material, Alter und Ursache ab. Verträgt eine Stelle keine weitere Behandlung, ohne das Material zu gefährden, sagen wir dir das.",
    beforeBooking: [
      `Tierhaarentfernung (ab ${extraPrice("tierhaar")}) und Ozonbehandlung (ab ${extraPrice("ozon")}) sind Zusatzleistungen; den Umfang stimmen wir vor Beginn mit dir ab.`,
      "Bei starker Verschmutzung, Tierhaaren oder Gerüchen kann mehr Zeit nötig sein.",
      "Eine Ozonbehandlung ersetzt keine Reinigung. Der Innenraum muss dafür sauber und trocken sein.",
      "Bitte nimm Wertsachen und persönliche Gegenstände vor der Abgabe aus dem Fahrzeug.",
    ],
    requestDetails: [
      "Fahrzeugmarke und Modell",
      "Art der Verschmutzung: Flecken, Tierhaare, verschüttete Getränke oder Gerüche",
      "Betroffene Materialien, zum Beispiel Stoff, Leder, Alcantara oder Dachhimmel",
      "Ob bereits Reinigungsmittel verwendet wurden",
      "Wenn möglich 2–3 Fotos der betroffenen Stellen bei Tageslicht",
    ],
    steps: [
      {
        title: "Material",
        text: "Wir wählen für Leder, Stoff, Alcantara und Kunststoff jeweils geeignete Reinigungsmittel.",
      },
      {
        title: "Lösen",
        text: "Wir lösen Verschmutzungen in Fußräumen, auf Sitzen und in Fugen.",
      },
      {
        title: "Pflegen",
        text: "Welche Kunststoff- und Lederflächen wir zusätzlich pflegen, vereinbaren wir vorab. Im Paket Ceramic ist die Lederpflege enthalten.",
      },
      {
        title: "Geruch",
        text: "Bei Bedarf behandeln wir verbleibende Gerüche mit Ozon. Dafür muss der Innenraum sauber und trocken sein.",
      },
    ],
  },
  {
    slug: "lackkorrektur",
    seoNav: "Lackkorrektur",
    title: "Lackkorrektur für sichtbar mehr Glanz",
    nav: "Lackkorrektur",
    metaTitle: "Lackkorrektur & Auto polieren in Horb | White-Gloss Detailing",
    description:
      "Lackaufbereitung in Horb: Auto polieren lassen mit Lackdickenmessung, materialschonender Politur und klarer Beratung zu Waschkratzern.",
    teaser: "Lackpolitur zur Reduzierung feiner Kratzer und für gleichmäßigen Glanz.",
    intro:
      "Feine Waschkratzer lassen sich oft durch Polieren mildern. In Horb prüfen wir den Lack unter Werkstattlicht und zeigen dir, was möglich ist.",
    group: "atelier",
    fromPrice: 349,
    image: "/media/lack.webp",
    imageAlt: "Frontpartie und Felge eines schwarzen BMW nach der Lackpflege",
    bullets: [
      "Reduzierung feiner Waschkratzer, soweit die Klarlackschicht es zulässt",
      "Mehr Tiefe, gleichmäßigere Spiegelung",
      "Politur abgestimmt auf Lackzustand und Schichtstärke",
      "Vorbereitung des Lacks für Wachs oder Keramikversiegelung",
    ],
    body: [
      "Nicht jeder Kratzer lässt sich auspolieren. Wir prüfen den Lack vorab und erklären dir die Möglichkeiten und Grenzen der Behandlung.",
      "Das Paket White-Gloss Signature enthält eine einstufige Lackpolitur. Im Paket White-Gloss Ceramic ist eine mehrstufige Lackkorrektur enthalten, sofern die Lackschicht dafür geeignet ist.",
    ],
    suitedFor: [
      "Lack mit feinen Waschkratzern, Hologrammen oder Polierschleiern",
      "Verwitterter Glanzlack, der stumpf geworden ist",
      "Leichte Kratzer, die nur in der Klarlackschicht liegen",
      "Fahrzeuge, deren Lack anschließend Wachs oder eine Keramikversiegelung erhalten soll",
    ],
    outcome:
      "Beim Polieren tragen wir etwas Klarlack ab. Feine Waschspuren lassen sich so oft deutlich mildern. Bleibt der Fingernagel in einem Kratzer hängen, reicht er meist zu tief für eine Politur. Bei Steinschlägen, abgeplatztem Lack oder Rost ist ein Lackierbetrieb gefragt. Wie weit wir polieren können, beurteilen wir anhand des Lackbilds und der gemessenen Schichtdicke.",
    beforeBooking: [
      `Plane ${packageById("premium").duration} (${packageById("premium").name}) bis ${packageById("keramik").duration} (${packageById("keramik").name}) ein.`,
      "Wurden Bauteile nachlackiert oder schon einmal poliert, sag es uns bitte vorab. Das beeinflusst, wie stark wir polieren können.",
      "Den genauen Umfang legen wir erst nach Lackprüfung und Messung fest.",
    ],
    requestDetails: [
      "Fahrzeugmarke, Modell und Lackfarbe",
      "Fotos der Kratzer oder matten Stellen, am besten im Sonnenlicht oder unter einer Lampe",
      "Ob Bauteile nachlackiert oder bereits poliert wurden",
      "Ob der Lack anschließend Wachs oder eine Keramikversiegelung erhalten soll",
    ],
    steps: [
      {
        title: "Lackprüfung",
        text: "Wir prüfen den Lack unter Werkstattlicht und messen die Schichtstärke, um den möglichen Umfang der Politur zu bestimmen.",
      },
      {
        title: "Entfernung von Ablagerungen",
        text: "Wir entfernen haftende Ablagerungen, bevor wir mit der Maschinenpolitur beginnen.",
      },
      {
        title: "Politur",
        text: "Je nach Paket und Lackzustand polieren wir in einem oder mehreren Arbeitsschritten.",
      },
      {
        title: "Schutz",
        text: "Das Paket White-Gloss Signature enthält Wachs. Eine Keramikversiegelung ist besonders für Fahrzeuge sinnvoll, die du länger nutzen möchtest.",
      },
    ],
  },
  {
    slug: "lackdickenmessung",
    seoNav: "Lackdickenmessung",
    title: "Lackdickenmessung in Horb vor jeder Politur",
    nav: "Lackdickenmessung",
    metaTitle: "Lackdickenmessung Auto Horb | White-Gloss Detailing",
    description:
      "Lackdickenmessung in Horb am Neckar: Bei allen Polierarbeiten im Service enthalten. Erfahre, was wir messen und wie wir die Werte einordnen.",
    teaser: "Bei allen Polierarbeiten im Service enthalten.",
    intro:
      "Bei allen Polierarbeiten gehört die Lackdickenmessung bei uns zum Service. Wir vergleichen mehrere Stellen am Fahrzeug, bevor wir die Politur wählen.",
    group: "atelier",
    advisoryOnly: true,
    image: "/media/lack.webp",
    imageAlt: "Spiegelungen im Lack an der Frontpartie eines schwarzen BMW",
    bullets: [
      "Schichtdicke in Mikrometern an mehreren geeigneten Stellen vergleichen",
      "Auffällige Messwerte zusammen mit dem sichtbaren Lackzustand beurteilen",
      "Politur passend zu Zustand und Befund planen",
    ],
    body: [
      "Übliche Messgeräte für Stahl und Aluminium erfassen die Gesamtschichtdicke über dem Metall. Der Messwert zeigt nicht, wie viel Klarlack noch vorhanden ist. Für lackierte Kunststoffteile braucht es eine andere Messtechnik, etwa Ultraschall.",
      "Deutlich höhere Werte können ein Hinweis sein, sind aber kein Beweis für eine Nachlackierung. Auch Werkslack kann unterschiedlich dick sein. Aus niedrigen Werten allein lässt sich keine frühere Politur ableiten.",
      "Ob Glanzpolitur oder mehrstufige Lackkorrektur, wir beurteilen die Messwerte zusammen mit dem sichtbaren Lackzustand. Danach stimmen wir das Vorgehen auf dein Fahrzeug ab.",
    ],
    suitedFor: [
      "Fahrzeuge vor einer Glanzpolitur oder mehrstufigen Lackkorrektur",
      "Bereits polierte oder nachlackierte Fahrzeuge und Fahrzeuge mit unbekannter Lackhistorie",
    ],
    outcome:
      "Wir zeigen dir, wo wir beim Polieren vorsichtig sein müssen. Aus der Schichtdicke allein lässt sich nicht ableiten, wie viel Klarlack wir abtragen können. Die Messung ersetzt kein Unfallgutachten.",
    beforeBooking: [
      "Für vergleichbare Messwerte muss die Oberfläche an den Messstellen sauber und trocken sein.",
      "Wenn du von einer früheren Politur oder Nachlackierung weißt, sag uns bitte Bescheid.",
    ],
    requestDetails: [
      "Fahrzeugmarke, Modell und Lackfarbe",
      "Was dir am Lack auffällt, zum Beispiel Waschkratzer oder matte Stellen",
      "Ob Bauteile nachlackiert oder bereits poliert wurden",
    ],
    steps: [
      { title: "Lack ansehen", text: "Wir schauen uns auffällige Stellen und betroffene Bauteile an." },
      { title: "Messwerte vergleichen", text: "Wir vergleichen mehrere Messpunkte an geeigneten Stellen und ordnen Unterschiede ein." },
      { title: "Vorgehen abstimmen", text: "Wir erklären dir, was der Befund für die geplanten Arbeiten bedeutet." },
    ],
    relatedServices: ["lackkorrektur", "keramikversiegelung"],
  },
  {
    slug: "keramikversiegelung",
    seoNav: "Keramikversiegelung",
    title: "Keramikversiegelung für den Autolack",
    nav: "Keramikversiegelung",
    metaTitle: "Keramikversiegelung Auto Horb | White-Gloss Detailing",
    description:
      "Keramikversiegelung in Horb am Neckar ab 899 €: inkl. MwSt. für die Kompaktklasse, mit Lackkorrektur und Pflegeberatung.",
    teaser: "Lackkorrektur und anschließende Keramikversiegelung.",
    intro:
      "In unserer Werkstatt in Horb am Neckar bereiten wir den Lack vor und tragen die Keramikversiegelung auf. Sie schützt den Lack und erleichtert die Pflege. Ob vorher eine Lackkorrektur nötig ist, klären wir am Fahrzeug. Der Hol- und Bringservice ist beim Paket White-Gloss Ceramic bis 60 km enthalten.",
    group: "atelier",
    fromPrice: 899,
    image: "/media/keramik.webp",
    imageAlt: "Spiegelnde Motorhaube eines Kundenfahrzeugs nach der Lackaufbereitung",
    bullets: [
      "Wasserabweisende Oberfläche für eine leichtere Fahrzeugwäsche",
      "Gleichmäßiger Glanz durch sorgfältige Lackvorbereitung",
      "Keramikbeschichtung als zusätzlicher Oberflächenschutz; Verschmutzungen weiterhin zeitnah entfernen",
      "Pflegehinweise passend zur verwendeten Beschichtung",
    ],
    body: [
      "Eine Keramikversiegelung braucht einen sorgfältig vorbereiteten Lack. Wir reinigen die Oberfläche, reduzieren behandelbare Waschkratzer durch mehrstufige Politur und entfetten den Lack vor dem Auftrag der Beschichtung.",
      "Die Beschichtung ergänzt den Oberflächenschutz und erleichtert die Pflege. Aushärtezeit, erster Kontakt mit Wasser und erste Wäsche richten sich nach den Vorgaben des verwendeten Produkts. Bei der Übergabe erhältst du die passenden Pflegehinweise.",
      "Plane ca. 2 Tage ein. Glas- und Felgenversiegelung, Lederpflege sowie der Hol- und Bringservice bis 60 km sind im Paket enthalten.",
    ],
    comparison: {
      heading: "Lackversiegelung im Vergleich",
      items: [
        {
          name: "Sprühversiegelung",
          text: `Im Paket ${packageFrom("basis")}: schneller Lackschutz nach der Handwäsche, ohne Politur. Haltbarkeit ca. 3 Monate.`,
        },
        {
          name: "Wachs",
          text: `Im Paket ${packageFrom("premium")}: nach einstufiger Politur für gleichmäßigen Glanz. Haltbarkeit ca. 6 Monate.`,
        },
        {
          name: "Keramikversiegelung",
          text: `Im Paket ${packageFrom("keramik")}: nach mehrstufiger Lackkorrektur, mit Glas- und Felgenversiegelung. Die Standzeit hängt von Beschichtung, Nutzung und Pflege ab.`,
        },
      ],
    },
    suitedFor: [
      "Neuwagen und gepflegte Gebrauchtwagen, die du noch länger fahren möchtest",
      "Lack mit ausreichender Schichtstärke für die vorbereitende Politur",
      "Halter, die sich eine leichtere Fahrzeugwäsche und Abperleffekt wünschen",
    ],
    outcome:
      "Eine Keramikversiegelung macht den Lack nicht kratzfest und ersetzt keine regelmäßige Wäsche. Sie lässt Wasser abperlen, erleichtert die Pflege und ergänzt den Schutz vor Umwelteinflüssen. Wie lange die Wirkung anhält, hängt von Beschichtung, Fahrleistung, Witterung und Pflege ab; eine pauschale Laufzeit sagen wir nicht zu.",
    beforeBooking: [
      "Steht ein Verkauf oder eine Leasingrückgabe bald an, reicht oft das Paket White-Gloss Signature.",
      "Die Beschichtung muss nach dem Auftrag geschützt aushärten. Wann die erste Wäsche möglich ist, erklären wir bei der Übergabe.",
      "Bürstenwaschanlagen können feine Kratzer verursachen. Wir empfehlen Handwäsche mit pH-neutralem Shampoo oder eine berührungslose Anlage.",
      "Den verbindlichen Preis nennen wir nach der Prüfung von Fahrzeugklasse und Lackzustand.",
    ],
    requestDetails: [
      "Fahrzeugmarke, Modell, Baujahr und ungefähre Laufleistung",
      "Ob das Fahrzeug in einer Garage oder im Freien steht",
      "Fotos vom Lack, besonders von Kratzern und matten Stellen",
      "Ob bereits eine Versiegelung oder Lackschutzfolie aufgebracht ist",
    ],
    steps: [
      {
        title: "Vorreinigung",
        text: "Wir reinigen Lack und Felgen gründlich und entfernen haftende Ablagerungen auch an schwer zugänglichen Stellen.",
      },
      {
        title: "Lack vorbereiten",
        text: "Wir polieren den Lack entsprechend seinem Zustand und entfetten ihn anschließend rückstandsfrei.",
      },
      {
        title: "Keramik auftragen",
        text: "Wir tragen die Beschichtung gleichmäßig auf und kontrollieren das Ablüften vor dem nächsten Arbeitsschritt.",
      },
      {
        title: "Aushärten",
        text: "Die Beschichtung härtet geschützt aus. Anschließend kontrollieren wir das Ergebnis und übergeben dir das Fahrzeug.",
      },
    ],
  },
  {
    slug: "lederpflege",
    seoNav: "Lederpflege",
    title: "Lederpflege für Autositze",
    nav: "Lederpflege",
    metaTitle: "Lederpflege fürs Auto in Horb | White-Gloss Detailing",
    description:
      "Lederreinigung und Lederpflege fürs Auto in Horb: Verschmutzungen lösen, Glanzstellen reduzieren, Flächen schützen.",
    teaser: "Gründliche Reinigung und materialgerechte Pflege für Autoleder.",
    intro:
      "Bei der Lederpflege schauen wir uns zuerst deine Autositze an. Gerade die äußere Sitzwange und die Sitzfläche werden oft speckig. Wir lösen den Schmutz und stimmen die Pflege auf das Leder ab.",
    group: "atelier",
    fromPrice: 149,
    image: "/media/leder.webp",
    imageAlt: "Gepflegte Mittelkonsole mit Lederarmlehne",
    bullets: [
      "Beanspruchtes Leder sauber bekommen, ohne es anzugreifen",
      "Glanzstellen durch Schmutz reduzieren",
      "Danach pflegen und schützen",
      "Sitzwangen und Kontaktflächen extra im Blick",
    ],
    body: [
      "Leder braucht die richtige Pflege, keine aggressive Chemie. Wir reinigen zuerst gründlich und lassen die Pflege danach einziehen.",
      "Die Lederpflege ab 149 € umfasst Tiefenreinigung und Imprägnierung. Sie ist als Zusatzleistung erhältlich. Das Paket White-Gloss Ceramic enthält ebenfalls Lederpflege.",
    ],
  },
  {
    slug: "smart-repair",
    seoNav: "Dellenentfernung",
    title: "Dellenentfernung & Smart Repair",
    nav: "Dellenentfernung",
    metaTitle: "Dellenentfernung & Hagelschaden Horb | White-Gloss Detailing",
    description:
      "Dellenziehen und Lackierarbeiten mit Meister-Partnern in der Region Horb. Lackfreies Ausbeulen, wenn der Schaden es zulässt. Preis nach Begutachtung.",
    teaser: "Dellenentfernung mit Meister-Partnern, wenn möglich ohne Neulackierung.",
    group: "finish",
    image: "/media/dellen.webp",
    imageAlt: "Parkdelle unter Streiflicht vor der Begutachtung",
    bullets: [
      "Lackschadenfreie Dellenentfernung bei geeignetem Schadensbild",
      "Begutachtung und verbindliches Angebot vor der Reparatur",
      "Auf Wunsch mit Lackkorrektur und Aufbereitung kombinierbar",
      "Oft sinnvoll vor Verkauf oder Leasingrückgabe",
    ],
    body: [
      "Unsere Meister-Partner können Parkdellen, kleinere Karosseriedellen und Hagelschäden ohne Neulackierung entfernen, sofern der Schaden und der Lackzustand das zulassen. Wenn Lackierarbeiten nötig sind, stimmen wir sie mit einem Meisterbetrieb ab.",
      "Einen Preis und eine Zusage gibt es erst, wenn wir den Schaden gesehen haben und du zustimmst. Bei kleinen Stellen reicht oft ein Foto zur ersten Einschätzung.",
    ],
  },
  {
    slug: "leasingrueckgabe",
    seoNav: "Leasingaufbereitung",
    title: "Aufbereitung vor der Leasingrückgabe in Horb",
    nav: "Leasingaufbereitung",
    metaTitle: "Aufbereitung vor der Leasingrückgabe in Horb | White-Gloss Detailing",
    description:
      "Leasingrückläufer in Horb reinigen und aufbereiten lassen. Vor der Rückgabe prüfen wir, wo Lackpflege und kleine Reparaturen sinnvoll sind.",
    teaser: "Wir prüfen Gebrauchsspuren und planen die Pflege passend zu deinem Rückgabetermin.",
    group: "finish",
    fromPrice: 349,
    image: "/media/hero.webp",
    imageAlt: "Schwarzes Fahrzeug vor der Übergabe bei White-Gloss Detailing in Horb",
    bullets: [
      "Gemeinsame Prüfung relevanter Gebrauchsspuren vor der Rückgabe",
      "Innenraum, Lackpflege und punktuelle Nacharbeit",
      "Klare Einschätzung, welche Spuren sich behandeln lassen",
      "Terminabstimmung passend zur geplanten Leasingrückgabe",
    ],
    body: [
      "Vor der Leasingrückgabe konzentrieren wir uns auf relevante Gebrauchsspuren. Wir besprechen mit dir, welche Arbeiten sinnvoll sind und welche Spuren bleiben.",
      "Je nach Zustand reinigen wir den Innenraum gründlich, entfernen Tierhaare und Gerüche, waschen Fahrzeug und Felgen und polieren feine Kratzer. Parkdellen und kleine Lederschäden lassen sich nach Prüfung punktuell bearbeiten.",
      "Für Autohäuser und Flotten erstellen wir ein individuelles Angebot nach Fahrzeuganzahl und Zustand.",
    ],
    suitedFor: [
      "Private und gewerbliche Leasingfahrzeuge vor dem Rückgabetermin",
      "Innenräume mit Flecken, Tierhaaren oder Gerüchen",
      "Lack und Felgen mit Gebrauchsspuren, die sich punktuell bearbeiten lassen",
      "Autohäuser und Flotten mit mehreren Rückläufern",
    ],
    outcome:
      "Wir verbessern den Zustand dort, wo es sich lohnt, und sagen offen, welche Spuren bleiben. Wie Leasinggeber oder Gutachter Gebrauchsspuren bewerten, richtet sich nach deinem Vertrag und deren Prüfung. Dass keine Nachforderung entsteht, können wir nicht zusagen.",
    beforeBooking: [
      "Frage etwa zwei Wochen vor dem Rückgabetermin an. Dann bleibt Zeit für Prüfung und Nacharbeit.",
      "Prüfe vorab die Rückgabebedingungen deines Leasinggebers.",
      "Tiefe Kratzer, Steinschläge oder größere Lackschäden behebt eine Aufbereitung nicht; dafür ist eine Lackiererei zuständig.",
      "Eine Aufbereitung ersetzt keine technische Fahrzeugprüfung.",
    ],
    requestDetails: [
      "Fahrzeugmarke, Modell und geplanter Rückgabetermin",
      "Fotos der Stellen, die dir Sorgen machen: Flecken, Kratzer, Dellen, Felgen oder Lederschäden",
      "Hinweise des Leasinggebers oder ein Vorabgutachten, falls vorhanden",
      "Bei mehreren Fahrzeugen: Anzahl und gewünschter Zeitraum",
    ],
  },
  {
    slug: "lederreparatur",
    seoNav: "Lederreparatur",
    title: "Lederreparatur an Autositzen",
    nav: "Lederreparatur",
    metaTitle: "Lederreparatur Horb: Brandloch & Riss | White-Gloss Detailing",
    description:
      "Lederreparatur in Horb am Neckar: Brandlöcher, Risse, kleine Löcher. Nach Materialprüfung, mit individueller Einschätzung und Angebot.",
    teaser: "Reparatur von Brandlöchern und Rissen nach Materialprüfung.",
    intro:
      "Zeig uns den Riss oder das Brandloch im Ledersitz. Wir prüfen, ob sich die Stelle dauerhaft ausbessern lässt.",
    group: "finish",
    fromPrice: 139,
    image: "/media/leder.webp",
    imageAlt: "Lederarmlehne an der Mittelkonsole eines Fahrzeugs",
    bullets: [
      "Brandlöcher, kleine Löcher, Risse und offene Nähte",
      "Reparatur nur bei geeignetem Materialzustand",
      "Farbanpassung an das vorhandene Leder; Unterschiede können sichtbar bleiben",
      "Fotos zuerst, Preis erst nach Prüfung am Auto",
    ],
    honestNote:
      "Wir reparieren nur, wenn das Material eine dauerhafte Reparatur zulässt. Ist das Leder zu dünn, großflächig rissig oder das Loch zu groß, erklären wir dir das vorab. Für einen ungeeigneten Reparaturversuch entstehen dir keine Kosten.",
    priceRows: [
      { name: "Brandloch / kleines Loch", price: 139, note: "eine Stelle, nach Prüfung" },
      { name: "Riss oder offene Naht", price: 159, note: "eine Stelle, nach Prüfung" },
      { name: "Lenkrad-Leder", price: 179, note: "Abrieb, kleine Risse" },
      { name: "Farbauffrischung Sitzfläche", price: 189, note: "wenn das Leder noch fest ist" },
      { name: "Brandloch Textil / Himmel", price: 119, note: "nur bei tragfähigem Gewebe" },
    ],
    body: [
      "Bei Brandlöchern und Rissen im Ledersitz kann eine punktuelle Reparatur möglich sein. Ob sie für dein Fahrzeug geeignet ist, prüfen wir vor der Beauftragung.",
      "Wir prüfen Material, Dicke, Schadensränder und die Belastung der Stelle. Sitzwangen und Einstiegsbereiche sind besonders beansprucht. Ist keine dauerhafte Reparatur zu erwarten, führen wir sie nicht aus.",
      "Wir passen die Farbe an das vorhandene Leder an. Bei älterem oder ausgebleichtem Leder kann ein Unterschied sichtbar bleiben. Für ein vollständig einheitliches Ergebnis ist unter Umständen ein Neubezug durch eine Sattlerei nötig.",
      "Schick Fotos bei Tageslicht, ohne Blitz. Wenn es machbar wirkt, schauen wir das Auto in Horb an und nennen den Preis. Abholung in unseren Abholgebieten ist nach Vereinbarung möglich.",
    ],
    steps: [
      {
        title: "Fotos",
        text: "Sende eine Nahaufnahme und ein Übersichtsbild der beschädigten Stelle. Damit können wir eine erste Einschätzung geben.",
      },
      {
        title: "Prüfung am Auto",
        text: "Wir prüfen Material, Schadensgröße und Belastung. Danach nennen wir einen verbindlichen Preis oder erklären, warum eine Reparatur nicht möglich ist.",
      },
      {
        title: "Reparatur",
        text: "Wir führen die vereinbarte Reparatur aus. Nach der Trocknung und abschließenden Kontrolle übergeben wir das Fahrzeug.",
      },
    ],
  },
  {
    slug: "geruchsneutralisation",
    seoNav: "Geruchsbehandlung mit Ozon",
    title: "Geruchsneutralisation mit Ozon",
    nav: "Geruchsbehandlung mit Ozon",
    metaTitle: "Geruchsneutralisation Auto Ozon Horb | White-Gloss Detailing",
    description:
      "Geruchsbehandlung in Horb am Neckar ab 99 €. Wir suchen die Ursache und besprechen mit dir, ob sich Ozon für dein Auto eignet.",
    teaser: "Geruchsursache behandeln und bei Bedarf mit Ozon nacharbeiten.",
    intro:
      "Riecht es im Auto nach Rauch oder Feuchtigkeit? Wir suchen die Ursache und prüfen nach der Reinigung, ob Ozon helfen kann.",
    group: "finish",
    fromPrice: 99,
    image: "/media/atelier.webp",
    imageAlt: "Schwarzer BMW in Seitenansicht vor einem Holztor",
    bullets: [
      "Zuerst die Ursache: Schmutz, Nässe, Filter, Polster",
      "Ozon baut geruchsbildende Moleküle ab",
      "Behandlung von Nikotin-, Tier- und Feuchtigkeitsgerüchen, häufig ergänzend zur Innenraumreinigung",
      "Ab 99 €, bei starker Belastung nach Absprache",
    ],
    body: [
      "Ozon baut geruchsbildende Moleküle ab. Die Behandlung setzt einen sauberen, trockenen Innenraum voraus. Bleibt die Ursache bestehen, kann der Geruch zurückkehren.",
      "Bei starkem Nikotin- oder Schimmelgeruch klären wir mit dir, welche Reinigung nötig ist und ob weitere Schritte infrage kommen.",
    ],
    suitedFor: [
      "hartnäckige Gerüche im Innenraum",
      "Nikotingeruch",
      "Tiergerüche",
      "andere schwer zu beseitigende Geruchsbelastungen",
    ],
  },
  {
    slug: "scheinwerferaufbereitung",
    seoNav: "Scheinwerferprüfung",
    title: "Matte Scheinwerfer prüfen lassen",
    nav: "Scheinwerferprüfung",
    metaTitle: "Scheinwerfer prüfen lassen in Horb | White-Gloss Detailing",
    description: "Ist dein Scheinwerfer matt oder beschädigt? In Horb klären wir mit unserem Meisterpartner, welche Möglichkeiten bei deinem Fahrzeug zulässig sind.",
    teaser: "Unser Meisterpartner prüft matte oder beschädigte Scheinwerfer und klärt, ob ein Austausch nötig ist.",
    group: "finish",
    pendingApproval: true,
    image: "/media/lack.webp",
    imageAlt: "Frontscheinwerfer und Kotflügel eines schwarzen BMW",
    bullets: [
      "Sichtprüfung und Einschätzung durch den Meisterpartner",
      "Bei Bedarf Austausch nach deiner Zustimmung",
      "Umfang, Preis und Termin nach Prüfung am Fahrzeug",
    ],
    honestNote: "Eine zusätzliche Bearbeitung kommt ausschließlich für reine Ausstellungsobjekte ohne Teilnahme am öffentlichen Straßenverkehr infrage. Das gilt auch für Modell- und Sammlerfahrzeuge. Art und Umfang klären wir vorab mit dir. Daraus ergibt sich keine Freigabe für den Straßenverkehr.",
    body: [
      "Bei der äußeren Reinigung wird loser Schmutz entfernt. Schleifen oder Polieren kann dagegen die Abdeckscheibe und ihre Schutzschicht verändern. Die Scheibe gehört zur genehmigten Bauart des Scheinwerfers.",
      "Für Fahrzeuge im Straßenverkehr bieten wir kein Schleifen, Polieren oder Versiegeln der Abdeckscheibe an. Auch bei einem Oldtimer ist die Bezeichnung als Sammlerfahrzeug keine Ausnahme.",
    ],
  },
];

// Shared by the FAQ page and the Freudenstadt pickup page (HTML and JSON-LD).
export const detailingFaqs = [
  {
    group: "Abholservice",
    q: "Bietet White-Gloss Detailing Fahrzeugaufbereitung und Hol- und Bringservice auch für Freudenstadt und Loßburg an?",
    a: `Ja. Wir holen dein Fahrzeug nach vorheriger Absprache direkt in Freudenstadt, Loßburg, Dornstetten und insgesamt 20 Orten der Region ab, bereiten es in unserer Werkstatt in Horb am Neckar (Arnistal 27) auf und bringen es fertig zurück. Zudem ist ab ${lossburgLocation.opening} unser zweiter Werkstattstandort in Loßburg angekündigt.`,
  },
  {
    group: "Werkstatt & Termine",
    q: "Sind Termine und Abholungen auch außerhalb von 09:00–17:00 Uhr oder am Wochenende möglich?",
    a: "Ja. Montag bis Freitag von 09:00 bis 17:00 Uhr sind unsere regulären Werkstattzeiten. Termine zur Beratung, Fahrzeugannahme, Übergabe sowie Abholungen über unseren Hol- und Bringservice sind nach vorheriger Absprache aber auch außerhalb dieser Zeiten und am Wochenende möglich.",
  },
  {
    group: "Kosten",
    q: "Was kostet eine Fahrzeugaufbereitung bei White-Gloss Detailing?",
    a: "Unsere Aufbereitungspakete starten transparent ab 149 € inkl. MwSt. Den genauen Umfang und Festpreis stimmen wir vorab persönlich anhand des Fahrzeugzustands mit dir ab – immer mit einem festen Ansprechpartner.",
  },
  {
    group: "Allgemein",
    q: "Bietet ihr auch Dellenentfernung, Autofolierung, Lackierarbeiten oder Scheinwerfer-Service an?",
    a: "Ja. Wir koordinieren die Arbeiten mit spezialisierten Partnerbetrieben. Bei Fahrzeugen im Straßenverkehr prüft ein Meisterpartner die Scheinwerfer und tauscht sie bei Bedarf nach deiner Zustimmung aus. Eine zusätzliche Bearbeitung kommt nur für reine Ausstellungsobjekte ohne Teilnahme am öffentlichen Straßenverkehr infrage.",
  },
];

export const faqs = [
  {
    group: "Kosten",
    q: "Was kostet eine Keramikversiegelung?",
    a: "Bei White-Gloss Detailing beginnt die Keramikversiegelung im Paket White-Gloss Ceramic ab 899 €. Der endgültige Preis hängt von der Fahrzeugklasse und vom Zustand des Lacks ab. Den verbindlichen Preis nennen wir dir, nachdem wir das Fahrzeug gesehen haben.",
  },
  {
    group: "Dauer",
    q: "Wie lange dauert eine Keramikversiegelung?",
    a: "Plane ca. 2 Tage ein. Der größere Teil entfällt auf Reinigung, Entfernung von Ablagerungen und Lackkorrektur. Anschließend muss die Keramik geschützt aushärten.",
  },
  {
    group: "Dauer",
    q: "Wie lange dauert eine komplette Fahrzeugaufbereitung?",
    a: "White-Gloss Classic: ca. 3 Std.; White-Gloss Signature: ca. 6 Std.; White-Gloss Ceramic: ca. 2 Tage. Bei starker Verschmutzung oder Gerüchen kann mehr Zeit nötig sein.",
  },
  {
    group: "Fahrzeugaufbereitung",
    q: "Was kostet eine Autoaufbereitung?",
    a: `Für die ${vehicleClasses[0].label} beginnt die Aufbereitung mit ${packageFrom("basis")}. ${packageFrom("premium")} enthält zusätzlich Politur und Tiefenreinigung, ${packageFrom("keramik")} Lackkorrektur und Keramikversiegelung. Alle Preise inkl. MwSt.; für ${vehicleClasses
      .slice(1)
      .map((klass) => klass.label)
      .join(" und ")} gilt ein Faktor auf Paket und Zusatzleistungen. Den verbindlichen Preis nennen wir nach der Prüfung des Fahrzeugs.`,
  },
  {
    group: "Fahrzeugaufbereitung",
    q: "Was unterscheidet die Aufbereitung von der Waschanlage?",
    a: "Die Waschanlage reinigt das Auto nur von außen. Bei der Aufbereitung waschen wir von Hand, reinigen Innenraum, Felgen und Scheiben materialgerecht und pflegen den Lack, je nach Paket bis zur Politur und Versiegelung. Vor Beginn prüfen wir Lack und Materialien.",
  },
  {
    group: "Fahrzeugaufbereitung",
    q: "Lohnt sich eine Aufbereitung vor Verkauf oder Leasingrückgabe?",
    a: "Ein sauberer Innenraum und gepflegter Lack zeigen den tatsächlichen Zustand des Fahrzeugs, für Käufer ebenso wie bei der Begutachtung zur Leasingrückgabe. Ob sich der Aufwand rechnet, hängt vom Fahrzeugwert und den vorhandenen Schäden ab. Nach der Prüfung sagen wir dir, welche Arbeiten sinnvoll sind.",
  },
  {
    group: "Keramikversiegelung",
    q: "Was ist der Unterschied zwischen Wachs, Versiegelung und Keramik?",
    a: "Wachs hält je nach Nutzung einige Monate. Eine Sprühversiegelung ist dünner. Keramik verbindet sich mit dem Klarlack und hält länger – wenn der Lack vorbereitet ist und danach gepflegt wird.",
  },
  {
    group: "Keramikversiegelung",
    q: "Wie lange hält die Keramikversiegelung?",
    a: "Die Standzeit hängt von der verwendeten Beschichtung, der Fahrleistung, den Umwelteinflüssen und der Pflege ab. Wir besprechen mit dir, welche Beschichtung zu deinem Fahrzeug passt und welche Haltbarkeit dafür zu erwarten ist. Eine pauschale Laufzeit für jedes Fahrzeug versprechen wir nicht.",
  },
  {
    group: "Keramikversiegelung",
    q: "Darf ich mit einer Keramikversiegelung in die Waschanlage?",
    a: "Grundsätzlich ist das möglich. Bürstenanlagen können jedoch feine Kratzer verursachen. Wir empfehlen eine Handwäsche mit pH-neutralem Shampoo oder eine berührungslose Waschanlage.",
  },
  {
    group: "Keramikversiegelung",
    q: "Kann ich mein Auto nach der Versiegelung sofort waschen?",
    a: "Warte mit der ersten Wäsche, bis die verwendete Beschichtung dafür freigegeben ist. Wie lange du Wasser und Reinigungsmittel vermeiden solltest, erklären wir dir bei der Übergabe anhand der Produktvorgaben.",
  },
  {
    group: "Keramikversiegelung",
    q: "Lohnt sich eine Keramikversiegelung auch bei einem Gebrauchtwagen?",
    a: "Ja, sofern der Lack für die nötige Vorbereitung geeignet ist. Bei Gebrauchtwagen kann der sichtbare Unterschied größer sein als bei Neuwagen. Wir prüfen die Lackstärke vorab.",
  },
  {
    group: "Keramikversiegelung",
    q: "Ist eine Keramikversiegelung kratzfest?",
    a: "Nein. Sie erleichtert die Pflege und schützt vor vielen Umwelteinflüssen, macht den Lack aber nicht unempfindlich gegen mechanische Kratzer oder Steinschläge.",
  },
  {
    group: "Innenraumreinigung",
    q: "Bekommt ihr Gerüche aus dem Innenraum wieder heraus?",
    a: "Wir prüfen zuerst die Geruchsursache und reinigen die betroffenen Materialien. Eine Ozonbehandlung kann ergänzend sinnvoll sein, ab 99 € inkl. MwSt. für die Kompaktklasse. Den Umfang stimmen wir vor Beginn mit dir ab.",
  },
  {
    group: "Lederreparatur",
    q: "Repariert ihr Brandlöcher und Risse im Leder?",
    a: "Ja, sofern der Materialzustand eine dauerhafte Reparatur zulässt. Die Preise beginnen bei 139 € pro Stelle. Ist das Leder zu dünn, großflächig rissig oder das Loch zu groß, führen wir die Reparatur nicht aus. Für einen ungeeigneten Reparaturversuch entstehen dir keine Kosten.",
  },
  {
    group: "Lederreparatur",
    q: "Wird die Stelle hinterher unsichtbar?",
    a: "Wir passen die Farbe an das vorhandene Leder an. Besonders bei älterem oder ausgebleichtem Leder kann ein feiner Unterschied sichtbar bleiben. Für eine vollständig neue Sitzfläche ist eine Sattlerei der richtige Ansprechpartner.",
  },
  {
    group: "Abholservice",
    q: "Holt ihr mein Fahrzeug ab?",
    a: `Ja. Die Aufbereitung erfolgt in unserer Werkstatt in Horb am Neckar. ${pickupTierSummary()}. ${pickupKeramikNote()}.`,
  },
  {
    group: "Abholservice",
    q: "Wie ist mein Fahrzeug während des Hol- und Bringservices versichert?",
    a: "Bitte kläre den konkreten Versicherungsschutz vor der Beauftragung mit uns. Entscheidend sind die geltenden Versicherungsbedingungen, mögliche Ausschlüsse und Selbstbeteiligungen. Eine pauschale Zusage vollständiger Absicherung machen wir nicht.",
  },
  {
    group: "Allgemein",
    q: "Wann und wie bezahle ich?",
    a: paymentNote,
  },
  {
    group: "Allgemein",
    q: "Wie oft sollte ich mein Auto aufbereiten lassen?",
    a: "Eine vollständige Aufbereitung ist meist einmal jährlich sinnvoll, ohne Garage eher häufiger. Mit Keramikversiegelung bleiben über Jahre regelmäßige Wäsche und gelegentliche Auffrischung entscheidend.",
  },
  {
    group: "Werkstatt & Termine",
    q: "Wann ist die Werkstatt geöffnet und brauche ich einen Termin?",
    a: `Unsere Werkstatt ist ${openingHours.daysLabel} von ${openingHours.opens} bis ${openingHours.closes}\u00a0Uhr geöffnet. Samstag und Sonntag ist sie regulär geschlossen. ${workshopCopy.policy}`,
  },
  ...detailingFaqs,
];

export const processSteps = [
  {
    n: "01",
    title: "Fahrzeug prüfen",
    text: "Du schilderst uns deine Wünsche. Wir prüfen Lack und Innenraum und stimmen Leistungsumfang, Preis und Termin mit dir ab. Vor einer Lackkorrektur messen wir die Lackdicke.",
  },
  {
    n: "02",
    title: "Vorbereiten",
    text: "Wir reinigen das Fahrzeug gründlich und schützen empfindliche Bereiche vor der weiteren Bearbeitung.",
  },
  {
    n: "03",
    title: "Aufbereiten",
    text: "Wir führen die vereinbarten Arbeiten mit den zum Material passenden Verfahren aus.",
  },
  {
    n: "04",
    title: "Kontrolle und Übergabe",
    text: "Wir kontrollieren das Ergebnis unter Werkstattlicht und zeigen es dir bei der Übergabe.",
  },
];

export const nav = [
  { to: "/abholservice", label: "Hol- und Bringservice" },
  { to: "/leistungen", label: "Leistungen" },
  { to: "/luxusfahrzeuge", label: "Luxusfahrzeuge" },
  { to: "/preise", label: "Preise & Pakete" },
  { to: "/qualitaet", label: "Arbeitsweise" },
  { to: "/", label: "Google-Bewertungen", hash: "bewertungen" },
  { to: "/ratgeber", label: "Blog & Ratgeber" },
  { to: "/faq", label: "FAQ · Häufige Fragen" },
  { to: "/galerie", label: "Ergebnisse" },
  { to: "/kontakt", label: "Kontakt" },
  { to: "/b2b", label: "Geschäftskunden" },
] as const;

export const sheetPrimary = [
  { to: "/preise", label: "Preise & Pakete" },
  { to: "/qualitaet", label: "Arbeitsweise" },
  { to: "/abholservice", label: "Hol- und Bringservice" },
] as const;

export const sheetSecondary = [
  { to: "/ratgeber", label: "Blog & Ratgeber" },
  { to: "/faq", label: "FAQ · Häufige Fragen" },
  { to: "/galerie", label: "Ergebnisse" },
  { to: "/kontakt", label: "Kontakt" },
  { to: "/b2b", label: "Geschäftskunden" },
] as const;

export const footerExplore = [
  { to: "/abholservice", label: "Hol- und Bringservice" },
  { to: "/freudenstadt-lossburg", label: "Fahrzeugaufbereitung Loßburg" },
  { to: "/abholservice/$city", params: { city: "freudenstadt" }, label: "Abholservice Freudenstadt" },
  { to: "/ratgeber", label: "Ratgeber" },
  { to: "/galerie", label: "Ergebnisse" },
  { to: "/kontakt", label: "Kontakt" },
  { to: "/faq", label: "Häufige Fragen" },
] as const;

export const bookingStatuses = [
  { id: "neu", label: "Wartet auf Bestätigung" },
  { id: "bestaetigt", label: "Bestätigt" },
  { id: "abgelehnt", label: "Abgelehnt" },
  { id: "storniert", label: "Storniert" },
  { id: "erledigt", label: "Erledigt" },
  { id: "nicht_erschienen", label: "Nicht erschienen" },
] as const;

export type BookingStatus = (typeof bookingStatuses)[number]["id"];
