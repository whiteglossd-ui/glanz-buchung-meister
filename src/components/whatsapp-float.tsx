import { useEffect, useRef, useState } from "react";
import { IconMessage, IconPhone } from "./icons";
import { cities, site } from "@/data/site";
import { whatsappForCity } from "@/lib/city-seo";
import { Link, useRouterState } from "@tanstack/react-router";
import { quickQuote, useBookingChoice } from "./booking-choice";
import { BOOKING_JUMP, focusBookingHeading } from "@/lib/booking-anchor-focus";

export function WhatsAppFloat() {
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const contact = useRef<HTMLDialogElement>(null);
  const contactTrigger = useRef<HTMLButtonElement>(null);
  const path = useRouterState({ select: (state) => state.location.pathname });
  const regional = path === "/freudenstadt-lossburg";
  const choice = useBookingChoice();
  const city = cities.find(({ slug }) => path === `/abholservice/${slug}`);
  const whatsapp = path === "/" || regional
    ? quickQuote(choice, regional).whatsapp
    : city ? whatsappForCity(city.name) : site.whatsapp;

  useEffect(() => {
    // Also leave the native modal when navigating with browser history.
    if (contact.current?.open) contact.current.close();
  }, [path]);

  useEffect(() => {
    const onMenuState = (event: Event) => {
      const open = Boolean((event as CustomEvent<{ open?: boolean }>).detail?.open);
      setMenuOpen(open);
    };
    window.addEventListener("wg:menu-state", onMenuState);
    return () => window.removeEventListener("wg:menu-state", onMenuState);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const visible = new Set<Element>();
    const observed = new WeakSet<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        }
        setHidden(visible.size > 0);
      },
      { rootMargin: "0px 0px -55% 0px" },
    );
    const scan = () => {
      for (const element of document.querySelectorAll("[data-hide-whatsapp]")) {
        if (observed.has(element)) continue;
        observed.add(element);
        observer.observe(element);
      }
      for (const element of visible) {
        if (!element.isConnected) visible.delete(element);
      }
      setHidden(visible.size > 0);
    };
    scan();
    // Lazily loaded forms (e.g. the homepage booking form) mount after this effect.
    const mutations = new MutationObserver(scan);
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      mutations.disconnect();
      observer.disconnect();
    };
  }, []);

  return (
    <>
      <a
        href={whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        data-wa-float
        aria-hidden={hidden}
        aria-label="WhatsApp, öffnet in neuem Tab. Dabei werden Daten an Meta übertragen."
        tabIndex={hidden ? -1 : undefined}
        className={[
          "fixed right-4 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full bg-wa text-accent-fg shadow-lg sm:right-6 sm:h-14 sm:w-14",
          "bottom-[max(1rem,env(safe-area-inset-bottom))]",
          hidden ? "pointer-events-none opacity-0" : "opacity-100",
        ].join(" ")}
      >
        <IconMessage className="size-6" />
      </a>
      <nav className="mobile-contact" aria-label="Schnellnavigation">
        <button
          type="button"
          className="mobile-contact__menu"
          data-mobile-menu-toggle
          aria-expanded={menuOpen}
          aria-controls="wgt-menu"
          aria-haspopup="dialog"
          aria-label="Menü öffnen"
          onClick={(event) => {
            window.dispatchEvent(
              new CustomEvent("wg:open-menu", { detail: { trigger: event.currentTarget } }),
            );
          }}
        >
          Menü
        </button>
        <Link
          to={regional ? "/freudenstadt-lossburg" : "/"}
          hash="buchung"
          hashScrollIntoView={BOOKING_JUMP}
          activeOptions={{ exact: true, includeHash: true }}
          data-mobile-cta="booking"
          aria-label="Termin anfragen"
          onClick={focusBookingHeading}
        >
          Termin
        </Link>
        <button
          ref={contactTrigger}
          type="button"
          aria-haspopup="dialog"
          aria-controls="mobile-contact-options"
          onClick={() => contact.current?.showModal()}
        >
          Kontakt
        </button>
      </nav>
      <noscript>
        <nav className="mobile-contact mobile-fallback" aria-label="Schnellnavigation">
          <a href="#seitenmenue">Menü</a>
          <a href={regional ? "/freudenstadt-lossburg#buchung" : "/#buchung"} data-mobile-cta="booking">Termin</a>
          <a href="/kontakt">Kontakt</a>
        </nav>
      </noscript>
      <dialog
        ref={contact}
        id="mobile-contact-options"
        className="contact-options"
        aria-labelledby="contact-title"
        aria-describedby="contact-person"
        onCancel={(event) => {
          event.preventDefault();
          event.currentTarget.close();
        }}
        onClose={() => {
          // Auf die Freigabe des modalen Hintergrunds warten, auch bei Escape.
          requestAnimationFrame(() => {
            if (!contact.current?.open && !document.querySelector("dialog[open]")) {
              contactTrigger.current?.focus({ preventScroll: true });
            }
          });
        }}
      >
        <div className="contact-options__heading">
          <div>
            <h2 id="contact-title">{site.name}</h2>
            <p id="contact-person">{site.owner}</p>
          </div>
          <button type="button" aria-label="Kontakt schließen" onClick={() => contact.current?.close()}>
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <a href={site.phoneHref}>
          <IconPhone className="size-5 shrink-0" />
          <span>Anrufen <span>{site.phoneDisplay}</span></span>
        </a>
        <a href={whatsapp} target="_blank" rel="noopener noreferrer">
          <IconMessage className="size-5 shrink-0" />
          WhatsApp
          <span className="sr-only"> öffnet in einem neuen Tab und überträgt Daten an Meta.</span>
        </a>
      </dialog>
    </>
  );
}
