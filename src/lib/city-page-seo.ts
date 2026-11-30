import { site, cityPickupPriceText, type City } from "../data/site.ts";
import { cityPath } from "./local-paths.ts";

/**
 * Head copy for the canonical city pages /fahrzeugaufbereitung-[ort]
 * (Betreiberauftrag SEO 30.11.2026). One local intent per URL: the keyword
 * "Fahrzeugaufbereitung [Ort]" sits in title and H1; the concrete pickup
 * condition and distance come from the booking data.
 */
export function cityPageSeoCopy(city: City): { title: string; description: string; heading: string } {
  const pickup = cityPickupPriceText(city);
  const regional = city.slug === "freudenstadt" || city.slug === "lossburg";
  if (regional) {
    return {
      title: `Fahrzeugaufbereitung ${city.name} – Neueröffnung 2027 | ${site.shortName}`,
      description: `Fahrzeugaufbereitung ${city.name}: Neueröffnung Mitte Januar 2027 in Loßburg, bis dahin Aufbereitung in Horb (Abholung ${pickup}). Jetzt vormerken!`,
      heading: `Fahrzeugaufbereitung in ${city.name}`,
    };
  }
  if (city.slug === "horb-am-neckar") {
    return {
      title: `Fahrzeugaufbereitung Horb am Neckar | ${site.shortName}`,
      description: `Fahrzeugaufbereitung Horb am Neckar, ${site.street}: alle Pakete ab 149 €, Abholung kostenlos. Termin online anfragen – Mo–Fr 09–17 Uhr!`,
      heading: `Fahrzeugaufbereitung in ${city.name}`,
    };
  }
  const distance = city.km === null ? "nach Adresse" : `ca. ${city.km} km`;
  return {
    title: `Fahrzeugaufbereitung ${city.name} mit Abholung | ${site.shortName}`,
    description: `Fahrzeugaufbereitung ${city.name} (${distance} von Horb): Hol- & Bringservice ${pickup}, Aufbereitung in der Werkstatt Horb. Jetzt Termin anfragen!`,
    heading: `Fahrzeugaufbereitung für ${city.name}`,
  };
}

/** Service + BreadcrumbList fuer die kanonische Ortsseite /fahrzeugaufbereitung-[ort]. */
export function cityPageJsonLd(city: City) {
  const url = `${site.origin}${cityPath(city)}`;
  const businessId = `${site.origin}/#betrieb`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${url}#service`,
        name: `Fahrzeugaufbereitung für ${city.name} mit Hol- und Bringservice`,
        serviceType: "Fahrzeugaufbereitung mit Hol- und Bringservice",
        image: `${site.origin}/media/hero-1080.webp`,
        url,
        provider: {
          "@type": ["AutoRepair", "AutomotiveBusiness"],
          "@id": businessId,
          name: site.legalName,
          url: site.origin,
          telephone: "+4915233540284",
          address: {
            "@type": "PostalAddress",
            streetAddress: site.street,
            postalCode: site.postalCode,
            addressLocality: site.city,
            addressRegion: site.region,
            addressCountry: "DE",
          },
        },
        areaServed: { "@type": "City", name: city.name },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Startseite", item: site.origin },
          { "@type": "ListItem", position: 2, name: "Hol- & Bringservice", item: `${site.origin}/abholservice` },
          { "@type": "ListItem", position: 3, name: city.name, item: url },
        ],
      },
    ],
  };
}
