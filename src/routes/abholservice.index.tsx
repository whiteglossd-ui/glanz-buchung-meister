import { PhotoBand, PhotoRow } from "@/components/page-photos";
import { KonfiguratorCta } from "@/components/konfigurator-cta";
import { OfferFacts } from "@/components/offer-facts";
import { sandboxHeroPreload } from "@/lib/sandbox-hero";
import { createFileRoute, Link } from "@tanstack/react-router";
import { GoogleRating } from "@/components/google-rating";
import { IconArrowRight } from "@/components/icons";
import { ServiceDetail } from "@/components/service-detail";
import { PageHero } from "@/components/page-hero";
import { ctaPrimary } from "@/components/ui";
import { cities, cityPickupPriceText, freePickupCount, freePickupWord, pickupTierSummary, pickupKeramikNote, site } from "@/data/site";
import { workshopCopy } from "@/data/workshop-hours";
import { pageHead } from "@/lib/seo";
import { pickupServiceJsonLd } from "@/lib/page-schema";
import { serializeJsonLd } from "@/lib/json-ld";
import { cityDistanceLine, citySeoCopy } from "@/lib/city-copy";

export const Route = createFileRoute("/abholservice/")({
  component: AbholIndex,
  head: () =>
    pageHead({
      title: `Hol- und Bringservice ab Signature in ${freePickupCount} Orten kostenlos | ${site.name}`,
      description: `Hol- und Bringservice für deine Fahrzeugaufbereitung in Horb und Loßburg. In ${freePickupWord} Orten ab Signature kostenlos, sonst Preis nach Entfernung. Alle ${cities.length} Orte.`,
      path: "/abholservice",
      ...sandboxHeroPreload("/abholservice"),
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
        alt="Schwarzer BMW vor einem Holztor"
        kicker={`${cities.length} Abholorte`}
        title="Hol- und Bringservice."
        lead="Wir holen dein Auto ab und bringen es nach der Aufbereitung zurück. Du hast einen Ansprechpartner für die vereinbarten Arbeiten und bekommst eine Rechnung."
        crumbs={[{ label: "Startseite", to: "/" }, { label: "Hol- und Bringservice" }]}
        actions={
          <KonfiguratorCta className={ctaPrimary} />
        }
      >
        <GoogleRating />
      </PageHero>
      <div className="wrap py-8"><OfferFacts /></div>
      <PhotoRow shots={["own-04", "key", "own-01"]} />
      <section className="section mx-auto max-w-7xl px-4 sm:px-6">
        <h2 className="heading-2">Abholorte und Kosten</h2>
        <p className="mt-5 max-w-2xl leading-relaxed">
          {pickupTierSummary()}.
        </p>
        <ServiceDetail title="Wie berechnet sich der Abholpreis?">
          <p className="mt-2 leading-relaxed text-muted">
            Die Kilometer und Fahrzeiten sind Richtwerte ab Horb am Neckar.
            Außerhalb der 18 kostenlosen Orte gilt der Preis nach Entfernung ab Horb am Neckar, ohne Festpreis. {pickupKeramikNote()}. Alle Preise {site.vatNote}
          </p>
          <p className="mt-3 leading-relaxed text-muted">
            Nenne uns deine Übergabeadresse und sag uns, wann du das Auto wieder brauchst.
            Den Preis bestätigen wir vorab. {workshopCopy.pickup}
          </p>
          <Link to="/ratgeber/$slug" params={{ slug: "hol-und-bringservice" }} className="mt-3 inline-flex min-h-11 items-center underline">
            So läuft der Hol- und Bringservice ab
          </Link>
        </ServiceDetail>
        <ul className="mt-6 grid gap-x-10 md:grid-cols-2">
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
        <p className="mt-8 max-w-2xl text-muted">
          Dein Ort fehlt in der Liste?{" "}
          <Link to="/kontakt" hash="nachricht" className="underline">Frag mit deiner Adresse nach</Link>.
          Wir prüfen, ob eine Abholung möglich ist. Für die{" "}
          <Link to="/freudenstadt-lossburg" hash="eroeffnung" className="underline">Fahrzeugannahme in Loßburg</Link>{" "}
          kannst du schon jetzt einen Termin ab der Eröffnung anfragen.
        </p>
      </section>
      <PhotoBand shot="taillight" />
    </main>
  );
}
