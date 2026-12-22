import { sectionFontPreloads } from "@/lib/public-font-preloads";
import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/components/home-page";
import { lossburgHome } from "@/data/home-location";
import { scrollFilmPreloads } from "@/data/scroll-film";
import { bookingQuery, parseBookingSelection } from "@/lib/booking-selection";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/freudenstadt-lossburg")({
  validateSearch: bookingQuery,
  head: ({ match }) => {
    const head = pageHead({ ...lossburgHome, robots: match.search.paket ? "noindex,follow" : undefined });
    return {
      ...head,
      // Do not inherit Horb coordinates for the separate Loßburg address.
      meta: [
        ...head.meta.filter(
          (tag) =>
            !["geo.placename", "geo.position", "ICBM"].includes(
              "name" in tag ? (tag.name ?? "") : "",
            ),
        ),
        { name: "geo.placename", content: "Loßburg, Freudenstadt, Nordschwarzwald" },
      ],
      links: [...head.links, ...scrollFilmPreloads, ...sectionFontPreloads],
    };
  },
  component: RegionalHome,
});

function RegionalHome() {
  const { paket, ort } = parseBookingSelection(Route.useSearch());
  return <HomePage location="lossburg" initialPackage={paket} initialCity={ort} />;
}
