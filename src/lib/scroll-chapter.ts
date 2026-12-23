import { syncSmoothScrollPosition } from "@/lib/smooth-scroll";

const IDLE = 160;

/**
 * Feststehende Kapitel (Ablauf, seitwärts laufende Galerie) bewegen sich nur beim Herunterscrollen
 * (Lars, 23.12.2026). Beim Zurückscrollen bleibt der erreichte Stand stehen. Solange das Kapitel feststeht,
 * sieht jede Scrollposition darin gleich aus. Deshalb springt die Seite dann unsichtbar an den Anfang des
 * Kapitels, statt über mehrere Bildschirmhöhen festzuhängen. Wer wieder nach unten will, landet ebenso
 * unsichtbar an der Stelle, die zum erreichten Stand gehört. Aufbau und Höhen bleiben dabei unverändert.
 * Liegt das Kapitel wieder unter dem Fenster, läuft es beim nächsten Weg nach unten von vorn.
 *
 * `draw` bekommt den weitesten Stand von 0 bis 1.
 */
export function scrollChapter(
  section: HTMLElement,
  active: () => boolean,
  draw: (progress: number) => void,
  signal: AbortSignal,
) {
  let reached = 0;
  let lastY = scrollY;
  let up = false;
  let touching = false;
  let pending = 0;
  let idle = 0;

  function place() {
    const { top, height } = section.getBoundingClientRect();
    const length = height - innerHeight;
    return { top, length, pinned: active() && length > 0 && top <= 0 && top >= -length };
  }

  function skip(goingUp: boolean) {
    const { top, length, pinned } = place();
    if (!pinned || section.contains(document.activeElement)) return;
    const move = goingUp ? top : top + reached * length;
    if (goingUp ? move > -1 : move < 1) return;
    scrollTo({ top: scrollY + move, behavior: "instant" });
    lastY = scrollY;
    syncSmoothScrollPosition();
  }

  function update() {
    pending = 0;
    // Ein Sprung nach oben (Link, Bildlaufleiste) ist kein Zurückscrollen: Das Kapitel zeigt den Stand der neuen Stelle.
    const jumped = lastY - scrollY > innerHeight;
    if (scrollY !== lastY) up = scrollY < lastY;
    lastY = scrollY;
    const { top, length } = place();
    if (!active()) {
      reached = 0;
      return;
    }
    if (top >= innerHeight || jumped) reached = 0;
    if (top < innerHeight) reached = Math.max(reached, Math.min(1, Math.max(0, -top / Math.max(1, length))));
    draw(reached);
  }

  const request = () => {
    if (!pending && !signal.aborted) pending = requestAnimationFrame(update);
  };
  const waitForRest = () => {
    clearTimeout(idle);
    idle = window.setTimeout(() => { if (!touching) skip(up); }, IDLE);
  };
  const touch = (event: TouchEvent) => {
    touching = event.touches.length > 0;
    if (!touching) waitForRest();
  };

  addEventListener("scroll", () => { request(); waitForRest(); }, { passive: true, signal });
  addEventListener("resize", request, { signal });
  // Mausrad: vor dem sanften Scrollen springen, damit schon der erste Dreh die Seite bewegt.
  addEventListener("wheel", (event) => {
    if (event.deltaY && !event.ctrlKey) skip(event.deltaY < 0);
  }, { passive: true, capture: true, signal });
  for (const type of ["touchstart", "touchend", "touchcancel"] as const)
    addEventListener(type, touch, { passive: true, signal });
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(pending);
    clearTimeout(idle);
  }, { once: true });
  request();
}
