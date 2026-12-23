/** Eine Bewegung pro Textblock. Im Ruhezustand hat kein Element einen
 * Animationsstil, auch dann nicht, wenn der Observer nie antwortet. */
// Auch die Schritttitel, Rubrikzeilen und Vergleichsbegriffe sind eigenständige
// Überschriften. Nur den Text animieren, nie die umgebende Karte.
const TITLES = "h2, h3, dt, .h3, p.label--rule, p.kicker, p.pl-facts__t";
const TEXT = `${TITLES}, p`;
const CONTROLS = "a, button, input, select, textarea, [role=button], [role=link], [role=tab]";
const EXCLUDED = [
  ".reel__ch--0",
  ".phero",
  ".pl-hero",
  ".gallery-intro",
  ".quick-card",
  ".booking-flow",
  "nav",
  "form",
  CONTROLS,
  "label",
  "details",
  "dialog",
  "[role=dialog]",
  "[aria-live]",
  "[aria-hidden=true]",
  "[hidden]",
  ".sr-only",
  "[data-wg-static]",
  // Diese Blöcke der Startseite bewegt sandbox-home-motion als Ganzes.
  ".sh-stmt",
  ".sh-steps",
  ".sh-pkg",
  ".sh-pk__note",
  ".sh-stp",
].join(",");

type SplitWords = (title: HTMLElement) => { words: HTMLElement[]; restore: () => void } | undefined;

function observeText(
  root: HTMLElement,
  motion: MediaQueryList,
  signal: AbortSignal,
  splitWords?: SplitWords,
) {
  const compact = window.matchMedia(
    "(max-width: 820px), (max-height: 560px), (hover: none) and (pointer: coarse)",
  );
  const below = new WeakSet<Element>();
  const seen = new WeakSet<Element>();
  const running = new Set<Animation>();
  const splits = new Set<() => void>();
  // Beim langsamen Scrollen soll die Entfaltung erst oberhalb der festen
  // Schnellnavigation beginnen. Einmal messen, nicht bei jedem Scrollschritt.
  const barHeight = document.querySelector<HTMLElement>(".mobile-contact")?.offsetHeight ?? 0;

  const stop = () => {
    running.forEach((animation) => animation.cancel());
    running.clear();
    splits.forEach((restore) => restore());
    splits.clear();
  };
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, boundingClientRect: rect, rootBounds } of entries) {
      // Der erste Bericht trennt den sichtbaren Einstieg von späteren
      // Abschnitten, auch bei zurückgesetzter Scrollposition im Verlauf.
      if (!isIntersecting) {
        if (rect.top >= (rootBounds?.bottom ?? window.innerHeight)) below.add(target);
        continue;
      }
      observer.unobserve(target);
      if (seen.has(target)) continue;
      seen.add(target);
      const title = target.matches(TITLES);
      if (
        signal.aborted ||
        motion.matches ||
        !below.has(target) ||
        rect.top < window.innerHeight * (title ? 0.35 : 0.55) ||
        target.closest(":target") ||
        target.matches(":focus-within") ||
        target.querySelector(CONTROLS)
      )
        continue;

      const small = compact.matches;
      // Kräftiger Auftritt auf allen Seiten (Inhaberauftrag 22.12.2026), nur der
      // Buchungsbereich bleibt ruhig. Titel fahren hinter einer Maske hoch.
      const bold = !target.closest(".sh-end");
      const rise = title ? (small ? 9 : 14) : (small ? 8 : 12);
      const start: Keyframe = { opacity: 0.65, transform: `translateY(${rise}px)` };
      const end: Keyframe = { opacity: 1, transform: "translateY(0)" };
      if (bold) {
        start.opacity = 0;
        start.transform = title ? "translateY(1.1em)" : "translateY(28px)";
        if (title) {
          // Die Unterkante der Maske bleibt stehen, während der Titel hochfährt.
          start.clipPath = "inset(-0.5em -1em 1.1em)";
          end.clipPath = "inset(-0.5em -1em -0.5em)";
        }
      } else if (title) {
        // Die Maske bleibt auch bei mehrzeiligen Titeln kürzer als eine Zeile.
        // Der Text selbst bleibt ungeteilt und nach dem Auftritt ohne Maske.
        start.clipPath = "inset(0.55em -1em -0.5em)";
        end.clipPath = "inset(-0.5em -1em -0.5em)";
        start.transformOrigin = end.transformOrigin = "50% 100%";
        start.transform += ` perspective(900px) rotateX(${small ? -1.5 : -2}deg)`;
        end.transform += " perspective(900px) rotateX(0deg)";
      }
      const split = bold && target.matches("h2") ? splitWords?.(target as HTMLElement) : undefined;
      if (split) splits.add(split.restore);
      const parts = split?.words ?? [target];
      try {
        parts.forEach((part, index) => {
          const animation = part.animate([start, end], {
            id: "wg-unfold",
            duration: bold ? (title ? 1050 : 900) : small ? 520 : 610,
            delay: title ? Math.min(index, 12) * 35 : 80,
            easing: bold ? "cubic-bezier(.23, 1, .32, 1)" : "cubic-bezier(.22, .72, .36, 1)",
            fill: "backwards",
          });
          running.add(animation);
          animation.onfinish = animation.oncancel = () => {
            running.delete(animation);
            if (!split || index < parts.length - 1) return;
            split.restore();
            splits.delete(split.restore);
          };
        });
      } catch {
        split?.restore();
        // Teilweise unterstützte Keyframes dürfen die Lesbarkeit nicht ändern.
      }
    }
  }, { rootMargin: `0px 0px ${-barHeight}px 0px` });

  function watch(el: Element) {
    if (!seen.has(el) && !el.closest(EXCLUDED)) observer.observe(el);
  }
  root.querySelectorAll(TEXT).forEach(watch);
  // Bei einem SPA-Wechsel kann der Inhalt später als die Hülle eintreffen.
  const additions = new MutationObserver((records) => {
    for (const record of records) {
      record.addedNodes.forEach((node) => {
        if (!(node instanceof Element)) return;
        if (node.matches(TEXT)) watch(node);
        node.querySelectorAll(TEXT).forEach(watch);
      });
    }
  });
  additions.observe(root, { subtree: true, childList: true });
  for (const event of [
    "beforeprint",
    "hashchange",
    "popstate",
    "pagehide",
    "focusin",
    "beforematch",
  ]) {
    window.addEventListener(event, stop, { capture: true, signal });
  }
  motion.addEventListener("change", stop, { signal });
  signal.addEventListener("abort", () => {
    additions.disconnect();
    observer.disconnect();
    stop();
  });
}

/** Normierter Versatz von −1 bis +1. Der CSS-Überstand entspricht genau
 * dem halben Gesamtweg und gilt nur für dekorative Bildflächen. */
export function layerOffset(top: number, height: number, viewport: number) {
  const progress = (viewport - top) / (height + viewport);
  return Math.max(-1, Math.min(1, progress * 2 - 1));
}

/** Seitenkopf: Beim Herunterscrollen folgt der Ausstieg der Position. Beim Zurückscrollen gibt es keine
 * Bewegung (Lars, 23.12.2026): Der Kopf steht schon wieder in Ruhe, bevor er ins Bild kommt. Nur wer noch
 * mitten im Kopf umkehrt, sieht ihn kurz weich in die Ruhelage gehen statt springen. */
export function exitOnScrollDown(current: number, natural: number, up: boolean) {
  const target = up || natural >= 1 ? 0 : natural;
  if (natural >= 1 || (!up && Math.abs(target - current) < 0.12)) return target;
  const next = current + (target - current) * 0.2;
  return Math.abs(target - next) < 0.01 ? target : next;
}

function observeBackgrounds(root: HTMLElement, motion: MediaQueryList, signal: AbortSignal) {
  const visible = new Map<HTMLElement, HTMLElement>();
  const progress = document.createElement("div");
  progress.className = "wg-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.appendChild(progress);

  let frame = 0;
  let lastY = window.scrollY;
  let up = false;
  // Weitester Stand je Bildfläche: Beim Zurückscrollen bleiben die Hintergründe stehen.
  const reached = new WeakMap<HTMLElement, number>();
  const exits = new WeakMap<HTMLElement, number>();
  const draw = () => {
    frame = 0;
    if (motion.matches || document.hidden) return;
    const viewport = window.innerHeight;
    if (window.scrollY !== lastY) up = window.scrollY < lastY;
    lastY = window.scrollY;
    let settling = false;
    const distance = window.scrollY > 0 ? document.documentElement.scrollHeight - viewport : 0;
    const offsets = Array.from(visible, ([frame, el]) => {
      const { top, height } = frame.getBoundingClientRect();
      const value = Math.max(reached.get(frame) ?? -1, layerOffset(top, height, viewport));
      reached.set(frame, value);
      const natural = Math.min(1, Math.max(0, -top / Math.max(1, height)));
      const exit = exitOnScrollDown(exits.get(frame) ?? 0, natural, up);
      exits.set(frame, exit);
      if (frame.matches(".phero") && exit !== (up || natural >= 1 ? 0 : natural)) settling = true;
      return { frame, el, value: value.toFixed(4), exit: exit.toFixed(3) };
    });
    // Die feine Fortschrittslinie zeigt sich nur auf dem Weg nach unten.
    progress.style.opacity = up ? "0" : "";
    progress.style.setProperty(
      "--wg-sp",
      distance > 0 ? (window.scrollY / distance).toFixed(4) : "0",
    );
    offsets.forEach(({ frame, el, value, exit }) => {
      el.style.setProperty("--wg-depth", value);
      // Seitenkopf der Unterseiten: Bild und Text verlassen das Fenster versetzt.
      if (frame.matches(".phero")) frame.style.setProperty("--sh-p", exit);
    });
    if (settling) request();
  };
  const request = () => {
    if (!frame && !motion.matches && !signal.aborted) frame = requestAnimationFrame(draw);
  };
  const observer = new IntersectionObserver(
    (entries) => {
      if (signal.aborted) return;
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!(target instanceof HTMLElement)) continue;
        // Liegt die Fläche wieder unter dem Fenster, beginnt der nächste Weg nach unten von vorn.
        if (!isIntersecting && boundingClientRect.top >= window.innerHeight) reached.delete(target);
        if (isIntersecting) {
          const image = target.querySelector<HTMLElement>(
            ".reel__poster, .phero__shade, .atmo img, .pin__img",
          );
          if (image) visible.set(target, image);
        } else {
          visible.get(target)?.style.removeProperty("--wg-depth");
          visible.delete(target);
        }
      }
      request();
    },
    { rootMargin: "48px 0px" },
  );
  const frames = root.querySelectorAll<HTMLElement>(".reel, .phero, .atmo, .pin__stick");
  frames.forEach((el) => observer.observe(el));
  window.addEventListener("scroll", request, { passive: true, signal });
  window.addEventListener("resize", request, { signal });
  document.addEventListener("visibilitychange", request, { signal });
  motion.addEventListener("change", request, { signal });
  request();
  signal.addEventListener("abort", () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    visible.forEach((el, frame) => {
      el.style.removeProperty("--wg-depth");
      frame.style.removeProperty("--sh-p");
    });
    progress.remove();
  });
}

export function observePageMotion(root: HTMLElement, splitWords?: SplitWords) {
  if (typeof IntersectionObserver === "undefined" || typeof window.matchMedia !== "function")
    return;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const controller = new AbortController();
  if (typeof Element.prototype.animate === "function" && typeof MutationObserver !== "undefined")
    observeText(root, motion, controller.signal, splitWords);
  observeBackgrounds(root, motion, controller.signal);
  return () => controller.abort();
}
