import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageHero } from "@/components/page-hero";
import { HilfeFrage } from "@/components/hilfe-frage";
import { KonfiguratorFlow } from "@/components/konfigurator-flow";
import { site } from "@/data/site";
import { pageHead } from "@/lib/seo";
import { serializeJsonLd } from "@/lib/json-ld";
import { entpackeFahrzeuge } from "@/lib/fahrzeugerkennung.mjs";
import { getKonfiguratorStand } from "@/lib/konfigurator.functions";
import { leseKonfiguratorSuche, leseWunsch } from "@/lib/konfigurator-wunsch";

// Preis-Konfigurator, ohne Login. Preise, Erklärungen und Fotos kommen aus der im Panel veröffentlichten Fassung,
// ohne Fassung aus den eingebauten V10-Werten. `?probe=fassung` zeigt Beispiel-Inhalte, wirkt aber nur im isolierten
// Prüfserver (sonst ignoriert der Server den Wunsch). Paket, Ort, Leistung, Partner, Ziel und Standort sind die Vorauswahl
// der Knöpfe auf der Webseite. Der Canonical zeigt immer auf /konfigurator ohne Zusätze.
export const Route = createFileRoute("/konfigurator")({
  validateSearch: leseKonfiguratorSuche,
  loaderDeps: ({ search }) => ({ probe: search.probe === "fassung" }),
  loader: ({ deps }) => getKonfiguratorStand({ data: { probe: deps.probe } }),
  component: KonfiguratorPage,
  head: ({ loaderData }) =>
    pageHead({
      // Etappe 7T: SEO aus der veröffentlichten Panel-Fassung, sonst wie bisher.
      title: `${loaderData?.seite.texte["seo:titel"] ?? "Preis für die Fahrzeugaufbereitung berechnen"} | ${site.name}`,
      description:
        loaderData?.seite.texte["seo:beschreibung"] ??
        "Preis für deine Fahrzeugaufbereitung in Horb und Loßburg online berechnen: Auto, Zustand und Wünsche angeben, auch vor der Leasingrückgabe. Ohne Anmeldung.",
      path: "/konfigurator",
    }),
});

function KonfiguratorPage() {
  const stand = Route.useLoaderData();
  const katalog = useMemo(() => ({ ...stand.katalog, angebot: { ...stand.katalog.angebot, fahrzeuge: entpackeFahrzeuge(stand.fahrzeuge) } }), [stand]);
  const wunsch = leseWunsch({ ...Route.useSearch() });
  return (
    <main id="main-content" className="kf-page" tabIndex={-1}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(stand.schema) }} />
      {stand.faqSchema ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(stand.faqSchema) }} /> : null}
      <PageHero
        shot="atelier"
        alt="Werkstatt von White-Gloss Detailing"
        kicker="Preis-Konfigurator"
        title={stand.seite.texte["seite:h1"] ?? "Dein Preis in drei Schritten."}
        lead={stand.seite.texte["seite:intro"] ?? "Beantworte ein paar kurze Fragen zu deinem Auto. Danach empfehlen wir dir, was wirklich passt, und nennen dir den Preis."}
        crumbs={[{ label: "Startseite", to: "/" }, { label: "Preis-Konfigurator" }]}
      />
      <section className="section">
        <div className="wrap">
          <KonfiguratorFlow katalog={katalog} inhalte={stand.inhalte} texte={stand.seite.texte} eigeneBilder={stand.eigeneBilder} wunsch={wunsch} />
          {stand.hilfe ? <div className="kf-hilfe"><HilfeFrage titel="Noch eine Frage?" /></div> : null}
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
        </div>
      </section>
    </main>
  );
}
