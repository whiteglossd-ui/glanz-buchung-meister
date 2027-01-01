import { createFileRoute, Link } from "@tanstack/react-router";
import { ExpressPreise } from "@/components/express-preise";
import { PageHero } from "@/components/page-hero";
import { express, site } from "@/data/site";
import { sandboxHeroPreload } from "@/lib/sandbox-hero";
import { serializeJsonLd } from "@/lib/json-ld";
import { businessProfile } from "@/lib/page-schema";
import { absUrl, pageHead } from "@/lib/seo";
import { eur } from "@/lib/utils";

// Express-Reinigung: spontane Lücken, nur normaler Zustand, Anfrage per WhatsApp (Lars, 24.12.2026).
// Preise und Namen kommen aus dem Panel. Ist Express dort ausgeblendet, bleibt die Seite ohne Preise und ohne Index.
const abPreis = () => Math.min(...express.map((x) => x.preise.kompakt));

const beschreibung = () =>
  `Express-Reinigung fürs Auto in Horb am Neckar${express.length ? ` ab ${eur(abPreis())}` : ""}: außen, innen oder beides. Spontan per WhatsApp anfragen, wenn gerade Platz ist.`;

export const Route = createFileRoute("/express")({
  component: ExpressPage,
  head: () =>
    pageHead({
      title: `Express-Autoreinigung in Horb am Neckar | ${site.name}`,
      description: beschreibung(),
      path: "/express",
      ...(express.length ? {} : { robots: "noindex, follow" }),
      ...sandboxHeroPreload("/express"),
    }),
});

const fragen = [
  ["Für welche Autos passt Express?", "Für Autos in normalem Zustand. Flecken, Tierhaare, Geruch, Politur und eine separate Versiegelung gehören nicht dazu. Dafür gibt es unsere Pakete."],
  ["Wie bekomme ich einen Termin?", "Schreib uns per WhatsApp. Wir sagen dir, ob gerade eine Lücke frei ist. Eine Termingarantie gibt es bei Express nicht."],
  ["Holt ihr mein Auto für Express ab?", "Nein, bei Express bringst du dein Auto selbst. Den Hol- und Bringservice gibt es ab dem Paket Signature."],
] as const;

function ExpressPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "Express-Autoreinigung",
    serviceType: "Autoreinigung",
    description: beschreibung(),
    url: absUrl("/express"),
    provider: businessProfile(),
    ...(express.length
      ? {
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "EUR",
            lowPrice: abPreis(),
            highPrice: Math.max(...express.flatMap((x) => Object.values(x.preise))),
            offerCount: express.length * 3,
          },
        }
      : {}),
  };
  return (
    <main id="main-content" tabIndex={-1}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <PageHero
        shot="atelier"
        alt="Schwarzer BMW in Seitenansicht vor einem Holztor"
        kicker="Express"
        title="Express-Autoreinigung in Horb"
        lead="Eine kurze Reinigung für Autos in normalem Zustand, spontan, wenn bei uns gerade Platz ist."
        crumbs={[{ label: "Startseite", to: "/" }, { label: "Express" }]}
      />
      <div className="wrap">
        <section className="pricing-section" aria-labelledby="express-preise">
          <h2 id="express-preise" className="pricing-section-title">Preise</h2>
          {express.length ? (
            <>
              <p className="pricing-intro">Die Preise richten sich nach der Größe deines Autos. Alle Preise {site.vatNote}</p>
              <ExpressPreise />
            </>
          ) : (
            <p className="pricing-intro">Express bieten wir gerade nicht an.</p>
          )}
        </section>
        <section className="pricing-section" aria-labelledby="express-fragen">
          <h2 id="express-fragen" className="pricing-section-title">Gut zu wissen</h2>
          {fragen.map(([frage, antwort]) => (
            <div key={frage} className="mt-6">
              <h3 className="pricing-card-title">{frage}</h3>
              <p className="pricing-card-copy">{antwort}</p>
            </div>
          ))}
          <p className="pricing-intro mt-6">
            Dein Auto braucht mehr?{" "}
            <Link to="/konfigurator" className="underline underline-offset-4">Preis im Konfigurator berechnen</Link>{" "}oder{" "}
            <Link to="/preise" className="underline underline-offset-4">alle Preise vergleichen</Link>.
          </p>
        </section>
      </div>
    </main>
  );
}
