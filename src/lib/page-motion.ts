/** Eine Bewegung pro Textblock. Im Ruhezustand hat kein Element einen
 * Animationsstil, auch dann nicht, wenn der Observer nie antwortet. */
const TEXT = "h2, h3, p";
const EXCLUDED = [
  ".reel",
  ".phero",
  ".gallery-intro",
  ".quick-card",
  ".booking-flow",
  "nav",
  "form",
  "button",
  "a",
  "label",
  "details",
  "dialog",
  "[role=dialog]",
  "[aria-live]",
  "[aria-hidden=true]",
  "[hidden]",
  ".sr-only",
  "[data-wg-static]",
].join(",");

function observeText(root: HTMLElement, motion: MediaQueryList, signal: AbortSignal) {
  const compact = window.matchMedia(
    "(max-width: 820px), (max-height: 560px), (hover: none) and (pointer: coarse)",
  );
  const below = new WeakSet<Element>();
  const seen = new WeakSet<Element>();
  const running = new Set<Animation>();

  const stop = () => {
    running.forEach((animation) => animation.cancel());
    running.clear();
  };
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, boundingClientRect: rect } of entries) {
      // Der erste Bericht trennt den sichtbaren Einstieg von späteren
      // Abschnitten, auch bei zurückgesetzter Scrollposition im Verlauf.
      if (!isIntersecting) {
        if (rect.top >= window.innerHeight) below.add(target);
        continue;
      }
      observer.unobserve(target);
      if (seen.has(target)) continue;
      seen.add(target);
      if (
        signal.aborted ||
        motion.matches ||
        !below.has(target) ||
        rect.top < window.innerHeight * 0.55 ||
        target.closest(":target") ||
        target.matches(":focus-within") ||
        target.querySelector("a, button, input")
      )
        continue;

      const paragraph = target.matches("p");
      const small = compact.matches;
      const start: Keyframe = {
        opacity: 0.65,
        transform: `translateY(${small ? 8 : 12}px)`,
      };
      const end: Keyframe = { opacity: 1, transform: "translateY(0)" };
      if (!paragraph) {
        // Nur den oberen Rand der Überschrift freigeben. Kein Zeilen- oder
        // Wort-Splitting und keine Maske nach Ende der Animation.
        start.clipPath = "inset(24% -1em -0.5em)";
        end.clipPath = "inset(-0.5em -1em -0.5em)";
      }
      try {
        const animation = target.animate([start, end], {
          id: "wg-unfold",
          duration: small ? 470 : 550,
          delay: paragraph ? 80 : 0,
          easing: "cubic-bezier(.22, 1, .36, 1)",
          fill: "backwards",
        });
        running.add(animation);
        animation.onfinish = animation.oncancel = () => running.delete(animation);
      } catch {
        // Teilweise unterstützte Keyframes dürfen die Lesbarkeit nicht ändern.
      }
    }
  });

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

function observeBackgrounds(root: HTMLElement, motion: MediaQueryList, signal: AbortSignal) {
  const visible = new Map<HTMLElement, HTMLElement>();
  const progress = document.createElement("div");
  progress.className = "wg-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.appendChild(progress);

  let frame = 0;
  const draw = () => {
    frame = 0;
    if (motion.matches || document.hidden) return;
    const viewport = window.innerHeight;
    const distance = window.scrollY > 0 ? document.documentElement.scrollHeight - viewport : 0;
    const offsets = Array.from(visible, ([frame, el]) => {
      const { top, height } = frame.getBoundingClientRect();
      return { el, value: layerOffset(top, height, viewport).toFixed(4) };
    });
    progress.style.setProperty(
      "--wg-sp",
      distance > 0 ? (window.scrollY / distance).toFixed(4) : "0",
    );
    offsets.forEach(({ el, value }) => el.style.setProperty("--wg-depth", value));
  };
  const request = () => {
    if (!frame && !motion.matches && !signal.aborted) frame = requestAnimationFrame(draw);
  };
  const observer = new IntersectionObserver(
    (entries) => {
      if (signal.aborted) return;
      for (const { target, isIntersecting } of entries) {
        if (!(target instanceof HTMLElement)) continue;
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
    visible.forEach((el) => el.style.removeProperty("--wg-depth"));
    progress.remove();
  });
}

export function observePageMotion(root: HTMLElement) {
  if (typeof IntersectionObserver === "undefined" || typeof window.matchMedia !== "function")
    return;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const controller = new AbortController();
  if (typeof Element.prototype.animate === "function" && typeof MutationObserver !== "undefined")
    observeText(root, motion, controller.signal);
  observeBackgrounds(root, motion, controller.signal);
  return () => controller.abort();
}
