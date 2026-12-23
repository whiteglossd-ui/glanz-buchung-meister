import { prices } from "../data/prices.ts";
import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";
import { sandboxHeroPreload } from "@/lib/sandbox-hero";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PhotoInquiry } from "@/components/photo-inquiry";
import { IconMessage, IconPhone } from "@/components/icons";
import { PageHero, PagePhoto } from "@/components/page-hero";
import { SbAccordion, SbSection } from "@/components/sb-section";
import { whatsappPhotoUrl } from "@/components/whatsapp-photo-cta";
import { WorkshopMap } from "@/components/workshop-map";
import { ctaGhost, ctaPrimary } from "@/components/ui";
import { site } from "@/data/site";
import { lossburgAddressLabel, lossburgHandoverNote, lossburgLocation } from "@/data/home-location";
import { holidayNotice, workshopCopy } from "@/data/workshop-hours";
import { pageHead } from "@/lib/seo";
import { GoogleRating } from "@/components/google-rating";
import { contactPageJsonLd } from "@/lib/page-schema";
import { serializeJsonLd } from "@/lib/json-ld";

export const Route = createFileRoute("/kontakt")({
  component: KontaktPage,
  head: () =>
    pageHead({
      title: `Kontakt & Anfahrt: Horb und Loßburg | ${site.name}`,
      description:
        `Kontakt & Annahme in Horb und Loßburg: Werkstatt Loßburg ab 1.1.2027, Hauptstraße 45. Hol- und Bringservice, Pakete ab ${prices.basis} €, 4,9 Sterne. Termin anfragen.`,
      path: "/kontakt",
      ...sandboxHeroPreload("/kontakt"),
    }),
});

function KontaktPage() {
  const holiday = holidayNotice();
  return (
    <main id="main-content" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(contactPageJsonLd()) }}
      />
      <PageHero
        shot="atelier"
        alt="Schwarzer BMW in Seitenansicht vor einem Holztor"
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
      >
        <GoogleRating />
      </PageHero>
      <SbSection>
        <div className="sb-accs" aria-label="Kontakt zur Werkstatt" role="group">
          <SbAccordion summary={`Telefon · ${site.owner}`}>
            <p>
              <a href={site.phoneHref} className="sb-big">{site.phoneDisplay}</a>
            </p>
            <div className="sb-cta">
              <a href={site.whatsapp} className={ctaGhost} target="_blank" rel="noopener noreferrer">
                <IconMessage className="size-4" />
                WhatsApp
              </a>
              <a href={site.phoneHref} className={ctaGhost}>
                <IconPhone className="size-4" />
                Anrufen
              </a>
            </div>
          </SbAccordion>
          <SbAccordion summary="E-Mail">
            <p>
              <a href={`mailto:${site.email}`} className="sb-big">{site.email}</a>
            </p>
            <p>Bei Fragen zu einem bestehenden Termin nenne uns bitte das Fahrzeug und das Datum.</p>
          </SbAccordion>
          <SbAccordion summary="Büro und Fahrzeugannahme in Horb am Neckar" open>
            <p className="sb-big">{`${site.street}, ${site.postalCode} ${site.city}`}</p>
          </SbAccordion>
          <SbAccordion summary={`Werkstatt Loßburg ab ${lossburgLocation.opening}`} open>
            <p className="sb-big">{lossburgAddressLabel}</p>
            <p>
              Neueröffnung {lossburgLocation.opening}. {lossburgHandoverNote}
            </p>
            <div className="sb-cta">
              <Link to="/freudenstadt-lossburg" className={ctaGhost}>Zum Standort Loßburg</Link>
            </div>
          </SbAccordion>
          <SbAccordion summary="Reguläre Werkstattzeiten">
            <p className="sb-big tabular-nums">{workshopCopy.regular}</p>
            <p>{workshopCopy.notice}</p>
            {holiday && (
              <p>
                <b>Feiertage:</b> {holiday}
              </p>
            )}
            <p>{workshopCopy.policy}</p>
          </SbAccordion>
        </div>
        <figure className="sb-fig">
          <PagePhoto shot="atelier" alt="Schwarzer BMW in Seitenansicht vor einem Holztor" sizes="(min-width: 1000px) 55vw, 100vw" />
        </figure>
      </SbSection>
      <SbSection id="nachricht" className="scroll-mt-28" title="Nachricht an die Werkstatt">
        <PhotoInquiry
          contact
          showTitle={false}
          title="Nachricht an die Werkstatt"
          hint="Welches Auto fährst du und was sollen wir uns ansehen? Für den Hol- und Bringservice nenne uns bitte auch den Abholort und deinen Wunschtermin."
        />
      </SbSection>
      <SbSection title="Erste Einschätzung per Foto">
        <p>
          Fotografiere die Stelle einmal aus der Nähe und einmal mit etwas Abstand. So können wir sie am Fahrzeug einordnen.
        </p>
        <div className="sb-cta">
          <a href={whatsappPhotoUrl} target="_blank" rel="noopener noreferrer" className={ctaPrimary}>
            <IconMessage className="size-4" aria-hidden="true" />
            Beratung per WhatsApp
          </a>
          <a href={site.phoneHref} className={ctaGhost}>
            Anrufen {site.phoneDisplay}
          </a>
        </div>
      </SbSection>
      <SbSection title="Karte zur Fahrzeugannahme in Horb">
        <WorkshopMap />
      </SbSection>
      <SbSection title="Karte zur Werkstatt in Loßburg">
        <WorkshopMap location="lossburg" />
      </SbSection>
    </main>
  );
}
