import { packagePrice } from "../data/offer-facts.ts";
import { money } from "./utils.ts";
import { cityAreaPages } from "../data/city-area-pages.ts";
import { cityPickupFee, cityPickupPriceText, site, type City } from "../data/site.ts";
import { lossburgLocation } from "../data/home-location.ts";

export function cityJourneyText(city: City) {
  return city.km !== null && city.minutes !== null
    ? `ca. ${city.km} km · ca. ${city.minutes} Min.`
    : "Entfernung und Fahrzeit nach Abholadresse";
}

/** Entfernungen dienen der Zeitplanung, nie der Preisermittlung. */
export function cityDistanceLine(city: City) {
  if (city.km === 0) return "Büro und Fahrzeugannahme Horb am Neckar";
  return cityJourneyText(city);
}

// Lars, 16.12.2026: Abholung und Rückgabe am jeweiligen Ort, keine fiktiven Werkstätten.
const localDetails: Readonly<Record<string, string>> = {
  "horb-am-neckar": `Du kannst dein Auto auch am Büro im ${site.street} abgeben.`,
  "sulz-am-neckar": "Wir holen dein Auto auch in Glatt oder Fischingen ab.",
  empfingen: "Mit Rückgabe in Wiesenstetten und Dommelsberg.",
  voehringen: "Vereinbare die Übergabe in Vöhringen oder Wittershausen.",
  dornhan: "Gib den Stadtteil an, etwa Leinstetten oder Bettenhausen.",
  dornstetten: "Auch in Aach und Hallwangen holen wir dein Auto ab.",
  schopfloch: "Wir kommen auch nach Oberiflingen und Unteriflingen.",
  nagold: "Wir planen die Rückgabe passend zu deinem Arbeitstag.",
  "rottenburg-am-neckar": "Nenne uns deinen Stadtteil, etwa Ergenzingen oder Kiebingen.",
  freudenstadt: "Auch auf dem Kniebis und in Wittlensweiler.",
  lossburg: `Werkstatt ab ${lossburgLocation.opening} in der ${lossburgLocation.street}.`,
  "oberndorf-am-neckar": "Wir planen die Abholung auch in Aistaig oder Bochingen.",
  alpirsbach: "Auch in Peterzell, Reinerzau und Römlinsdorf.",
  baiersbronn: "Auch in Mitteltal, Obertal und Klosterreichenbach.",
  herrenberg: "Teile uns mit, wann du dein Auto wieder brauchst.",
  tuebingen: "Plane die Übergabe zu Hause oder am Arbeitsplatz.",
  calw: "Du kannst dein Auto auch selbst in Horb abgeben.",
  balingen: "Wir prüfen dein Auto vor Verkauf oder Leasingrückgabe.",
  rottweil: "Lass Innenraum, Kratzer und Lack vorab einschätzen.",
  boeblingen: "Wir klären die Fahrtkosten für deine Adresse vorab.",
  reutlingen: "Lackpflege und Polsterreinigung nach Fahrzeugzustand.",
  sindelfingen: "Wir besprechen Weg und Preis vor der Zusage mit dir.",
};

/** City hubs own the local vehicle-detailing intent; Horb's main intent stays on /. */
export function citySeoCopy(city: City) {
  const isHorb = city.slug === "horb-am-neckar";
  const title = isHorb
    ? `Fahrzeugaufbereitung mit Abholung in ${city.name}`
    : `Fahrzeugaufbereitung ${city.name} mit Abholung`;
  const area = cityAreaPages[city.slug];
  const heading = isHorb || city.slug === "alpirsbach" || city.slug === "baiersbronn"
    ? title
    : city.slug === "lossburg"
      ? "Fahrzeugaufbereitung mit Abholung in Loßburg"
      : `Fahrzeugaufbereitung ${area ? "in" : "für"} ${city.name}`;
  const free = cityPickupFee(city) === 0;
  const titel = `Fahrzeugaufbereitung ${city.name} ab ${money(packagePrice("basis"))} €`;
  const detail = localDetails[city.slug] ?? "Wir stimmen die Übergabe mit dir ab.";
  return {
    // Ohne Abholung im Titel: „ab 169 €, Abholung gratis“ gilt nicht, kostenlos ist sie erst ab Signature (Lars, 24.12.2026).
    title: titel,
    heading,
    detail,
    // Loßburg und Freudenstadt: Suchbegriff „Autoaufbereitung“ in der Beschreibung (Lars, 01.01.2027).
    description: city.slug === "lossburg" || city.slug === "freudenstadt"
      ? `Autoaufbereitung und Fahrzeugaufbereitung ${city.name} ab ${money(packagePrice("basis"))} €: ${city.slug === "lossburg" ? `Werkstatt ${lossburgLocation.street}, ` : "Werkstatt in Loßburg, "}Abholung ab Signature ${free ? "kostenlos" : "nach Entfernung"}. Keramikversiegelung ab ${money(packagePrice("keramik"))} €.`
      : `Fahrzeugaufbereitung ${city.name} ab ${money(packagePrice("basis"))} €. Hol- und Bringservice: ${free ? `ab Signature kostenlos. Keramikversiegelung ab ${money(packagePrice("keramik"))} €` : "Preis nach Entfernung ab Horb am Neckar, kein Festpreis"}.`,
    linkLabel: isHorb
      ? "Fahrzeugaufbereitung: Abholung in Horb"
      : `Fahrzeugaufbereitung ${area ? "in " : ""}${city.name}`,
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

type PickupCardCity = Pick<City, "slug" | "name" | "km">;

export function pickupCardDistance(city: Pick<City, "km">) {
  if (city.km === null || city.km === 0) return "";
  return pickupDistanceLabel(city);
}

export function pickupCardPrice(city: PickupCardCity) {
  return cityPickupPriceText(city);
}

export function pickupCardLabel(city: PickupCardCity) {
  return [`Fahrzeugaufbereitung ${city.name}`, pickupCardDistance(city), pickupCardPrice(city)].filter(Boolean).join(" ");
}

export type PickupStatus = "free" | "request";

/** Status und Preis haben dieselbe Quelle, auch wenn noch keine Strecke gemessen ist. */
export function pickupStatus(city: Pick<City, "slug">): PickupStatus {
  return cityPickupFee(city) === 0 ? "free" : "request";
}
