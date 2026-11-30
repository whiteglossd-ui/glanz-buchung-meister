import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero } from "@/components/page-hero";
import { ctaGhost, ctaPrimary } from "@/components/ui";
import { openingHours, packages, site } from "@/data/site";
import { localBusinessJsonLd, pageHead } from "@/lib/seo";
import { withJsonLd } from "@/lib/seo-head";
import { money } from "@/lib/utils";
import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";

const PATH = "/standort-horb-am-neckar";

export const Route = createFileRoute("/standort-horb-am-neckar")({
  head: () =>
    withJsonLd(
      pageHead({
        title: `Standort Horb am Neckar – Anfahrt & Öffnungszeiten | ${site.shortName}`,
        description: `White-Gloss Detailing, ${site.street}, ${site.postalCode} ${site.city}: Anfahrt, Öffnungszeiten ${site.hoursLabel}, Telefon ${site.phoneDisplay}. Termin anfragen!`,
        path: PATH,
      }),
      {
        "@context": "https://schema.org",
        "@graph": [
          localBusinessJsonLd()["@graph"][1],
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Startseite", item: site.origin },
              { "@type": "ListItem", position: 2, name: "Standort Horb am Neckar", item: `${site.origin}${PATH}` },
            ],
          },
        ],
      },
    ),
  component: StandortPage,
});

function StandortPage() {
  return (
    <main id="main-content" tabIndex={-1}>
      <PageHero
        shot="atelier"
        alt={`Werkstatt von White-Gloss Detailing in ${site.city}`}
        kicker="Standort"
        title={`Unsere Werkstatt in ${site.city}`}
        lead={`White-Gloss Detailing · ${site.street}, ${site.postalCode} ${site.city} · ${site.hoursLabel}`}
        crumbs={[
          { label: "Startseite", to: "/" },
          { label: "Standort Horb am Neckar" },
        ]}
        actions={
          <>
            <Link to="/" hash="buchung" hashScrollIntoView={BOOKING_JUMP} className={ctaPrimary}>
              Termin anfragen
            </Link>
            <a href={site.phoneHref} className={ctaGhost}>
              Anrufen: {site.phoneDisplay}
            </a>
          </>
        }
      />
      <section className="section mx-auto max-w-7xl px-4 sm:px-6" aria-labelledby="standort-nap">
        <h2 id="standort-nap" className="heading-2">Adresse, Kontakt & Öffnungszeiten</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border border-line p-5">
            <h3 className="text-xs uppercase tracking-[0.16em] text-subtle">Adresse</h3>
            <p className="mt-2 text-sm text-fg">
              {site.legalName}
              <br />
              {site.street}
              <br />
              {site.postalCode} {site.city}
              <br />
              Deutschland
            </p>
          </div>
          <div className="border border-line p-5">
            <h3 className="text-xs uppercase tracking-[0.16em] text-subtle">Telefon</h3>
            <p className="mt-2 text-sm">
              <a href={site.phoneHref} className="inline-flex min-h-11 items-center text-fg underline-offset-4 hover:underline">
                {site.phoneDisplay}
              </a>
              <br />
              <a href={`mailto:${site.email}`} className="inline-flex min-h-11 items-center text-fg underline-offset-4 hover:underline">
                {site.email}
              </a>
            </p>
          </div>
          <div className="border border-line p-5">
            <h3 className="text-xs uppercase tracking-[0.16em] text-subtle">Öffnungszeiten</h3>
            <p className="mt-2 text-sm text-fg">
              {openingHours.daysLabel}
              <br />
              {openingHours.opens}–{openingHours.closes} Uhr
            </p>
          </div>
          <div className="border border-line p-5">
            <h3 className="text-xs uppercase tracking-[0.16em] text-subtle">Inhaber</h3>
            <p className="mt-2 text-sm text-fg">{site.owner}</p>
          </div>
        </div>
        <div className="mt-10">
          <h3 className="text-xs uppercase tracking-[0.16em] text-subtle">Anfahrt</h3>
          <div className="mt-4 overflow-hidden rounded border border-line">
            <iframe
              src={site.mapsGoogleEmbed}
              title={`Anfahrt: ${site.legalName}, ${site.street}, ${site.postalCode} ${site.city}`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
              className="block aspect-[16/9] w-full border-0"
            />
          </div>
          <p className="mt-3 text-sm text-muted">
            <a href={site.mapsGoogle} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">
              Route in Google Maps öffnen
            </a>
          </p>
        </div>
        <div className="mt-10">
          <h3 className="text-xs uppercase tracking-[0.16em] text-subtle">Pakete am Standort</h3>
          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            {packages.map((p) => (
              <li key={p.id} className="border border-line p-5">
                <p className="font-display text-xl">{p.name}</p>
                <p className="mt-1 text-sm text-muted">{p.kicker}</p>
                <p className="mt-3 font-display text-2xl tabular-nums">
                  ab {money(p.price)}&nbsp;€{" "}
                  <span className="block text-xs font-sans text-subtle">{site.vatNote} · {p.duration}</span>
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">
            Details auf der{" "}
            <Link to="/preise" className="underline underline-offset-4">Preisseite</Link>. Abholung im
            Stadtgebiet Horb kostenlos – alle Abholorte auf der{" "}
            <Link to="/abholservice" className="underline underline-offset-4">Abholservice-Übersicht</Link>.
          </p>
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link to="/" hash="buchung" hashScrollIntoView={BOOKING_JUMP} className={ctaPrimary}>
            Termin anfragen
          </Link>
          <Link to="/leistungen" className={ctaGhost}>
            Alle Leistungen
          </Link>
          <Link to="/kontakt" className={ctaGhost}>
            Kontakt
          </Link>
        </div>
      </section>
    </main>
  );
}
