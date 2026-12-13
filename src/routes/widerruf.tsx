import { WithdrawalNotice } from "@/components/withdrawal-notice";
import { createFileRoute } from "@tanstack/react-router";
import { LegalDocument } from "@/components/legal-document";
import { PageHero } from "@/components/page-hero";
import { site } from "@/data/site";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/widerruf")({
  component: WithdrawalPage,
  head: () =>
    pageHead({
      title: `Widerrufsbelehrung | ${site.name}`,
      description: "Widerrufsbelehrung und Muster-Widerrufsformular von White-Gloss Detailing.",
      path: "/widerruf",
    }),
});

function WithdrawalPage() {
  return (
    <main id="main-content" tabIndex={-1}>
      <PageHero
        shot="atelier"
        alt={`Werkstatt von White-Gloss Detailing in ${site.city}`}
        kicker="Rechtliches"
        title="Widerrufsbelehrung."
        lead="Informationen zum Widerrufsrecht und ein Musterformular für Ihren Widerruf."
        crumbs={[
          { label: "Startseite", to: "/" },
          { label: "Widerruf" },
        ]}
      />
      <LegalDocument>
        <WithdrawalNotice />
      </LegalDocument>
    </main>
  );
}
