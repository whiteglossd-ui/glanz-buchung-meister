import { site } from "@/data/site";
import { useEffect, useRef } from "react";

/** Schriftband wie im Sandbox-Nachbau: Umriss-Schrift, die nur beim Scrollen seitlich gleitet. */
const SLOGAN = `${site.slogan} — `;

export function SloganMarquee() {
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = track.current;
    const band = element?.parentElement;
    if (!element || !band || !window.matchMedia) return;

    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    let frame = 0;
    let visible = typeof IntersectionObserver === "undefined";

    const paint = () => {
      frame = 0;
      if (!motion.matches) {
        element.style.transform = "";
        return;
      }
      const top = band.getBoundingClientRect().top;
      element.style.transform = `translate3d(${((top - window.innerHeight) * 0.35).toFixed(1)}px,0,0)`;
    };
    const request = () => {
      if (visible && !frame) frame = requestAnimationFrame(paint);
    };
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((entries) => {
            visible = entries[entries.length - 1].isIntersecting;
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

  return (
    <div className="mq" aria-hidden="true" lang="en">
      <div className="mq__t" ref={track} data-mq="">
        {SLOGAN.repeat(3)}
      </div>
    </div>
  );
}
