import { lossburgLocation } from "../data/home-location.ts";
import { cities, services, packages, packageSlug } from "../data/site.ts";
import { articleNavigation } from "./article-navigation.ts";
import { citySeoCopy } from "./city-copy.ts";
import { isConsolidatedService } from "./seo-policy.ts";

export type SearchIntent = {
  cluster: string;
  intent: "local" | "commercial" | "informational" | "navigational";
  purpose: string;
};

/** Optional reviewed overrides for articles published via the existing CMS. */
export const cmsSeoIntents: Record<string, SearchIntent> = {};

export function resolveSeoIntent(
  path: string,
  publishedPage?: { title: string; description: string },
): SearchIntent | undefined {
  if (seoIntents[path]) return seoIntents[path];
  if (!/^\/ratgeber\/[^/]+$/.test(path)) return undefined;
  if (cmsSeoIntents[path]) return cmsSeoIntents[path];
  // The editor's published title provides a provisional informational intent.
  // This is not a demand/ranking assertion; editorial semantic review remains required.
  const subject = publishedPage?.title.replace(/\s*\|\s*White(?:-|\s)?Gloss(?: Detailing)?\s*$/i, "").trim();
  if (!subject || !publishedPage?.description.trim()) return undefined;
  return {
    cluster: subject.toLowerCase(),
    intent: "informational",
    purpose: publishedPage.description,
  };
}

/** One primary intent per indexable URL. This is editorial mapping, not a ranking claim. */
export const seoIntents: Record<string, SearchIntent> = {
  ...Object.fromEntries(packages.map(p => [`/pakete/${packageSlug[p.id]}`, {
    cluster: `white-gloss ${packageSlug[p.id]} paket`,
    intent: "commercial" as const,
    purpose: `${p.name} mit Zusatzleistungen auswählen und anfragen`,
  }])),
  "/": {
    cluster: "fahrzeugaufbereitung horb",
    intent: "local",
    purpose: "Betrieb in Horb finden und Termin anfragen",
  },
  "/leistungen/scheinwerferaufbereitung": {
    cluster: "matte scheinwerfer prüfen horb",
    intent: "local",
    purpose: "Hinweis zur Zulässigkeit lesen und eine Prüfung durch den Meisterpartner anfragen",
  },
  "/freudenstadt-lossburg": {
    cluster: "werkstatt lossburg freudenstadt",
    intent: "local",
    purpose: `Standort Loßburg (Neueröffnung ${lossburgLocation.opening}) kennenlernen, Termin vorab anfragen oder Abholung im Raum Freudenstadt klären`,
  },
  "/leistungen": {
    cluster: "autopflege leistungen übersicht",
    intent: "commercial",
    purpose: "Einzelleistungen vergleichen und auswählen",
  },
  "/preise": {
    cluster: "autoaufbereitung preise pakete",
    intent: "commercial",
    purpose: "Paketumfang, Einstiegspreise und Kalkulation vergleichen",
  },
  "/konfigurator": {
    cluster: "preisrechner fahrzeugaufbereitung",
    intent: "commercial",
    purpose: "Preis nach Fahrzeug, Zustand und Wünschen berechnen und direkt anfragen",
  },
  "/abholservice": {
    cluster: "autoaufbereitung hol und bringservice",
    intent: "commercial",
    purpose: "Kostenlose Abholorte finden und den Preis für andere Adressen vor der Zusage klären",
  },
  "/express": {
    cluster: "express autoreinigung horb",
    intent: "commercial",
    purpose: "Schnelle Reinigung bei normalem Zustand spontan per WhatsApp anfragen",
  },
  "/luxusfahrzeuge": {
    cluster: "luxusfahrzeug aufbereitung",
    intent: "commercial",
    purpose: "Pflege hochwertiger Fahrzeuge abklären",
  },
  "/qualitaet": {
    cluster: "white gloss arbeitsweise",
    intent: "navigational",
    purpose: "Arbeitsabläufe und Qualitätskontrolle prüfen",
  },
  "/faq": {
    cluster: "white gloss häufige fragen",
    intent: "navigational",
    purpose: "Übergreifende Fragen vor der Buchung beantworten",
  },
  "/kontakt": {
    cluster: "white gloss kontakt anfahrt",
    intent: "navigational",
    purpose: "Betrieb kontaktieren und Werkstatt erreichen",
  },
  "/galerie": {
    cluster: "white gloss aufbereitung ergebnisse",
    intent: "navigational",
    purpose: "Echte Arbeitsbeispiele ansehen",
  },
  "/folierung": {
    cluster: "autofolierung farbwechsel horb",
    intent: "commercial",
    purpose: "Autofolierung, Farbwechsel oder Teilfolierung anfragen",
  },
  "/lackierarbeiten": {
    cluster: "lackierarbeiten kratzer steinschlag horb",
    intent: "commercial",
    purpose: "Lackschaden, Kratzer oder Bauteillackierung anfragen",
  },
  "/dellen-druecken": {
    cluster: "dellen drücken hagelschaden ohne lackieren",
    intent: "commercial",
    purpose: "Parkdelle oder Hagelschaden ohne Lackieren entfernen lassen, erste Einschätzung per Foto",
  },
  "/smart-repair": {
    cluster: "smart repair felgen leder kleinschaden",
    intent: "commercial",
    purpose: "Kleine Schäden an Lack, Felgen oder Innenraum gezielt reparieren lassen",
  },
  "/folierung-smart-repair": {
    cluster: "partnerleistungen karosserie lack übersicht",
    intent: "commercial",
    purpose: "Folierung, Dellen drücken, Lackierarbeiten oder Smart Repair anfragen",
  },
  "/fahrzeug-zustand": {
    cluster: "autoaufbereitung zustand einschätzung",
    intent: "commercial",
    purpose: "Individuelle Foto-Ersteinschätzung anfragen",
  },
  "/b2b": {
    cluster: "fahrzeugaufbereitung gewerbekunden horb",
    intent: "commercial",
    purpose: "Aufbereitung für Gewerbekunden abstimmen",
  },
  "/ratgeber": {
    cluster: "autopflege ratgeber",
    intent: "informational",
    purpose: "Antworten nach Pflegethema auswählen",
  },
  "/ratgeber/fahrzeugaufbereitung-kosten": {
    cluster: "fahrzeugaufbereitung kostenfaktoren",
    intent: "informational",
    purpose: "Verstehen, wie Zustand, Fahrzeuggröße und Arbeitsaufwand den Preis beeinflussen",
  },
  "/ratgeber/hundehaare-aus-dem-auto-entfernen": {
    cluster: "hundehaare auto entfernen",
    intent: "informational",
    purpose: "Hundehaare passend zu Polster und Teppich aus dem Auto entfernen",
  },
  "/ratgeber/auto-vor-dem-verkauf-aufbereiten": {
    cluster: "autoaufbereitung vor privatverkauf",
    intent: "informational",
    purpose: "Sinnvolle Pflegearbeiten vor Verkauf, Fotos und Besichtigung auswählen",
  },
  "/ratgeber/auto-im-winter-waschen": {
    cluster: "autowäsche im winter streusalz",
    intent: "informational",
    purpose: "Streusalz bei winterlichen Temperaturen möglichst schonend vom Fahrzeug entfernen",
  },
  "/ratgeber/auto-folieren-lassen": {
    cluster: "auto folieren lassen ablauf",
    intent: "informational",
    purpose: "Ablauf, Folienarten und Lackprüfung vor einer Autofolierung verstehen",
  },
  "/ratgeber/folieren-oder-lackieren": {
    cluster: "auto folieren oder lackieren",
    intent: "informational",
    purpose: "Zwischen Folierung, Lackierarbeiten und Dellen drücken entscheiden",
  },
  "/ratgeber/autofolie-pflegen": {
    cluster: "autofolie pflegen waschanlage",
    intent: "informational",
    purpose: "Foliertes Auto richtig waschen und matte Folie pflegen",
  },
  "/ratgeber/hagelschaden-was-tun": {
    cluster: "hagelschaden auto was tun",
    intent: "informational",
    purpose: "Nach einem Hagelschaden Fotos machen, Versicherung informieren, Dellen prüfen lassen",
  },
  ...Object.fromEntries(
    services
      .filter((s) => !s.pendingApproval && !isConsolidatedService(s.slug))
      .map((s) => [
        `/leistungen/${s.slug}`,
        {
          cluster:
            s.slug === "fahrzeugaufbereitung"
              ? "autoaufbereitung leistungsumfang"
              : `${s.seoNav.toLowerCase()} horb`,
          intent: "commercial" as const,
          purpose: `${s.nav}: Umfang, Grenzen und passende Anfrage`,
        },
      ]),
  ),
  ...Object.fromEntries(
    cities.map((c) => [
      `/abholservice/${c.slug}`,
      {
        cluster: citySeoCopy(c).cluster,
        intent: "local" as const,
        purpose: `Aufbereitung für Fahrzeuge aus ${c.name} mit Abholbedingungen und Übergabeort`,
      },
    ]),
  ),
  ...Object.fromEntries(
    Object.entries(articleNavigation).map(([slug, guide]) => [
      `/ratgeber/${slug}`,
      {
        cluster: guide.question.toLowerCase(),
        intent: "informational" as const,
        purpose: guide.question,
      },
    ]),
  ),
};
