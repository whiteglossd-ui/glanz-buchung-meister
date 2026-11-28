import type { MouseEvent } from "react";
import { scrollToAnchor } from "./anchor-scroll.ts";

/** Add destination focus without taking over the router's existing anchor link. */
export function focusBookingHeading(event: MouseEvent<HTMLAnchorElement>) {
  const link = event.currentTarget;
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    (link.target && link.target !== "_self") ||
    link.hasAttribute("download")
  )
    return;

  const heading = document.getElementById("buchung-heading");
  if (!heading) return;
  heading.focus({ preventScroll: true });

  // The same URL needs one scroll command: navigating again would reload
  // the route for nothing. Keep the section, URL and entered form state and
  // glide back to the form (smooth, below the header, see anchor-scroll.ts).
  const section = document.getElementById("buchung");
  if (section && window.location.hash === "#buchung" && link.href === window.location.href) {
    event.preventDefault();
    scrollToAnchor(section);
  }
}

/**
 * Booking links leave the hash scroll to src/lib/anchor-scroll.ts: smooth on
 * the same page, a direct jump on arrival from another page, and a final
 * correction once lazily mounted sections have changed the layout.
 */
export const BOOKING_JUMP = false;
