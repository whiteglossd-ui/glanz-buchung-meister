import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalDocument } from "@/components/legal-document";
import { PageHero } from "@/components/page-hero";
import { ctaPrimary } from "@/components/ui";
import { site } from "@/data/site";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/barrierefreiheit")({
  component: AccessibilityPage,
  head: () =>
    pageHead({
      title: `Erklärung zur Barrierefreiheit | ${site.name}`,
      description:
        "Stand der digitalen Barrierefreiheit von white-gloss.de und Kontakt für Hinweise.",
      path: "/barrierefreiheit",
    }),
});

function AccessibilityPage() {
  return (
    <main id="main-content" tabIndex={-1}>
      <PageHero
        shot="atelier"
        alt={`Werkstatt von White-Gloss Detailing in ${site.city}`}
        kicker="Rechtliches"
        title="Barrierefreiheit."
        lead="Hier erfährst du, wie du die Website bedienen und uns Barrieren melden kannst."
        crumbs={[
          { label: "Startseite", to: "/" },
          { label: "Barrierefreiheit" },
        ]}
        actions={
          <a href={`mailto:${site.email}`} className={ctaPrimary}>
            Hinweis senden
          </a>
        }
      />
      <LegalDocument>
        <p>
          White-Gloss Detailing bemüht sich, diese Website für alle nutzbar zu halten. Eine
          unabhängige Konformitätsprüfung nach WCAG 2.2 AA liegt noch nicht vor. Diese Erklärung
          beschreibt den aktuellen Stand.
        </p>
        <section>
          <h2>Was vorhanden ist</h2>
          <ul>
            <li>Sprungmarke zum Inhalt</li>
            <li>Überschriften und Tastaturbedienung der wesentlichen Seiten</li>
            <li>Alternativtexte für Bilder mit inhaltlicher Bedeutung</li>
            <li>Formulare mit Beschriftung, die Anfrage ist unverbindlich</li>
          </ul>
        </section>
        <section>
          <h2>Bekannte Grenzen</h2>
          <p>
            Bildstrecken und Videos können bei eingeschränktem Sehvermögen oder Empfindlichkeit
            gegenüber Bewegung schwer nutzbar sein. Wenn du auf deinem Gerät reduzierte Bewegung
            einstellst, entfallen beim Scrollen die Animationen von Text und Hintergrund.
            PDF-Belege und Karten, die du per Klick lädst, sind nicht vollständig barrierefrei.
          </p>
        </section>
        <section>
          <h2>Kontakt</h2>
          <p>
            Melde uns Barrieren bitte per E-Mail an{" "}
            <a href={`mailto:${site.email}`}>{site.email}</a> oder telefonisch unter{" "}
            <a href={site.phoneHref}>{site.phoneDisplay}</a>. Wir antworten in der Regel innerhalb
            von fünf Werktagen.
          </p>
          <p>
            Für Produkte und Dienstleistungen, die unter das Barrierefreiheitsstärkungsgesetz
            (BFSG) fallen, ist die Marktüberwachungsstelle der Länder für die Barrierefreiheit
            von Produkten und Dienstleistungen (MLBF) zuständig. Informationen und Meldewege
            findest du auf <a href="https://mlbf-barrierefrei.de/">mlbf-barrierefrei.de</a>.
          </p>
          <p>
            Ob die Dienstleistungspflichten des BFSG auf einen privaten Betrieb anwendbar sind,
            hängt unter anderem von Art und Umfang des Angebots ab. Für Kleinstunternehmen,
            die Dienstleistungen anbieten, sieht <a href="https://www.gesetze-im-internet.de/bfsg/__3.html">§ 3 Absatz 3 BFSG</a>
            eine Ausnahme vor. Eine bestimmte rechtliche Einordnung von White-Gloss Detailing oder eine
            vollständige Konformität wird mit diesen Bedienungshinweisen nicht zugesagt.
          </p>
        </section>
        <p>
          <Link to="/impressum">Impressum</Link>
          {" · "}
          <Link to="/datenschutz">Datenschutz</Link>
        </p>
        <p className="text-xs text-subtle">Stand: 13. Dezember 2026</p>
      </LegalDocument>
    </main>
  );
}
