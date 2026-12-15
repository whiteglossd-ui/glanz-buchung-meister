import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";
import { sandboxHeroPreload } from "@/lib/sandbox-hero";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PhotoInquiry } from "@/components/photo-inquiry";
import { IconMessage, IconPhone } from "@/components/icons";
import { PageHero } from "@/components/page-hero";
import { WhatsAppPhotoCta } from "@/components/whatsapp-photo-cta";
import { WorkshopMap } from "@/components/workshop-map";
import { ctaGhost, ctaPrimary } from "@/components/ui";
import { site } from "@/data/site";
import { lossburgAddressLabel, lossburgHandoverNote, lossburgLocation } from "@/data/home-location";
import { workshopCopy } from "@/data/workshop-hours";
import { pageHead } from "@/lib/seo";
import { contactPageJsonLd } from "@/lib/page-schema";
import { serializeJsonLd } from "@/lib/json-ld";

export const Route = createFileRoute("/kontakt")({
  component: KontaktPage,
  head: () =>
    pageHead({
      title: `Kontakt & Anfahrt: Horb und Loßburg | ${site.name}`,
      description:
        "Kontakt & Annahme in Horb und Loßburg: Werkstatt Loßburg ab 1.1.2027, Hauptstraße 45. Hol- und Bringservice, Pakete ab 149 €, 4,9 Sterne. Termin anfragen.",
      path: "/kontakt",
      ...sandboxHeroPreload("/kontakt"),
    }),
});

function KontaktPage() {
  return (
    <main id="main-content" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(contactPageJsonLd()) }}
      />
      <PageHero
        showSlogan
        shot="atelier"
        alt={`Werkstatt von White-Gloss Detailing in ${site.city}`}
        kicker={site.name}
        title="Kontakt & Anfahrt: Horb und Loßburg"
        lead="Ruf uns an oder schreib uns. Für die Fahrzeugannahme vereinbaren wir vorab einen Termin. Auf Wunsch holen wir dein Auto ab und bringen es zurück."
        crumbs={[{ label: "Startseite", to: "/" }, { label: "Kontakt" }]}
        actions={
          <>
            <a href="#nachricht" className={ctaPrimary}>
              Nachricht schreiben
            </a>
            <Link to="/" hash="buchung" hashScrollIntoView={BOOKING_JUMP} className={ctaGhost}>
              Termin anfragen
            </Link>
          </>
        }
      />
      <section aria-label="Kontakt zur Werkstatt" className="wrap">
        <div className="grid items-start gap-9 py-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:gap-14 md:py-20">
          <dl className="min-w-0 divide-y divide-line border-y border-line">
            <div className="py-5">
              <dt className="kicker">Telefon · {site.owner}</dt>
              <dd className="mt-4">
                <a
                  href={site.phoneHref}
                  className="inline-flex min-h-11 max-w-full items-center break-all font-display text-2xl tracking-tight hover:underline sm:text-3xl"
                >
                  {site.phoneDisplay}
                </a>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href={site.whatsapp}
                    className={ctaGhost}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <IconMessage className="size-4" />
                    WhatsApp
                  </a>
                  <a href={site.phoneHref} className={ctaGhost}>
                    <IconPhone className="size-4" />
                    Anrufen
                  </a>
                </div>
              </dd>
            </div>
            <div className="py-5">
              <dt className="kicker">E-Mail</dt>
              <dd className="mt-4">
                <a
                  href={`mailto:${site.email}`}
                  className="inline-flex min-h-11 max-w-full items-center break-all font-display text-2xl tracking-tight hover:underline sm:text-3xl"
                >
                  {site.email}
                </a>
                <p className="mt-2 text-sm text-muted">
                  Bei Fragen zu einem bestehenden Termin nenne uns bitte das Fahrzeug und das Datum.
                </p>
              </dd>
            </div>
            <div className="py-5">
              <dt className="kicker">Büro und Fahrzeugannahme in Horb am Neckar</dt>
              <dd className="mt-4 font-display text-3xl tracking-tight">
                {site.street},{" "}
                <span className="mt-1 block text-lg text-muted">
                  {site.postalCode} {site.city}
                </span>
              </dd>
            </div>
            <div className="py-5">
              <dt className="kicker">Werkstatt Loßburg</dt>
              <dd className="mt-4">
                <p className="font-display text-2xl tracking-tight">{lossburgAddressLabel}</p>
                <p className="mt-2 text-sm text-muted">
                  Neueröffnung {lossburgLocation.opening}. {lossburgHandoverNote}
                </p>
                <Link to="/freudenstadt-lossburg" className={ctaGhost}>Zum Standort Loßburg</Link>
              </dd>
            </div>
            <div className="py-5">
              <dt className="kicker">Reguläre Werkstattzeiten</dt>
              <dd className="mt-3">
                <p className="font-display text-2xl tabular-nums">{workshopCopy.regular}</p>
                <details className="home-disclosure mt-4">
                  <summary>Abgabe oder Abholung außerhalb der Öffnungszeiten</summary>
                  <p className="muted small">{workshopCopy.notice}</p>
                  <p className="muted small">{workshopCopy.policy}</p>
                </details>
              </dd>
            </div>
          </dl>
          <div id="nachricht" className="min-w-0 scroll-mt-28">
            <PhotoInquiry
              contact
              title="Nachricht an die Werkstatt"
              hint="Welches Auto fährst du und was sollen wir uns ansehen? Für den Hol- und Bringservice nenne uns bitte auch den Abholort und deinen Wunschtermin."
            />
          </div>
        </div>
        <WhatsAppPhotoCta className="mt-12">
          Fotografiere die Stelle einmal aus der Nähe und einmal mit etwas Abstand. So können wir sie am Fahrzeug einordnen.
        </WhatsAppPhotoCta>
        <div className="mt-12 mb-16">
          <h2 className="mb-4 font-display text-2xl">Karte zur Werkstatt Horb</h2>
          <WorkshopMap />
        </div>
      </section>
    </main>
  );
}
