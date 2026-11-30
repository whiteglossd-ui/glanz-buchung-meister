import { services, site, type ServicePage } from "../data/site.ts";

/**
 * Canonical top-level URLs for the service pages (Betreiberauftrag SEO 30.11.2026).
 * The old /leistungen/[slug] addresses answer with a 301 to these paths.
 */
export const serviceCanonicalPaths: Readonly<Record<string, string>> = {
  fahrzeugaufbereitung: "/fahrzeugaufbereitung-horb-am-neckar",
  keramikversiegelung: "/keramikversiegelung",
  lackkorrektur: "/lackpolitur-lackkorrektur",
  innenraumreinigung: "/innenraumreinigung",
  leasingrueckgabe: "/leasingrueckgabe-aufbereitung",
  lederpflege: "/lederpflege",
  geruchsneutralisation: "/ozon-behandlung",
  scheinwerferaufbereitung: "/scheinwerferaufbereitung",
};

export function servicePath(slug: string): string {
  return serviceCanonicalPaths[slug] ?? `/leistungen/${slug}`;
}

export function canonicalServicePath(path: string): string | undefined {
  for (const [slug, canonical] of Object.entries(serviceCanonicalPaths)) {
    if (path === canonical) return servicePath(slug);
  }
  return undefined;
}

/** Title convention for canonical service pages: "[Leistung] in Horb am Neckar & Freudenstadt | White-Gloss". */
export function serviceCanonicalTitle(service: ServicePage): string {
  if (service.slug === "fahrzeugaufbereitung") {
    return `Fahrzeugaufbereitung in Horb am Neckar & Freudenstadt | ${site.name}`;
  }
  return `${service.seoNav} in Horb am Neckar & Freudenstadt | ${site.name}`;
}

/** Individual meta description (max 155 chars, with CTA) per canonical service page. */
export const serviceCanonicalDescriptions: Readonly<Record<string, string>> = {
  fahrzeugaufbereitung:
    "Fahrzeugaufbereitung Horb am Neckar & Freudenstadt: Handwäsche, Innenraum, Lackpolitur ab 149 €. Hol- & Bringservice inklusive. Jetzt Termin anfragen!",
  keramikversiegelung:
    "Keramikversiegelung Horb am Neckar Freudenstadt ab 899 € inkl. Lackkorrektur & Abholung bis 60 km. Termin für dein Auto jetzt anfragen!",
  lackkorrektur:
    "Lackpolitur & Lackkorrektur in Horb am Neckar ab 349 €: Swirls und Kratzer entfernen, Glanz auffrischen. Hol- & Bringservice. Jetzt anfragen!",
  innenraumreinigung:
    "Innenraumreinigung Auto Horb am Neckar ab 149 €: Sitze, Teppiche, Gerüche. Textil-Tiefenreinigung ab 349 €. Termin direkt online anfragen!",
  leasingrueckgabe:
    "Leasingrückgabe Auto aufbereiten in Horb & Freudenstadt ab 349 €: Gebrauchsspuren beseitigen, Mehrkosten vermeiden. Jetzt Termin anfragen!",
  lederpflege:
    "Lederpflege Auto Horb am Neckar ab 149 €: Reinigung & Imprägnierung deiner Ledersitze. Kombinierbar mit jedem Paket. Jetzt anfragen!",
  geruchsneutralisation:
    "Ozon-Behandlung Auto Horb: Gerüche entfernen statt überdecken, ab 99 € als Zusatz zur Innenraumreinigung. Termin jetzt anfragen!",
  scheinwerferaufbereitung:
    "Scheinwerfer aufbereiten & polieren in Horb: aktueller Zulässigkeitsstatus, Rückfrage zur Klärung. Beratung jetzt kostenlos anfragen!",
};

export function serviceCanonicalDescription(service: ServicePage): string {
  return serviceCanonicalDescriptions[service.slug] ?? service.description;
}

/** 3–5 related services for the context block on each service page. */
export const serviceRelated: Readonly<Record<string, string[]>> = {
  fahrzeugaufbereitung: ["innenraumreinigung", "lackkorrektur", "keramikversiegelung", "leasingrueckgabe"],
  innenraumreinigung: ["fahrzeugaufbereitung", "geruchsneutralisation", "lederpflege", "leasingrueckgabe"],
  lackkorrektur: ["keramikversiegelung", "fahrzeugaufbereitung", "leasingrueckgabe", "innenraumreinigung"],
  keramikversiegelung: ["lackkorrektur", "lederpflege", "fahrzeugaufbereitung", "leasingrueckgabe"],
  lederpflege: ["innenraumreinigung", "fahrzeugaufbereitung", "keramikversiegelung"],
  leasingrueckgabe: ["innenraumreinigung", "lackkorrektur", "fahrzeugaufbereitung", "keramikversiegelung"],
  geruchsneutralisation: ["innenraumreinigung", "fahrzeugaufbereitung", "lederpflege"],
  scheinwerferaufbereitung: ["lackkorrektur", "fahrzeugaufbereitung", "keramikversiegelung"],
};

export function relatedServices(slug: string): ServicePage[] {
  return (serviceRelated[slug] ?? [])
    .map((related) => services.find((s) => s.slug === related))
    .filter((s): s is ServicePage => Boolean(s));
}

const areaServed = [
  { "@type": "City", name: "Horb am Neckar" },
  { "@type": "City", name: "Loßburg" },
  { "@type": "City", name: "Freudenstadt" },
  { "@type": "AdministrativeArea", name: "Landkreis Freudenstadt" },
];

/** Service + BreadcrumbList schema for a canonical service page, emitted in <head>. */
export function servicePageJsonLd(service: ServicePage, path: string, description: string) {
  const url = `${site.origin}${path}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": service.pendingApproval ? "WebPage" : "Service",
        "@id": `${url}#service`,
        name: service.seoNav,
        url,
        description,
        ...(!service.pendingApproval
          ? {
              provider: {
                "@type": "AutoRepair",
                "@id": `${site.origin}/#betrieb`,
                name: site.legalName,
              },
              areaServed,
            }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Startseite", item: site.origin },
          { "@type": "ListItem", position: 2, name: "Leistungen", item: `${site.origin}/leistungen` },
          { "@type": "ListItem", position: 3, name: service.seoNav, item: url },
        ],
      },
    ],
  };
}
