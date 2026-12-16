import { sandboxHeroPreload } from "@/lib/sandbox-hero";
import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";
import { serializeJsonLd } from "@/lib/json-ld";
import { qualityPageJsonLd } from "@/lib/page-schema";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero, PagePhoto } from "@/components/page-hero";
import { SbAccordion, SbSection, SbSteps } from "@/components/sb-section";
import { ctaPrimary } from "@/components/ui";
import { workshopFaqs } from "@/data/home-copy";
import { atelierPhotos, processSteps, site } from "@/data/site";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/qualitaet")({
  component: QualityPage,
  head: () =>
    pageHead({
      title: `Ablauf der Aufbereitung in Horb | ${site.name}`,
      description:
        "Vom ersten Blick auf den Lack bis zur Übergabe in Horb am Neckar. Erfahre, wie wir die Aufbereitung planen, Materialien prüfen und das Ergebnis kontrollieren.",
      path: "/qualitaet",
      ...sandboxHeroPreload("/qualitaet"),
    }),
});

function QualityPage() {
  return (
    <main id="main-content" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(qualityPageJsonLd()) }}
      />
      <PageHero
        alt="Lack unter Prüflicht"
        kicker="Ablauf"
        title="Wie wir arbeiten"
        lead="Zeig uns die Stelle, die dich am meisten stört. Gemeinsam schauen wir uns dein Auto an und klären vorab, welche Arbeiten sich lohnen und was sie kosten."
        crumbs={[{ label: "Startseite", to: "/" }, { label: "Arbeitsweise" }]}
        actions={
          <Link to="/" hash="buchung" hashScrollIntoView={BOOKING_JUMP} className={ctaPrimary}>
            Termin anfragen
          </Link>
        }
      />
      <SbSection>
        <SbSteps headingLevel={2} steps={processSteps.map((step) => ({ n: step.n, title: step.title, text: step.text }))} />
        <p>{atelierPhotos.invite}</p>
        <figure className="sb-fig">
          <PagePhoto shot="finish" alt="Lack unter Prüflicht" sizes="(min-width: 1000px) 55vw, 100vw" />
        </figure>
      </SbSection>
      <SbSection title="Was lässt sich verbessern?">
        <div className="sb-accs">
          <SbAccordion summary="Fleck oder abgenutztes Leder?">
            <p>
              Sag uns, ob du den Fleck schon behandelt hast und womit. An einer Sitzwange kann
              Schmutz sitzen oder die Lederfarbe abgerieben sein. Wir prüfen das Material und
              erklären dir, ob eine Reinigung reicht oder eine Reparatur sinnvoll ist.
            </p>
            <p className="sb-acc__l">
              <Link to="/leistungen/$slug" params={{ slug: "lederreparatur" }}>Mehr zur Lederreparatur</Link>
            </p>
          </SbAccordion>
          <SbAccordion summary="Wie viel bringt eine Politur bei Kratzern?">
            <p>
              Feine Waschspuren können wir oft mildern. Bei einer tiefen Schramme würde
              weiteres Polieren zu viel Klarlack abtragen. Wir erklären dir diese Grenze vorab
              und zeigen dir die Stelle bei der Übergabe im Prüflicht.
            </p>
            <p className="sb-acc__l">
              <Link to="/galerie">Lack vor und nach der Politur vergleichen</Link>
            </p>
          </SbAccordion>
        </div>
      </SbSection>
      <SbSection title="Warum White-Gloss Detailing in Horb am Neckar?">
        <p>
          Du hast einen Ansprechpartner für die vereinbarten Arbeiten und bekommst eine Rechnung.
          Auf Wunsch holen wir dein Auto ab und bringen es zurück. Wir prüfen jedes Fahrzeug einzeln unter Prüflicht.
          Ab 1. Januar 2027 ist die Werkstatt in Loßburg. Büro und Fahrzeugannahme bleiben in Horb.
        </p>
        <div className="sb-accs">
          {workshopFaqs.map(({ q, a, href, label }) => (
            <SbAccordion key={q} summary={q}>
              <p>{a}</p>
              <p className="sb-acc__l">
                <a href={href}>{label}</a>
              </p>
            </SbAccordion>
          ))}
        </div>
        <div className="sb-cta">
          <Link to="/" hash="buchung" hashScrollIntoView={BOOKING_JUMP} className={ctaPrimary}>
            Aufbereitung anfragen
          </Link>
        </div>
      </SbSection>
    </main>
  );
}
