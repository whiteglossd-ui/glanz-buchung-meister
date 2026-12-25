import { Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, type MouseEvent } from "react";
import { ConsentBanner } from "./consent-banner";
import { WhatsAppFloat } from "./whatsapp-float";
import { RouteFocus } from "./route-focus";
import { trackContactClick, trackCtaInteraction } from "@/lib/googleTag";
import { isMetaPixelLoaded, metaPixelPathAllowed, pauseMetaPixel, trackMetaContact } from "@/lib/metaPixel";
import { SmoothScroll } from "./smooth-scroll";
import { DarkFooter, DarkHeader } from "./dark/dark-chrome";
import { SandboxPageEnd } from "./sandbox-page-end";

export function SkipLink() {
  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    const main = document.getElementById("main-content");
    if (!main) return;
    e.preventDefault();
    main.setAttribute("tabindex", "-1");
    main.focus({ preventScroll: false });
    main.scrollIntoView({ block: "start" });
  }

  return (
    <a
      href="#main-content"
      onClick={onClick}
      className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-accent-fg"
    >
      Zum Inhalt springen
    </a>
  );
}

export function Shell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isApp = pathname.startsWith("/admin") || pathname.startsWith("/login");
  // Startseiten rendern ihre eigene Vorlagen-Wurzel (.wgt-root, dark-home.tsx).
  // Maßgeblich ist die gerade angezeigte Seite (resolvedLocation), nicht das Ziel einer
  // laufenden Navigation, sonst bekäme die alte Seite kurz die Klassen der neuen.
  const shownPath = useRouterState({
    select: (s) => (s.resolvedLocation ?? s.location).pathname,
  });
  const isDarkHome = shownPath === "/" || shownPath.replace(/\/$/, "") === "/freudenstadt-lossburg";

  // Anmeldung/Admin: ein geladenes Meta-Pixel würde Admin-Adressen mitlesen. Neu laden entlädt es;
  // dort gibt es kein Banner, also lädt es nicht wieder.
  useEffect(() => {
    if (isApp && isMetaPixelLoaded()) window.location.reload();
  }, [isApp]);

  function trackLink(event: MouseEvent<HTMLDivElement>) {
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!(link instanceof HTMLAnchorElement)) return;
    const url = new URL(link.href);
    // Links auf /danke, /auftragsstatus, /login, /admin: Metas automatische PageView vorher sperren.
    if (url.origin === window.location.origin && !metaPixelPathAllowed(url.pathname)) pauseMetaPixel();
    const channel = url.protocol === "tel:" ? "phone"
      : ["wa.me", "api.whatsapp.com"].includes(url.hostname) ? "whatsapp"
      : url.hostname === "www.instagram.com" ? "instagram"
      : url.origin === window.location.origin && url.pathname === "/konfigurator" ? "booking"
      : null;
    const placement = link.closest("header") ? "header" : link.closest("footer") ? "footer" : "content";
    if (channel) {
      trackCtaInteraction(channel, placement);
    }
    // GA4-Schlüsselereignisse phone_click/whatsapp_click/email_click für alle
    // Kontaktlinks der öffentlichen Seiten (Kopf, Inhalt, Fuß, Sticky-Leiste).
    // cta_click bleibt unverändert; E-Mail war dort bisher nicht enthalten.
    if (channel === "phone" || channel === "whatsapp") {
      trackContactClick(channel, placement);
      trackMetaContact(channel);
    } else if (url.protocol === "mailto:") {
      trackContactClick("email", placement);
    }
  }

  if (isApp) {
    return (
      <div className="relative min-h-dvh bg-bg font-sans text-fg" data-shell="app">
        <RouteFocus />
        <SkipLink />
        <Outlet />
      </div>
    );
  }

  return (
    <div className="relative min-h-dvh bg-bg font-sans text-fg" data-shell="public" onClickCapture={trackLink}>
      <RouteFocus />
      <SkipLink />
      <SmoothScroll />
      {/* Dark Edition (Inhaberauftrag 25.11.2026): Kopf- und Fußzeile der Vorlage. */}
      <DarkHeader />
      {/* Phase 2 (25.11.2026): Unterseiten tragen den Vorlagen-Look (.wgt). Die Hülle
          bleibt auf jeder Seite dieselbe, nur die Klasse wechselt. Ein wechselnder
          Elternknoten würde React die Seite neu aufbauen lassen und dabei laufende
          Anfragen (z. B. Terminverfügbarkeit) abbrechen. Auf der Startseite ist sie
          mit display:contents layoutneutral. */}
      <div
        className={isDarkHome ? undefined : "wgt wgt-page"}
        style={isDarkHome ? { display: "contents" } : undefined}
      >
        <Outlet />
        {!isDarkHome && <SandboxPageEnd pathname={shownPath} />}
      </div>
      <DarkFooter />
      <WhatsAppFloat />
      <ConsentBanner />
    </div>
  );
}
