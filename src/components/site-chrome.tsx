import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type MouseEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import { nav, footerExplore, site } from "@/data/site";
import { workshopCopy } from "@/data/workshop-hours";
import { ConsentBanner, CookieSettingsButton } from "./consent-banner";
import { IconArrowRight, IconMessage } from "./icons";
import { BrandMark, Shot, type ShotName } from "./media";
import { ctaGhost, ctaPrimary } from "./ui";
import { WhatsAppFloat } from "./whatsapp-float";
import { RouteFocus } from "./route-focus";
import { InstagramBadge } from "./instagram-badge";
import { trackContactClick, trackCtaInteraction } from "@/lib/googleTag";
import { isMetaPixelLoaded, metaPixelPathAllowed, pauseMetaPixel, trackMetaContact } from "@/lib/metaPixel";
import { useMagnetic } from "@/lib/studio-motion";
import { SmoothScroll } from "./smooth-scroll";
import { focusBookingHeading } from "@/lib/booking-anchor-focus";
import { DarkFooter, DarkHeader } from "./dark/dark-chrome";
import { SandboxPageEnd } from "./sandbox-page-end";
import forgeMenuCss from "../styles/forge-menu.css?inline";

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

const NAV_SHOT: Record<string, ShotName> = {
  Startseite: "atelier",
  Leistungen: "lack",
  Luxusfahrzeuge: "private",
  "Preise & Pakete": "finish",
  Arbeitsweise: "atelier",
  "Hol- und Bringservice": "felgen",
  "Google-Bewertungen": "atelier",
  "Blog & Ratgeber": "dellen",
  "FAQ · Häufige Fragen": "atelier",
  Werkstatt: "atelier",
  Kontakt: "finish",
  Geschäftskunden: "private",
};

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [layer, setLayer] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const quickLinkRef = useRef<HTMLAnchorElement>(null);
  const closeMenu = useCallback(() => setOpen(false), []);
  useMagnetic(quickLinkRef, 0.25);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hash = useRouterState({ select: (s) => s.location.hash });
  const isHome = pathname === "/" || pathname === "/freudenstadt-lossburg";
  const homePath = pathname === "/freudenstadt-lossburg" ? "/freudenstadt-lossburg" : "/";

  useEffect(() => {
    setOpen(false);
  }, [pathname, hash]);

  useEffect(() => {
    if (open) {
      setLayer(true);
      return;
    }
    if (!layer) return;
    const t = window.setTimeout(() => setLayer(false), 420);
    return () => window.clearTimeout(t);
  }, [open, layer]);

  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      setScrolled(window.scrollY > 80);
    };
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!layer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.dataset.nav = "open";
    return () => {
      document.body.style.overflow = prev;
      delete document.body.dataset.nav;
    };
  }, [layer]);

  return (
    <header
      className={`site-header ${layer ? "z-[110]" : "z-40"}`}
      data-scrolled={scrolled ? "true" : "false"}
      data-nav-open={layer ? "true" : "false"}
    >
      <div className="gd-header mx-auto max-w-7xl px-4 sm:px-6 xl:max-w-[90rem] xl:px-10">
        <Link
          to="/"
          className="ga-logo group inline-flex min-h-11 items-center"
          aria-label={`${site.shortName} Startseite`}
        >
          <BrandMark variant="header" alt={`${site.shortName} – Fahrzeugaufbereitung Horb am Neckar`} />
        </Link>
        <nav className="header-quick-nav" aria-label="Direktnavigation">
          <Link to="/leistungen" activeProps={{ "aria-current": "page" }}>Leistungen</Link>
          <Link to="/preise" activeProps={{ "aria-current": "page" }}>Preise</Link>
          <Link to="/galerie" activeProps={{ "aria-current": "page" }}>Ergebnisse</Link>
          <Link to={homePath} hash="standorte">Standorte</Link>
          <Link
            ref={quickLinkRef}
            to={homePath}
            hash={isHome ? "ablauf" : "buchung"}
            className="header-booking-link"
          >
            {isHome ? "Abholservice" : "Termin"}
          </Link>
        </nav>
        <div className="ga-tools flex items-center">
          {isHome && (
            <Link to={homePath} hash="buchung" hashScrollIntoView={{ block: "start", behavior: "instant" }} className="header-film-booking" onClick={focusBookingHeading}>
              Jetzt Termin anfragen
            </Link>
          )}
          <button
            ref={toggleRef}
            type="button"
            className="menu-toggle"
            aria-expanded={open}
            aria-controls="site-nav"
            aria-haspopup="dialog"
            aria-label={open ? "Menü schließen" : "Menü öffnen"}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="menu-toggle-label">{open ? "Schließen" : "Menü"}</span>
            <span className="burger" aria-hidden>
              <span className="burger-line" />
              <span className="burger-line" />
              <span className="burger-line" />
            </span>
          </button>
        </div>
      </div>
      {layer ? <FilmMenu closing={!open} onClose={closeMenu} returnFocusRef={toggleRef} /> : null}
    </header>
  );
}

function FilmMenu({
  onClose,
  closing,
  returnFocusRef,
}: {
  onClose: () => void;
  closing: boolean;
  returnFocusRef: RefObject<HTMLButtonElement | null>;
}) {
  const [visual, setVisual] = useState<ShotName>("private");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const ctaRef = useRef<HTMLAnchorElement>(null);
  useMagnetic(ctaRef);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || closing) return;
    const trigger = returnFocusRef.current;
    // showModal makes the rest of the document inert and keeps keyboard
    // navigation inside the dialog, including its own close button.
    dialog.showModal();
    dialog.querySelector<HTMLElement>(".film-menu-link")?.focus();
    return () => {
      dialog.close();
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [closing, returnFocusRef]);

  if (typeof document === "undefined") return null;

  const homePath = pathname === "/freudenstadt-lossburg" ? "/freudenstadt-lossburg" : "/";
  const items = [{ to: "/", label: "Horb am Neckar" as const }, { to: "/freudenstadt-lossburg", label: "Loßburg / Freudenstadt" as const }, ...nav];

  return createPortal(
    <dialog
      ref={dialogRef}
      id="site-nav"
      aria-label="Hauptnavigation"
      className={closing ? "film-menu is-closing" : "film-menu"}
      inert={closing}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled])',
        );
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      style={{
        margin: 0,
        padding: 0,
        border: 0,
        maxWidth: "none",
        maxHeight: "none",
        width: "100%",
        height: "100%",
        color: "inherit",
      }}
    >
      <style>{forgeMenuCss}</style>
      <div className="fixed inset-x-0 top-0 z-[110]">
        <div className="gd-header mx-auto max-w-7xl px-4 sm:px-6 xl:max-w-[90rem] xl:px-10">
          <Link
            to="/"
            onClick={onClose}
            className="ga-logo group inline-flex min-h-11 items-center"
            aria-label={`${site.shortName} Startseite`}
          >
            <BrandMark variant="header" alt={`${site.shortName} – Fahrzeugaufbereitung Horb am Neckar`} />
          </Link>
          <div className="ga-tools flex items-center">
            <button
              type="button"
              className="menu-toggle"
              aria-expanded={!closing}
              aria-label="Menü schließen"
              onClick={onClose}
            >
              <span className="menu-toggle-label">Schließen</span>
              <span className="burger" aria-hidden>
                <span className="burger-line" />
                <span className="burger-line" />
                <span className="burger-line" />
              </span>
            </button>
          </div>
        </div>
      </div>
      <div className="film-menu-visual" aria-hidden>
          <Shot
            key={visual}
            name={visual}
            alt={`${site.shortName} Fahrzeugaufbereitung Horb`}
            framed={false}
            className="film-menu-shot is-on"
            sizes="50vw"
          />
      </div>
      <nav className="film-menu-panel" aria-label="Hauptnavigation">
        <ul className="film-menu-list">
          {items.map((item, i) => {
            const shot = NAV_SHOT[item.label] ?? "hero";
            const current =
              "hash" in item && item.hash
                ? false
                : item.to === "/"
                  ? pathname === "/"
                  : pathname === item.to || pathname.startsWith(`${item.to}/`);
            return (
              <li key={item.label} style={{ ["--i" as string]: i }}>
                {"hash" in item && item.hash ? (
                  <Link
                    to={homePath}
                    hash={item.hash}
                    className="film-menu-link"
                    onClick={onClose}
                    onMouseEnter={() => setVisual(shot)}
                    onFocus={() => setVisual(shot)}
                  >
                    {item.label}
                  </Link>
                ) : (
                  <Link
                    to={item.to}
                    className="film-menu-link"
                    aria-current={current ? "page" : undefined}
                    onClick={onClose}
                    onMouseEnter={() => setVisual(shot)}
                    onFocus={() => setVisual(shot)}
                  >
                    {item.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
        <div className="film-menu-cta">
          <Link ref={ctaRef} to={homePath} hash="buchung" className={ctaPrimary} onClick={onClose}>
            Termin anfragen
            <IconArrowRight className="size-4" />
          </Link>
          <a href={site.whatsapp} className={ctaGhost} target="_blank" rel="noopener noreferrer">
            <IconMessage className="size-4" />
            WhatsApp
          </a>
        </div>
      </nav>
    </dialog>,
    document.body,
  );
}

export function SiteFooter() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const homePath = pathname === "/freudenstadt-lossburg" ? "/freudenstadt-lossburg" : "/";
  return (
    <footer className="bg-bg">
      <div className="chrome-rule" aria-hidden />
      <div className="gd-footer mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="ga-brand">
          <Link to="/" className="inline-block" aria-label={`${site.shortName} Startseite`}>
            <BrandMark variant="footer" alt={`${site.shortName} – Professionelle Autopflege & Keramikversiegelung Horb`} />
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
            Innenraumreinigung, Lackkorrektur und Keramikversiegelung in {site.city}.
            Auf Wunsch hole ich dein Auto ab und bringe es dir frisch aufbereitet zurück.
          </p>
          <address className="mt-4 not-italic text-sm text-muted" aria-label="Anschrift">
            {site.legalName}
            <br />
            {site.owner}
            <br />
            {site.street}
            <br />
            {site.postalCode} {site.city}
          </address>
          <p className="mt-3 text-sm text-muted">
            <span className="text-fg">Reguläre Werkstattzeiten</span>
            <br />
            {workshopCopy.regular}<br />{workshopCopy.notice}
          </p>
          <a
            href={site.phoneHref}
            className="mt-3 inline-block min-h-11 py-2 text-sm text-fg"
            aria-label={`Anrufen ${site.phoneDisplay}`}
          >
            {site.phoneDisplay}
          </a>
          <br />
          <a
            href={`mailto:${site.email}`}
            className="inline-flex min-h-11 min-w-11 items-center text-sm text-fg"
          >
            {site.email}
          </a>
          <div className="mt-5 flex flex-wrap gap-2">
            <a
              href={site.phoneHref}
              className={ctaPrimary}
              aria-label={`Anrufen ${site.phoneDisplay}`}
            >
              Anrufen
            </a>
            <a href={site.whatsapp} className={ctaGhost} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
          </div>
          <nav className="footer-locations" aria-label="Standorte und Anfrage">
            <Link to="/">Horb am Neckar · Büro und Fahrzeugannahme</Link>
            <Link to="/freudenstadt-lossburg">Loßburg / Freudenstadt · in Vorbereitung</Link>
            <Link to={homePath} hash="buchung" onClick={focusBookingHeading}>Jetzt Termin anfragen</Link>
          </nav>
          <div className="mt-5"><InstagramBadge /></div>
        </div>
        <nav aria-label="Leistungen" className="ga-leistungen">
          <p className="kicker">Leistungen</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li>
              <Link
                to="/leistungen/$slug"
                params={{ slug: "keramikversiegelung" }}
                className="link-draw inline-flex min-h-11 items-center hover:text-fg"
              >
                Keramikversiegelung
              </Link>
            </li>
            <li>
              <Link
                to="/leistungen/$slug"
                params={{ slug: "lackkorrektur" }}
                className="link-draw inline-flex min-h-11 items-center hover:text-fg"
              >
                Lackkorrektur
              </Link>
            </li>
            <li>
              <Link
                to="/leistungen/$slug"
                params={{ slug: "innenraumreinigung" }}
                className="link-draw inline-flex min-h-11 items-center hover:text-fg"
              >
                Innenraumreinigung
              </Link>
            </li>
            <li>
              <Link
                to="/leistungen/$slug"
                params={{ slug: "lederreparatur" }}
                className="link-draw inline-flex min-h-11 items-center hover:text-fg"
              >
                Lederreparatur
              </Link>
            </li>
            <li>
              <Link
                to="/preise"
                className="link-draw inline-flex min-h-11 items-center hover:text-fg"
              >
                Preise
              </Link>
            </li>
            <li>
              <Link
                to="/luxusfahrzeuge"
                className="link-draw inline-flex min-h-11 items-center hover:text-fg"
              >
                Luxusfahrzeuge
              </Link>
            </li>
            <li>
              <Link to="/b2b" className="link-draw inline-flex min-h-11 items-center hover:text-fg">
                Geschäftskunden
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Informationen" className="ga-studio">
          <p className="kicker">Informationen</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            {footerExplore.map((item) => (
              <li key={item.label}>
                <Link
                  to={item.to}
                  params={"params" in item ? item.params : undefined}
                  className="link-draw inline-flex min-h-11 items-center hover:text-fg"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Rechtliches" className="ga-recht">
          <p className="kicker">Rechtliches</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><CookieSettingsButton /></li>
            <li>
              <Link
                to="/impressum"
                className="link-draw inline-flex min-h-11 items-center hover:text-fg"
              >
                Impressum
              </Link>
            </li>
            <li>
              <Link
                to="/datenschutz"
                className="link-draw inline-flex min-h-11 items-center hover:text-fg"
              >
                Datenschutz
              </Link>
            </li>
            <li>
              <Link to="/agb" className="link-draw inline-flex min-h-11 items-center hover:text-fg">
                AGB
              </Link>
            </li>
            <li>
              <Link
                to="/widerruf"
                className="link-draw inline-flex min-h-11 items-center hover:text-fg"
              >
                Widerruf
              </Link>
            </li>
            <li>
              <Link
                to="/barrierefreiheit"
                className="link-draw inline-flex min-h-11 items-center hover:text-fg"
              >
                Barrierefreiheit
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <p className="border-t border-line px-4 py-5 text-center text-xs text-muted">
        © {new Date().getFullYear()} {site.legalName}. Alle Rechte vorbehalten.
      </p>
    </footer>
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
      : url.origin === window.location.origin && url.hash === "#buchung" ? "booking"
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
