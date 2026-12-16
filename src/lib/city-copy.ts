import { cityAreaPages } from "../data/city-area-pages.ts";
import { googleRating } from "../data/google-profile.ts";
import { cityPickupPriceText, packages, pickupFee, pickupKeramikNote, site, type City } from "../data/site.ts";
import { lossburgLocation } from "../data/home-location.ts";

export function cityJourneyText(city: City) {
  return city.km !== null && city.minutes !== null
    ? `ca. ${city.km} km · ca. ${city.minutes} Min.`
    : "Entfernung und Fahrzeit nach Abholadresse";
}

/** Sichtbare Entfernungszeile. Der eigene Werkstattstandort ist keine Anfahrt. */
export function cityDistanceLine(city: City) {
  if (city.km === 0) return "Werkstattstandort Horb am Neckar";
  return cityJourneyText(city);
}

/** City hubs own the local vehicle-detailing intent; Horb's main intent stays on /. */
export function citySeoCopy(city: City) {
  const isHorb = city.slug === "horb-am-neckar";
  const pickupHeading =
    city.slug === "lossburg"
      ? "Fahrzeugaufbereitung mit Abholung in Loßburg"
      : city.slug === "freudenstadt"
        ? "Fahrzeugaufbereitung mit Abholung in Freudenstadt"
        : `Fahrzeugaufbereitung für ${city.name}`;
  const pickup = cityPickupPriceText(city);
  const localDescriptions: Partial<Record<string, string>> = {
    "horb-am-neckar": `Fahrzeugpflege in unserer Werkstatt in ${site.city}, ${site.street}. Fahrzeug nach Termin selbst bringen oder kostenlose Abholung vereinbaren.`,
    "sulz-am-neckar": `Fahrzeugaufbereitung für Sulz am Neckar in unserer Werkstatt in Horb. Abholung mit Classic oder Signature: ${pickup}. Teilort bei der Anfrage angeben.`,
    empfingen: `Werkstatt in Horb und Abholung aus Empfingen: ${pickup} ab Ortsmitte. Für Wiesenstetten oder Dommelsberg bitte die genaue Adresse angeben.`,
    voehringen: `Fahrzeugpflege in der Werkstatt in Horb mit Abholung in Vöhringen im Landkreis Rottweil: ${pickup} mit Classic oder Signature. Ortsteil bitte angeben.`,
    dornhan: `Fahrzeugaufbereitung in der Werkstatt in Horb und Hol- und Bringservice für Dornhan: ${pickup}. Adresse und Stadtteil bei der Anfrage angeben.`,
    dornstetten: `Fahrzeugaufbereitung in der Werkstatt in Horb. Abholung aus Dornstetten: ${pickup}. Für Aach und Hallwangen die genaue Adresse angeben.`,
    schopfloch: `Abholung in Schopfloch im Landkreis Freudenstadt: ${pickup} mit Classic oder Signature. Fahrzeugaufbereitung in der Werkstatt in Horb.`,
    nagold: `Fahrzeugaufbereitung in der Werkstatt in Horb mit Abholung aus Nagold über die B28. Hol- und Bringservice: ${pickup}.`,
    "rottenburg-am-neckar": `Innenraumreinigung, Politur und Keramik in der Werkstatt in Horb. Hol- und Bringservice für Rottenburg am Neckar: ${pickup}.`,
    freudenstadt: `Fahrzeugaufbereitung für Freudenstadt. Lars holt dein Auto ab und bringt es gepflegt zurück. Abholung mit Classic oder Signature: ${pickup}. Werkstatt in Horb.`,
    lossburg: `Hol- und Bringservice in Loßburg ${pickup}. Bis zur Neueröffnung ${lossburgLocation.opening} bereiten wir dein Auto in der Werkstatt in Horb auf.`,
    "oberndorf-am-neckar": `Hol- und Bringservice für Oberndorf am Neckar: ${pickup}. Abholung und Rückgabe an der vereinbarten Adresse, Endkontrolle in der Werkstatt in Horb.`,
    herrenberg: `Hol- und Bringservice für Herrenberg: ${pickup}. Fahrzeugaufbereitung in der Werkstatt in Horb, Übergabe und Rückgabe nach Terminabsprache.`,
    tuebingen: `Autoaufbereitung für Tübingen mit Abholung und Rückgabe für ${pickup}. Innenraumreinigung, Lackkorrektur und Keramikversiegelung in der Werkstatt in Horb.`,
    calw: `Für Calw bieten wir Abholung für ${pickup} oder Selbstanlieferung nach Termin an. Die Aufbereitung erfolgt in unserer Werkstatt in Horb.`,
    balingen: `Autoaufbereitung für Balingen, auch vor der Leasingrückgabe oder dem Verkauf. Hol- und Bringservice für ${pickup}, Werkstatt in Horb.`,
    rottweil: `Innenraumreinigung oder Lackkorrektur in der Werkstatt in Horb. Abholung und Rückgabe für Rottweil: ${pickup} mit Classic oder Signature.`,
    boeblingen: `Abholung für Böblingen am Rand des festen Radius: ${pickup} mit Classic oder Signature. Die Aufbereitung erfolgt in der Werkstatt in Horb.`,
    reutlingen: `Lackkorrektur und Innenraumreinigung für Reutlingen in der Werkstatt in Horb. Abholung und Rückgabe für ${pickup} mit Classic oder Signature.`,
    sindelfingen: `Werkstatt in Horb und Abholung aus Sindelfingen ${pickup} mit Classic oder Signature. ${pickupKeramikNote()}.`,
  };
  // Von Lars am 16.12.2026 beauftragt: Ortsseiten mit Suchbegriffen in Title, H1 und Meta-Description.
  if (cityAreaPages[city.slug]) {
    const from = Math.min(...packages.map((p) => p.price));
    return {
      title: `Fahrzeugaufbereitung ${city.name} | Autoaufbereitung & Keramikversiegelung – ${site.name}`,
      heading: `Fahrzeugaufbereitung in ${city.name}`,
      description: `Fahrzeugaufbereitung in ${city.name} mit Hol- und Bringservice: Abholung ${pickup}. Pakete ab ${from} €, ${googleRating.ratingValue.toLocaleString("de-DE")} Sterne bei ${googleRating.reviewCount} Google-Bewertungen.`,
      linkLabel: `Fahrzeugaufbereitung in ${city.name}`,
      cluster: `fahrzeugaufbereitung ${city.name.toLowerCase()}`,
    };
  }
  return {
    title: isHorb
      ? `Abholung in Horb am Neckar | ${site.name}`
      : city.slug === "lossburg"
        ? `Fahrzeugaufbereitung Loßburg | Abholung & Rückgabe`
        : `Fahrzeugaufbereitung ${city.name} mit Abholung`,
    heading: isHorb
      ? `Fahrzeugaufbereitung mit Abholung in ${city.name}`
      : pickupHeading,
    description:
      localDescriptions[city.slug] ??
      `Innenraumreinigung, Lackpolitur und Keramikversiegelung in der Werkstatt in Horb. Hol- und Bringservice für ${city.name}: ${pickup}.`,
    linkLabel: isHorb
      ? "Fahrzeugaufbereitung: Abholung in Horb"
      : `Fahrzeugaufbereitung ${city.name}`,
    cluster: isHorb
      ? "autoaufbereitung abholung horb am neckar"
      : `fahrzeugaufbereitung ${city.name.toLowerCase()}`,
  };
}

/** Entfernungs-Plakette der Abholort-Chips; Wortlaut wie auf den Ortsseiten. */
export function pickupDistanceLabel(city: Pick<City, "km">) {
  if (city.km === null) return "Nach Adresse";
  if (city.km === 0) return "Standort";
  return `ca. ${city.km} km`;
}

type PickupCardCity = Pick<City, "name" | "km" | "pickupFlat">;

/** Distance line of the homepage pickup cards: the workshop town and address-priced towns show none. */
export function pickupCardDistance(city: Pick<City, "km">) {
  if (city.km === null || city.km === 0) return "";
  return pickupDistanceLabel(city);
}

/** Price line of the homepage pickup cards; same price logic as the city pages. */
export function pickupCardPrice(city: PickupCardCity) {
  if (city.km === null) return "Preis nach Adresse";
  return cityPickupPriceText(city);
}

/** Accessible name of a pickup card, e.g. "Horb am Neckar kostenlos". */
export function pickupCardLabel(city: PickupCardCity) {
  return [city.name, pickupCardDistance(city), pickupCardPrice(city)].filter(Boolean).join(" ");
}

export type PickupStatus = "free" | "fixed" | "request";

/** Status-Plakette: dieselbe Preislogik wie pickupPriceText (Basispaket). */
export function pickupStatus(km: number | null): PickupStatus {
  const fee = pickupFee(km, "basis");
  if (fee === null) return "request";
  return fee === 0 ? "free" : "fixed";
}
