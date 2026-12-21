import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero } from "@/components/page-hero";
import { KonfiguratorFlow } from "@/components/konfigurator-flow";
import { ctaPrimary } from "@/components/ui";
import { site } from "@/data/site";
import { pageHead } from "@/lib/seo";
import { getKonfiguratorStand } from "@/lib/konfigurator.functions";

// Etappe 4: Preis-Konfigurator. Live erst mit veröffentlichter Fassung aus dem Panel (V10-Gate offen).
// Bis dahin: „in Vorbereitung“, noindex, kein Eintrag in Sitemap und Menü. Vorschau nur im isolierten Prüfserver.
export const Route = createFileRoute("/konfigurator")({
  loader: () => getKonfiguratorStand(),
  component: KonfiguratorPage,
  head: ({ loaderData }) =>
    pageHead({
      title: `Preis-Konfigurator | ${site.name}`,
      description: "Auto, Zustand und Wünsche angeben: Preis und Dauer für deine Fahrzeugaufbereitung Schritt für Schritt.",
      path: "/konfigurator",
      robots: loaderData?.modus === "live" ? undefined : "noindex,nofollow",
    }),
});

function KonfiguratorPage() {
  const stand = Route.useLoaderData();
  return (
    <main id="main-content" tabIndex={-1}>
      <PageHero
        shot="atelier"
        alt="Werkstatt von White-Gloss Detailing"
        kicker={stand.modus === "vorschau" ? "Preis-Konfigurator · Vorschau" : "Preis-Konfigurator"}
        title="Dein Preis in sechs Schritten."
        lead="Auto angeben, Zustand einschätzen, Wünsche antippen. Preis und Dauer siehst du bei jedem Schritt."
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
              <KonfiguratorFlow priceModel={stand.priceModel} vorschau={stand.modus === "vorschau"} />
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
