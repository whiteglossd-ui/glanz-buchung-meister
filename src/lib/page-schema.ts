import { money } from "./utils.ts";
import { googleProfile, verifiedDirectoryUrls } from "../data/google-profile.ts";
import { closedDays, workshopCopy } from "../data/workshop-hours.ts";
import {
  cities,
  openingHours,
  pickupTierSummary,
  packageAnchor,
  packageServiceSlug,
  packageSlug,
  aktivePakete, packages,
  services,
  site,
} from "../data/site.ts";

/** Relative imports only: this module runs under node:test in CI. */
export const businessId = `${site.origin}/#betrieb`;
export const websiteId = `${site.origin}/#website`;
export const packageCatalogId = `${site.origin}/preise#paketkatalog`;

/** One identity for the workshop, including when it provides or arranges a service. */
export function businessProfile() {
  return {
    "@type": "AutomotiveBusiness",
    "@id": businessId,
    name: site.legalName,
    url: `${site.origin}/`,
    telephone: site.phoneDisplay.replace(/^0/, "+49 "),
    email: site.email,
    founder: { "@type": "Person", name: site.owner, jobTitle: "Inhaber" },
    address: {
      "@type": "PostalAddress",
      streetAddress: site.street,
      postalCode: site.postalCode,
      addressLocality: site.city,
      addressRegion: site.region,
      addressCountry: "DE",
    },
    priceRange: "€€",
    currenciesAccepted: "EUR",
    paymentAccepted: site.paymentAccepted,
    description: `Büro und Fahrzeugannahme in Horb am Neckar. Werkstatt ab 1. Januar 2027 in Loßburg, Fahrzeugannahme dort nach bestätigtem Termin. Fahrzeugaufbereitung ab ${Math.min(...packages.map((p) => p.price))} € inkl. MwSt.`,
    specialOpeningHoursSpecification: closedDays.map((day) => ({
      "@type": "OpeningHoursSpecification",
      validFrom: day,
      validThrough: day,
      opens: "00:00",
      closes: "00:00",
    })),
    hasMap: googleProfile.url,
    sameAs: [googleProfile.url, site.instagram, ...verifiedDirectoryUrls],
    areaServed: cities.map(({ name }) => ({ "@type": "City", name })),
    openingHoursSpecification: openingHours.map(({ dayOfWeek, opens, closes }) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [...dayOfWeek],
      opens,
      closes,
    })),
  };
}

export function faqPageJsonLd(items: ReadonlyArray<{ q: string; a: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

const catalogServices = [
  "innenraumreinigung",
  "lackkorrektur",
  "keramikversiegelung",
  "lederpflege",
  "lederreparatur",
  "geruchsneutralisation",
  "leasingrueckgabe",
];

export function startingPrice(minPrice: number) {
  return {
    priceCurrency: "EUR",
    priceSpecification: {
      "@type": "PriceSpecification",
      minPrice,
      priceCurrency: "EUR",
      valueAddedTaxIncluded: true,
    },
  };
}

export function breadcrumb(
  entries: Array<{ name: string; path?: string }>,
  idPath: string,
): {
  "@type": "BreadcrumbList";
  "@id": string;
  itemListElement: Array<{ "@type": "ListItem"; position: number; name: string; item: string }>;
} {
  const path = idPath.startsWith("/") ? idPath : `/${idPath}`;
  return {
    "@type": "BreadcrumbList",
    "@id": `${site.origin}${path}#breadcrumb`,
    itemListElement: entries.map((entry, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: entry.name,
      item: entry.path === undefined || entry.path === path ? `${site.origin}${path}` : `${site.origin}${entry.path}`,
    })),
  };
}

/**
 * Ein Paketkatalog als eigene Entität: definiert auf /preise, referenziert
 * vom Betriebsprofil auf der Startseite. Stabile @ids wie im bekannten
 * Betriebselement (`/#betrieb`) verbinden beide Seiten zu einem Graphen.
 */
export function packagesOfferCatalog() {
  return {
    "@type": "OfferCatalog",
    "@id": packageCatalogId,
    name: "Fahrzeugaufbereitung",
    itemListElement: [
      ...aktivePakete.map((p) => ({
        "@type": "Offer",
        name: `${p.searchLabel} ${p.name} ab ${money(p.price)} €`,
        itemOffered: {
          "@type": "Service",
          name: p.seoName,
          alternateName: [p.name, p.searchLabel],
          description: p.body,
          // Ceramic High End hat eine eigene Paketseite, die Leistungsseite Keramikversiegelung steht schon bei Ceramic.
          url: p.id === "highend" ? `${site.origin}/pakete/${packageSlug.highend}` : `${site.origin}/leistungen/${packageServiceSlug[p.id]}`,
          areaServed: cities.map(({ name }) => ({ "@type": "City", name })),
          provider: { "@id": businessId },
        },
        ...startingPrice(p.price),
        url: `${site.origin}/preise#${packageAnchor(p.id)}`,
      })),
      ...catalogServices
        .filter((slug) => !Object.values(packageServiceSlug).includes(slug))
        .map((slug) => {
          const svc = services.find((s) => s.slug === slug);
          return {
            "@type": "Offer",
            ...(slug === "leasingrueckgabe" && svc?.fromPrice && {
              name: `${svc.nav} mit White-Gloss Signature ab ${svc.fromPrice} €`,
              ...startingPrice(svc.fromPrice),
            }),
            itemOffered: {
              "@type": "Service",
              "@id": `${site.origin}/leistungen/${slug}#service`,
              provider: { "@id": businessId },
              name: svc?.nav ?? slug,
              url: `${site.origin}/leistungen/${slug}`,
            },
            url: `${site.origin}/leistungen/${slug}`,
          };
        }),
    ],
  };
}

export function pricePageJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [packagesOfferCatalog(), breadcrumb(
      [
        { name: "Startseite", path: "/" },
        { name: "Preise & Pakete" },
      ],
      "/preise",
    )],
  };
}

export function pickupServiceJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${site.origin}/abholservice#service`,
        name: "Hol- und Bringservice",
        serviceType: "Abholung und Rückgabe zur Fahrzeugaufbereitung",
        url: `${site.origin}/abholservice`,
        description:
          `Wir holen dein Fahrzeug ab und bringen es nach der Aufbereitung zurück. ${pickupTierSummary()}. ${workshopCopy.pickup}`,
        provider: businessProfile(),
        areaServed: cities.map((city) => ({ "@type": "City", name: city.name })),
      },
      breadcrumb(
        [
          { name: "Startseite", path: "/" },
          { name: "Hol- und Bringservice" },
        ],
        "/abholservice",
      ),
    ],
  };
}

export function contactPageJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ContactPage",
        "@id": `${site.origin}/kontakt#webpage`,
        url: `${site.origin}/kontakt`,
        name: "Kontakt & Anfahrt",
        inLanguage: "de-DE",
        isPartOf: { "@id": websiteId },
        about: { "@id": businessId },
      },
      breadcrumb(
        [
          { name: "Startseite", path: "/" },
          { name: "Kontakt" },
        ],
        "/kontakt",
      ),
    ],
  };
}

export function qualityPageJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${site.origin}/qualitaet#webpage`,
        url: `${site.origin}/qualitaet`,
        name: "Ablauf der Aufbereitung in Horb",
        inLanguage: "de-DE",
        isPartOf: { "@id": websiteId },
        about: { "@id": businessId },
      },
      breadcrumb(
        [
          { name: "Startseite", path: "/" },
          { name: "Arbeitsweise" },
        ],
        "/qualitaet",
      ),
    ],
  };
}

export function conditionCheckPageJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${site.origin}/fahrzeug-zustand#webpage`,
        url: `${site.origin}/fahrzeug-zustand`,
        name: "Fahrzeugzustand prüfen lassen",
        inLanguage: "de-DE",
        isPartOf: { "@id": websiteId },
        about: { "@id": businessId },
        mainEntity: { "@id": `${site.origin}/fahrzeug-zustand#service` },
      },
      {
        "@type": "Service",
        "@id": `${site.origin}/fahrzeug-zustand#service`,
        name: "Kostenlose Ersteinschätzung des Fahrzeugzustands",
        serviceType: "Fahrzeugbewertung und Pflegeberatung",
        url: `${site.origin}/fahrzeug-zustand`,
        description:
          "Unverbindliche Ersteinschätzung von Lack- und Innenraumzustand vor der Fahrzeugaufbereitung bei White-Gloss Detailing in Horb am Neckar.",
        provider: { "@id": businessId },
        areaServed: cities.map((city) => ({ "@type": "City", name: city.name })),
      },
      breadcrumb(
        [
          { name: "Startseite", path: "/" },
          { name: "Zustand prüfen" },
        ],
        "/fahrzeug-zustand",
      ),
    ],
  };
}

export function b2bPageJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${site.origin}/b2b#webpage`,
        url: `${site.origin}/b2b`,
        name: "B2B Fahrzeugaufbereitung für Flotten, Autohäuser und Gewerbekunden",
        inLanguage: "de-DE",
        isPartOf: { "@id": websiteId },
        about: { "@id": businessId },
        mainEntity: { "@id": `${site.origin}/b2b#service` },
      },
      {
        "@type": "Service",
        "@id": `${site.origin}/b2b#service`,
        name: "B2B-Fahrzeugaufbereitung für Flotten, Fuhrparks und Autohäuser",
        serviceType: "Gewerbliche Fahrzeugaufbereitung",
        url: `${site.origin}/b2b`,
        description:
          "Fahrzeugaufbereitung für Leasingrückläufer, Fuhrparks, Firmenfahrzeuge und Autohäuser im Raum Horb am Neckar mit individueller Kalkulation.",
        provider: { "@id": businessId },
        areaServed: cities.map((city) => ({ "@type": "City", name: city.name })),
      },
      breadcrumb(
        [
          { name: "Startseite", path: "/" },
          { name: "Geschäftskunden" },
        ],
        "/b2b",
      ),
    ],
  };
}
