import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";
import { createFileRoute, Link } from "@tanstack/react-router";
import { IconArrowRight } from "@/components/icons";
import { PageHero } from "@/components/page-hero";
import { ctaPrimary } from "@/components/ui";
import { cities, cityPickupPriceText, pickupTierSummary, pickupKeramikNote, site } from "@/data/site";
import { workshopCopy } from "@/data/workshop-hours";
import { pageHead } from "@/lib/seo";
import { pickupServiceJsonLd } from "@/lib/page-schema";
import { serializeJsonLd } from "@/lib/json-ld";
import { cityDistanceLine, citySeoCopy } from "@/lib/city-copy";

export const Route = createFileRoute("/abholservice/")({
  component: AbholIndex,
  head: () =>
    pageHead({
      title: `Hol- und Bringservice in Horb | ${site.name}`,
      description: `Hol- und Bringservice für ${cities.length} Orte rund um Horb am Neckar. Abholung und Rückgabe sind nach Absprache auch am Wochenende möglich. Alle Orte und Preise.`,
      path: "/abholservice",
      preloadShot: "atelier",
    }),
});

function AbholIndex() {
  return (
    <main id="main-content" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(pickupServiceJsonLd()) }}
      />
      <PageHero
        shot="atelier"
        alt={`Werkstatt von White-Gloss Detailing in ${site.city}`}
        kicker={`${cities.length} Abholorte`}
        title="Hol- und Bringservice."
        lead="Wir holen dein Auto bei dir ab und bringen es nach der Aufbereitung zurück. Sag uns bei der Anfrage, wo wir den Schlüssel übernehmen können und wann du dein Auto wieder brauchst. Die Arbeit am Fahrzeug machen wir in Horb am Neckar."
        crumbs={[{ label: "Startseite", to: "/" }, { label: "Hol- und Bringservice" }]}
        actions={
          <Link to="/" hash="buchung" hashScrollIntoView={BOOKING_JUMP} className={ctaPrimary}>
            Termin anfragen
          </Link>
        }
      />
      <section className="section mx-auto max-w-7xl px-4 sm:px-6">
        <h2 className="heading-2">Abholorte und Kosten</h2>
        <p className="mt-5 max-w-2xl leading-relaxed">{workshopCopy.pickup}</p>
        <p className="mt-4 mb-8 max-w-2xl text-muted">
          {pickupTierSummary()}. Alle Beträge {site.vatNote} {pickupKeramikNote()}. Entfernungen und
          Fahrzeiten sind Richtwerte ab Horb. Abholort und Preis bestätigen wir dir persönlich.
        </p>
        <ul className="grid gap-x-10 md:grid-cols-2">
          {cities.map((c) => (
            <li key={c.slug} className="border-t border-line">
              <Link
                to="/abholservice/$city"
                params={{ city: c.slug }}
                aria-label={`${citySeoCopy(c).linkLabel}, ${cityDistanceLine(c)}, Abholung ${cityPickupPriceText(c)}`}
                className="group flex h-full min-h-20 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-5"
              >
                <span>
                  <span className="block font-display text-2xl tracking-tight">
                    {citySeoCopy(c).linkLabel}
                  </span>
                  <span className="mt-1 block text-sm text-muted">
                    {cityDistanceLine(c)}
                  </span>
                </span>
                <span className="inline-flex items-center gap-3 text-sm text-fg">{cityPickupPriceText(c)} <IconArrowRight className="link-arrow size-4" aria-hidden="true" /></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
