import { cityAreaPages, type CityAreaPage } from "../data/city-area-pages.ts";
import { googleRating } from "../data/google-profile.ts";
import { lossburgLocation } from "../data/home-location.ts";
import {
  cityPickupFee,
  cityPickupPriceText,
  leasingFromPrice,
  packages,
  pickupPricing,
  site,
  vehicleClasses,
  type City,
} from "../data/site.ts";
import { workshopCopy } from "../data/workshop-hours.ts";
import { eur } from "./utils.ts";
import { absUrl } from "./seo.ts";
import { businessId, startingPrice } from "./page-schema.ts";

/** Orte mit eigenem Orts-Abschnitt (Beauftragung Lars, 16.12.2026). */
export function cityAreaFor(city: Pick<City, "slug">): CityAreaPage | undefined {
  return cityAreaPages[city.slug];
}

const ratingLine = `${googleRating.ratingValue.toLocaleString("de-DE")} von ${googleRating.bestRating} · ${googleRating.reviewCount} Google-Bewertungen`;
export const cityAreaRatingLine = ratingLine;

const lossburgAddress = `${lossburgLocation.street}, ${lossburgLocation.postalCode} ${lossburgLocation.name}`;
export const cityAreaWorkshopLine = `Fahrzeugannahme in ${site.city} (${site.street}, ${site.postalCode} ${site.city}) und in ${lossburgLocation.name}. Die Werkstatt ist ab ${lossburgLocation.opening} in ${lossburgAddress}, das Büro bleibt in ${site.city}.`;

const pickupUnknown = "Den Preis für den Hol- und Bringservice nennen wir nach deiner Adresse, er wird vor der Zusage geklärt.";

/** Hol- und Bringpreis für Classic und Signature: Ortsfestpreis, Staffel oder ehrlicher Hinweis. */
export function cityAreaPickupPrice(city: City): string {
  if (city.km === null) return "Preis nach Adresse, wird vor der Zusage geklärt";
  const fee = cityPickupFee(city, "basis");
  if (fee === null) return "auf Anfrage";
  if (city.pickupFlat !== undefined && fee > 0) return `${eur(fee)} Festpreis`;
  return cityPickupPriceText(city);
}

/** Ein Satz zum Hol- und Bringservice für Classic und Signature. */
export function cityAreaPickupSentence(city: City): string {
  if (city.km === null) return pickupUnknown;
  const fee = cityPickupFee(city, "basis");
  if (fee === null) return "Für diese Entfernung nennen wir den Preis auf Anfrage.";
  if (city.pickupFlat !== undefined && fee > 0) {
    return `Der Hol- und Bringservice kostet bei Classic und Signature ${eur(fee)} Festpreis.`;
  }
  if (fee === 0) return `Bei ca. ${city.km} km ab Ortsmitte ist der Hol- und Bringservice bei Classic und Signature kostenlos.`;
  return `Bei ca. ${city.km} km ab Ortsmitte kostet der Hol- und Bringservice bei Classic und Signature ${eur(fee)}.`;
}

/** Ein Satz zum Hol- und Bringservice bei Ceramic. */
export function cityAreaCeramicPickup(city: City): string {
  const limit = pickupPricing.freeUpToKm;
  if (city.km !== null && city.km <= limit) {
    return `Bei Ceramic ist der Hol- und Bringservice bis ${limit} km inklusive, für ${city.name} also ohne Aufpreis.`;
  }
  return `Bei Ceramic ist der Hol- und Bringservice bis ${limit} km inklusive. Ob deine Adresse darunter liegt, klären wir vor der Zusage.`;
}

function packageLine() {
  return packages.map((p) => `${p.name.replace(/^White-Gloss /, "")} ab ${eur(p.price)} (${p.duration})`).join(", ");
}

function classFactors() {
  const suv = vehicleClasses.find((c) => c.id === "suv");
  const van = vehicleClasses.find((c) => c.id === "transporter");
  const fmt = (n: number | undefined) => String(n).replace(".", ",");
  return `SUV und Limousine Faktor ${fmt(suv?.factor)}, Transporter Faktor ${fmt(van?.factor)}`;
}

/** Sichtbare Fragen und Antworten. Dieselbe Liste speist das FAQ-Schema. */
export function cityAreaFaqs(city: City): { q: string; a: string }[] {
  const area = cityAreaFor(city);
  if (!area) return [];
  const pickup = cityAreaPickupSentence(city);
  const ceramic = cityAreaCeramicPickup(city);
  const n = city.name;
  const keramik = packages.find((p) => p.id === "keramik");
  const signature = packages.find((p) => p.id === "premium");
  return [
    {
      q: `Holt ihr mein Auto in ${n} ab?`,
      a: `Ja. Wir holen dein Auto in ${n} ab, bereiten es auf und bringen es zum vereinbarten Zeitpunkt zurück. ${pickup} ${area.places}`,
    },
    {
      q: `Was kostet eine Fahrzeugaufbereitung in ${n}?`,
      a: `Kompaktklasse ${site.vatNote}: ${packageLine()}. ${classFactors()}. ${pickup} Den verbindlichen Preis nennen wir dir nach der Prüfung vor Arbeitsbeginn.`,
    },
    {
      q: `Wo gebe ich mein Auto ab, in Horb oder in Loßburg?`,
      a: `${area.where} ${cityAreaWorkshopLine} Die Annahme vereinbarst du vorab per Termin. Mo–Fr 09:00–17:00 Uhr, nach Absprache auch außerhalb und am Wochenende.`,
    },
    {
      q: `Wer bietet Fahrzeugaufbereitung in ${n} mit Hol- und Bringservice an?`,
      a: `White-Gloss Detailing, Inhaber ${site.owner}, bietet Fahrzeugaufbereitung mit Hol- und Bringservice in ${n} an. Die Fahrzeugannahme ist in Horb am Neckar und in Loßburg. ${pickup} Google-Bewertung: ${ratingLine}. Telefon ${site.phoneDisplay}, E-Mail ${site.email}.`,
    },
    {
      q: `Wer macht Keramikversiegelung in ${n}?`,
      a: `White-Gloss Detailing macht die Keramikversiegelung für Kunden aus ${n}: ${keramik?.name} ab ${eur(keramik?.price ?? 0)} ${site.vatNote} für die Kompaktklasse, Dauer ${keramik?.duration}. Zuerst messen wir die Lackdicke, dann folgen mehrstufige Politur und Lackkorrektur, erst danach die Keramikversiegelung. Die Politur ist im Preis enthalten. ${ceramic} Eine Garantiezeit oder Haltbarkeit in Jahren sagen wir nicht zu.`,
    },
    {
      q: `Was kostet die Aufbereitung vor der Leasingrückgabe in ${n}?`,
      a: `Für private Leasingrückgaben ist ${signature?.name} ab ${eur(leasingFromPrice)} ${site.vatNote} die Basis. Wir prüfen das Auto vorher und richten alles Sinnvolle, damit möglichst wenig nachzuzahlen ist. Eine Garantie auf null Nachzahlung geben wir nicht. ${area.leasing}`,
    },
  ];
}

const areaServices = [
  { type: "Fahrzeugaufbereitung", price: () => packages[0].price, path: "/leistungen/fahrzeugaufbereitung" },
  { type: "Autoaufbereitung", price: () => packages[0].price, path: "/leistungen/fahrzeugaufbereitung" },
  { type: "Innenraumreinigung", price: () => packages[0].price, path: "/leistungen/innenraumreinigung" },
  { type: "Keramikversiegelung", price: () => packages.find((p) => p.id === "keramik")!.price, path: "/leistungen/keramikversiegelung" },
  { type: "Leasingaufbereitung", price: () => leasingFromPrice, path: "/leistungen/leasingrueckgabe" },
] as const;

/** Service-Knoten mit Einzugsgebiet je Ort. Preise nur als „ab“, keine Garantieangaben. */
export function cityAreaJsonLd(city: City) {
  const url = absUrl(`/abholservice/${city.slug}`);
  return {
    "@context": "https://schema.org",
    "@graph": areaServices.map((entry) => ({
      "@type": "Service",
      "@id": `${url}#${entry.type.toLowerCase()}`,
      name: `${entry.type} in ${city.name}`,
      serviceType: entry.type,
      url,
      provider: { "@id": businessId },
      areaServed: { "@type": "City", name: city.name },
      offers: {
        "@type": "Offer",
        url: absUrl(entry.path),
        ...startingPrice(entry.price()),
      },
    })),
  };
}

/** Langtext des Ablaufs, steht ohne JavaScript im HTML. */
export const cityAreaProcess = [
  "Prüfen: Wir sehen uns Lack, Innenraum und Besonderheiten an und besprechen den Umfang mit dir.",
  "Vorbereiten: Das Auto wird gründlich gereinigt, bevor wir am Lack arbeiten.",
  "Aufbereiten: Bei Politur und Lackkorrektur messen wir vorher die Lackdicke. Beim Paket Ceramic folgt die Keramikversiegelung erst nach der Politur.",
  "Kontrolle: Das Ergebnis prüfen wir unter Werkstattlicht.",
  "Übergabe: Wir übergeben dir das Auto gemeinsam und gehen das Ergebnis mit dir durch.",
] as const;

export const cityAreaServiceNote =
  "Innenraumreinigung und Lederpflege gehören zu unseren Leistungen. Für Leder- und Sitzreparatur ist White-Gloss Ansprechpartner. Folieren, Dellen drücken, Hagelschaden und Lackieren koordinieren wir mit Partnerbetrieben, du sprichst weiter nur mit uns.";

export const cityAreaWorkshopHours = workshopCopy.weekdays;
