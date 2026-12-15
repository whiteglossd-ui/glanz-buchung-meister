import { WorkshopFacts } from "@/components/workshop-facts";
import { sandboxHeroPreload } from "@/lib/sandbox-hero";
import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";
import { serializeJsonLd } from "@/lib/json-ld";
import { qualityPageJsonLd } from "@/lib/page-schema";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Shot } from "@/components/media";
import { PageHero } from "@/components/page-hero";
import { ctaPrimary } from "@/components/ui";
import { customerPhotos } from "@/data/customer-photos";
import { atelierPhotos, processSteps, site } from "@/data/site";
import { pageHead } from "@/lib/seo";

// Keep the first photo; replace the later photos independently by gallery ID.
const STEP_PHOTOS: Record<string, { id: string; position: string }> = {
  "02": { id: "customer-14", position: "50% 55%" },
  "03": { id: "customer-01", position: "50% 68%" },
  "04": { id: "customer-07", position: "50% 62%" },
};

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
        shot="finish"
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
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 lg:py-20">
        <ol className="grid gap-x-12 gap-y-12 md:grid-cols-2">
          {processSteps.map((s) => {
            const image = STEP_PHOTOS[s.n];
            const photo = customerPhotos.find((item) => item.id === image?.id);
            return (
              <li key={s.n} className="border-t border-line pt-8">
                <p aria-hidden="true" className="font-display text-3xl tracking-tight text-subtle">{s.n}</p>
                <h2 className="mt-4 font-display text-3xl tracking-tight">{s.title}</h2>
                <p className="mt-3 leading-relaxed text-muted">{s.text}</p>
                {photo ? (
                  <div className="mt-8 aspect-[16/9] w-full overflow-hidden outline outline-1 -outline-offset-1 outline-white/10">
                    <img
                      src={photo.src}
                      srcSet={photo.srcSet}
                      sizes="(min-width: 1152px) 520px, (min-width: 768px) 44vw, 92vw"
                      width={photo.width}
                      height={photo.height}
                      alt={photo.alt}
                      style={{ objectPosition: image.position }}
                      className="size-full object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                ) : (
                  <Shot
                    name="atelier"
                    alt={`Schritt ${s.title} bei der Fahrzeugaufbereitung`}
                    className="mt-8 aspect-[16/9] w-full"
                    sizes="(min-width: 1152px) 520px, (min-width: 768px) 44vw, 92vw"
                  />
                )}
              </li>
            );
          })}
        </ol>
        <p className="mt-5 text-sm leading-relaxed text-muted">
          {atelierPhotos.invite}
        </p>
        <h2 className="mt-16 font-display text-4xl tracking-tight">Was lässt sich verbessern?</h2>
        <div className="mt-6 max-w-[68ch]">
          <details className="faq">
            <summary>Fleck oder abgenutztes Leder?</summary>
            <p>
              Sag uns, ob du den Fleck schon behandelt hast und womit. An einer Sitzwange kann
              Schmutz sitzen oder die Lederfarbe abgerieben sein. Wir prüfen das Material und
              erklären dir, ob eine Reinigung reicht oder eine Reparatur sinnvoll ist.
            </p>
            <Link to="/leistungen/$slug" params={{ slug: "lederreparatur" }} className="inline-flex min-h-11 items-center underline underline-offset-4">
              Mehr zur Lederreparatur
            </Link>
          </details>
          <details className="faq">
            <summary>Wie viel bringt eine Politur bei Kratzern?</summary>
            <p>
              Feine Waschspuren können wir oft mildern. Bei einer tiefen Schramme würde
              weiteres Polieren zu viel Klarlack abtragen. Wir erklären dir diese Grenze vorab
              und zeigen dir die Stelle bei der Übergabe im Prüflicht.
            </p>
            <Link to="/galerie" className="inline-flex min-h-11 items-center underline underline-offset-4">
              Lack vor und nach der Politur vergleichen
            </Link>
          </details>
        </div>
        <div className="mt-14"><WorkshopFacts /></div>
        <Link
          to="/"
          hash="buchung" hashScrollIntoView={BOOKING_JUMP}
          className={`${ctaPrimary} mt-10`}
        >
          Aufbereitung anfragen
        </Link>
      </div>
    </main>
  );
}
