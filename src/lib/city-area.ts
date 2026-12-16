import { cityAreaPages, type CityAreaPage } from "../data/city-area-pages.ts";
import { cityAreaPickupSentence } from "./city-logistics.ts";
import { lossburgLocation, lossburgAddressLabel, lossburgHandoverNote } from "../data/home-location.ts";
import {
  cityPickupPriceText,
  leasingFromPrice,
  packages,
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

export const cityAreaWorkshopLine = `Büro und Fahrzeugannahme im ${site.street}, ${site.postalCode} ${site.city}. Werkstatt ab ${lossburgLocation.opening} in der ${lossburgAddressLabel}. ${lossburgHandoverNote}`;

export function cityAreaPickupPrice(city: City): string {
  return cityPickupPriceText(city);
}

function packageLine() {
  return packages.map((p) => `${p.name.replace(/^White-Gloss /, "")} ab ${eur(p.price)} (${p.duration})`).join(", ");
}

function classFactors() {
  const suv = vehicleClasses.find((c) => c.id === "suv")!;
  const van = vehicleClasses.find((c) => c.id === "transporter")!;
  const fmt = (n: number) => n.toLocaleString("de-DE");
  return `SUV und Limousine Faktor ${fmt(suv.factor)}, Transporter Faktor ${fmt(van.factor)}`;
}

/** Sichtbare Fragen und Antworten. Dieselbe Liste speist das FAQ-Schema. */
export function cityAreaFaqs(city: City): { q: string; a: string }[] {
  const area = cityAreaFor(city);
  if (!area) return [];
  const pickup = cityAreaPickupSentence(city);
  const n = city.name;
  const keramik = packages.find((p) => p.id === "keramik")!;
  const signature = packages.find((p) => p.id === "premium")!;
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
      a: `${area.where} ${cityAreaWorkshopLine} ${workshopCopy.regular}.`,
    },
    {
      q: `Wer bietet Fahrzeugaufbereitung in ${n} mit Hol- und Bringservice an?`,
      a: `White-Gloss Detailing, Inhaber ${site.owner}, bietet Fahrzeugaufbereitung mit Hol- und Bringservice in ${n} an. Dein Ansprechpartner bleibt von der Abholung bis zur Rückgabe derselbe. Telefon ${site.phoneDisplay}, E-Mail ${site.email}.`,
    },
    {
      q: `Wer macht Keramikversiegelung in ${n}?`,
      a: `White-Gloss Detailing macht die Keramikversiegelung für Kunden aus ${n}: ${keramik.name} ab ${eur(keramik.price)} ${site.vatNote} für die Kompaktklasse, Dauer ${keramik.duration}. Zuerst messen wir die Lackdicke, dann folgen mehrstufige Politur und Lackkorrektur, erst danach die Keramikversiegelung. Die Politur ist im Preis enthalten. ${pickup}`,
    },
    {
      q: `Was kostet die Aufbereitung vor der Leasingrückgabe in ${n}?`,
      a: `Für private Leasingrückgaben ist ${signature.name} ab ${eur(leasingFromPrice)} ${site.vatNote} die Basis. Wir prüfen das Auto vorher und richten alles Sinnvolle, damit möglichst wenig nachzuzahlen ist. Eine Garantie auf null Nachzahlung geben wir nicht. ${area.leasing}`,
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
      name: `${entry.type} für ${city.name}`,
      description: cityAreaPickupSentence(city),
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

export const cityAreaWorkshopHours = workshopCopy.regular;
