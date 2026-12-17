import { createRootRoute, type AnyRouteMatch } from "@tanstack/react-router";
import { ConsentInitialState } from "@/components/consent-banner";
import { DeferredScripts } from "@/components/deferred-scripts";
import { PrioritizedHeadContent } from "@/components/prioritized-head-content";
import { AuthProvider } from "@/lib/auth/provider";
import { NotFoundComponent } from "@/components/not-found";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { Shell } from "@/components/site-chrome";
import { ScrollChoreography } from "@/components/scroll-choreography";
import { site } from "@/data/site";
import { googleSiteVerificationMeta } from "@/lib/googleSiteVerification";
// Start collects the complete stylesheets for SSR in this cascade order.
// Side-effect imports also keep styles available during client navigation.
import "../styles.css";
import "../styles/refinement.css";
import "../styles/luxury.css";
import "../styles/hero-clearance.css";
import "../styles/studio.css";
import "../styles/forge-fidelity.css";
// Dark Edition (Sandbox): Schrift, Kopfzeile, Buttons und Reveals. Letzte Ebene.
import "../styles/dark-edition.css";
// Dark Edition 1:1 aus der Vorlage (Startseite, Kopf- und Fußzeile), auf .wgt begrenzt.
import "../styles/dark-template.css";
import "../styles/dark-subpages.css";
import "../styles/first-paint-fonts.css";
// Owner request 28.11.2026: anchor offset, light-button contrast, Loßburg location. Loaded last.
import "../styles/site-polish.css";
import "../styles/reading.css";
// Sandbox Edition (Inhaberauftrag 14.12.2026): Optik des Sandbox-Nachbaus. Allerletzte Ebene.
import "../styles/sandbox-edition.css";
import "../styles/sandbox-sections.css";
import forgeDesktopCss from "../styles/forge-desktop.css?url";

export const Route = createRootRoute({
  notFoundComponent: NotFoundComponent,
  head: ({ matches }) => {
    const missing = matches.some((match) => match.status === "notFound" || match._notFound);
    const app = matches.some((match: AnyRouteMatch) =>
      /^\/(admin|login)(\/|$)/.test(match.routeId),
    );
    // Sandbox Edition: the public first viewport uses WG Sandbox Display
    // (Barlow Condensed Light, bc-300) for headings and the wordmark, and
    // Barlow 400 for copy. Operational screens retain their existing Barlow family.
    const fontPreloads = (app
      ? ["barlow-400", "barlow-300"]
      : ["bc-300", "barlow-400"]
    ).map((name) => ({
      rel: "preload",
      href: `/fonts/${app ? "" : "de-v1/"}${name}.woff2`,
      as: "font",
      type: "font/woff2",
      crossOrigin: "anonymous" as const,
    }));
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
        { title: missing ? `Seite nicht gefunden | ${site.name}` : `Fahrzeugaufbereitung ${site.city} | ${site.name}` },
        {
          name: "description",
          content: missing
            ? "Diese Seite ist nicht verfügbar. Hier geht es zur Startseite, zu den Preisen und zur Terminanfrage bei White-Gloss Detailing."
            : "Premium-Fahrzeugaufbereitung in Horb am Neckar: Innenreinigung, Lackkorrektur, Keramikversiegelung und Hol- und Bringservice. Termin anfragen.",
        },
        { name: "theme-color", content: "#090a0d" },
        // Successful pages declare their robots policy through pageHead().
        // NotFoundComponent supplies noindex when a child loader head is skipped.
      ],
      links: [
        { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
        // Discover the existing install icon before the manifest requests it after hydration.
        { rel: "preload", as: "image", type: "image/png", href: "/favicon-192.png", fetchPriority: "high" as const },
        ...fontPreloads,
        { rel: "manifest", href: "/__grok/manifest.webmanifest" },
        { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
      ],
    };
  },
  component: () => {
    return (
      <html lang="de" className="antialiased" suppressHydrationWarning>
        <head>
          {/*
            Google Tag (gtag.js) für Ads/GA4 wird bewusst NICHT hier
            eingebunden. Er lädt erst nach erteilter Cookie-Einwilligung über
            `loadGoogleTag()` aus `lib/googleTag.ts`, ausgelöst vom
            Cookie-Banner (`components/consent-banner.tsx`). Ein
            bedingungsloses `<script>` hier würde Tracking vor jeder
            Einwilligung starten (§ 25 TDDDG, Art. 6 Abs. 1 lit. a DSGVO).
          */}
          {/*
            Bestätigungscodes der Google Search Console — hier und nicht in
            head(), weil die dortige Meta-Liste nach `name` dedupliziert wird
            und von mehreren Einträgen gleichen Namens nur der letzte
            überlebt. Beim Domainumzug sind zwei Properties gleichzeitig zu
            bestätigen; der stillschweigend verworfene Code wäre als Fehler
            praktisch nicht zu erkennen. Ohne Code entsteht kein Tag: Ein
            leeres content-Attribut lehnt Google als ungültig ab.
            Einzelheiten in lib/googleSiteVerification.ts.
          */}
          {googleSiteVerificationMeta(import.meta.env.VITE_GOOGLE_SITE_VERIFICATION).map((tag) => (
            <meta key={tag.content} name={tag.name} content={tag.content} />
          ))}
          <ConsentInitialState />
          <PrioritizedHeadContent />
          <link rel="stylesheet" href={forgeDesktopCss} media="(min-width: 960px)" />
        </head>
        <body className="bg-bg text-fg" {...(import.meta.env.VITE_WG_SANDBOX === "1" ? { "data-wg-sandbox": "1" } : {})}>
          {import.meta.env.VITE_WG_SANDBOX === "1" && (
            <>
              <style>{`body[data-wg-sandbox] .hdr{top:42px}@media(max-width:700px){body[data-wg-sandbox] .hdr{top:64px}}`}</style>
              <div role="status" style={{ position: "fixed", inset: "0 0 auto", zIndex: 80, background: "#3a2a12", color: "#f3e2c0", textAlign: "center", padding: "10px 16px", fontSize: "14px", lineHeight: 1.35 }}>
                Sandbox · Kopie von white-gloss.de · zum Ausprobieren · keine echte Anfrage, keine E-Mail
              </div>
            </>
          )}
          <PreviewHostBridge />
          <AuthProvider>
            <Shell />
          </AuthProvider>
          <ScrollChoreography />
          <DeferredScripts />
        </body>
      </html>
    );
  },
});
