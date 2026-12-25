import { onPriceChange } from "./prices.ts";
import { googleRating } from "./google-profile.ts";
import { lossburgAddressLabel, lossburgLocation } from "./home-location.ts";
import {
  cityPickupFee,
  extras,
  extraIncluded,
  leasingFromPrice,
  leasingLimit,
  aktivePakete,
  packages,
  packageSlug,
  site,
  type City,
  type PackageId,
} from "./site.ts";
import { money } from "../lib/utils.ts";

export const ratingText = `${googleRating.ratingValue.toLocaleString("de-DE")} von ${googleRating.bestRating} · ${googleRating.reviewCount} Google-Bewertungen`;
export const locationText = `Büro und Fahrzeugannahme bleiben in Horb am Neckar, ${site.street}, ${site.postalCode} ${site.city}. Werkstatt ab ${lossburgLocation.opening} in der ${lossburgAddressLabel}. Fahrzeugannahme in Horb und Loßburg nach Termin.`;
export const polishText =
  "Die mehrstufige Politur und Lackkorrektur vor der Keramikversiegelung ist inklusive.";
const leasingTextNow = () => `Leasingaufbereitung mit White-Gloss Signature ab ${leasingFromPrice} €: Tiefenreinigung, Politur und Wachs. Vor der privaten Rückgabe prüfen wir dein Auto und besprechen, welche Arbeiten helfen können, unnötige Nachzahlungen zu vermeiden. ${leasingLimit}`;
export let leasingText = leasingTextNow();
const offerSummaryNow = () => aktivePakete
  .map((p) => `${p.name.replace("White-Gloss ", "")} ab ${money(p.price)} €`)
  .join(", ");
export let offerSummary = offerSummaryNow();
const selectableExtrasNow = () => extras.filter((e) => e.requestable !== false);
export let selectableExtras = selectableExtrasNow();
onPriceChange(() => {
  leasingText = leasingTextNow();
  offerSummary = offerSummaryNow();
  selectableExtras = selectableExtrasNow();
});
export function selectedExtras(id: PackageId, raw: string) {
  const keys = new Set(raw.split(","));
  return selectableExtras
    .filter((e) => keys.has(e.id) && !extraIncluded(id, e.id))
    .map((e) => e.id);
}
/** Einstiegspreis eines Pakets (Kompakt). */
export const packagePrice = (id: PackageId) => packages.find((p) => p.id === id)!.price;
export function packagePath(id: PackageId) {
  return `/pakete/${packageSlug[id]}`;
}
/** Kennungen aus Anzeigen. `oppref` braucht die freiwillige OpenAI-Messung im Konfigurator. */
export const KAMPAGNE = /^(utm_\w+|gclid|gbraid|wbraid|oppref)$/i;
export function campaignQuery(search: string) {
  const params = new URLSearchParams(search);
  for (const key of [...params.keys()])
    if (!KAMPAGNE.test(key)) params.delete(key);
  return params;
}
export function pickupLine(city: City) {
  return cityPickupFee(city) === 0
    ? `In ${city.name} holen wir dein Auto ab dem Paket Signature kostenlos ab und bringen es kostenlos zurück.`
    : `Für den Hol- und Bringservice in ${city.name} gilt der Preis nach Entfernung ab Horb am Neckar. Es gibt keinen Festpreis.`;
}
export function localQuestions(city: City) {
  return [
    { q: `Was kostet der Hol- und Bringservice in ${city.name}?`, a: pickupLine(city) },
    {
      q: `Welche Pakete gibt es für ${city.name} und wie lange dauern sie?`,
      a: `${offerSummary}. Die Preise gelten für die Klasse Kompakt ${site.vatNote} Wie lange wir brauchen, hängt vom Zustand deines Autos ab.`,
    },
    {
      q: `Was ist bei Ceramic für Kunden aus ${city.name} dabei?`,
      a: `Ceramic ab ${money(packagePrice("keramik"))} €. ${polishText} Die Standzeit liegt bei bis zu 1 Jahr. Ceramic High End ab ${money(packagePrice("highend"))} € hält 3 bis 4 Jahre und versiegelt auch Felgen und Scheiben.`,
    },
    { q: `Wie helft ihr vor einer Leasingrückgabe in ${city.name}?`, a: leasingText },
    { q: `Wo kann ich mein Auto aus ${city.name} selbst abgeben?`, a: locationText },
  ];
}
