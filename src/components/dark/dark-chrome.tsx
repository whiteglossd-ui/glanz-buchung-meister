import { brandLogoHeight, logoWebpSrcSet, originalLogoHref } from "@/data/media-src";
import { PackageLink } from "@/components/offer-facts";
import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { site, services, cities, aktivePakete, express } from "@/data/site";
import { eur } from "@/lib/utils";
import { holidayNotice, workshopCopy } from "@/data/workshop-hours";
import { heroText } from "@/components/hero-text";
import { CookieSettingsButton } from "@/components/consent-banner";
import { BOOKING_JUMP, focusBookingHeading } from "@/lib/booking-anchor-focus";
import { isConsolidatedService } from "@/lib/seo-policy";
import { lossburgAddressLabel, lossburgHandoverNote, lossburgLocation } from "@/data/home-location";

/** Schriftzug aus dem Inhaber-Logo, freigestellt in vier Breiten (Seitenverhältnis 1618 × 246). */
const BRAND = "/media/brand";
const WORDMARK_SRCSET = [240, 360, 480, 720].map((w) => `${BRAND}/wordmark-${w}.webp ${w}w`).join(", ");
/** Kopf-Logo nach Import 2258×1079, Höhe clamp(48px, 8vw, 64px). 100px hält 1,75×-DPR bei logo-176. */
const HEADER_LOGO_SIZES = "(min-width: 800px) 134px, (min-width: 600px) 16.7vw, 100px";

/** Startseite des aktuellen Standorts (Horb oder Loßburg). */
function useHomePath() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return pathname === "/freudenstadt-lossburg" ? "/freudenstadt-lossburg" : "/";
}

type MenuItem = { to: string; label: string; params?: Record<string, string>; hash?: string; note?: string };

/** Alle Gruppen für die Fußzeile, wie im Sandbox-Nachbau (Pflege, Partnerbetriebe, Service, Mehr). */
const menuGroups: { title: string; label?: string; items: MenuItem[] }[] = [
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
      { to: "/konfigurator", label: "Preis-Konfigurator" },
      { to: "/abholservice", label: "Hol- und Bringservice" },
      { to: "/galerie", label: "Ergebnisse" },
      { to: "/qualitaet", label: "Arbeitsweise" },
      { to: "/luxusfahrzeuge", label: "Luxusfahrzeuge" },
      { to: "/fahrzeug-zustand", label: "Individuelles Angebot" },
    ],
  },
  {
    title: "Geschäftskunden",
    label: "Business · Geschäftskunden",
    items: [
      { to: "/b2b", label: "B2B im Überblick" },
      { to: "/b2b", hash: "firmenfahrzeuge", label: "Firmen- & Poolfahrzeuge" },
      { to: "/b2b", hash: "fuhrpark", label: "Flotten & Fuhrpark" },
      { to: "/b2b", hash: "autohaeuser", label: "Autohäuser & Fahrzeughandel" },
      { to: "/b2b", hash: "leasingruecklaeufer", label: "Leasingrückläufer" },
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

/**
 * Gruppen im Vollbild-Menü (Lars, 24.12.2026, 13:57 Uhr): jedes Ziel genau einmal. Pakete und Preise stehen vorn, der
 * Konfigurator oben als Knopf. Die Sprungmarken der Geschäftskunden und die Sammelseite der Partner stehen in der Fußzeile.
 */
function overlayGroups(): typeof menuGroups {
  const [pflege, partner, service, , mehr] = menuGroups;
  const expressFrom = Math.min(...express.map((item) => item.preise.kompakt));
  return [
    pflege,
    { ...partner, items: partner.items.filter((item) => item.to !== "/folierung-smart-repair") },
    {
      ...service,
      items: [
        ...service.items
          .filter((item) => item.to !== "/preise" && item.to !== "/konfigurator")
          .map((item) => (item.to === "/abholservice" ? { ...item, note: "ab Signature" } : item)),
        ...(express.length ? [{ to: "/preise", hash: "express-heading", label: "Express", note: `ab ${eur(expressFrom)}` }] : []),
      ],
    },
    { ...mehr, items: [{ to: "/b2b", label: "Geschäftskunden" }, ...mehr.items] },
  ];
}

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
      {/* Inhaber-Logo (Auftrag 15.12.2026): Schriftzug als Bild; der Name steht im aria-label. */}
      {/* Compact WebP wie das vorherige Wortmarken-img: Firefox erreichte mit picture/AVIF kein networkidle. */}
      <img
        className="logo logo--img"
        // Ohne Import (`brand-logo.generated.json` = null) bleibt der Schriftzug der Live-Seite.
        {...(originalLogoHref
          ? {
              src: "/media/logo-176.webp",
              srcSet: logoWebpSrcSet,
              sizes: HEADER_LOGO_SIZES,
              width: 176,
              height: brandLogoHeight(176, 101),
              style: { width: "auto", height: "clamp(48px, 8vw, 64px)", aspectRatio: "auto" },
            }
          : {
              src: `${BRAND}/wordmark-360.webp`,
              srcSet: WORDMARK_SRCSET,
              sizes: "(min-width: 640px) 196px, (min-width: 396px) 170px, 43vw",
              width: 196,
              height: 30,
            })}
        alt={site.name}
        decoding="async"
      />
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
        {/* Preis, Termin und Kontakt stehen oben, darunter Pakete und die Gruppen (Lars, 24.12.2026).
            Alle Ziele sind bestehende Seiten. */}
        <div className="mn">
          <div className="mn__go">
            <Link to="/konfigurator" className="btn btn--solid" onClick={close}>Preis im Konfigurator berechnen</Link>
            <Link to={homePath} hash="buchung" hashScrollIntoView={BOOKING_JUMP} className="btn btn--line" onClick={(e) => { close(); focusBookingHeading(e); }}>
              Jetzt Termin anfragen
            </Link>
            <a className="btn btn--line" href={site.whatsapp} target="_blank" rel="noopener noreferrer"
              aria-label="WhatsApp, öffnet in neuem Tab. Dabei werden Daten an Meta übertragen.">WhatsApp</a>
            <a className="btn btn--line" href={site.phoneHref}>{site.phoneDisplay}</a>
          </div>
          <nav className="mn__g mn__g--pk" aria-label="Pakete und Preise">
            <p className="mn__h">Pakete &amp; Preise</p>
            <ul>
              {aktivePakete.map((p) => (
                <li key={p.id}>
                  <PackageLink pack={p} className="">{p.name.replace(/^White-Gloss /, "")} <small>ab {eur(p.price)}</small></PackageLink>
                </li>
              ))}
              <li><Link to="/preise" onClick={close}>Preise</Link></li>
            </ul>
          </nav>
          {overlayGroups().map((group, index) => (
            <nav key={group.title} className="mn__g" style={{ ["--i" as string]: index + 1 }} aria-label={group.label ?? group.title}>
              <p className="mn__h">{group.title}</p>
              <ul>
                {group.items.map((item) => (
                  <li key={item.label}>
                    <Link to={item.to as never} params={item.params as never} hash={item.hash} onClick={close}>{item.label}{item.note && <> <small>{item.note}</small></>}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </dialog>
    </div>
  );
}

/** Fußzeile wie im Sandbox-Nachbau (Inhaberauftrag 15.12.2026). */
export function DarkFooter() {
  const holiday = holidayNotice();
  return (
    <div className="wgt wgt-chrome">
      <footer className="foot foot--sb">
        <div className="wrap ft__top">
          <div className="ft__brand">
            <p className="logo logo--foot">
              <img
                src={`${BRAND}/wordmark-480.webp`}
                srcSet={WORDMARK_SRCSET}
                sizes="280px"
                width="280"
                height={brandLogoHeight(280, 43)}
                style={originalLogoHref ? { aspectRatio: "auto" } : undefined}
                alt={site.name}
                loading="lazy"
                decoding="async"
              />
            </p>
            <p>
              Innenraumreinigung, Lackkorrektur und Keramikversiegelung für Horb und Loßburg.
              Auf Wunsch holen wir dein Auto ab und bringen es nach der Aufbereitung zurück.
            </p>
            <address>
              <b>{site.legalName}</b>
              <br />
              {site.owner}
              <br />
              Büro und Fahrzeugannahme Horb
              <br />
              {site.street}
              <br />
              {site.postalCode} {site.city}
            </address>
            <p>
              <b>Werkstatt Loßburg</b> · Neueröffnung {lossburgLocation.opening}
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
            {holiday && (
              <p>
                <b>Feiertage</b>
                <br />
                {holiday}
              </p>
            )}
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
            <nav aria-label="Pakete">
              <p className="label">Pakete</p>
              <ul>{aktivePakete.map(p => <li key={p.id}><PackageLink pack={p}>{p.name}</PackageLink></li>)}</ul>
            </nav>
            {menuGroups.map((group) => (
              <nav key={group.title} aria-label={`${group.title} (Fußzeile)`}>
                <p className="label">{group.title}</p>
                <ul>
                  {group.items.map((item) => (
                    <li key={item.label}>
                      <Link to={item.to as never} params={item.params as never} hash={item.hash}>{item.label}</Link>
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
                <Link to="/abholservice/$city" params={{ city: city.slug }}>
                  <span>{heroText("Fahrzeugaufbereitung")} {city.name}</span>
                </Link>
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
