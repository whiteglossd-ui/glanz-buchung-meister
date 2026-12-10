import { useEffect, useState } from "react";
import { IconMessage } from "./icons";
import { site } from "@/data/site";
import { Link, useRouterState } from "@tanstack/react-router";
import { BOOKING_JUMP, focusBookingHeading } from "@/lib/booking-anchor-focus";

export function WhatsAppFloat() {
  const [hidden, setHidden] = useState(false);
  const home = useRouterState({
    select: (s) =>
      s.location.pathname.replace(/\/$/, "") === "/freudenstadt-lossburg"
        ? "/freudenstadt-lossburg"
        : "/",
  });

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
        href={site.whatsapp}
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
      <nav className="mobile-contact" aria-label="Schnellkontakt" hidden={hidden} inert={hidden}>
        <a href={site.phoneHref}>Anrufen</a>
        <a
          href={site.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp öffnen (neuer Tab, externer Dienst)"
        >
          WhatsApp
        </a>
        <Link
          to={home}
          hash="buchung"
          hashScrollIntoView={BOOKING_JUMP}
          data-mobile-cta="booking"
          onClick={focusBookingHeading}
        >
          Termin anfragen
        </Link>
      </nav>
    </>
  );
}
