import { prices } from "../data/prices.ts";
import { OfferFacts } from "@/components/offer-facts";
import { heroText } from "@/components/hero-text";
import { sandboxHeroPreload } from "@/lib/sandbox-hero";
import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";
import { createFileRoute, Link } from "@tanstack/react-router";
import { IconArrowRight } from "@/components/icons";
import { MediaTile, PageHero } from "@/components/page-hero";
import { GoogleRating } from "@/components/google-rating";
import { WhatsAppPhotoCta } from "@/components/whatsapp-photo-cta";
import { ctaPrimary } from "@/components/ui";
import { atmosphereSubjects } from "@/data/partner-photos";
import { partnerPages, supplemental } from "@/data/service-directory";
import { cities, packages, pickupTierSummary, services, site } from "@/data/site";
import { lossburgAddressLabel, lossburgLocation } from "@/data/home-location";
import { listPublishedCms } from "@/lib/cms.functions";
import { citySeoCopy } from "@/lib/city-copy";
import { pageHead } from "@/lib/seo";
import { serializeJsonLd } from "@/lib/json-ld";
import { money } from "@/lib/utils";
import { isConsolidatedService } from "@/lib/seo-policy";

const directoryPhotos: Partial<Record<string, { src: string; alt: string }>> = {
  lackdickenmessung: {
    src: "/media/dark/gen/inspection-800.webp",
    alt: atmosphereSubjects.inspection,
  },
  keramikversiegelung: {
    src: "/media/dark/gen/drops-wide-800.webp",
    alt: atmosphereSubjects["drops-wide"],
  },
  lederpflege: {
    src: "/media/dark/gen/leather-wide-800.webp",
    alt: atmosphereSubjects["leather-wide"],
  },
};

export const Route = createFileRoute("/leistungen/")({
  loader: async () => {
    try {
      return { extra: await listPublishedCms({ data: { kind: "service" } }) };
    } catch {
      return { extra: [] as Awaited<ReturnType<typeof listPublishedCms>> };
    }
  },
  component: LeistungenIndex,
  head: () =>
    pageHead({
      title: `Autopflege in Horb und Loßburg – Leistungen | ${site.name}`,
      description:
        `Fahrzeugaufbereitung in Horb und Loßburg ab ${prices.basis} €. Vergleiche Innenreinigung, Lackpolitur, Keramik und Leasingaufbereitung mit Hol- und Bringservice.`,
      path: "/leistungen",
      ...sandboxHeroPreload("/leistungen"),
    }),
});

function LeistungenIndex() {
  const { extra } = Route.useLoaderData();
  const atelier = services.filter((s) => s.group === "atelier");
  const ceramic = packages.find((p) => p.id === "keramik");
  const finish = services.filter((s) => s.group === "finish" && !isConsolidatedService(s.slug));

  return (
    <main id="main-content" className="long-title-page" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Startseite", item: site.origin },
              {
                "@type": "ListItem",
                position: 2,
                name: "Leistungen",
                item: `${site.origin}/leistungen`,
              },
            ],
          }),
        }}
      />
      <PageHero
        alt=""
        kicker="White-Gloss Detailing"
        title="Fahrzeugaufbereitung in Horb und Loßburg – Leistungen"
        lead="Du gibst uns den Schlüssel. Wir kümmern uns um die vereinbarten Arbeiten und bringen dein Fahrzeug auf Wunsch zurück. Du hast einen Ansprechpartner und bekommst eine Rechnung."
        crumbs={[
          { label: "Startseite", to: "/" },
          { label: "Leistungen" },
        ]}
        actions={
          <Link to="/" hash="buchung" hashScrollIntoView={BOOKING_JUMP} className={ctaPrimary}>
            Termin anfragen
            <IconArrowRight className="size-4" />
          </Link>
        }
      >
        <GoogleRating />
        <nav className="mt-5 flex flex-wrap gap-x-6 text-muted" aria-label="Leistungsbereiche">
          {[
            ["pflege", "Pflege und Lackschutz"],
            ["ergaenzungen", "Reparatur und Rückgabe"],
            ["zusatzleistungen", "Zusatzleistungen"],
            ["partner", "Partnerbetriebe"],
            ["beratung", "Luxusfahrzeuge und Firmenwagen"],
            ["abholung", "Hol- und Bringservice"],
          ].map(([id, label]) => (
            <a key={id} href={`#${id}`} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-fg">
              {label}
            </a>
          ))}
        </nav>
      </PageHero>
      <div className="wrap py-8"><OfferFacts /></div>

      <section id="pflege" className="border-t border-line">
        <div className="section mx-auto max-w-7xl px-4 sm:px-6 pt-16 pb-4">
          <h2 className="heading-2 mt-4">Innenraum, Lack und Schutz</h2>
          <p className="mt-4 max-w-2xl text-muted leading-relaxed">
            Die Einstiegspreise gelten für die Kompaktklasse. Vergleiche die{" "}
            <Link to="/preise" className="underline underline-offset-4 hover:text-fg">
              Pakete und Fahrzeugklassen
            </Link>{" "}
            oder wähle eine Leistung aus.
          </p>
        </div>
        <div className="wrap mt-8 mb-14 grid gap-x-10 gap-y-12 md:grid-cols-2">
          {atelier.map((s) => (
            <article
              key={s.slug}
              className="group relative min-w-0 border-b border-line pb-4"
            >
              <MediaTile {...(directoryPhotos[s.slug] ?? { src: s.image, alt: s.imageAlt })}>
                <h3 className="heading-3 max-w-md">
                  <Link
                    to="/leistungen/$slug"
                    params={{ slug: s.slug }}
                    className="after:absolute after:inset-0 hover:underline"
                  >
                    {heroText(s.nav)}
                  </Link>
                </h3>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
                  {s.teaser}
                  {s.slug === "keramikversiegelung" && ceramic && ` ${ceramic.name} dauert ${ceramic.duration}.`}
                </p>
                {s.fromPrice ? (
                  <p className="mt-4 font-display text-2xl tracking-tight tabular-nums">
                    ab {money(s.fromPrice)}&nbsp;€{" "}<span className="mt-1 block font-sans text-xs text-muted">{site.vatNote}</span>
                  </p>
                ) : null}
                <span className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm text-fg" aria-hidden="true">
                  Zur Leistung
                  <IconArrowRight className="link-arrow size-4" />
                </span>
              </MediaTile>
            </article>
          ))}
          {extra.map((row) => (
            <article
              key={row.id}
              className="min-w-0 border-b border-line px-1 py-8"
            >
              <h3 className="heading-3">{row.title}</h3>
              <p className="mt-3 max-w-md whitespace-pre-wrap text-sm leading-relaxed text-muted">
                {row.body}
              </p>
              <Link to="/kontakt" hash="nachricht" className="mt-3 inline-flex min-h-11 items-center underline underline-offset-4">
                {row.title} anfragen
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section id="ergaenzungen" className="section mx-auto max-w-7xl px-4 sm:px-6">
        <h2 className="heading-2">{heroText("Reparaturen, Gerüche und Leasingrückgabe")}</h2>
        <ol className="mt-12 divide-y divide-line border-y border-line">
          {finish.map((s, i) => (
            <li key={s.slug}>
              <div className="group relative gd-pack py-8">
                <span className="ga-num font-display text-sm text-subtle tabular-nums">
                  {String(i + 1).padStart(2, "0")}.
                </span>
                <div className="ga-pack-copy min-w-0">
                  <h3 className="heading-3">
                    <Link
                      to="/leistungen/$slug"
                      params={{ slug: s.slug }}
                      className="after:absolute after:inset-0 hover:underline"
                    >
                      {heroText(s.nav)}
                    </Link>
                  </h3>
                  <p className="mt-2 max-w-lg leading-relaxed text-muted">
                    {s.teaser}
                  </p>
                </div>
                <span className="ga-price">
                  {s.fromPrice ? (
                    <span className="flex items-baseline gap-2 sm:justify-end">
                      <span className="text-xs uppercase tracking-[0.2em] text-subtle">ab </span>
                      <span className="font-display text-3xl leading-none tracking-wide tabular-nums">
                        {money(s.fromPrice)}
                      </span>
                      <span className="text-sm text-muted"> €</span>
                    </span>
                  ) : (
                    <span className="text-sm text-subtle">nach Prüfung</span>
                  )}
                  {s.fromPrice ? <span className="mt-1 block text-xs text-subtle">{site.vatNote}</span> : null}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="zusatzleistungen" className="section mx-auto max-w-7xl px-4 sm:px-6">
        <h2 className="heading-2">{heroText("Zusatzleistungen zur Fahrzeugpflege")}</h2>
        <p className="mt-4 max-w-2xl text-muted">
          Wähle eine Zusatzleistung aus, um den Preis und die Bedingungen anzusehen.
        </p>
        <ul className="mt-8 grid gap-x-10 md:grid-cols-2">
          {supplemental.map((extra) => (
            <li key={extra.id} className="min-w-0 border-t border-line">
              <Link to="/preise" hash={`zusatz-${extra.id}`} className="block py-6 hover:underline">
                <h3 className="heading-3">{heroText(extra.name)}</h3>
                <p className="mt-2 text-muted">{heroText(extra.hint)}</p>
                <span className="mt-3 inline-flex items-center gap-2">
                  Zum Preis <IconArrowRight aria-hidden="true" className="size-4" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="partner" className="section mx-auto max-w-7xl px-4 sm:px-6">
        <h2 className="heading-2">{heroText("Arbeiten mit Partnerbetrieben")}</h2>
        <p className="mt-4 max-w-2xl text-muted">
          Wir klären den Aufwand mit dem passenden Fachbetrieb. Den Preis erfährst du vor
          deiner Zusage.{" "}
          <Link to="/folierung-smart-repair" className="underline underline-offset-4 hover:text-fg">
            So läuft die Zusammenarbeit ab
          </Link>
        </p>
        <ul className="mt-8 grid gap-x-10 md:grid-cols-2">
          {partnerPages.map(({ to, label, teaser }) => (
            <li key={to} className="min-w-0 border-t border-line">
              <Link to={to} className="block py-6 hover:underline">
                <h3 className="heading-3">{heroText(label)} <IconArrowRight aria-hidden="true" className="inline size-5" /></h3>
                <p className="mt-2 text-muted">{teaser}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="beratung" className="section mx-auto max-w-7xl px-4 sm:px-6">
        <h2 className="heading-2">Persönliche Beratung</h2>
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <Link to="/luxusfahrzeuge" className="border-t border-line pt-5 hover:underline">
            <h3 className="heading-3">{heroText("Luxus- und Sammlerfahrzeuge")}</h3>
            <p className="mt-2 text-muted">
              Für Fahrzeuge ab etwa 80.000&nbsp;€ vereinbaren wir eine persönliche Besichtigung.
            </p>
          </Link>
          <Link to="/b2b" className="border-t border-line pt-5 hover:underline">
            <h3 className="heading-3">Firmenwagen, Flotten und Autohäuser</h3>
            <p className="mt-2 text-muted">
              {heroText("Wir planen die Kfz-Pflege passend zu deinen Einsatzzeiten und Rückgabeterminen.")}
            </p>
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-4 pb-8">
        <WhatsAppPhotoCta />
      </section>

      <section id="abholung" className="section mx-auto max-w-7xl px-4 sm:px-6">
        <p className="kicker">{cities.length} Abholorte, davon 9 mit kostenlosem Hol- und Bringservice</p>
        <h2 className="heading-2 mt-4">{heroText("Hol- und Bringservice nach Ort")}</h2>
        <p className="mt-4 max-w-2xl text-muted">
          {pickupTierSummary()}.{" "}
          <Link to="/abholservice" className="underline underline-offset-4 hover:text-fg">
            Alle Abholorte und Preise
          </Link>
          .
        </p>
        <p className="mt-4 max-w-2xl text-muted">
          Büro und Fahrzeugannahme bleiben in Horb ({site.street}, {site.postalCode} {site.city}).
          Ab dem {lossburgLocation.opening} findest du unsere Werkstatt in der {lossburgAddressLabel}.
          Nach bestätigtem Termin nehmen wir dein Auto dort in der {lossburgLocation.handover} an.
        </p>
        <ul className="mt-8 flex flex-wrap gap-2">
          {cities.map((c) => (
            <li key={c.slug}>
              <Link
                to="/abholservice/$city"
                params={{ city: c.slug }}
                className="inline-flex min-h-11 max-w-full items-center border border-line px-4 text-sm text-muted hover:text-fg"
              >
                {citySeoCopy(c).linkLabel}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
