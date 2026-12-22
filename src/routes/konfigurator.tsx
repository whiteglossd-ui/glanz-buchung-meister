import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero } from "@/components/page-hero";
import { KonfiguratorFlow } from "@/components/konfigurator-flow";
import { ctaPrimary } from "@/components/ui";
import { site } from "@/data/site";
import { pageHead } from "@/lib/seo";
import { serializeJsonLd } from "@/lib/json-ld";
import { getKonfiguratorStand } from "@/lib/konfigurator.functions";

// Etappe 4: Preis-Konfigurator. Live erst mit veröffentlichter Fassung aus dem Panel (V10-Gate offen).
// Bis dahin: „in Vorbereitung“, noindex, kein Eintrag in Sitemap und Menü. Vorschau nur im isolierten Prüfserver.
// Etappe 7: Erklärungen und Fotos aus der Live-Fassung. `?probe=fassung` zeigt Probe-Inhalte, wirkt aber nur in der Vorschau
// des isolierten Prüfservers (sonst ignoriert der Server den Wunsch).
export const Route = createFileRoute("/konfigurator")({
  validateSearch: (search: Record<string, unknown>): { probe?: "fassung" } => (search.probe === "fassung" ? { probe: "fassung" } : {}),
  loaderDeps: ({ search }) => ({ probe: search.probe === "fassung" }),
  loader: ({ deps }) => getKonfiguratorStand({ data: { probe: deps.probe } }),
  component: KonfiguratorPage,
  head: ({ loaderData }) =>
    pageHead({
      // Etappe 7T: SEO aus der veröffentlichten Panel-Fassung, sonst wie bisher.
      title: `${loaderData?.seite.texte["seo:titel"] ?? "Preis-Konfigurator"} | ${site.name}`,
      description:
        loaderData?.seite.texte["seo:beschreibung"] ??
        "Auto, Zustand und Wünsche angeben: Preis und Dauer für deine Fahrzeugaufbereitung Schritt für Schritt.",
      path: "/konfigurator",
      robots: loaderData?.modus === "live" ? undefined : "noindex,nofollow",
    }),
});

function KonfiguratorPage() {
  const stand = Route.useLoaderData();
  return (
    <main id="main-content" tabIndex={-1}>
      {stand.schema ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(stand.schema) }} /> : null}
      {stand.faqSchema ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(stand.faqSchema) }} /> : null}
      <PageHero
        shot="atelier"
        alt="Werkstatt von White-Gloss Detailing"
        kicker={stand.modus === "vorschau" ? "Preis-Konfigurator · Vorschau" : "Preis-Konfigurator"}
        title={stand.seite.texte["seite:h1"] ?? "Dein Preis in drei Schritten."}
        lead={stand.seite.texte["seite:intro"] ?? "Zustand angeben, Leistungen wählen, Übersicht prüfen. Preis und Dauer siehst du bei jedem Schritt."}
        crumbs={[{ label: "Startseite", to: "/" }, { label: "Preis-Konfigurator" }]}
      />
      <section className="section">
        <div className="wrap">
          {stand.priceModel ? (
            <>
              {stand.modus === "vorschau" ? (
                <p className="kf-banner" role="note">
                  Vorschau mit den geplanten V10-Preisen. Nichts davon ist live, eine Anfrage wird hier nicht gesendet.
                </p>
              ) : null}
              <KonfiguratorFlow priceModel={stand.priceModel} vorschau={stand.modus === "vorschau"} inhalte={stand.inhalte} texte={stand.seite.texte} />
              {stand.seite.faq.length > 0 ? (
                <section className="kf-faq" aria-labelledby="kf-faq-titel" data-fassung-faq>
                  <h2 id="kf-faq-titel" className="kf-step__title">Häufige Fragen</h2>
                  {stand.seite.faq.map((item) => (
                    <details className="kf-faq__item" key={item.frage}>
                      <summary>{item.frage}</summary>
                      <p>{item.antwort}</p>
                    </details>
                  ))}
                </section>
              ) : null}
            </>
          ) : (
            <div className="kf-later">
              <h2 className="kf-step__title">Der Konfigurator ist in Vorbereitung.</h2>
              <p className="kf-step__lead">Bis dahin findest du alle Pakete und Preise auf der Preisseite.</p>
              <Link to="/preise" className={ctaPrimary}>Zu den Preisen</Link>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
