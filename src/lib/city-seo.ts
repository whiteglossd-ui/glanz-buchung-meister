import { businessProfile } from "@/lib/page-schema";
import type { City } from "@/data/site";
import { site } from "@/data/site";
import { cityAreaPickupSentence } from "./city-logistics.ts";
import { absUrl } from "@/lib/seo";

export function cityPath(city: City) {
  return `/abholservice/${city.slug}`;
}

export function whatsappForCity(cityName: string) {
  const text = `Hallo White-Gloss Detailing, ich interessiere mich für eine Fahrzeugaufbereitung in ${cityName} und wünsche eine persönliche Beratung zu meinem Anliegen und dem voraussichtlichen Aufwand.`;
  return `${site.whatsappHref}&text=${encodeURIComponent(text)}`;
}

export function serviceCityTitle(serviceName: string, city: City) {
  if (city.slug === "horb-am-neckar") {
    return `${serviceName} mit Abholung in Horb | ${site.name}`;
  }
  return `${serviceName} ${city.name} | ${site.name}`;
}

export function serviceCityHeading(serviceName: string, city: City) {
  if (city.slug === "horb-am-neckar") return `${serviceName} mit Abholung in ${city.name}`;
  if (serviceName === "Fahrzeugaufbereitung") return `${serviceName} mit Abholung aus ${city.name}`;
  return `${serviceName} für Fahrzeuge aus ${city.name}`;
}

export function cityJsonLd(city: City) {
  const url = absUrl(cityPath(city));
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${url}#service`,
        name: `Fahrzeugaufbereitung für ${city.name} mit Hol- und Bringservice`,
        serviceType: "Fahrzeugaufbereitung mit Hol- und Bringservice",
        description: cityAreaPickupSentence(city),
        image: absUrl("/media/hero-1080.webp"),
        url,
        provider: businessProfile(),
        areaServed: {
          "@type": "City",
          name: city.name,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Startseite", item: site.origin },
          {
            "@type": "ListItem",
            position: 2,
            name: "Hol- & Bringservice",
            item: absUrl("/abholservice"),
          },
          { "@type": "ListItem", position: 3, name: city.name, item: url },
        ],
      },
    ],
  };
}
