import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { site, services, cities } from "@/data/site";
import { workshopCopy } from "@/data/workshop-hours";
import { CookieSettingsButton } from "@/components/consent-banner";
import { BOOKING_JUMP, focusBookingHeading } from "@/lib/booking-anchor-focus";
import { isConsolidatedService } from "@/lib/seo-policy";
import { lossburgAddressLabel, lossburgHandoverNote, lossburgLocation } from "@/data/home-location";

/** Startseite des aktuellen Standorts (Horb oder Loßburg). */
function useHomePath() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return pathname === "/freudenstadt-lossburg" ? "/freudenstadt-lossburg" : "/";
}

type MenuItem = { to: string; label: string; params?: Record<string, string> };

/** Menügruppen wie im Sandbox-Nachbau (Pflege, Partnerbetriebe, Service, Mehr). */
const menuGroups: { title: string; items: MenuItem[] }[] = [
  {
    title: "Pflege",
    items: [
      { to: "/leistungen", label: "Alle Leistungen" },
      ...services
        .filter((s) => !isConsolidatedService(s.slug))
        .map((s) => ({ to: "/leistungen/$slug", params: { slug: s.slug }, label: s.nav })),
    ],
  },
  {
    title: "Partnerbetriebe",
    items: [
      { to: "/folierung", label: "Autofolierung" },
      { to: "/lackierarbeiten", label: "Lackierarbeiten" },
      { to: "/dellen-druecken", label: "Dellen & Hagelschäden" },
      { to: "/smart-repair", label: "Smart Repair" },
      { to: "/folierung-smart-repair", label: "Folierung, Lack & Smart Repair" },
    ],
  },
  {
    title: "Service",
    items: [
      { to: "/preise", label: "Preise" },
      { to: "/abholservice", label: "Hol- und Bringservice" },
      { to: "/galerie", label: "Ergebnisse" },
      { to: "/qualitaet", label: "Arbeitsweise" },
      { to: "/luxusfahrzeuge", label: "Luxusfahrzeuge" },
      { to: "/b2b", label: "Geschäftskunden" },
      { to: "/fahrzeug-zustand", label: "Individuelles Angebot" },
    ],
  },
  {
    title: "Mehr",
    items: [
      { to: "/", label: "Startseite Horb" },
      { to: "/freudenstadt-lossburg", label: "Standort Loßburg" },
      { to: "/ratgeber", label: "Ratgeber" },
      { to: "/faq", label: "Häufige Fragen" },
      { to: "/kontakt", label: "Kontakt" },
    ],
  },
];

/** Kopfzeile und Vollbild-Menü der Dark Edition (Vorlage 25.11.2026). */
export function DarkHeader() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hash = useRouterState({ select: (s) => s.location.hash });
  const homePath = useHomePath();
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [solid, setSolid] = useState(false);
  const [up, setUp] = useState(false);
  const openRef = useRef(false);
  // "navigate": Menülink gewählt → Modal sofort schließen, Fokus übernimmt die Zielseite.
  const closeMode = useRef<"dismiss" | "navigate">("dismiss");
  const toggleRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDialogElement>(null);
  openRef.current = open;

  useEffect(() => {
    const onOpenMenu = (event: Event) => {
      const trigger = (event as CustomEvent<{ trigger?: HTMLButtonElement | null }>).detail?.trigger ?? null;
      returnFocusRef.current = trigger;
      setOpen(true);
    };
    window.addEventListener("wg:open-menu", onOpenMenu);
    return () => window.removeEventListener("wg:open-menu", onOpenMenu);
  }, []);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("wg:menu-state", { detail: { open } }));
  }, [open]);

  useEffect(() => {
    closeMode.current = "navigate";
    setOpen(false);
  }, [pathname, hash]);

  // Natives Modal (showModal): Hintergrund ist inert, Escape schließt, der
  // Fokus bleibt im Menü und kehrt danach zum Menü-Knopf zurück.
  useEffect(() => {
    const dialog = menuRef.current;
    if (!dialog) return;
    if (open) {
      closeMode.current = "dismiss";
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      setUp(false);
      // Erst der Schließen-Knopf: ein fokussierter Link würde seine Zielseite
      // schon beim Öffnen vorladen. Tab führt direkt zu den Menüpunkten.
      dialog.querySelector<HTMLElement>(".hdr__menu")?.focus({ preventScroll: true });
      let inner = 0;
      const outer = requestAnimationFrame(() => {
        inner = requestAnimationFrame(() => setVisible(true));
      });
      return () => {
        cancelAnimationFrame(outer);
        cancelAnimationFrame(inner);
      };
    }
    setVisible(false);
    // Ein unsichtbarer modaler Dialog hält die Seite weiterhin inert.
    // Sofort schließen, auch wenn gerade eine Einblendung läuft.
    if (dialog.open) dialog.close();
    if (closeMode.current === "navigate") return;
    const target = returnFocusRef.current;
    if (target?.isConnected && target.getClientRects().length > 0) {
      target.focus({ preventScroll: true });
    } else {
      toggleRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let lastY = scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = scrollY;
      setSolid(y > 30);
      if (!openRef.current) {
        if (!reduce.matches && y > 700 && y > lastY + 4) setUp(true);
        else if (y < lastY - 4 || y < 700 || reduce.matches) setUp(false);
      }
      lastY = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const dismiss = () => {
    closeMode.current = "dismiss";
    setOpen(false);
  };
  const close = () => {
    closeMode.current = "navigate";
    // Sofort schließen, damit die Zielseite bzw. der Buchungsbereich den Fokus bekommt.
    if (menuRef.current?.open) menuRef.current.close();
    setOpen(false);
  };
  // Tab-Schleife innerhalb des Menüs (wie im bisherigen Menü-Dialog).
  const trapFocus = (event: ReactKeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== "Tab") return;
    const controls = event.currentTarget.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  };

  // Im Menü ist das Logo das erste Fokusziel: kein Vorladen beim bloßen
  // Tastaturfokus, sonst startet jeder Menü-Öffner eine Startseiten-Abfrage.
  const logo = (onClick?: () => void) => (
    <Link to={homePath} className="hdr__logo" data-site-logo onClick={onClick} preload={onClick ? false : undefined} aria-label={`${site.name} – zur Startseite`}>
      {/* Sandbox Edition: Wortmarke statt Bildlogo; der Name steht im aria-label. */}
      <span className="logo" aria-hidden="true">White Gloss<small>Detailing</small></span>
    </Link>
  );

  return (
    <div className="wgt wgt-chrome">
      <header
        className={`hdr${solid ? " is-solid" : ""}${up ? " is-up" : ""}`}
        data-site-header
        onFocusCapture={() => setUp(false)}
      >
        <nav className="hdr__links" aria-label="Hauptnavigation">
          <Link to="/leistungen" activeProps={{ className: "is-active" }}>Leistungen</Link>
          <Link to="/preise" activeProps={{ className: "is-active" }}>Preise</Link>
          <Link to="/galerie" activeProps={{ className: "is-active" }}>Ergebnisse</Link>
          <Link to="/abholservice" activeProps={{ className: "is-active" }}>Abholservice</Link>
          <Link to="/ratgeber" activeProps={{ className: "is-active" }}>Ratgeber</Link>
          <Link to="/kontakt" activeProps={{ className: "is-active" }}>Kontakt</Link>
        </nav>
        {logo()}
        <div className="hdr__right">
          <Link
            to={homePath}
            hash="buchung" hashScrollIntoView={BOOKING_JUMP}
            className="btn btn--solid btn--sm hdr__cta"
            data-header-cta
            aria-label="Jetzt Termin anfragen"
            onClick={focusBookingHeading}
          >
            <span className="hdr__cta-long">Jetzt Termin anfragen</span>
            <span className="hdr__cta-short" aria-hidden="true">Termin</span>
          </Link>
          <noscript><a className="hdr__menu" href="#seitenmenue">Menü</a></noscript>
          <button
            ref={toggleRef}
            className="hdr__menu"
            data-menu-toggle
            type="button"
            aria-expanded={open}
            aria-controls="wgt-menu"
            aria-haspopup="dialog"
            aria-label="Menü öffnen"
            onClick={(event) => {
              returnFocusRef.current = event.currentTarget;
              setOpen(true);
            }}
          >
            <span className="hdr__menu-label">Menü</span>
            <span className="hdr__menu-icon" aria-hidden="true"><i /><i /><i /></span>
          </button>
        </div>
      </header>

      <dialog
        ref={menuRef}
        className={`menu${visible ? " is-open" : ""}`}
        id="wgt-menu"
        aria-label="Hauptnavigation"
        onKeyDown={trapFocus}
        onClose={(event) => {
          // Auch native Schließvorgänge (z. B. Zurück-Geste) synchronisieren.
          if (!event.currentTarget.open) setOpen(false);
        }}
        onCancel={(event) => {
          event.preventDefault();
          dismiss();
        }}
      >
        <div className="hdr hdr--menu is-solid">
          <span className="hdr__links" aria-hidden="true" />
          {logo(close)}
          <div className="hdr__right">
            <button className="hdr__menu" type="button" aria-expanded="true" aria-label="Menü schließen" onClick={dismiss}>
              <span className="hdr__menu-label">Schließen</span>
              <span className="hdr__menu-icon" aria-hidden="true"><i /><i /><i /></span>
            </button>
          </div>
        </div>
        {/* Sandbox-Menü (Inhaberauftrag 15.12.2026): vier Gruppen wie im Sandbox-Nachbau,
            darunter Termin und Telefon. Alle Ziele sind bestehende Seiten. */}
        <div className="mn">
          {menuGroups.map((group, index) => (
            <nav key={group.title} className="mn__g" style={{ ["--i" as string]: index }} aria-label={group.title}>
              <p className="mn__h">{group.title}</p>
              <ul>
                {group.items.map((item) => (
                  <li key={item.label}>
                    {item.to === "/b2b" ? (
                      <nav aria-label="Business · Geschäftskunden">
                        <Link to="/b2b" onClick={close}>B2B im Überblick</Link>
                        <Link to="/b2b" hash="firmenfahrzeuge" onClick={close}>Firmen- &amp; Poolfahrzeuge</Link>
                        <Link to="/b2b" hash="fuhrpark" onClick={close}>Flotten &amp; Fuhrpark</Link>
                        <Link to="/b2b" hash="autohaeuser" onClick={close}>Autohäuser &amp; Fahrzeughandel</Link>
                        <Link to="/b2b" hash="leasingruecklaeufer" onClick={close}>Leasingrückläufer</Link>
                      </nav>
                    ) : (
                      <Link to={item.to as never} params={item.params as never} onClick={close}>{item.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <div className="mn__foot">
            <Link to={homePath} hash="buchung" hashScrollIntoView={BOOKING_JUMP} className="btn btn--solid" onClick={(e) => { close(); focusBookingHeading(e); }}>
              Jetzt Termin anfragen
            </Link>
            <a className="btn btn--line" href={site.phoneHref}>{site.phoneDisplay}</a>
          </div>
        </div>
      </dialog>
    </div>
  );
}

/** Fußzeile wie im Sandbox-Nachbau (Inhaberauftrag 15.12.2026). */
export function DarkFooter() {
  return (
    <div className="wgt wgt-chrome">
      <footer className="foot foot--sb">
        <div className="wrap ft__top">
          <div className="ft__brand">
            <p className="logo">White Gloss<small>Detailing</small></p>
            <p>
              Innenraumreinigung, Lackkorrektur und Keramikversiegelung in {site.city}.
              Auf Wunsch holen wir dein Auto ab und bringen es nach der Aufbereitung zurück.
            </p>
            <address>
              <b>{site.legalName}</b>
              <br />
              {site.owner}
              <br />
              {site.street}
              <br />
              {site.postalCode} {site.city}
            </address>
            <p>
              <b>Standort Loßburg</b> · Neueröffnung {lossburgLocation.opening}
              <br />
              {lossburgAddressLabel}
              <br />
              {lossburgHandoverNote}
            </p>
            <p>
              <b>Reguläre Werkstattzeiten</b>
              <br />
              {workshopCopy.regular}
              <small>{workshopCopy.notice}</small>
            </p>
            <p>
              <a className="sh-ul" href={site.phoneHref}>{site.phoneDisplay}</a> ·{" "}
              <a className="sh-ul" href={`mailto:${site.email}`}>{site.email}</a>
            </p>
            <p>
              <a className="sh-ul" href={site.instagram} target="_blank" rel="noopener noreferrer">
                Einblicke aus der Werkstatt @{site.instagramHandle}
                <span className="sr-only"> auf Instagram, öffnet in neuem Tab</span>
              </a>
            </p>
          </div>
          <div id="seitenmenue" className="ft__cols" tabIndex={-1}>
            <noscript><a href="/">Startseite</a></noscript>
            {menuGroups.map((group) => (
              <nav key={group.title} aria-label={group.title}>
                <p className="label">{group.title}</p>
                <ul>
                  {group.items.map((item) => (
                    <li key={item.label}>
                      <Link to={item.to as never} params={item.params as never}>{item.label}</Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <nav className="wrap ft__city" aria-label="Hol- und Bringservice nach Ort">
          <p className="label">Hol- und Bringservice nach Ort</p>
          <ul>
            {cities.map((city) => (
              <li key={city.slug}>
                <Link to="/abholservice/$city" params={{ city: city.slug }}>{city.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="wrap ft__bot">
          <span>© {new Date().getFullYear()} {site.name}. Alle Rechte vorbehalten.</span>
          <CookieSettingsButton />
          <Link to="/impressum">Impressum</Link>
          <Link to="/datenschutz">Datenschutz</Link>
          <Link to="/datenloeschung">Datenlöschung</Link>
          <Link to="/agb">AGB</Link>
          <Link to="/widerruf">Widerruf</Link>
          <Link to="/barrierefreiheit">Barrierefreiheit</Link>
          <a href="/visitenkarte.html">Digitale Visitenkarte</a>
        </div>
      </footer>
    </div>
  );
}
