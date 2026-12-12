import type { AnyRouter } from "@tanstack/react-router";
import { lenisScrollTo, syncSmoothScrollPosition } from "./smooth-scroll.ts";

/**
 * In-page anchors (Inhaberauftrag 28.11.2026): every menu, "Buchen" and
 * "Weiter" link scrolls smoothly to its section and stops below the fixed
 * header. The offset lives in CSS only (html scroll-padding-top, see
 * src/styles/site-polish.css); Lenis and native scrolling both read it.
 *
 * Sections above the target can still change height while the page scrolls
 * (lazy booking form, reviews, images). After the motion ends the target is
 * measured again and, if it moved, placed exactly without animation.
 */

let run = 0;
let lastTarget: Element | null = null;
let lastStart = -Infinity;
let keepNext = false;

const now = () => (typeof performance === "undefined" ? Date.now() : performance.now());

function reducedMotion() {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Gap between the viewport top and the target the CSS asks for. */
export function anchorGap(target: Element) {
  const pad = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
  const margin = Number.parseFloat(getComputedStyle(target).scrollMarginTop);
  return (Number.isFinite(pad) ? pad : 0) + (Number.isFinite(margin) ? margin : 0);
}

function misplaced(target: Element) {
  const rect = target.getBoundingClientRect?.();
  if (!rect) return false;
  const gap = anchorGap(target);
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  // At the end of the page a short last section cannot reach the top.
  if (window.scrollY >= maxScroll - 1 && rect.top > gap) return false;
  return Math.abs(rect.top - gap) > 3;
}

function place(target: HTMLElement, smooth: boolean, done: () => void, native = false) {
  if (!native && lenisScrollTo(target, { immediate: !smooth, onComplete: done })) return;
  target.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "instant" });
  // Lenis follows native scrolling by itself; a restart would cut a smooth scroll short.
  if (!smooth) syncSmoothScrollPosition();
  done();
}

/** Calls back once the page has stopped moving (or after 2.5 s). */
function whenStill(id: number, callback: () => void) {
  if (typeof requestAnimationFrame !== "function") return;
  const started = now();
  let lastY = window.scrollY;
  let still = 0;
  const tick = () => {
    if (run !== id) return;
    const y = window.scrollY;
    still = Math.abs(y - lastY) < 0.5 ? still + 1 : 0;
    lastY = y;
    if (still >= 6 || now() - started > 2500) callback();
    else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** A wheel, touch or key press by the visitor ends all pending corrections. */
function releaseOnUserInput(id: number) {
  const events = ["wheel", "touchstart", "keydown"] as const;
  const stop = () => {
    if (run === id) run++;
    for (const name of events) window.removeEventListener(name, stop);
  };
  for (const name of events) window.addEventListener(name, stop, { passive: true, once: true });
  return stop;
}

/**
 * Scroll to an in-page target below the fixed header; smooth unless reduced motion.
 * `settle: false` skips the later re-measuring, e.g. for form steps whose layout
 * above the heading cannot change; it then never moves the page after the motion.
 * Such short in-form jumps also scroll natively instead of through Lenis: a Lenis
 * animation ignores every other scroll until it ends, a native smooth scroll
 * yields to the visitor (and to Lenis, which follows native scrolling).
 */
export function scrollToAnchor(
  target: HTMLElement,
  { smooth = true, settle = true }: { smooth?: boolean; settle?: boolean } = {},
) {
  // One click can reach this twice (booking focus helper and the global listener).
  if (lastTarget === target && now() - lastStart < 150) return;
  lastTarget = target;
  lastStart = now();
  const id = ++run;
  const animate = smooth && !reducedMotion();
  const release = releaseOnUserInput(id);
  let checks = 0;
  // Where this jump left the page. If anything else scrolls afterwards (the
  // visitor, the keyboard, another script), the correction steps aside.
  let settledY = Number.NaN;
  const verify = () => {
    if (run !== id) return;
    if (Number.isNaN(settledY)) settledY = window.scrollY;
    if (Math.abs(window.scrollY - settledY) > 2) {
      release();
      return;
    }
    try {
      if (misplaced(target)) place(target, false, () => {});
      settledY = window.scrollY;
    } catch {
      release();
      return;
    }
    // Lazy sections can mount a little later; check twice more, then stop.
    if (++checks < 3) setTimeout(verify, 450);
    else release();
  };
  place(target, animate, () => {
    if (!settle) return release();
    // An instant jump has already arrived: any later movement is someone else's.
    if (!animate) settledY = window.scrollY;
    whenStill(id, verify);
  }, !animate || !settle);
}

/**
 * The next router navigation keeps the viewport (e.g. booking mode switch).
 * With `pin`, that element also stays at its viewport position while the
 * swapped panel mounts and changes the page height; a wheel, touch or key
 * press by the visitor ends the hold at once.
 */
export function keepScrollOnNextNavigation(pin?: HTMLElement, holdMs = 1500) {
  keepNext = true;
  if (!pin || typeof requestAnimationFrame !== "function") return;
  const id = ++run;
  const release = releaseOnUserInput(id);
  const top = pin.getBoundingClientRect().top;
  const started = now();
  const tick = () => {
    if (run !== id || !pin.isConnected) {
      release();
      return;
    }
    const drift = pin.getBoundingClientRect().top - top;
    if (Math.abs(drift) > 0.5) {
      window.scrollBy({ top: drift, behavior: "instant" });
      syncSmoothScrollPosition();
    }
    if (now() - started < holdMs) requestAnimationFrame(tick);
    else release();
  };
  requestAnimationFrame(tick);
}

/**
 * Native fragment links move the sequential focus point to their target. When
 * this module takes such a link over, it does the same, without a second scroll,
 * so the next Tab continues inside the chosen section (Review PR #43).
 */
function focusTarget(target: HTMLElement) {
  // A dedicated handler (e.g. the booking heading) may already have placed focus there.
  if (document.activeElement && target.contains(document.activeElement)) return;
  const focusable = target.matches("a[href], button, input, select, textarea, summary, [tabindex]");
  if (!focusable) target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
}

function hashTarget(hash: string) {
  if (!hash) return null;
  let id = hash;
  try {
    id = decodeURIComponent(hash);
  } catch {
    // A literal % can itself be part of an element ID.
  }
  const target = document.getElementById(id);
  return target?.closest<HTMLElement>("#anfrage-heading") ?? target;
}

/**
 * On arrival, the browser can align a fragment before the gallery and lazy
 * sections have their final height. Keep the requested position through those
 * initial resizes until the visitor takes control.
 */
function alignArrivalFragment() {
  const { href, hash } = location;
  if (!hash) return () => {};

  const controller = new AbortController();
  let frame = 0;
  let timer = 0;
  let delay = 100;
  const align = () => {
    frame = 0;
    if (location.href !== href) return stop();
    const target = hashTarget(hash.slice(1));
    if (target && misplaced(target)) place(target, false, () => {}, true);
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(align);
  };
  // Resource loads and viewport resizes cover the gallery. A few spaced
  // checks also catch lazy React sections without observing the whole body,
  // whose layout can change as a consequence of the scroll itself.
  const check = () => {
    schedule();
    timer = window.setTimeout(check, delay);
    delay = Math.min(delay * 2, 2000);
  };
  const timeout = window.setTimeout(stop, 8000);
  function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    clearTimeout(timeout);
    controller.abort();
  }
  for (const event of ["pointerdown", "touchstart", "wheel", "keydown", "hashchange", "popstate", "pagehide"]) {
    window.addEventListener(event, stop, { capture: true, passive: true, signal: controller.signal });
  }
  window.addEventListener("load", schedule, { capture: true, signal: controller.signal });
  window.addEventListener("resize", schedule, { signal: controller.signal });
  check();
  return stop;
}

/**
 * Router Links (hashScrollIntoView: false, see src/router.tsx) and plain
 * `href="#…"` anchors both end here, so every jump uses the same offset and motion.
 */
export function bindAnchorNavigation(router: AnyRouter) {
  let frame = 0;
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  let stopArrival = navigation && navigation.type !== "navigate" ? () => {} : alignArrivalFragment();
  const unsubscribe = router.subscribe("onRendered", (event) => {
    const keep = keepNext;
    keepNext = false;
    const hash = event.toLocation.hash;
    if (event.fromLocation && event.hrefChanged) stopArrival();
    if (event.fromLocation && event.pathChanged) ++run;
    cancelAnimationFrame(frame);
    if (event.fromLocation && event.pathChanged && !hash) {
      // Reset both native scrolling and any residual smooth-scroll momentum.
      window.scrollTo({ left: 0, top: 0, behavior: "instant" });
      syncSmoothScrollPosition();
      return;
    }
    if (!hash || keep) return;
    // Same address again: the click listener below scrolls.
    if (event.fromLocation && !event.hrefChanged) return;
    const arrival = !event.fromLocation || event.pathChanged;
    frame = requestAnimationFrame(() => {
      const target = hashTarget(hash);
      if (!target) {
        if (event.pathChanged) window.scrollTo({ top: 0, behavior: "instant" });
        return;
      }
      // Follow navigated links with keyboard focus too. A first visit keeps the consent controls.
      if (event.fromLocation && target.id !== "buchung" && !target.hasAttribute("aria-hidden") &&
          !document.querySelector(".consent-banner")) focusTarget(target);
      // A new page jumps directly to its section; on the same page it glides.
      scrollToAnchor(target, { smooth: !arrival });
      if (event.fromLocation && event.pathChanged) stopArrival = alignArrivalFragment();
    });
  });

  const onClick = (event: MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!(link instanceof HTMLAnchorElement)) return;
    if ((link.target && link.target !== "_self") || link.hasAttribute("download")) return;
    if (link.hasAttribute("data-keep-scroll")) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
    const target = hashTarget(url.hash.slice(1));
    if (!target) return;
    if (url.href === location.href) {
      // Router links can already have handled this click without changing the address.
      // scrollToAnchor deduplicates a jump also issued by the booking focus helper.
      // The router does not scroll for an unchanged address.
      event.preventDefault();
      focusTarget(target);
      scrollToAnchor(target);
      return;
    }
    // A router Link already navigates; onRendered scrolls.
    if (event.defaultPrevented || url.search !== location.search) return;
    event.preventDefault();
    focusTarget(target);
    void router.navigate({
      to: ".",
      search: true,
      hash: url.hash.slice(1),
      resetScroll: false,
      hashScrollIntoView: false,
    });
  };
  document.addEventListener("click", onClick);
  return () => {
    unsubscribe();
    stopArrival();
    cancelAnimationFrame(frame);
    document.removeEventListener("click", onClick);
  };
}
