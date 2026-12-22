import { createFileRoute } from "@tanstack/react-router";
import { PageHero } from "@/components/page-hero";
import { KonfiguratorFlow } from "@/components/konfigurator-flow";
import { site } from "@/data/site";
import { pageHead } from "@/lib/seo";

// Preis-Konfigurator ohne Login, mit den heutigen Preisen der Webseite. Er läuft neben der bestehenden Seite
// und steht deshalb auf noindex (`helperPaths` in src/lib/seo-policy.ts), bis er freigegeben ist.
export const Route = createFileRoute("/konfigurator")({
  component: KonfiguratorPage,
  head: () =>
    pageHead({
      title: `Preis-Konfigurator | ${site.name}`,
      description: "Auto, Zustand und Wünsche angeben: Preis und Dauer für deine Fahrzeugaufbereitung Schritt für Schritt.",
      path: "/konfigurator",
    }),
});

function KonfiguratorPage() {
  return (
    <main id="main-content" tabIndex={-1}>
      <PageHero
        shot="atelier"
        alt="Werkstatt von White-Gloss Detailing"
        kicker="Preis-Konfigurator"
        title="Dein Preis in drei Schritten."
        lead="Zustand angeben, Leistungen wählen, Übersicht prüfen. Preis und Dauer siehst du bei jedem Schritt."
        crumbs={[{ label: "Startseite", to: "/" }, { label: "Preis-Konfigurator" }]}
      />
      <section className="section">
        <div className="wrap">
          <KonfiguratorFlow />
        </div>
      </section>
    </main>
  );
}
