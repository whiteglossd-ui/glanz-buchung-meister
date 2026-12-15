import { workshopCopy } from "@/data/workshop-hours";
import { sandboxHeroPreload } from "@/lib/sandbox-hero";
import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";
import { serializeJsonLd } from "@/lib/json-ld";
import { conditionCheckPageJsonLd } from "@/lib/page-schema";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PhotoInquiry } from "@/components/photo-inquiry";
import { PageHero } from "@/components/page-hero";
import { ctaGhost, ctaPrimary } from "@/components/ui";
import { parseBookingSelection } from "@/lib/booking-selection";
import { cities, services, site } from "@/data/site";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/fahrzeug-zustand")({
  validateSearch: parseBookingSelection,
  component: ZustandPage,
  head: () =>
    pageHead({
      title: `Fahrzeugzustand prüfen lassen | ${site.name}`,
      description:
        "Fahrzeugzustand beschreiben und ehrlich erfahren, welche Aufbereitung sinnvoll ist. Kostenlos und unverbindlich. Horb am Neckar.",
      path: "/fahrzeug-zustand",
      ...sandboxHeroPreload("/fahrzeug-zustand"),
    }),
});

function ZustandPage() {
  const { leistung, ort } = Route.useSearch();
  const service = services.find((s) => s.slug === leistung);
  const city = cities.find((c) => c.slug === ort);
  const context = [service?.nav, city ? `Abholung aus ${city.name}` : undefined]
    .filter(Boolean)
    .join(" · ");
  return (
    <main id="main-content" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(conditionCheckPageJsonLd()) }}
      />
      <PageHero
        shot="atelier"
        alt="Werkstatt von White-Gloss Detailing in Horb am Neckar"
        kicker="Ersteinschätzung"
        title="Fahrzeugzustand prüfen lassen"
        lead="Du möchtest den Fahrzeugzustand prüfen lassen? Beschreib uns, was dir aufgefallen ist. Bei einem Kratzer hilft ein Foto vom ganzen Bauteil und eins von der Stelle aus der Nähe. Die Bilder kannst du nach der Anfrage im geschützten Kundenbereich ergänzen. Die erste Einschätzung ist kostenlos und unverbindlich."
        crumbs={[{ label: "Startseite", to: "/" }, { label: "Zustand prüfen" }]}
        actions={
          <>
            <a href="#buchung" className={ctaPrimary}>
              Zustand beschreiben
            </a>
            <Link to="/" hash="buchung" hashScrollIntoView={BOOKING_JUMP} className={ctaGhost}>
              Termin anfragen
            </Link>
          </>
        }
      />
      <div className="wrap">
        <div className="grid items-start gap-9 py-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:gap-14 md:py-20">
          <aside className="border-t border-line pt-5" aria-labelledby="foto-heading">
            <h2 id="foto-heading" className="font-display text-3xl">
              Fotos für die Begutachtung
            </h2>
            <p className="mt-4 text-muted">
              Fotografiere die Stelle einmal so, dass wir sehen, an welcher Tür, am Sitz oder an welcher Felge sie liegt. Geh dann für ein zweites Bild näher heran. Bei dunklem Lack hilft oft ein Schritt zur Seite, damit die Spiegelung den Kratzer nicht verdeckt. Für deine Fotos im Kundenbereich sind diese Ansichten hilfreich:
            </p>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-muted">
              <li>Das ganze Fahrzeug von schräg vorn und schräg hinten</li>
              <li>Nahaufnahmen von Kratzern, matten Stellen oder Flecken</li>
              <li>Innenraum: Sitze, Fußräume, Armaturenbrett</li>
              <li>Am besten bei Tageslicht</li>
            </ul>
            <p className="mt-4 text-muted">
              Schreib uns auch, was du erreichen möchtest. Ein Fleck auf dem Beifahrersitz vor dem Verkauf ist eine andere Aufgabe als eine gründliche Reinigung des ganzen Innenraums. Hast du die Stelle schon behandelt, sag uns womit. Wenn sich anhand der Bilder nicht erkennen lässt, wie tief ein Kratzer ist, schauen wir ihn uns am Fahrzeug an.
            </p>
          </aside>
          <div id="buchung" className="min-w-0 scroll-mt-28">
            <p className="mb-6 max-w-2xl text-sm leading-relaxed text-muted">{workshopCopy.booking}</p>
            <PhotoInquiry
              title={context ? `${context} anfragen` : "Ersteinschätzung anfragen"}
              hint="Beschreib kurz den Zustand deines Fahrzeugs. Fotos ergänzt du später im Kundenbereich."
            />
          </div>
        </div>
      </div>
    </main>
  );
}
