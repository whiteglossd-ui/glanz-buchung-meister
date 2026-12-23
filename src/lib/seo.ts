import { priced, prices } from "../data/prices.ts";
import {
  heroAvifSrcSet,
  heroPreloadMobile,
  heroPreloadWide,
  logoJsonLdHref,
  originalLogoHref,
  brandLogoHeight,
} from "@/data/media-src";
import { site } from "@/data/site";

import { lossburgFaqs, lossburgHandoverNote, lossburgHome, lossburgLocation } from "@/data/home-location";
import { businessId, businessProfile, packageCatalogId, packagesOfferCatalog, websiteId } from "@/lib/page-schema";
import { seoRobots } from "@/lib/seo-policy";

export function absUrl(path: string) {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${site.origin}${p}`;
}

const OG_IMAGE = originalLogoHref ? "/media/brand/logo-og.png" : "/media/hero.jpg";

// Width of the figure in the public two-column page header.
export const pageHeroSizes = "(min-width: 1356px) 520px, (min-width: 821px) 39vw, 90vw";

const brandSuffix = ` | ${site.name}`;

/** Jeder Seitentitel endet einheitlich mit „| White-Gloss Detailing“. Der Keyword-Teil bleibt unverändert. */
export function brandTitle(title: string) {
  const t = title.trim();
  if (t.endsWith(brandSuffix)) return t;
  if (t.endsWith(" | White-Gloss")) return `${t} Detailing`;
  return `${t}${brandSuffix}`;
}

export function pageHead(opts: {
  title: string;
  description: string;
  path: string;
  image?: string;
  robots?: string;
  preloadImage?: string;
  preloadType?: string;
  preloadSrcSet?: string;
  preloadSizes?: string;
  preloadHero?: boolean;
  preloadShot?:
    | "keramik"
    | "lack"
    | "atelier"
    | "dellen"
    | "finish"
    | "felgen"
    | "leder"
    | "private";
}) {
  const title = brandTitle(opts.title);
  const canonical = absUrl(opts.path);
  const ogImage = absUrl(opts.image ?? OG_IMAGE);
  const shotPreload = opts.preloadShot
    ? {
        rel: "preload" as const,
        as: "image",
        href: `/media/${opts.preloadShot}-800.avif`,
        type: "image/avif",
        imageSrcSet: `/media/${opts.preloadShot}-480.avif 480w, /media/${opts.preloadShot}-800.avif 800w, /media/${opts.preloadShot}-1200.avif 1200w`,
        imageSizes: opts.preloadSizes ?? pageHeroSizes,
        fetchPriority: "high" as const,
      }
    : null;
  const preload = opts.preloadHero
    ? [
        {
          rel: "preload" as const,
          as: "image",
          href: heroPreloadMobile,
          type: "image/avif",
          media: "(max-width: 767px)",
          imageSrcSet: heroAvifSrcSet,
          imageSizes: opts.preloadSizes ?? "100vw",
          fetchPriority: "high" as const,
        },
        {
          rel: "preload" as const,
          as: "image",
          href: heroPreloadWide,
          type: "image/avif",
          media: "(min-width: 768px)",
          imageSrcSet: heroAvifSrcSet,
          imageSizes: opts.preloadSizes ?? "100vw",
          fetchPriority: "high" as const,
        },
      ]
    : shotPreload
      ? [shotPreload]
      : opts.preloadImage
        ? [
            {
              rel: "preload" as const,
              as: "image",
              href: opts.preloadImage,
              fetchPriority: "high" as const,
              ...(opts.preloadType ? { type: opts.preloadType } : {}),
              ...(opts.preloadSrcSet ? { imageSrcSet: opts.preloadSrcSet } : {}),
              ...(opts.preloadSizes ? { imageSizes: opts.preloadSizes } : {}),
            },
          ]
        : [];
  return {
    meta: [
      { title },
      { name: "description", content: opts.description },
      { name: "robots", content: seoRobots(opts.path, opts.robots) },
      { name: "geo.region", content: "DE-BW" },
      { name: "geo.placename", content: site.city },
      { name: "geo.position", content: `${site.lat};${site.lng}` },
      { name: "ICBM", content: `${site.lat}, ${site.lng}` },
      { name: "author", content: site.legalName },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "de_DE" },
      { property: "og:site_name", content: site.legalName },
      { property: "og:title", content: title },
      { property: "og:description", content: opts.description },
      { property: "og:url", content: canonical },
      { property: "og:image", content: ogImage },
      {
        property: "og:image:type",
        content:
          opts.image?.endsWith(".webp") || opts.image?.startsWith("/api/studio-media/")
            ? "image/webp"
            : !opts.image && originalLogoHref ? "image/png" : "image/jpeg",
      },
      ...(!opts.image ? [
        { property: "og:image:width", content: originalLogoHref ? "1200" : "1600" },
        { property: "og:image:height", content: originalLogoHref ? "630" : "907" },
      ] : []),
      { property: "og:image:alt", content: title },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: opts.description },
      { name: "twitter:image", content: ogImage },
    ],
    links: [
      { rel: "canonical", href: canonical },
      { rel: "alternate", hrefLang: "de-DE", href: canonical },
      { rel: "alternate", hrefLang: "x-default", href: canonical },
      ...preload,
    ],
  };
}

const horbHomeMetadata = priced(() => ({
  path: "/",
  title: `Fahrzeugaufbereitung in ${site.city} und Loßburg | ${site.legalName}`,
  description:
    `Fahrzeugaufbereitung Horb am Neckar mit Hol- und Bringservice: Pakete ab ${prices.basis} €, 4,9 von 5 Sternen (22 Google-Bewertungen). Annahme Horb & Loßburg.`,
}));

export function localBusinessJsonLd(location: "horb" | "lossburg" = "horb") {
  const regional = location === "lossburg";
  const page = regional ? lossburgHome : horbHomeMetadata;
  const pageUrl = absUrl(page.path);
  const business = businessProfile();
  const workshopUrl = absUrl(lossburgHome.path);
  const workshop = {
    "@type": "AutomotiveBusiness",
    "@id": `${workshopUrl}#betrieb`,
    name: `${site.legalName} · Loßburg`,
    url: workshopUrl,
    branchOf: { "@id": businessId },
    address: {
      "@type": "PostalAddress",
      streetAddress: lossburgLocation.street,
      postalCode: lossburgLocation.postalCode,
      addressLocality: lossburgLocation.name,
      addressRegion: lossburgLocation.region,
      addressCountry: "DE",
    },
    description: `Fahrzeugaufbereitung in ${lossburgLocation.name} ab ${lossburgLocation.opening}. Das Büro bleibt in ${site.city}. Die Fahrzeugannahme ist in Horb und Loßburg möglich. Der Hol- und Bringservice ist in Loßburg und Freudenstadt kostenlos. ${lossburgHandoverNote}`,
    telephone: business.telephone,
    areaServed: business.areaServed,
    specialOpeningHoursSpecification: business.specialOpeningHoursSpecification.filter(
      (day) => day.validFrom >= lossburgLocation.openingIso,
    ),
    email: site.email,
    // openingDate ist kein eigenes Schema.org-Feld. Für die Zeiten gilt validFrom.
    additionalProperty: {
      "@type": "PropertyValue",
      name: "openingDate",
      value: lossburgLocation.openingIso,
    },
    // Gültigkeitsbeginn der regulären Woche, keine Feiertagszusage.
    openingHoursSpecification: business.openingHoursSpecification.map((hours) => ({
      ...hours,
      validFrom: lossburgLocation.openingIso,
    })),
  };
  const workshopId = regional ? workshop["@id"] : businessId;
  // Das Google-Profil gehört dem Gesamtbetrieb. Auf der Loßburg-Seite
  // wird nur die Werkstatt vor Ort mit Adresse und Öffnungszeiten geführt.
  const publisher = regional
    ? {
        "@type": "Organization",
        "@id": businessId,
        name: business.name,
        url: business.url,
        telephone: business.telephone,
        email: business.email,
        founder: business.founder,
        sameAs: business.sameAs,
        department: { "@id": workshopId },
        hasOfferCatalog: { "@id": packageCatalogId },
      }
    : {
        ...business,
        department: workshop,
        geo: {
          "@type": "GeoCoordinates",
          latitude: site.lat,
          longitude: site.lng,
        },
        hasOfferCatalog: packagesOfferCatalog(),
      };
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: site.origin,
        name: site.legalName,
        inLanguage: "de-DE",
        publisher: { "@id": businessId },
      },
      {
        ...publisher,
        alternateName: site.shortName,
        image: absUrl("/media/hero-1080.webp"),
        logo: {
          "@type": "ImageObject",
          url: absUrl(logoJsonLdHref),
          width: 760,
          height: brandLogoHeight(760, 437),
        },
        knowsLanguage: "de-DE",
        // Ein ausgewiesener Kontaktweg macht aus Nummer und Adresse eine
        // Angabe, die Google einer Zuständigkeit zuordnen kann.
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer service",
          telephone: business.telephone,
          email: site.email,
          areaServed: "DE",
          availableLanguage: "German",
        },
      },
      ...(regional
        ? [
            workshop,
            {
              "@type": "Service",
              "@id": `${pageUrl}#service`,
              name: "Fahrzeugaufbereitung Loßburg & Kreis Freudenstadt",
              description: `Werkstatt von ${site.legalName} in Loßburg (Kreis Freudenstadt) ab ${lossburgLocation.opening}, ${lossburgLocation.street}, ${lossburgLocation.postalCode} ${lossburgLocation.name}. Fahrzeugannahme in Loßburg und Horb, kostenloser Hol- und Bringservice in Loßburg und Freudenstadt.`,
              provider: { "@id": workshopId },
              areaServed: business.areaServed,
            },
            {
              "@type": "FAQPage",
              "@id": `${pageUrl}#faq`,
              url: `${pageUrl}#lossburg-fragen`,
              isPartOf: { "@id": `${pageUrl}#webpage` },
              mainEntity: lossburgFaqs.map((item) => ({
                "@type": "Question",
                name: item.question,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: item.answer,
                },
              })),
            },
          ]
        : []),
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: page.title,
        description: page.description,
        publisher: { "@id": businessId },
        mainEntity: { "@id": workshopId },
      },
    ],
  };
}

