import { mitPanelFragen, panelInhalte } from "./panel-inhalte.ts";
import { priced } from "./prices.ts";
import { pickupShortSummary } from "./site.ts";
import { workshopCopy } from "./workshop-hours.ts";

export const homeCopy = priced(() => ({
  // Sichtbare H1 der Startseite: Keyword und Ort. Der Spruch (title) folgt als Unterzeile.
  heading: panelInhalte().seiten["/"]?.title ?? "Fahrzeugaufbereitung in Horb am Neckar und Loßburg",
  title: "Gib uns den Schlüssel – wir kümmern uns um den Rest.",
  lead: panelInhalte().seiten["/"]?.lead ?? "Fahrzeugaufbereitung in Horb am Neckar – mit Hol- und Bringservice. Wir pflegen Lack, Leder und Innenraum, du bekommst dein Auto fertig zurück.",
  body: "Ich bin Lars. Von der Abholung bis zur Rückgabe hast du einen Ansprechpartner. Ich prüfe Lack, Leder und Felgen und bespreche Pflege, Preis und Termin persönlich mit dir.",
}));

const previousDefaults = {
  title: [
    "Gib mir den\nSchlüssel.",
    "Gib uns den Schlüssel –\nwir kümmern uns um den Rest.",
    "Ihr Auto.\nNicht nur sauber.\nWieder besonders.",
    "Dein Auto.\nNicht nur sauber.\nWieder besonders.",
  ],
  lead: [
    "Fahrzeugaufbereitung in Horb am Neckar – mit Hol- und Bringservice. Ein Ansprechpartner, ein abgestimmter Ablauf und eine Rechnung.",
    "Fahrzeugaufbereitung in Horb am Neckar – mit Hol- und Bringservice. Wir schauen uns dein Auto persönlich an und stimmen Pflege, Preis und Termin mit dir ab.",
    "Ob Daily Driver, Liebhaberwagen oder Leasingrückgabe: Wir prüfen dein Fahrzeug persönlich und stimmen Detailing, Lackpflege, Preis und Termin direkt mit dir ab.",
    "Alltagsauto, Liebhaberwagen oder Leasingrückgabe? Ich hole dein Auto ab, bereite es auf und bringe es dir zurück.",
    "Fahrzeugaufbereitung, Lackkorrektur und Keramikschutz in Horb – persönlich geprüft, stressfrei abgeholt und digital übergeben.",
  ],
  body: [
    "Für den täglichen Weg zur Arbeit, Ihren Liebhaberwagen oder die Leasingrückgabe: Wir prüfen Ihr Fahrzeug persönlich und stimmen Pflege, Preis und Termin mit Ihnen ab.",
    "Für den täglichen Weg zur Arbeit, deinen Liebhaberwagen oder die Leasingrückgabe: Wir prüfen dein Fahrzeug persönlich und stimmen Pflege, Preis und Termin mit dir ab.",
  ],
};

// Previously published, unedited starter copy follows the new design. Each
// independently authored Studio field continues to take precedence.
export function homeText(field: keyof typeof previousDefaults, saved = homeCopy[field]) {
  if (field === "lead" && panelInhalte().seiten["/"]) return homeCopy.lead;
  const normalized = saved.trim().replace(/\r\n/g, "\n");
  return previousDefaults[field].includes(normalized) ? homeCopy[field] : saved;
}

// Der sichtbare Wortlaut ist zugleich die Quelle für das FAQPage-Markup.
export const workshopFaqs = priced(() => mitPanelFragen([
  {
    q: "Welche Arbeiten übernehmen wir selbst?",
    a: "Wir reinigen den Innenraum, je nach Material auch mit Dampf, und pflegen das Leder. Vor einer Politur messen wir die Lackdicke. Je nach Zustand und Paket kommen eine mehrstufige Lackkorrektur und eine Keramikversiegelung infrage.",
    href: "/preise",
    label: "Pakete und Preise vergleichen",
  },
  {
    q: "Wann kommt ein Partnerbetrieb dazu?",
    a: "Dellenentfernung, Folierung, Lackierarbeiten und Smart Repair stimmen wir mit spezialisierten Partnerbetrieben ab. Bei matten Scheinwerfern organisieren wir die Prüfung und bei Bedarf den Austausch über einen Meisterbetrieb. An Fahrzeugen im Straßenverkehr schleifen, polieren oder versiegeln wir keine Scheinwerferabdeckungen.",
    href: "/leistungen",
    label: "Alle Leistungen ansehen",
  },
  {
    q: "Wo und wann können wir dein Fahrzeug abholen?",
    a: `${pickupShortSummary()} Den Preis für deine Adresse klären wir vor der Zusage. Termine und Abholungen sind nur nach vorheriger Absprache innerhalb der Öffnungszeiten ${workshopCopy.lang} möglich.`,
    href: "/abholservice",
    label: "Abholorte und Kosten prüfen",
  },
]));
