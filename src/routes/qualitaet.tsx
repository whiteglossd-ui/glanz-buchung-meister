import { WorkshopFacts } from "@/components/workshop-facts";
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
        "Ablauf der Fahrzeugaufbereitung in Horb: anschauen, vorbereiten, arbeiten, abgeben. So viel wie nötig, so schonend wie möglich.",
      path: "/qualitaet",
      preloadShot: "finish",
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
        title="Wie wir arbeiten: Ablauf der Aufbereitung"
        lead="Zeig mir bei der Übergabe die Stelle, die dich am meisten stört. Bei einem Kratzer schaue ich mir den Lack im Prüflicht an. Bei einem Fleck im Sitz kommt es auf das Material an. Wir besprechen, was sich machen lässt, bevor ich mit der Arbeit anfange."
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
                  <div className="group mt-8 aspect-[16/9] w-full overflow-hidden outline outline-1 -outline-offset-1 outline-white/10">
                    <img
                      src={photo.src}
                      srcSet={photo.srcSet}
                      sizes="(min-width: 1152px) 520px, (min-width: 768px) 44vw, 92vw"
                      width={photo.width}
                      height={photo.height}
                      alt={photo.alt}
                      style={{ objectPosition: image.position }}
                      className="size-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035] motion-reduce:transform-none motion-reduce:transition-none"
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
        <p className="mt-4 text-xs leading-relaxed text-subtle">
          Die Bilder zeigen ein freigegebenes Kundenfahrzeug während und nach der Aufbereitung.{" "}
          {atelierPhotos.invite}
        </p>
        <h2 className="mt-20 font-display text-4xl tracking-tight">Was du erwarten darfst</h2>
        <ul className="mt-7 grid max-w-4xl gap-x-10 gap-y-5 leading-relaxed text-muted sm:grid-cols-2">
          <li>
            <strong className="text-fg">Sorgfältige Begutachtung.</strong> Erzähl mir, wo der Fleck sitzt und ob du schon versucht hast, ihn zu entfernen. Bei Leder macht es einen Unterschied, ob sich Schmutz abgesetzt hat oder die Farbe an der Sitzwange abgerieben ist. Erst wenn wir das gesehen haben, legen wir die Arbeit fest.
          </li>
          <li>
            <strong className="text-fg">Passendes Verfahren.</strong> Werkzeug und Reinigungsmittel
            stimmen wir auf Lack, Leder und weitere Materialien ab.
          </li>
          <li>
            <strong className="text-fg">Realistische Einschätzung.</strong> Grenzen sagen wir
            vorher, bevor unnötig Lack abgetragen wird.
          </li>
          <li>
            <strong className="text-fg">Kontrolle vor der Übergabe.</strong> Vor der Rückgabe schauen wir uns die vereinbarten Stellen noch einmal an. Eine tiefe Schramme kann nach der Politur weniger auffallen und trotzdem sichtbar bleiben. Bei der Übergabe zeige ich dir die Stelle im Licht. Du siehst selbst, was sich verändert hat, und kannst direkt nachfragen.
          </li>
        </ul>
        <div className="mt-14"><WorkshopFacts /></div>
        <blockquote className="mt-14 max-w-xl font-display text-3xl leading-snug tracking-tight">
          So viel wie nötig. So schonend wie möglich.
        </blockquote>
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
