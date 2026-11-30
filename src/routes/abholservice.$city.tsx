import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { cities } from "@/data/site";
import { cityPath } from "@/lib/local-paths";

/**
 * Ortsseiten leben jetzt unter /fahrzeugaufbereitung-[ort] (SEO 30.11.2026).
 * Die alte Adresse /abholservice/[ort] antwortet mit einer 301-Weiterleitung.
 */
export const Route = createFileRoute("/abholservice/$city")({
  beforeLoad: ({ params }) => {
    const city = cities.find((c) => c.slug === params.city.toLowerCase());
    if (!city) throw notFound();
    throw redirect({ href: cityPath(city), statusCode: 301 });
  },
});
