import { createFileRoute, notFound } from "@tanstack/react-router";
import { CityLanding } from "@/components/city-landing";
import { cities } from "@/data/site";
import { pageHead, pageHeroSizes } from "@/lib/seo";
import { withJsonLd } from "@/lib/seo-head";

import { cityPageSeoCopy, cityPageJsonLd } from "@/lib/city-page-seo";
import { parseBookingSelection } from "@/lib/booking-selection";
import { loadPublicStudioDocument } from "@/lib/studio-public.functions";
import { studioHero, studioMetadata } from "@/lib/studio-public";

const PATH = "/fahrzeugaufbereitung-sulz-am-neckar";

export const Route = createFileRoute("/fahrzeugaufbereitung-sulz-am-neckar")({
  validateSearch: (search: Record<string, unknown>): { leistung?: string } => {
    const { leistung } = parseBookingSelection(search);
    return leistung ? { leistung } : {};
  },
  loader: async () => {
    const city = cities.find((c) => c.slug === "sulz-am-neckar");
    if (!city) throw notFound();
    return { city, document: await loadPublicStudioDocument("city:sulz-am-neckar") };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const city = loaderData.city;
    const copy = cityPageSeoCopy(city);
    const hero = studioHero(loaderData.document);
    return withJsonLd(
      pageHead({
        ...studioMetadata(loaderData.document, { title: copy.title, description: copy.description }),
        path: PATH,
        ...(hero
          ? { preloadImage: hero.src, image: hero.src }
          : { preloadHero: true, preloadSizes: pageHeroSizes }),
      }),
      cityPageJsonLd(city),
    );
  },
  component: Page,
});

function Page() {
  const { city, document } = Route.useLoaderData();
  const { leistung } = Route.useSearch();
  return <CityLanding city={city} serviceSlug={leistung} editorial={document} />;
}
