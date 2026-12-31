import { PhotoBand, PhotoRow } from "@/components/page-photos";
import { ServiceDetail } from "@/components/service-detail";
import { sandboxHeroPreload } from "@/lib/sandbox-hero";
import { EditorialLayout } from "@/components/editorial-layout";
import { serializeJsonLd } from "@/lib/json-ld";
import { b2bPageJsonLd } from "@/lib/page-schema";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero } from "@/components/page-hero";
import { ctaGhost, ctaPrimary } from "@/components/ui";
import { site } from "@/data/site";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/b2b")({
  component: B2bPage,
  head: () =>
    pageHead({
      title: `Fahrzeugaufbereitung für Firmen in Horb & Loßburg | ${site.name}`,
      description:
        "Aufbereitung für Firmenwagen, Leasingrückläufer und Verkaufsfahrzeuge in Horb, Loßburg und Freudenstadt. Abholung und Rückgabe nach Absprache.",
      path: "/b2b",
      ...sandboxHeroPreload("/b2b"),
    }),
});

const segments = [
  [
    "Leasingrückläufer",
    "Zeig uns den Rückgabekatalog und die Gebrauchsspuren. Wir besprechen, welche Arbeiten sich bis zur Rückgabe lohnen.",
    "leasingruecklaeufer",
  ],
  [
    "Flotten- & Fuhrparkreinigung",
    "Für die einmalige oder regelmäßige Reinigung planen wir mit den Zeitfenstern, in denen deine Fahrzeuge frei sind.",
    "fuhrpark",
  ],
  [
    "Autohäuser & Fahrzeughandel",
    "Ob Inseratfotos, Ausstellung oder Übergabe an den Käufer, wir stimmen die Aufbereitung auf deinen Verkaufstermin ab.",
    "autohaeuser",
  ],
  [
    "Firmen- & Poolfahrzeuge",
    "Wir reinigen die Kontaktflächen im Cockpit, Sitze und Fußräume und pflegen das Auto außen nach Bedarf.",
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
        alt="Schwarzer BMW in Seitenansicht vor einem Holztor"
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
          Wir arbeiten für Firmen aus Horb am Neckar, Loßburg, Freudenstadt und der Umgebung.
          Auf Wunsch holen wir die Fahrzeuge ab und bringen sie zurück. Du hast einen
          Ansprechpartner für die Planung und bekommst eine Rechnung für die vereinbarten Arbeiten.{" "}
          <Link to="/abholservice" className="underline underline-offset-4">Abholorte und Kosten</Link>
        </p>
        <PhotoBand shot="studio-wide" />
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
        <PhotoRow shots={["own-01", "key", "own-05"]} />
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
            Schick uns deine Liste per E-Mail. Wir kalkulieren nach Anzahl, Zustand und
            gewünschter Pflege der Fahrzeuge.
          </p>
          <ServiceDetail title="Was gehört auf die Fahrzeugliste?">
            <ul className="list-disc space-y-2 pl-5">
              <li>Modell, Standort und gewünschte Arbeiten pro Fahrzeug</li>
              <li>Auffällige Stellen wie Flecken, Kratzer oder Dellen</li>
              <li>Mögliche Abholzeiten und nächster Einsatz oder Rückgabetermin</li>
            </ul>
            <p>Muss der Kombi Montag zum Kunden, der Kleinwagen aber erst Donnerstag zur
              Leasingrückgabe, können wir den Kombi zuerst einplanen.</p>
          </ServiceDetail>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={`mailto:${site.email}?subject=B2B-Anfrage%20Fahrzeugaufbereitung`}
              className={ctaPrimary}
            >
              Fuhrparkliste per E-Mail schicken
            </a>
            <a href={site.phoneHref} className={ctaGhost}>
              Anrufen · {site.phoneDisplay}
            </a>
          </div>
        </section>
      </EditorialLayout>
    </main>
  );
}
