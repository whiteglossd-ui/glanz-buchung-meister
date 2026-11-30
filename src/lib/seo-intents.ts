import { cities, services } from "../data/site.ts";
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
  "/": {
    cluster: "fahrzeugaufbereitung horb",
    intent: "local",
    purpose: "Betrieb in Horb finden und Termin anfragen",
  },
  "/freudenstadt-lossburg": {
    cluster: "werkstatt lossburg freudenstadt",
    intent: "local",
    purpose: "Standort Loßburg (Neueröffnung Mitte Januar 2027) kennenlernen, Termin vorab sichern und Abholung im Raum Freudenstadt anfragen",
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
  "/abholservice": {
    cluster: "autoaufbereitung hol und bringservice",
    intent: "commercial",
    purpose: "Abholgebiete und Entfernungsstaffeln vergleichen",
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
        purpose: `Fahrzeugaufbereitung für ${c.name}: Leistungen, Preise, Abholung und Übergabe; Werkstatt ausschließlich Horb`,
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
  // Kanonische Leistungsseiten (Top-Level-URLs, SEO 30.11.2026).
  "/fahrzeugaufbereitung-horb-am-neckar": {
    cluster: "fahrzeugaufbereitung horb am neckar",
    intent: "local",
    purpose: "Werkstatt in Horb finden und Termin anfragen",
  },
  "/keramikversiegelung": {
    cluster: "keramikversiegelung horb freudenstadt",
    intent: "commercial",
    purpose: "Keramikpaket ab 899 € inkl. Abholung vergleichen und anfragen",
  },
  "/lackpolitur-lackkorrektur": {
    cluster: "lackpolitur lackkorrektur horb",
    intent: "commercial",
    purpose: "Politur-Umfang und Preis in Horb anfragen",
  },
  "/innenraumreinigung": {
    cluster: "innenraumreinigung auto horb",
    intent: "commercial",
    purpose: "Innenraumpaket ab 149 € in Horb anfragen",
  },
  "/polsterreinigung": {
    cluster: "polsterreinigung auto horb",
    intent: "commercial",
    purpose: "Textile Tiefenreinigung mit Preis anfragen",
  },
  "/leasingrueckgabe-aufbereitung": {
    cluster: "leasingrueckgabe auto aufbereiten horb freudenstadt",
    intent: "commercial",
    purpose: "Aufbereitung vor der Leasingrückgabe anfragen",
  },
  "/lederpflege": {
    cluster: "lederpflege auto horb",
    intent: "commercial",
    purpose: "Lederpflege ab 149 € in Horb anfragen",
  },
  "/ozon-behandlung": {
    cluster: "ozon behandlung auto geruch entfernen",
    intent: "commercial",
    purpose: "Geruchsbehandlung ab 99 € als Zusatz anfragen",
  },
  "/scheinwerferaufbereitung": {
    cluster: "scheinwerfer aufbereiten polieren horb",
    intent: "informational",
    purpose: "Zulässigkeitsstatus der Scheinwerferaufbereitung erfahren",
  },
  "/standort-horb-am-neckar": {
    cluster: "werkstatt standort horb am neckar anfahrt",
    intent: "local",
    purpose: "Adresse, Öffnungszeiten und Anfahrt in Horb nachschlagen",
  },
  ...Object.fromEntries(
    cities
      .filter((city) => city.slug !== "horb-am-neckar")
      .map((city) => [
        `/fahrzeugaufbereitung-${city.slug}`,
        city.slug === "freudenstadt" || city.slug === "lossburg"
          ? {
              cluster: `fahrzeugaufbereitung ${city.name.toLowerCase()} neueröffnung`,
              intent: "local" as const,
              purpose: `Neueröffnung Loßburg (Mitte Januar 2027) und Aufbereitung in ${city.name} mit Abholung`,
            }
          : {
              cluster: `fahrzeugaufbereitung ${city.name.toLowerCase()} abholung`,
              intent: "local" as const,
              purpose: `Abholkonditionen und Termin für ${city.name} anfragen`,
            },
      ]),
  ),
};
