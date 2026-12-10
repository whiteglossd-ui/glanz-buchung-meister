import {
  heroAvifSrcSet,
  heroPreloadMobile,
  heroPreloadWide,
  logoJsonLdHref,
} from "@/data/media-src";
import {
  cities,
  openingHours,
  site,
} from "@/data/site";
import { googleProfile } from "@/data/google-profile";
import { lossburgFaqs, lossburgHome, lossburgLocation, lossburgServiceCities } from "@/data/home-location";
import { packagesOfferCatalog } from "@/lib/page-schema";
import { seoRobots } from "@/lib/seo-policy";

export function absUrl(path: string) {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${site.origin}${p}`;
}

const OG_IMAGE = "/media/hero.jpg";

// Width of the figure in the public two-column page header.
export const pageHeroSizes = "(min-width: 1356px) 520px, (min-width: 821px) 39vw, 90vw";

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
      { title: opts.title },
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
      { property: "og:title", content: opts.title },
      { property: "og:description", content: opts.description },
      { property: "og:url", content: canonical },
      { property: "og:image", content: ogImage },
      {
        property: "og:image:type",
        content:
          opts.image?.endsWith(".webp") || opts.image?.startsWith("/api/studio-media/")
            ? "image/webp"
            : "image/jpeg",
      },
      ...(!opts.image ? [
        { property: "og:image:width", content: "1600" },
        { property: "og:image:height", content: "907" },
      ] : []),
      { property: "og:image:alt", content: opts.title },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: opts.title },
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

const horbHomeMetadata = {
  path: "/",
  title: `Fahrzeugaufbereitung in ${site.city} | ${site.legalName}`,
  description: `Fahrzeugaufbereitung in Horb am Neckar: Innenraumreinigung, Lackkorrektur und Keramikversiegelung. Hol- und Bringservice für ${cities.length} Abholorte.`,
};

export function localBusinessJsonLd(location: "horb" | "lossburg" = "horb") {
  const regional = location === "lossburg";
  const page = regional ? lossburgHome : horbHomeMetadata;
  const pageUrl = absUrl(page.path);
  const businessId = `${site.origin}/#betrieb`;
  const websiteId = `${site.origin}/#website`;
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
        "@type": "AutomotiveBusiness",
        "@id": businessId,
        name: site.legalName,
        alternateName: site.shortName,
        image: absUrl("/media/hero-1080.webp"),
        logo: {
          "@type": "ImageObject",
          url: absUrl(logoJsonLdHref),
          width: 760,
          height: 437,
        },
        url: site.origin,
        telephone: site.phoneHref.replace("tel:", ""),
        email: site.email,
        priceRange: "€€€",
        currenciesAccepted: "EUR",
        paymentAccepted: "Cash, Bank Transfer",
        description:
          "Fahrzeugaufbereitung in Horb am Neckar: Innenraumreinigung, Lackkorrektur, Keramikversiegelung und Hol- und Bringservice.",
        address: {
          "@type": "PostalAddress",
          streetAddress: site.street,
          postalCode: site.postalCode,
          addressLocality: site.city,
          addressRegion: site.region,
          addressCountry: "DE",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: site.lat,
          longitude: site.lng,
        },
        hasMap: googleProfile.url,
        // Der Betrieb wird vom Inhaber persönlich geführt; die Angabe deckt
        // sich zeichengenau mit dem Impressum.
        founder: { "@type": "Person", name: site.owner },
        knowsLanguage: "de-DE",
        // Ein ausgewiesener Kontaktweg macht aus Nummer und Adresse eine
        // Angabe, die Google einer Zuständigkeit zuordnen kann.
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer service",
          telephone: site.phoneHref.replace("tel:", ""),
          email: site.email,
          areaServed: "DE",
          availableLanguage: "German",
        },
        areaServed: cities.map((c) => ({
          "@type": "City",
          name: c.name,
        })),
        sameAs: [site.instagram, googleProfile.url],
        openingHoursSpecification: [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: [...openingHours.dayOfWeek],
            opens: openingHours.opens,
            closes: openingHours.closes,
          },
        ],
        hasOfferCatalog: packagesOfferCatalog(),
      },
      ...(regional
        ? [
            {
              "@type": "Service",
              "@id": `${pageUrl}#service`,
              name: "Fahrzeugaufbereitung Loßburg & Kreis Freudenstadt",
              description: `Zweite Werkstatt von ${site.legalName} in Loßburg (Kreis Freudenstadt), Neueröffnung am ${lossburgLocation.opening}. Vorab-Terminanfrage und Hol- und Bringservice nach Horb am Neckar.`,
              provider: { "@id": businessId },
              areaServed: lossburgServiceCities.map((name) => ({
                "@type": "City",
                name,
              })),
            },
            {
              "@type": "FAQPage",
              "@id": `${pageUrl}#faq`,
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
        ...(regional ? { mainEntity: { "@id": `${pageUrl}#service` } } : {}),
      },
    ],
  };
}

