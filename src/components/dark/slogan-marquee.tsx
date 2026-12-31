import { SloganBand } from "@/components/slogan-band";
import { useEffect, useRef } from "react";

/** Schriftband wie im Sandbox-Nachbau: Umriss-Schrift, die nur beim Herunterscrollen seitlich gleitet. */

export function SloganMarquee() {
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = track.current;
    const band = element?.parentElement;
    if (!element || !band || !window.matchMedia) return;

    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    let frame = 0;
    let visible = typeof IntersectionObserver === "undefined";
    // Weitester Stand: Beim Zurückscrollen bleibt das Band stehen. Neuer Lauf erst, wenn es unter dem Fenster liegt.
    let reached = Infinity;

    const paint = () => {
      frame = 0;
      if (!motion.matches) {
        element.style.transform = "";
        return;
      }
      reached = Math.min(reached, band.getBoundingClientRect().top);
      element.style.transform = `translate3d(${((reached - window.innerHeight) * 0.35).toFixed(1)}px,0,0)`;
    };
    const request = () => {
      if (visible && !frame) frame = requestAnimationFrame(paint);
    };
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((entries) => {
            const entry = entries[entries.length - 1];
            // Nach einem Sprung von unterhalb nach weit oben meldet der Browser nichts: Kommt das Band
            // danach von unten ins Bild, beginnt der Lauf trotzdem neu.
            if (entry.isIntersecting && !visible && entry.boundingClientRect.top > 0) reached = Infinity;
            visible = entry.isIntersecting;
            if (!visible && entry.boundingClientRect.top >= window.innerHeight) reached = Infinity;
            request();
          });
    observer?.observe(band);
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request, { passive: true });
    motion.addEventListener?.("change", paint);
    paint();

    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      motion.removeEventListener?.("change", paint);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return <SloganBand trackRef={track} />;
}
