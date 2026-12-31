import { aufNeun, klassenPreis, onPriceChange, priced, prices, stufenPreise, vehicleFactors } from "./prices.ts";
import { eur, money } from "../lib/utils.ts";
import { lossburgAddressLabel, lossburgLocation } from "./home-location.ts";
import { openingHours, workshopCopy } from "./workshop-hours.ts";
import { mitPanelFragen, mitPanelLeistungen, mitPanelOrten, panelInhalte, type PanelPartner } from "./panel-inhalte.ts";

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
  slogan: "No Compromise. Only Results.",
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
  get hoursLabel() { return workshopCopy.weekdays; },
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

export const vehicleClasses: VehicleClass[] = priced(() => [
  {
    id: "kompakt",
    label: "Kompakt",
    hint: "Kleinwagen und Kompaktwagen bis 4,30 m",
    factor: vehicleFactors.kompakt,
  },
  {
    id: "suv",
    label: "SUV-Limousine",
    hint: "Mittelklasse, Kombi, Cabrio und SUV bis 5,00 m",
    factor: vehicleFactors.suv,
  },
  {
    id: "transporter",
    label: "Van-Transporter",
    hint: "Vans und Transporter, zum Beispiel VW Touran, Caddy und VW Bus; Grenzfälle klären wir vor Auftragsannahme",
    factor: vehicleFactors.transporter,
  },
]);

export type PackageId = "basis" | "premium" | "keramik" | "highend";

export type Package = {
  id: PackageId;
  kicker: string;
  name: string;
  searchLabel: string;
  seoName: string;
  body: string;
  price: number;
  featured?: boolean;
  items: string[];
  /** Garantie, falls es für das Paket eine gibt. */
  garantie?: string;
};

const gesetzlicheRechte = "Deine gesetzlichen Rechte bleiben davon unberührt.";
/** Garantie bei Ceramic High End, nur mit den Angaben von Lars (24.12.2026). Einzige Garantie-Aussage der Webseite. */
export const highEndGarantie =
  `3 Jahre Garantie auf die Schutzleistung der Keramik, bei jährlicher Kontrolle und Pflege bei White-Gloss. Lässt die Schutzleistung nach, bessern wir nach. Ausgenommen sind Schäden durch Unfall, Steinschlag und falsche Pflege. ${gesetzlicheRechte}`;

/** Leistungen, Garantie und Standzeit aus dem Panel gehen vor, sonst gilt der eingebaute Text. */
const mitPanelPaketen = (liste: Package[]): Package[] =>
  liste.map((p) => {
    const panel = panelInhalte().angebot?.pakete.find((x) => x.id === p.id);
    if (!panel) return p;
    return {
      ...p,
      name: panel.titel.startsWith("White-Gloss ") ? panel.titel : `White-Gloss ${panel.titel}`,
      items: panel.items ? [...panel.items, ...(panel.standzeit ? [panel.standzeit] : [])] : p.items,
      garantie: panel.garantie === undefined ? p.garantie : panel.garantie ? `${panel.garantie} ${gesetzlicheRechte}` : undefined,
    };
  });

export const packages: Package[] = priced(() => mitPanelPaketen([
  {
    id: "basis",
    kicker: "Innen- und Außenreinigung",
    name: "White-Gloss Classic",
    searchLabel: "Reinigung innen und außen",
    seoName: "White-Gloss Classic – Innenraum- und Außenreinigung in Horb am Neckar",
    body: `Für ein gepflegtes Auto im Alltag: Wir waschen dein Fahrzeug von Hand und reinigen Innenraum, Felgen, Reifen und Scheiben. Eine Sprühversiegelung rundet die Pflege ab. Ohne Lackpolitur; ab ${prices.basis}\u00a0€ inkl. MwSt. für die Klasse Kompakt.`,
    price: prices.basis,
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
    body: `Wenn Innenraum und Lack mehr Zuwendung brauchen: Zu den Leistungen von White-Gloss Classic kommen eine gründliche Lackreinigung, eine einstufige Politur und die Tiefenreinigung von Innenraum und Textilien. Anschließend tragen wir Wachs auf. Ab ${prices.premium}\u00a0€ inkl. MwSt. für die Klasse Kompakt.`,
    price: prices.premium,
    featured: true,
    items: [
      "Alle Leistungen des Pakets White-Gloss Classic",
      "Entfernung von Lackablagerungen mit Reinigungsknete und Eisenentferner",
      "Einstufige Lackpolitur für gleichmäßigen Glanz",
      "Tiefenreinigung von Innenraum und Textilien",
      "Wachs, Haltbarkeit ca. 6 Monate",
      "Kunststoffpflege im Innenraum",
    ],
  },
  {
    id: "keramik",
    kicker: "Reinigung, mehrstufige Lackkorrektur & Keramikversiegelung",
    name: "White-Gloss Ceramic",
    searchLabel: "Lackkorrektur und Versiegelung",
    seoName: "White-Gloss Ceramic – Keramikversiegelung inkl. Lackkorrektur in Horb",
    body: `Wir reinigen dein Auto innen und außen, messen die Lackdicke und polieren den Lack in zwei Stufen. Erst danach tragen wir die Keramikversiegelung auf, Standzeit bis zu 1 Jahr. Politur vor der Versiegelung inklusive. Ab ${prices.keramik}\u00a0€ inkl. 19 % MwSt. für die Klasse Kompakt.`,
    price: prices.keramik,
    items: [
      "Reinigung außen und innen; Flugrost, Teer, Harz und alter Schutz kommen vom Lack",
      "Lackdickenmessung",
      "Mehrstufige Politur und Lackkorrektur in zwei Stufen, soweit der Lackzustand es zulässt",
      "Keramikversiegelung auf dem Lack mit Abperleffekt, Standzeit bis zu 1 Jahr",
      "Pflegehinweise für die Zeit danach",
    ],
  },
  {
    id: "highend",
    kicker: "Keramik-Vollstufe für Lack, Felgen, Glas und Innenraum",
    name: "White-Gloss Ceramic High End",
    searchLabel: "Keramik-Vollstufe",
    seoName: "White-Gloss Ceramic High End – Keramikversiegelung mit 3 Jahren Garantie in Horb",
    body: `Unser größtes Paket: Zur zweistufigen Politur kommt eine Keramikversiegelung mit 3 bis 4 Jahren Standzeit. Räder, Scheiben, Leder, Kunststoffe und Klavierlack sind dabei. Der Zustand deines Autos kostet hier nichts extra. Ab ${prices.highend.toLocaleString("de-DE")}\u00a0€ inkl. 19 % MwSt. für die Klasse Kompakt.`,
    price: prices.highend,
    garantie: highEndGarantie,
    items: [
      "Alles aus White-Gloss Ceramic, auch bei stärkerer Verschmutzung ohne Aufpreis",
      "Keramikversiegelung in der höchsten Stufe, Standzeit 3 bis 4 Jahre",
      "3 Jahre Garantie auf die Schutzleistung der Keramik",
      "Räder abnehmen, Felgen reinigen und versiegeln",
      "Scheibenversiegelung",
      "Leder oder Sitze intensiv reinigen und pflegen",
      "Kunststoffpflege und Politur von Klavierlack im Innenraum",
      "Tierhaare, Gerüche und Dachhimmel",
      "Oberflächen im Motorraum reinigen, beim Cabrio auch das Verdeck",
      "Nicht dabei: Reparaturen und Imprägnierung des Verdecks",
    ],
  },
]));

/** Pakete zum Vergleichen und Buchen: Reihenfolge und Auswahl aus dem Panel. Ein ausgeblendetes Paket behält seine Seite, damit kein Link bricht. */
export const aktivePakete: Package[] = priced(() => {
  const reihe = panelInhalte().angebot?.pakete;
  return reihe ? reihe.flatMap((x) => packages.filter((p) => p.id === x.id)) : [...packages];
});

/** Express: spontane Lücken, nur per WhatsApp und nur bei normalem Zustand (Lars, 24.12.2026, 02:11 Uhr). */
export const express = priced(() => panelInhalte().angebot?.express ?? [
  { id: "aussen", label: "Außen waschen", preise: { kompakt: 39, suv: 49, transporter: 59 }, text: "Wir waschen dein Auto von außen." },
  { id: "innen", label: "Innen-Schnellreinigung", preise: { kompakt: 49, suv: 59, transporter: 69 }, text: "Schnelle Reinigung innen, ohne Shampoonieren." },
  { id: "komplett", label: "Express komplett", preise: { kompakt: 79, suv: 99, transporter: 119 }, text: "Außen waschen und innen schnell reinigen." },
]);

/** Partnerleistungen auf Anfrage, dieselbe Liste wie im Konfigurator (`ANGEBOT_V10.partner`, Test in `panel-inhalte.test.ts`). */
export const partnerleistungen: PanelPartner[] = priced(() => panelInhalte().angebot?.partner ?? [
  { id: "dellen", label: "Dellenentfernung", text: "Unser Partnerbetrieb prüft, ob sich die Delle ohne Lackieren drücken lässt.", preisEur: null },
  { id: "hagel", label: "Hagelschaden", text: "Unser Partnerbetrieb prüft, ob sich die Hageldellen ohne Lackieren herausdrücken lassen.", preisEur: null },
  { id: "folierung", label: "Autofolierung", text: "Ein Partner-Folierer übernimmt die Arbeit. Farbe, Folie und Umfang stimmen wir vorher ab.", preisEur: null },
  { id: "lackierung", label: "Lackierarbeiten", text: "Ein Meisterbetrieb lackiert, wenn eine Politur nicht reicht.", preisEur: null },
  { id: "smart-repair", label: "Smart Repair", text: "Kleine Schäden punktuell ausbessern. Ob es geht, prüfen wir am Auto.", preisEur: null },
  { id: "scheinwerfer", label: "Scheinwerfer prüfen und austauschen", text: "Ein Meisterbetrieb prüft matte Scheinwerfer und tauscht sie bei Bedarf aus.", preisEur: null },
]);
/** Seite mit mehr Infos zu einer Partnerleistung. */
export const PARTNER_SEITE: Record<string, string> = {
  dellen: "/dellen-druecken", hagel: "/dellen-druecken#hagel", folierung: "/folierung", lackierung: "/lackierarbeiten", "smart-repair": "/smart-repair", scheinwerfer: "/leistungen/scheinwerferaufbereitung",
};

export const packageSlug = { basis: "classic", premium: "signature", keramik: "ceramic", highend: "high-end" } as const;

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
  "high-end": "highend",
  highend: "highend",
  high_end: "highend",
  "ceramic high end": "highend",
  "white-gloss ceramic high end": "highend",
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
  highend: "keramikversiegelung",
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

export const extras: Extra[] = priced(() => [
  {
    id: "felgen",
    name: "Felgenreinigung und Versiegelung",
    hint: "Felgen demontiert, tiefengereinigt und versiegelt",
    price: prices.felgen,
    group: "pflege",
  },
  {
    id: "ozon",
    name: "Geruchsbehandlung mit Ozon",
    hint: `Ozonbehandlung gegen Nikotin-, Tier- und Feuchtigkeitsgerüche. ${stufenPreise.ozon}.`,
    price: prices.ozon,
    group: "pflege",
  },
  {
    id: "motor",
    name: "Motorraumreinigung",
    hint: "Schonende Nassreinigung des Motorraums mit anschließender Kunststoffpflege",
    price: prices.motor,
    group: "pflege",
  },
  {
    id: "leder",
    name: "Lederpflege",
    hint: "Tiefenreinigung und Imprägnierung aller Lederflächen",
    price: prices.leder,
    group: "pflege",
  },
  {
    id: "alcantara",
    name: "Alcantara-Reinigung",
    hint: "Faserschonende Reinigung von Sitzen, Lenkrad und Dachhimmel",
    price: prices.alcantara,
    group: "pflege",
  },
  {
    id: "dachhimmel",
    name: "Dachhimmelreinigung",
    hint: `Entfernung von Flecken und Grauschleiern, soweit der Materialzustand es zulässt. ${stufenPreise.dachhimmel}.`,
    price: prices.dachhimmel,
    group: "pflege",
    inspect: true,
  },
  {
    id: "scheinwerfer",
    name: "Scheinwerferaufbereitung",
    hint: "Derzeit nicht buchbar: Verfahren und Zulässigkeit müssen geklärt werden.",
    requestable: false,
    price: prices.scheinwerfer,
    group: "pflege",
  },
  {
    id: "glas",
    name: "Scheibenversiegelung",
    hint: `Versiegelung von Front- und Seitenscheiben für besseres Abperlen und weniger Wischergeräusche. ${stufenPreise.glas}.`,
    price: prices.glas,
    group: "pflege",
  },
  {
    id: "keramik-ultra",
    name: "Zusätzliche Keramikschichten",
    hint: "Zusätzlicher Schichtaufbau, nur nach Prüfung des Lacks",
    price: prices.keramikUltra,
    group: "pflege",
    inspect: true,
    requestable: false,
    retired: true,
  },
  {
    id: "cabrio",
    name: "Cabrio-Verdeck imprägnieren",
    hint: `Imprägnierung von Stoff- oder Vinylverdecken. Reinigung des Verdecks ab ${prices.cabrioReinigung} €.`,
    price: prices.cabrio,
    group: "pflege",
    inspect: true,
  },
  {
    id: "tierhaar",
    name: "Tierhaarentfernung",
    hint: `Zusätzliche Entfernung von Tierhaaren aus Polstern, Teppichen und Kofferraum. ${stufenPreise.tierhaar}.`,
    price: prices.tierhaar,
    group: "pflege",
  },
  {
    id: "kunststoff",
    name: "Kunststoffpflege",
    hint: "Pflege der Kunststoffe im Innenraum",
    price: prices.kunststoff,
    group: "pflege",
  },
  {
    id: "leder-repair",
    name: "Lederreparatur",
    hint: "Reparatur von Brandlöchern, Rissen und kleinen Löchern nach Materialprüfung",
    price: prices.lederRepair,
    group: "reparatur",
    inspect: true,
  },
  {
    id: "stoff-loch",
    name: "Textilreparatur",
    hint: "Reparatur an Sitz, Teppich oder Dachhimmel, sofern das Gewebe geeignet ist",
    price: prices.stoffLoch,
    group: "reparatur",
    inspect: true,
  },
]);

export type City = {
  slug: string;
  name: string;
  /** Route to the town centre from Horb (03.11.2026). Null means unmeasured. Never used as a tariff. */
  km: number | null;
  minutes: number | null;
  blurb: string;
  pickupNote?: string;
};

export const cities: City[] = priced(() => mitPanelOrten([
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
    blurb: "Autoaufbereitung, Innenraumreinigung, Lackpolitur und Keramikversiegelung für Sulz am Neckar: Wir holen dein Auto ab und bringen es nach der Aufbereitung zurück. Nenne uns dazu bitte auch deinen Teilort.",
    pickupNote: "Bitte gib Straße, Hausnummer und Teilort an, etwa Fischingen, Glatt oder Holzhausen. Wir holen dein Auto in Sulz ab dem Paket Signature kostenlos ab und vereinbaren vorab die Uhrzeit für die Rückgabe.",
  },
  {
    slug: "empfingen",
    name: "Empfingen",
    km: 10,
    minutes: 12,
    blurb: "In Empfingen holen wir dein Auto ab dem Paket Signature kostenlos ab und bringen es nach der Aufbereitung zum vereinbarten Zeitpunkt zurück.",
    pickupNote: "Steht dein Auto in Wiesenstetten oder Dommelsberg? Nenne uns den Ortsteil und die genaue Adresse in Empfingen, damit wir die Abholung einplanen können.",
  },
  {
    slug: "voehringen",
    name: "Vöhringen",
    km: 17,
    minutes: 19,
    blurb: "Wir holen dein Fahrzeug in Vöhringen im Landkreis Rottweil ab dem Paket Signature kostenlos ab und bringen es nach der Aufbereitung zu dir zurück.",
    pickupNote: "Gib für die Übergabe in Vöhringen oder Wittershausen bitte Straße, Hausnummer und Ortsteil an. So finden wir dein Auto auch dann, wenn es bei der Arbeit steht.",
  },
  {
    slug: "dornhan",
    name: "Dornhan",
    km: 20,
    minutes: 23,
    blurb: "Autoaufbereitung, Innenraumreinigung, Lackpolitur und Keramikversiegelung für Dornhan: Abholung und Rückgabe planen wir passend zu deinem Alltag.",
    pickupNote: "Für Leinstetten, Bettenhausen oder Marschalkenzimmern gib bitte den Stadtteil mit an. Die Strecke ab der Ortsmitte ist ein Richtwert. Preis und Uhrzeit stimmen wir anhand deiner Adresse mit dir ab.",
  },
  {
    slug: "dornstetten",
    name: "Dornstetten",
    km: 19,
    minutes: 19,
    blurb: "Du kannst dein Auto nach Termin in Horb abgeben oder es ab dem Paket Signature in Dornstetten, Aach oder Hallwangen kostenlos abholen lassen.",
    pickupNote: "Gib bei der Anfrage in Dornstetten bitte Straße, Hausnummer und Ortsteil an. Für Aach und Hallwangen stimmen wir den Treffpunkt direkt mit dir ab.",
  },
  {
    slug: "schopfloch",
    name: "Schopfloch",
    km: 11,
    minutes: 11,
    blurb: "Wir holen dein Auto in Schopfloch im Landkreis Freudenstadt ab dem Paket Signature kostenlos ab und bringen es nach der Aufbereitung wieder zu dir.",
    pickupNote: "Nenne uns Schopfloch, Oberiflingen oder Unteriflingen sowie Straße und Hausnummer. Sag uns auch, wann du dein Auto wieder brauchst.",
  },
  {
    slug: "nagold",
    name: "Nagold",
    km: 20,
    minutes: 25,
    blurb: "Für die Abholung in Nagold klären wir vor der Zusage, was die Fahrt zu deiner Adresse kostet und wann du dein Auto zurückbekommst.",
  },
  {
    slug: "rottenburg-am-neckar",
    name: "Rottenburg am Neckar",
    km: 25,
    minutes: 30,
    blurb: "Autoaufbereitung, Innenraumreinigung, Lackpolitur und Keramikversiegelung für Rottenburg am Neckar: Wir holen dein Auto ab und bringen es nach der Pflege zurück.",
  },
  {
    slug: "freudenstadt",
    name: "Freudenstadt",
    km: 30,
    minutes: 35,
    blurb: "Autoaufbereitung, Innenraumreinigung, Lackpolitur und Keramikversiegelung für Freudenstadt: Ab dem Paket Signature holen wir dein Auto kostenlos ab und bringen es zurück. Ab 1. Januar 2027 ist unsere Werkstatt in Loßburg, die Annahme in Horb bleibt möglich.",
  },
  {
    slug: "lossburg",
    name: "Loßburg",
    km: null,
    minutes: null,
    blurb: `In Loßburg holen wir dein Auto ab dem Paket Signature kostenlos ab. Ab ${lossburgLocation.opening} kannst du es nach bestätigtem Termin auch selbst in der ${lossburgLocation.handover} abgeben. Die Annahme in Horb bleibt bestehen.`,
  },
  // Lars hat am 16.12.2026 Ortsseiten für Alpirsbach und Baiersbronn beauftragt.
  // Entfernung und Fahrzeit sind nicht gemessen und bleiben null.
  {
    slug: "alpirsbach",
    name: "Alpirsbach",
    km: null,
    minutes: null,
    blurb: "Autoaufbereitung, Innenraumreinigung, Lackpolitur und Keramikversiegelung für Alpirsbach: Ab dem Paket Signature holen wir dein Auto kostenlos ab und bringen es nach der Aufbereitung zurück.",
    pickupNote: "Nenne uns Stadtteil, Straße und Hausnummer, etwa Peterzell, Reinerzau oder Römlinsdorf. Wir vereinbaren vorab die Uhrzeit für Abholung und Rückgabe in Alpirsbach.",
  },
  {
    slug: "baiersbronn",
    name: "Baiersbronn",
    km: null,
    minutes: null,
    blurb: "Autoaufbereitung, Innenraumreinigung, Lackpolitur und Keramikversiegelung für Baiersbronn: Wir holen dein Auto ab und bringen es nach der Aufbereitung zurück.",
    pickupNote: "In Baiersbronn holen wir dein Auto ab Signature kostenlos ab. Nenne uns Ortsteil, Straße und Hausnummer, etwa Mitteltal, Obertal oder Klosterreichenbach, sowie die gewünschte Rückgabezeit.",
  },
  {
    slug: "oberndorf-am-neckar",
    name: "Oberndorf am Neckar",
    km: 30,
    minutes: 35,
    blurb: "Autoaufbereitung, Innenraumreinigung, Lackpolitur und Keramikversiegelung für Oberndorf am Neckar: Du übergibst uns den Schlüssel, nach Aufbereitung und Endkontrolle bringen wir dein Fahrzeug zurück.",
  },
  {
    slug: "herrenberg",
    name: "Herrenberg",
    km: 35,
    minutes: 40,
    blurb: "Steht dein Auto tagsüber in Herrenberg? Wir klären vor der Zusage die Kosten und die Uhrzeiten für Abholung und Rückgabe.",
  },
  {
    slug: "tuebingen",
    name: "Tübingen",
    km: 35,
    minutes: 40,
    blurb: "Wir holen dein Auto in Tübingen zur Aufbereitung ab. Den Treffpunkt für die Rückgabe vereinbaren wir mit dir.",
  },
  {
    slug: "calw",
    name: "Calw",
    km: 40,
    minutes: 45,
    blurb: "Du kannst dein Fahrzeug nach Termin selbst in Horb abgeben oder den Hol- und Bringservice für Calw nutzen.",
  },
  {
    slug: "balingen",
    name: "Balingen",
    km: 45,
    minutes: 50,
    blurb: "Steht der Verkauf oder die Leasingrückgabe an? Wir holen dein Auto in Balingen ab und klären vorab, welche Arbeiten sich für dich lohnen.",
  },
  {
    slug: "rottweil",
    name: "Rottweil",
    km: 45,
    minutes: 50,
    blurb: "Wir holen dein Auto in Rottweil ab, pflegen es in unserer Werkstatt und bringen es zur vereinbarten Adresse zurück.",
  },
  {
    slug: "bad-rippoldsau-schapbach",
    name: "Bad Rippoldsau-Schapbach",
    km: null,
    minutes: null,
    blurb: "Abholung in Bad Rippoldsau oder Schapbach: Nenne uns den Ortsteil und deine Adresse. Ab Signature sind Hol- und Bringservice kostenlos.",
    pickupNote: "In Bad Rippoldsau-Schapbach holen wir dein Auto ab Signature kostenlos ab. Nenne uns den Ortsteil, die Übergabeadresse und wann du das Fahrzeug wieder brauchst.",
  },
  {
    slug: "eutingen-im-gaeu",
    name: "Eutingen im Gäu",
    km: null,
    minutes: null,
    blurb: "Autoaufbereitung für Eutingen im Gäu: Wir holen dein Auto ab Signature kostenlos ab und bringen es nach der vereinbarten Pflege zurück.",
    pickupNote: "In Eutingen im Gäu holen wir dein Auto ab Signature kostenlos ab und bringen es zurück. Nenne uns die Übergabeadresse und wann du das Fahrzeug wieder brauchst.",
  },
  {
    slug: "glatten",
    name: "Glatten",
    km: null,
    minutes: null,
    blurb: "Innenraumreinigung, Lackpflege und Aufbereitung für Glatten: Ab Signature holen wir dein Fahrzeug kostenlos ab und liefern es zurück.",
    pickupNote: "In Glatten ist der Hol- und Bringservice ab Signature kostenlos. Gib deine vollständige Adresse an und beschreib kurz den Zustand deines Autos.",
  },
  {
    slug: "groembach",
    name: "Grömbach",
    km: null,
    minutes: null,
    blurb: "Dein Auto aus Grömbach wird bei uns aufbereitet: Ab Signature sind Abholung und Rückgabe kostenlos, der Ablauf wird vorher verbindlich abgestimmt.",
    pickupNote: "In Grömbach ist der Hol- und Bringservice ab Signature kostenlos. Nenne uns Adresse und Wunschtermin; Abholung und Rückgabe stimmen wir direkt mit dir ab.",
  },
  {
    slug: "pfalzgrafenweiler",
    name: "Pfalzgrafenweiler",
    km: null,
    minutes: null,
    blurb: "Hol- und Bringservice für Pfalzgrafenweiler: Ab Signature kostenlos. Wir klären Übergabeadresse, Fahrzeugzustand und Rückgabetermin vorab.",
    pickupNote: "In Pfalzgrafenweiler holen wir dein Auto ab Signature kostenlos ab. Nenne uns den Treffpunkt und wann du dein Fahrzeug spätestens zurückbrauchst.",
  },
  {
    slug: "seewald",
    name: "Seewald",
    km: null,
    minutes: null,
    blurb: "Autoaufbereitung für Seewald mit kostenlosem Hol- und Bringservice ab Signature. Gib bei der Anfrage deinen Ortsteil und die Adresse an.",
    pickupNote: "In Seewald ist der Hol- und Bringservice ab Signature kostenlos. Nenne uns den Ortsteil, den genauen Treffpunkt und deinen gewünschten Rückgabetermin.",
  },
  {
    slug: "waldachtal",
    name: "Waldachtal",
    km: null,
    minutes: null,
    blurb: "Wir holen dein Auto in Waldachtal ab und bringen es nach der Aufbereitung zurück. Ab Signature ist dieser Service kostenlos.",
    pickupNote: "In Waldachtal ist der Hol- und Bringservice ab Signature kostenlos. Nenne uns Ortsteil und Übergabeadresse; die Zeiten bestätigen wir vor dem Termin.",
  },
  {
    slug: "woernersberg",
    name: "Wörnersberg",
    km: null,
    minutes: null,
    blurb: "Fahrzeugpflege für Wörnersberg: Ab Signature holen wir dein Auto kostenlos ab und bringen es nach der Endkontrolle wieder zurück.",
    pickupNote: "In Wörnersberg ist der Hol- und Bringservice ab Signature kostenlos. Sende uns deine Adresse und beschreib, welche Bereiche deines Autos gepflegt werden sollen.",
  },
  {
    slug: "boeblingen",
    name: "Böblingen",
    km: 50,
    minutes: 55,
    blurb: "Wo in Böblingen steht dein Auto? Mit deiner Adresse können wir die Fahrt planen und dir den Abholpreis vor der Zusage nennen.",
  },
  {
    slug: "reutlingen",
    name: "Reutlingen",
    km: 50,
    minutes: 55,
    blurb: "Wir holen dein Auto in Reutlingen ab und bringen es nach der Aufbereitung zum vereinbarten Treffpunkt zurück.",
  },
  {
    slug: "sindelfingen",
    name: "Sindelfingen",
    km: 52,
    minutes: 60,
    blurb: "Bei einer Abholung in Sindelfingen richtet sich der Preis nach der Entfernung ab Horb. Wir klären ihn anhand deiner Adresse, bevor du zusagst.",
  },
]));

// 18 Orte von Lars am 26.12.2026 beauftragt, seit 24.12.2026 ab dem Paket Signature. Die Entfernung zur Ortsmitte
// dient nur der Orientierung. Ein offener Preis ist kein kostenloser Transport.
// Amtliche Gemeindeliste: kreis-fds.de/unser-kreis/staedte-und-gemeinden (16 Gemeinden).
// Dazu kommen ausdrücklich Sulz am Neckar und Vöhringen. Keine anderen Städte/Gemeinden.
const FREE_PICKUP = [
  "alpirsbach", "bad-rippoldsau-schapbach", "baiersbronn", "dornstetten",
  "empfingen", "eutingen-im-gaeu", "freudenstadt", "glatten", "groembach",
  "horb-am-neckar", "lossburg", "pfalzgrafenweiler", "schopfloch", "seewald",
  "waldachtal", "woernersberg", "sulz-am-neckar", "voehringen",
];
// Der Betreiber kann die kostenlosen Orte im Panel ändern. Es zählen nur Orte, die es auf der Webseite gibt.
const freePickup = () => {
  const slugs = (panelInhalte().abholorte ?? FREE_PICKUP).filter((slug) => cities.some((city) => city.slug === slug));
  return {
    slugs: new Set(slugs),
    // „A, B und C“ von Hand: Intl.ListFormat kostet beim Start jeder Seite spürbar Rechenzeit.
    names: slugs.map((slug) => cities.find((city) => city.slug === slug)!.name).join(", ").replace(/, ([^,]*)$/, " und $1"),
    count: ["null", "einem", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"][slugs.length] ?? String(slugs.length),
  };
};
/** Orte mit kostenlosem Hol- und Bringservice, einzeln und in der Reihenfolge aus dem Panel. */
export const freePickupCities = priced(() => [...freePickup().slugs].map((slug) => cities.find((city) => city.slug === slug)!));
let free = freePickup();
export let freePickupLocations = free.names;
/** Kleine Anzahlen als Wort, größere als Zahl: „18“ in „in 18 Orten kostenlos“. */
export let freePickupWord = free.count;
export let freePickupCount = free.slugs.size;
onPriceChange(() => {
  free = freePickup();
  freePickupLocations = free.names;
  freePickupWord = free.count;
  freePickupCount = free.slugs.size;
});
export const pickupAddressNote =
  "Wir starten morgens in Horb am Neckar und klären den Preis für deine Adresse vor der Zusage";

type PickupCity = Pick<City, "slug">;

/** Pakete mit Hol- und Bringservice: ab Signature (Lars, 24.12.2026, 02:11 Uhr), im Panel änderbar. */
export function pickupIncluded(packageId: PackageId) {
  return (panelInhalte().angebot?.holBring ?? ["premium", "keramik", "highend"]).includes(packageId);
}
/** Ohne Paket gilt die Ortsregel für alle Pakete mit Hol- und Bringservice. */
export function cityPickupFee(city: PickupCity, packageId?: PackageId): 0 | null {
  return free.slugs.has(city.slug) && (!packageId || pickupIncluded(packageId)) ? 0 : null;
}

export function cityPickupPriceText(city: PickupCity, packageId?: PackageId) {
  if (packageId && !pickupIncluded(packageId)) return "ab Signature";
  return cityPickupFee(city, packageId) === 0 ? "kostenlos" : "Preis nach Entfernung";
}

/** Angabe ohne gewähltes Paket: Kostenlos ist die Abholung nur ab Signature (Lars, 24.12.2026). */
export function cityPickupFromText(city: PickupCity) {
  const price = cityPickupPriceText(city);
  return price === "kostenlos" ? "ab Signature kostenlos" : price;
}

export function pickupTierSummary(): string {
  return `Kostenlos in ${freePickupLocations}, ab dem Paket Signature. Für alle anderen Orte gilt der Preis nach Entfernung ab Horb am Neckar, ohne festen Tarif. ${pickupAddressNote}`;
}

/** Ohne Ortsliste, für Seiten, auf denen die volle Liste schon an anderer Stelle steht. */
export function pickupShortSummary(): string {
  return `Ab dem Paket Signature holen wir dein Auto in ${freePickupCount} Orten kostenlos ab. Für alle anderen Orte gilt der Preis nach Entfernung ab Horb am Neckar.`;
}

export function pickupKeramikNote(): string {
  return "Den Hol- und Bringservice gibt es ab White-Gloss Signature, auch vor der Leasingrückgabe";
}

/** Was ein Paket schon enthält. Eingebaut wie in der Preis-Matrix von Lars (24.12.2026), sonst aus dem Preismodell im Panel. */
const INKLUSIVE: Partial<Record<PackageId, string[]>> = {
  premium: ["kunststoff"],
  highend: ["felgen", "ozon", "motor", "leder", "alcantara", "dachhimmel", "glas", "tierhaar", "kunststoff"],
};
export function extraIncluded(packageId: PackageId | undefined, extraId: string) {
  if (!packageId) return false;
  const panel = panelInhalte().angebot?.pakete.find((p) => p.id === packageId);
  return (panel?.inklusive ?? INKLUSIVE[packageId] ?? []).includes(extraId);
}

/** Begutachtung nur bei starkem Zustand, sonst Festpreis (Lars, 24.12.2026, 17:11 Uhr; Regel `noPriceRules` im Preismodell). */
export function vanStarkHinweis() {
  const ab = (id: PackageId) => `${packageById(id).name.replace(/^White-Gloss /, "")} ab ${eur(klassenPreis(id, "transporter"))}`;
  return `Van-Transporter: Bei leichtem und mittlerem Zustand gilt ein Festpreis, ${ab("keramik")} und ${ab("highend")}. Nur bei starkem Zustand sehen wir uns das Auto zuerst persönlich an.`;
}

/** Ab-Preise aller Pakete für eine Fahrzeugklasse, z. B. „Classic ab 209 €, Signature ab 469 €, Ceramic ab 749 €, Ceramic High End ab 1.499 €“. */
export function classPriceLine(klass: VehicleClass) {
  return aktivePakete.map((p) => `${p.name.replace(/^White-Gloss /, "")} ab ${eur(klassenPreis(p.id, klass.id))}`).join(", ");
}

/**
 * Preissystem V10: Paketpreis × Fahrzeugklasse auf 9, dazu Extras ohne Klassenaufschlag, Endpreis in ganzen Euro mit Endziffer 9.
 * Alcantara und Dachhimmel können dieselbe Fläche betreffen: Es zählt nur der höhere Betrag. Gleiche Regeln wie im Konfigurator.
 */
export function quoteTotal(opts: {
  packageId: PackageId;
  classId: VehicleClass["id"];
  extraIds: string[];
  citySlug?: string;
}) {
  const pack = packages.find((p) => p.id === opts.packageId)!;
  const klass = vehicleClasses.find((c) => c.id === opts.classId)!;
  // Der Höchstbetrag gilt nur, wenn beide Zusätze etwas kosten. Bei Ceramic High End sind sie enthalten.
  const maximum = ["alcantara", "dachhimmel"].every((id) => opts.extraIds.includes(id) && !extraIncluded(opts.packageId, id));
  const extrasSum = extras
    .filter((e) => e.requestable !== false && opts.extraIds.includes(e.id) && !extraIncluded(opts.packageId, e.id))
    .reduce((s, e) => s + e.price, 0) - (maximum ? Math.min(prices.alcantara, prices.dachhimmel) : 0);
  const city = opts.citySlug ? cities.find((c) => c.slug === opts.citySlug) : undefined;
  const pickup = city ? cityPickupFee(city, opts.packageId) : opts.citySlug ? null : 0;
  const subtotal = aufNeun(klassenPreis(pack.id, klass.id) + extrasSum);
  return {
    pack,
    klass,
    city,
    pickup,
    maximum,
    extrasSum,
    subtotal,
    total: subtotal + (pickup ?? 0),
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
/** Leasingrückgabe: kein eigenes Paket, der Preis ist der von Signature (Lars, 24.12.2026, 02:12 Uhr). */
export let leasingFromPrice: number = prices.premium;
onPriceChange(() => {
  leasingFromPrice = prices.premium;
});
export const leasingLimit = "Auch nach der Aufbereitung kann bei der Leasingrückgabe eine Nachzahlung anfallen.";

export const services: ServicePage[] = priced(() => mitPanelLeistungen([
  {
    slug: "fahrzeugaufbereitung",
    seoNav: "Fahrzeugaufbereitung",
    title: "Autoaufbereitung in Horb: innen, außen und Lack",
    nav: "Fahrzeugaufbereitung",
    metaTitle: `Autoaufbereitung Horb ab ${eur(packageById("basis").price)} | White-Gloss Detailing`,
    description: `Autoaufbereitung in Horb am Neckar ab ${eur(packageById("basis").price)}: Handwäsche, Innenraum & Lackpflege, Hol- und Bringservice. 4,9 Sterne. Preis nach Prüfung, keine Anzahlung.`,
    teaser: "Handwäsche, Innenraumreinigung und Lackpflege passend zu deinem Fahrzeug.",
    intro: `Autoaufbereitung in Horb ab ${eur(packageById("basis").price)} für die Klasse Kompakt. Wir waschen dein Auto von Hand, reinigen den Innenraum und stimmen die Lackpflege auf den Zustand ab.`,
    group: "atelier",
    fromPrice: prices.basis,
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
      "Kompakt, SUV-Limousine und Van-Transporter; die Fahrzeugklasse bestimmt den Endpreis",
    ],
    outcome:
      "Ziel ist ein sauberer Innenraum und ein gleichmäßig gepflegter Lack. Wie weit sich Flecken, Gebrauchsspuren oder Kratzer reduzieren lassen, hängt vom Zustand des Fahrzeugs ab. Was erreichbar ist, sagen wir dir nach der Prüfung und vor Beginn der Arbeiten.",
    comparison: {
      heading: "Pakete und Preise im Überblick",
      items: [
        {
          name: packageFrom("basis"),
          text: `Handwäsche, Felgen, Reifen und Scheiben, Innenraum saugen und materialgerecht reinigen, Sprühversiegelung. Ohne Politur.`,
        },
        {
          name: packageFrom("premium"),
          text: `Alles aus ${packageById("basis").name}, dazu Lackreinigung mit Knete und Eisenentferner, einstufige Politur, Tiefenreinigung der Textilien und Wachs.`,
        },
        {
          name: packageFrom("keramik"),
          text: `Reinigung außen und innen, Lackdickenmessung, mehrstufige Politur und Lackkorrektur, erst danach Keramikversiegelung mit einer Standzeit bis zu 1 Jahr.`,
        },
        {
          name: packageFrom("highend"),
          text: `Alles aus ${packageById("keramik").name}, dazu Keramik mit 3 bis 4 Jahren Standzeit, Felgen- und Scheibenversiegelung, Leder- und Kunststoffpflege.`,
        },
        {
          name: "Fahrzeugklasse",
          text: `Die Preise gelten für die Klasse ${vehicleClasses[0].label} inkl. MwSt. ${vehicleClasses
            .slice(1)
            .map((klass) => `${klass.label}: ${classPriceLine(klass)}.`)
            .join(" ")}`,
        },
      ],
    },
    relatedServices: ["innenraumreinigung", "lackkorrektur", "keramikversiegelung", "leasingrueckgabe"],
    guideSlugs: ["fahrzeugaufbereitung-kosten", "auto-vor-dem-verkauf-aufbereiten"],
    beforeBooking: [
      "Wie lange wir brauchen, hängt vom Zustand deines Autos ab. Den Zeitplan stimmen wir vorab mit dir ab.",
      "Die Terminanfrage ist unverbindlich. Den verbindlichen Preis nennen wir, nachdem wir das Fahrzeug gesehen haben.",
      "Du kannst dein Fahrzeug nach bestätigtem Termin in Horb oder ab 1. Januar 2027 auch in Loßburg abgeben. Alternativ holen wir es bei dir ab.",
      "Bitte nimm Wertsachen und persönliche Gegenstände vor der Abgabe aus dem Fahrzeug.",
    ],
    requestDetails: [
      "Fahrzeugmarke, Modell und Fahrzeugklasse: Kompakt, SUV-Limousine oder Van-Transporter",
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
    fromPrice: prices.basis,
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
      "Zur textilen Tiefenreinigung im Paket White-Gloss Signature gehören Sitze und Teppiche. Für beide Pakete gilt der Einstiegspreis für die Klasse Kompakt inklusive Mehrwertsteuer.",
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
        text: "Welche Kunststoff- und Lederflächen wir zusätzlich pflegen, vereinbaren wir vorab. Bei Signature ist die Kunststoffpflege enthalten, bei Ceramic High End auch die Lederpflege.",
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
    fromPrice: prices.premium,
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
      "Wie lange wir brauchen, hängt vom Zustand des Lacks ab. Den Zeitplan stimmen wir vorab mit dir ab.",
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
    title: "Keramikversiegelung in Horb und Loßburg",
    nav: "Keramikversiegelung",
    metaTitle: `Keramikversiegelung Horb & Loßburg ab ${eur(packageById("keramik").price)} inkl. Politur`,
    description:
      `Keramikversiegelung für dein Auto in Horb, Loßburg und Freudenstadt ab ${eur(packageById("keramik").price)}. Politur inklusive. Dort ist der Hol- und Bringservice ab Signature kostenlos.`,
    teaser: "Lackkorrektur und anschließende Keramikversiegelung.",
    intro:
      `Kompakt ab ${eur(packageById("keramik").price)} ${site.vatNote} Politur vor der Versiegelung inklusive. Auf Wunsch mit Hol- und Bringservice.`,
    group: "atelier",
    fromPrice: packageById("keramik").price,
    image: "/media/keramik.webp",
    imageAlt: "Spiegelnde Motorhaube eines Kundenfahrzeugs nach der Lackaufbereitung",
    bullets: [
      "Reinigung innen und außen",
      "Lackdickenmessung, mehrstufige Politur und Lackkorrektur",
      "Ceramic: Keramikversiegelung mit bis zu 1 Jahr Standzeit",
      "Ceramic High End: 3 bis 4 Jahre Standzeit, mit Felgen, Glas und Lederpflege",
    ],
    body: [
      "Bei White-Gloss Ceramic messen wir zuerst die Lackdicke. Dann polieren und korrigieren wir den Lack in mehreren Schritten. Diese Arbeiten sind im Preis enthalten.",
      `Erst danach tragen wir die Keramikversiegelung auf. Sie ersetzt das Wachs aus Signature und hält bis zu 1 Jahr. Mit Ceramic High End ab ${eur(prices.highend)} sind es 3 bis 4 Jahre, Glas und Felgen werden mit versiegelt. ${highEndGarantie}`,
    ],
    suitedFor: [
      "Neuwagen und gepflegte Gebrauchtwagen, die du noch länger fahren möchtest",
      "Lack mit ausreichender Schichtstärke für die vorbereitende Politur",
    ],
    outcome:
      "Die Lackversiegelung lässt Wasser abperlen und erleichtert die Wäsche. Kratzfest wird der Lack dadurch nicht. Wie lange die Beschichtung hält, hängt von der Nutzung und Pflege deines Autos ab.",
    beforeBooking: [
      "Den verbindlichen Preis erfährst du nach der Prüfung deines Fahrzeugs und vor Arbeitsbeginn.",
      "Wie lange dein Auto bei uns bleibt, hängt vom Zustand des Lacks ab. Die Beschichtung braucht zusätzlich Zeit zum Aushärten.",
    ],
    requestDetails: [
      "Fahrzeugmarke, Modell, Baujahr und ungefähre Laufleistung",
      "Ob das Fahrzeug in einer Garage oder im Freien steht",
      "Fotos vom Lack, besonders von Kratzern und matten Stellen",
      "Ob bereits eine Versiegelung oder Lackschutzfolie aufgebracht ist",
    ],
    steps: [
      {
        title: "Lackdicke messen",
        text: "Die Messung hilft uns, die Politur auf deinen Lack abzustimmen.",
      },
      {
        title: "Mehrstufige Politur und Lackkorrektur",
        text: "So viel wie nötig. So schonend wie möglich.",
      },
      {
        title: "Keramikversiegelung",
        text: "Erst nach der Politur versiegeln wir den Lack.",
      },
      {
        title: "Kontrolle unter Werkstattlicht",
        text: "Wir prüfen, ob der Lack gleichmäßig versiegelt ist.",
      },
      {
        title: "Gemeinsame Übergabe",
        text: "Wir sehen uns dein Auto gemeinsam an und besprechen die erste Wäsche.",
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
    fromPrice: prices.leder,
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
      `Die Lederpflege ab ${prices.leder}\u00a0€ umfasst Tiefenreinigung und Imprägnierung. Sie ist als Zusatzleistung erhältlich. Im Paket White-Gloss Ceramic High End ist sie enthalten.`,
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
    title: "Aufbereitung vor der Leasingrückgabe in Horb, Loßburg und Freudenstadt",
    nav: "Leasingaufbereitung",
    metaTitle: `Leasingaufbereitung Horb, Loßburg & Freudenstadt ab ${leasingFromPrice} €`,
    description:
      `Leasingrückläufer vor Rückgabe prüfen und reinigen ab ${leasingFromPrice} €. Keine Garantie auf null Nachzahlung. Hol- und Bringservice ab Signature in ${freePickupCount} Orten kostenlos.`,
    teaser: "Wir prüfen Gebrauchsspuren und planen die Pflege passend zu deinem Rückgabetermin.",
    intro:
      `Du gibst dein privates Leasingauto zurück? Wir prüfen es vor der Rückgabe mit dir. Wir zeigen dir, welche Arbeiten sich lohnen, damit du unnötige Nachzahlungen vermeiden kannst. Leasingaufbereitung mit White-Gloss Signature ab ${leasingFromPrice} €, auf Wunsch mit Hol- und Bringservice.`,
    group: "finish",
    fromPrice: leasingFromPrice,
    image: "/media/hero.webp",
    imageAlt: "Schwarzer Oldtimer schräg von hinten zwischen zwei senkrechten Lichtleisten",
    bullets: [
      "Lack auf Kratzer und Waschspuren, Karosserie auf Dellen",
      "Felgen auf Bordsteinspuren und Scheiben auf Beschädigungen",
      "Polster, Leder und Kunststoff im Innenraum auf Flecken und Abrieb",
      "Sitze, Fußraum und Kofferraum auf Tierhaare und unangenehme Gerüche",
    ],
    body: [
      "Je nach Zustand reinigen wir den Innenraum gründlich, entfernen Tierhaare und Gerüche, waschen Fahrzeug und Felgen und polieren feine Kratzer. Parkdellen und kleine Lederschäden lassen sich nach Prüfung punktuell bearbeiten.",
    ],
    suitedFor: [
      "Privat geleaste Fahrzeuge vor dem Rückgabetermin",
      "Innenräume mit Flecken, Tierhaaren oder Gerüchen",
      "Lack und Felgen mit Gebrauchsspuren, die sich punktuell bearbeiten lassen",
    ],
    outcome:
      "Wir verbessern den Zustand dort, wo es sich lohnt, und sagen offen, welche Spuren bleiben. Wie Leasinggeber oder Gutachter Gebrauchsspuren bewerten, richtet sich nach deinem Vertrag und deren Prüfung. Dass keine Nachforderung entsteht, können wir nicht zusagen.",
    beforeBooking: [
      "Bring nach Möglichkeit den Rückgabekatalog deines Leasinggebers mit. Dann können wir die Spuren mit seinen Vorgaben abgleichen.",
      "Zeig uns tiefe Kratzer, Steinschläge oder größere Lackschäden möglichst früh. Wenn Lackierarbeiten nötig sind, planen wir dafür Zeit ein.",
      "Eine Aufbereitung ersetzt keine technische Fahrzeugprüfung.",
    ],
    requestDetails: [
      "Fahrzeugmarke, Modell und geplanter Rückgabetermin",
      "Fotos der Stellen, die dir Sorgen machen: Flecken, Kratzer, Dellen, Felgen oder Lederschäden",
      "Hinweise des Leasinggebers oder ein Vorabgutachten, falls vorhanden",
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
    fromPrice: prices.lederRepair,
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
      { name: "Brandloch / kleines Loch", price: prices.lederRepair, note: "eine Stelle, nach Prüfung" },
      { name: "Riss oder offene Naht", price: prices.naht, note: "eine Stelle, nach Prüfung" },
      { name: "Lenkrad-Leder", price: prices.lenkrad, note: "Abrieb, kleine Risse" },
      { name: "Farbauffrischung Sitzfläche", price: prices.farbe, note: "wenn das Leder noch fest ist" },
      { name: "Brandloch Textil / Himmel", price: prices.stoffLoch, note: "nur bei tragfähigem Gewebe" },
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
      `Geruchsbehandlung in Horb am Neckar ab ${prices.ozon}\u00a0€. Wir suchen die Ursache und besprechen mit dir, ob sich Ozon für dein Auto eignet.`,
    teaser: "Geruchsursache behandeln und bei Bedarf mit Ozon nacharbeiten.",
    intro:
      "Riecht es im Auto nach Rauch oder Feuchtigkeit? Wir suchen die Ursache und prüfen nach der Reinigung, ob Ozon helfen kann.",
    group: "finish",
    fromPrice: prices.ozon,
    image: "/media/atelier.webp",
    imageAlt: "Schwarzer BMW in Seitenansicht vor einem Holztor",
    bullets: [
      "Zuerst die Ursache: Schmutz, Nässe, Filter, Polster",
      "Ozon baut geruchsbildende Moleküle ab",
      "Behandlung von Nikotin-, Tier- und Feuchtigkeitsgerüchen, häufig ergänzend zur Innenraumreinigung",
      "Bei starker Geruchsbelastung stimmen wir den Aufwand vorab mit dir ab",
    ],
    body: [
      "Die Behandlung setzt einen sauberen, trockenen Innenraum voraus. Bleibt die Ursache bestehen, kann der Geruch zurückkehren.",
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
]));

// Shared by the FAQ page and the Freudenstadt pickup page (HTML and JSON-LD).
export const detailingFaqs = priced(() => mitPanelFragen([
  {
    group: "Abholservice",
    q: "Bietet White-Gloss Detailing Fahrzeugaufbereitung und Hol- und Bringservice auch für Freudenstadt und Loßburg an?",
    a: `Ja. In Freudenstadt, Loßburg und Dornstetten holen wir dein Auto ab dem Paket Signature kostenlos ab und bringen es zurück. Ab ${lossburgLocation.opening} findest du unsere Werkstatt in der ${lossburgAddressLabel}. Dort ist die Annahme nach bestätigtem Termin in der ${lossburgLocation.handover} möglich. Büro und Fahrzeugannahme bleiben in Horb (${site.street}, ${site.postalCode} ${site.city}).`,
  },
  {
    group: "Werkstatt & Termine",
    q: `Sind Termine und Abholungen außerhalb der Werkstattzeiten ${workshopCopy.lang} möglich?`,
    a: `Nein. ${workshopCopy.lang} sind unsere regulären Werkstattzeiten. ${workshopCopy.zuLang} ist die Werkstatt geschlossen. Termine zur Beratung, Fahrzeugannahme, Übergabe sowie Abholungen über unseren Hol- und Bringservice sind nur nach vorheriger Absprache innerhalb dieser Öffnungszeiten möglich.`,
  },
  {
    group: "Kosten",
    q: "Was kostet eine Fahrzeugaufbereitung bei White-Gloss Detailing?",
    a: `Unsere Aufbereitungspakete starten transparent ab ${prices.basis} € inkl. MwSt. Den genauen Umfang und Preis stimmen wir vorab persönlich anhand des Fahrzeugzustands mit dir ab – immer mit einem festen Ansprechpartner.`,
  },
  {
    group: "Allgemein",
    q: "Bietet ihr auch Dellenentfernung, Autofolierung, Lackierarbeiten oder Scheinwerfer-Service an?",
    a: "Ja. Wir koordinieren die Arbeiten mit spezialisierten Partnerbetrieben. Bei Fahrzeugen im Straßenverkehr prüft ein Meisterpartner die Scheinwerfer und tauscht sie bei Bedarf nach deiner Zustimmung aus. Eine zusätzliche Bearbeitung kommt nur für reine Ausstellungsobjekte ohne Teilnahme am öffentlichen Straßenverkehr infrage.",
  },
]));

export const faqs = priced(() => mitPanelFragen([
  {
    group: "Kosten",
    q: "Was kostet eine Keramikversiegelung?",
    a: `White-Gloss Ceramic ab ${money(packageById("keramik").price)} € für die Klasse Kompakt ${site.vatNote} Die mehrstufige Politur und Lackkorrektur vor der Versiegelung ist inklusive, die Standzeit liegt bei bis zu 1 Jahr. Mit 3 bis 4 Jahren Standzeit gibt es Ceramic High End ab ${eur(prices.highend)}. Der Endpreis hängt von Fahrzeugklasse und Lackzustand ab.`,
  },
  {
    group: "Dauer",
    q: "Wie lange dauert eine Keramikversiegelung?",
    a: "Das hängt vom Zustand des Lacks ab. Der größere Teil entfällt auf Reinigung, Entfernung von Ablagerungen und Lackkorrektur. Anschließend muss die Keramik geschützt aushärten. Den Zeitplan nennen wir dir nach der Prüfung.",
  },
  {
    group: "Dauer",
    q: "Wie lange dauert eine komplette Fahrzeugaufbereitung?",
    a: "Das hängt vom Zustand deines Autos und vom gewählten Paket ab. Starke Verschmutzung, Gerüche oder eine Lackkorrektur brauchen mehr Zeit. Wir sehen uns dein Auto an und stimmen den Zeitplan mit dir ab.",
  },
  {
    group: "Fahrzeugaufbereitung",
    q: "Was kostet eine Autoaufbereitung?",
    a: `Für die Klasse ${vehicleClasses[0].label} beginnt die Aufbereitung mit ${packageFrom("basis")}. ${packageFrom("premium")} enthält zusätzlich Politur und Tiefenreinigung, ${packageFrom("keramik")} Lackkorrektur und Keramikversiegelung. Die Keramik-Vollstufe ist ${packageFrom("highend")}. Alle Preise inkl. MwSt.; für ${vehicleClasses
      .slice(1)
      .map((klass) => klass.label)
      .join(" und ")} ist der Paketpreis höher, Zusatzleistungen kosten gleich viel. Den verbindlichen Preis nennen wir nach der Prüfung des Fahrzeugs.`,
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
    a: `Bei White-Gloss Ceramic bis zu 1 Jahr, bei Ceramic High End 3 bis 4 Jahre. Wie lange genau, hängt vom Lack und davon ab, wie du dein Auto nutzt und pflegst. Für Ceramic High End gilt: ${highEndGarantie}`,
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
    a: `Wir prüfen zuerst die Geruchsursache und reinigen die betroffenen Materialien. Eine Ozonbehandlung kann ergänzend sinnvoll sein, ab ${prices.ozon}\u00a0€ inkl. MwSt. Den Umfang stimmen wir vor Beginn mit dir ab.`,
  },
  {
    group: "Lederreparatur",
    q: "Repariert ihr Brandlöcher und Risse im Leder?",
    a: `Ja, sofern der Materialzustand eine dauerhafte Reparatur zulässt. Die Preise beginnen bei ${prices.lederRepair}\u00a0€ pro Stelle. Ist das Leder zu dünn, großflächig rissig oder das Loch zu groß, führen wir die Reparatur nicht aus. Für einen ungeeigneten Reparaturversuch entstehen dir keine Kosten.`,
  },
  {
    group: "Lederreparatur",
    q: "Wird die Stelle hinterher unsichtbar?",
    a: "Wir passen die Farbe an das vorhandene Leder an. Besonders bei älterem oder ausgebleichtem Leder kann ein feiner Unterschied sichtbar bleiben. Für eine vollständig neue Sitzfläche ist eine Sattlerei der richtige Ansprechpartner.",
  },
  {
    group: "Abholservice",
    q: "Holt ihr mein Fahrzeug ab?",
    a: `Ja. Wir holen dein Auto nach Absprache ab und bringen es nach der Aufbereitung zurück. ${pickupTierSummary()}. ${pickupKeramikNote()}.`,
    link: { path: "/abholservice", label: "Abholorte und Kosten ansehen" },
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
    a: "Eine vollständige Aufbereitung ist meist einmal jährlich sinnvoll, ohne Garage eher häufiger. Bei einer Keramikversiegelung sind regelmäßige Wäsche und gelegentliche Auffrischung wichtig.",
  },
  {
    group: "Werkstatt & Termine",
    q: "Wann ist die Werkstatt geöffnet und brauche ich einen Termin?",
    a: `Unsere Werkstatt ist ${workshopCopy.lang.replace(/ Uhr/g, "\u00a0Uhr")} geöffnet. ${workshopCopy.zuLang} ist sie regulär geschlossen. ${workshopCopy.policy}`,
  },
  ...detailingFaqs,
]));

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

/** Fahrtkosten-Hinweis der Partnerseiten. */
export const partnerPickupNote = () =>
  `Der Hol- und Bringservice ist ab Signature in ${freePickupCount} Orten kostenlos, sonst gilt der Preis nach Entfernung. White-Gloss koordiniert die Partnerleistung, Lars bleibt dein Ansprechpartner.`;
