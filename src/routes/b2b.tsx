import { EditorialLayout } from "@/components/editorial-layout";
import { serializeJsonLd } from "@/lib/json-ld";
import { b2bPageJsonLd } from "@/lib/page-schema";
import { createFileRoute } from "@tanstack/react-router";
import { PageHero } from "@/components/page-hero";
import { ctaGhost, ctaPrimary } from "@/components/ui";
import { site } from "@/data/site";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/b2b")({
  component: B2bPage,
  head: () =>
    pageHead({
      title: `B2B Fahrzeugaufbereitung Flotten | ${site.name}`,
      description:
        "Leasingrückläufer, Fuhrpark, Autohäuser: individuelle Kalkulation statt Pauschalpreis. White-Gloss Detailing in Horb am Neckar.",
      path: "/b2b",
      preloadShot: "atelier",
    }),
});

const segments = [
  [
    "Leasingrückläufer",
    "Vor der Leasingrückgabe behandeln wir relevante Gebrauchsspuren im vereinbarten Umfang.",
    "leasingruecklaeufer",
  ],
  [
    "Flotten- & Fuhrparkreinigung",
    "Ein Poolwagen steht nur freitags zur Verfügung? Nenne uns die Zeitfenster deiner Fahrzeuge. Danach richten wir das Angebot für die einmalige oder regelmäßige Reinigung aus.",
    "fuhrpark",
  ],
  [
    "Autohäuser & Fahrzeughandel",
    "Für die Standfläche, die Inseratfotos oder die Übergabe an den Käufer können unterschiedliche Arbeiten sinnvoll sein. Wir besprechen am Fahrzeug, was du für den jeweiligen Termin brauchst.",
    "autohaeuser",
  ],
  [
    "Firmen- & Poolfahrzeuge",
    "Reinigung und Pflege von Innenraum und Außenflächen für den täglichen Einsatz.",
    "firmenfahrzeuge",
  ],
];

function B2bPage() {
  return (
    <main id="main-content" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(b2bPageJsonLd()) }}
      />
      <PageHero
        shot="atelier"
        alt="Werkstatt mit LED-Licht"
        kicker="Geschäftskunden"
        title="Firmenkunden, Flotten, Autohäuser."
        lead="Für Firmenkunden bereiten wir Poolfahrzeuge, Leasingrückläufer und Autos für den Verkauf auf. Sag uns, welches Fahrzeug wann wieder einsatzbereit sein muss."
        crumbs={[{ label: "Startseite", to: "/" }, { label: "Geschäftskunden" }]}
        actions={
          <>
            <a href={site.phoneHref} className={ctaPrimary}>
              {site.phoneDisplay}
            </a>
            <a href={site.whatsapp} className={ctaGhost} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
          </>
        }
      />
      <EditorialLayout
        links={[
          ...segments.map(([label, , id]) => ({ label, id })),
          { id: "b2b-anfrage", label: "Anfrage für Geschäftskunden" },
        ]}
      >
        <p className="text-lg text-muted">
          Welche Fahrzeuge müssen zuerst wieder auf die Straße? Bei einem Poolwagen interessiert uns, wann der nächste Fahrer ihn braucht. Bei einem Leasingrückläufer planen wir vom Rückgabetermin aus. Für ein Verkaufsfahrzeug ist oft der Fototermin entscheidend. Nenn uns diesen Termin und sag dazu, ob wir das Auto abholen sollen. So können wir die Arbeit sinnvoll einplanen.
        </p>
        <div className="mt-8 grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {segments.map(([t, d, id]) => (
            <section
              key={t}
              id={id}
              className="scroll-mt-28 border-t border-line pt-5 pb-3"
              aria-labelledby={`${id}-heading`}
            >
              <h2 id={`${id}-heading`} className="font-display text-2xl tracking-tight">
                {t}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
            </section>
          ))}
        </div>
        <section
          id="b2b-anfrage"
          className="mt-12 rounded-card border border-line bg-surface p-6 sm:p-8"
        >
          <p className="text-xs uppercase tracking-[0.16em] text-muted font-medium">
            Anfrage für Geschäftskunden
          </p>
          <h2 className="heading-3 mt-2 text-xl sm:text-2xl">
            Fuhrparkliste oder Ausschreibung senden
          </h2>
          <p className="mt-3 text-sm text-muted leading-relaxed">
            Sende uns deine Fahrzeugliste, den gewünschten Leistungsumfang und deine Terminvorgaben
            per E-Mail. Wir kalkulieren nach Anzahl und Zustand der Fahrzeuge und stimmen Abholung
            und Rückgabe mit dir ab. Eine kurze Liste reicht für den Anfang. Schreib je Fahrzeug das Modell, den Standort und die auffälligen Stellen dazu. Wenn ein Wagen nur an einem bestimmten Tag verfügbar ist, vermerk das direkt. Du brauchst den Zustand vorher nicht selbst zu bewerten. Ein Beispiel: Der Kombi muss am Montag zum Kunden, der Kleinwagen erst am Donnerstag zur Leasingrückgabe. Wenn wir das wissen, können wir die Reihenfolge mit dir planen, bevor eines der Fahrzeuge fehlt.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={`mailto:${site.email}?subject=B2B-Anfrage%20Fahrzeugaufbereitung`}
              className={ctaPrimary}
            >
              E-Mail mit Fuhrparkliste senden
            </a>
            <a href={site.phoneHref} className={ctaGhost}>
              Direkter Ansprechpartner: {site.phoneDisplay}
            </a>
          </div>
        </section>
      </EditorialLayout>
    </main>
  );
}
