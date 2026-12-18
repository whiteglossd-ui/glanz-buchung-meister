import { sectionFontPreloads } from "@/lib/public-font-preloads";
import { prices } from "../data/prices.ts";
import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/components/home-page";
import { site } from "@/data/site";
import { pageHead } from "@/lib/seo";
import { bookingQuery, parseBookingSelection } from "@/lib/booking-selection";
import { scrollFilmPreloads } from "@/data/scroll-film";
import { loadPublicStudioDocument } from "@/lib/studio-public.functions";
import { studioHero, studioMetadata } from "@/lib/studio-public";

export const Route = createFileRoute("/")({
  validateSearch: bookingQuery,
  component: Home,
  loader: async () => {
    const [document, about] = await Promise.all([
      loadPublicStudioDocument("home"),
      loadPublicStudioDocument("about"),
    ]);
    return { document, aboutPublished: Boolean(about) };
  },
  head: ({ loaderData, match }) => {
    const hero = studioHero(loaderData?.document);
    const head = pageHead({
      ...studioMetadata(loaderData?.document, {
        title: `Fahrzeugaufbereitung in ${site.city} und Loßburg | ${site.legalName}`,
        description:
          `Fahrzeugaufbereitung Horb am Neckar mit Hol- und Bringservice: Pakete ab ${prices.basis} €, 4,9 von 5 Sternen (22 Google-Bewertungen). Annahme Horb & Loßburg.`,
      }),
      path: "/",
      robots: match.search.paket ? "noindex,follow" : undefined,
      ...(hero ? { image: hero.src } : {}),
    });
    return { ...head, links: [...head.links, ...scrollFilmPreloads, ...sectionFontPreloads] };
  },
});

function Home() {
  const { paket, ort } = parseBookingSelection(Route.useSearch());
  const { document, aboutPublished } = Route.useLoaderData();
  return (
    <HomePage
      document={document}
      aboutPublished={aboutPublished}
      initialPackage={paket}
      initialCity={ort}
    />
  );
}
