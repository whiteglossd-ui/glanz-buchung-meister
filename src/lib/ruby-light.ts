import { takenOver } from "@/lib/page-reveal";

/**
 * Rubinlicht beim Scrollen (Auftrag 30.12.2026, Vorbild Forge): Ein schmaler roter Streifen läuft
 * Zeile für Zeile durch die Überschrift. Die nächste Zeile beginnt erst, wenn die vorige fertig ist.
 * Auftrag 30.12.2026: Das Licht läuft streng mit dem Scrollen (wie Forge, scrub). Es steht still,
 * sobald nicht gescrollt wird, und läuft beim Zurückscrollen wieder zurück. Keine eigene Zeitsteuerung.
 * Knöpfe und Fotos öffnen sich einmal, wenn sie von unten ins Bild kommen.
 * Ohne Skript und bei reduzierter Bewegung steht alles sofort fertig da; der Text im HTML bleibt unverändert.
 */
const TITLES = "h2, .sh-film__t";
const PARTS = ".btn, .btn-primary, .btn-secondary, .sh-step > img, .sh-ba__stage, .ph-row > figure, .sh-partner a";
/** Schreibweise der Fortschrittswerte in den Testdaten (scroll-motion.test.mjs) bleibt davon unberührt. */
type Line = { x: number; y: number; width: number; height: number };
const measured = new WeakMap<HTMLElement, { key: string; lines: Line[] }>();

/** Sichtbare Textzeilen, gemessen statt aufgeteilt: Suchmaschinen und Vorleser sehen denselben Text. */
function textLines(el: HTMLElement) {
  const key = el.clientWidth + "|" + el.clientHeight + "|" + (el.textContent?.length ?? 0);
  const known = measured.get(el);
  if (known?.key === key) return known.lines;
  const box = el.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(el);
  const rows: { left: number; right: number; top: number; bottom: number }[] = [];
  for (const rect of range.getClientRects()) {
    if (!rect.width) continue;
    const row = rows.find((item) => Math.abs(item.top + item.bottom - rect.top - rect.bottom) < rect.height * 0.7);
    if (!row) rows.push({ left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom });
    else {
      row.left = Math.min(row.left, rect.left);
      row.right = Math.max(row.right, rect.right);
    }
  }
  rows.sort((a, b) => a.top - b.top);
  const lines = rows.map((row, i) => {
    const y = i ? (rows[i - 1].bottom + row.top) / 2 - box.top : 0;
    const end = i < rows.length - 1 ? (row.bottom + rows[i + 1].top) / 2 - box.top : box.height;
    const pad = (row.bottom - row.top) * 0.14;
    return { x: row.left - box.left - pad, y, width: row.right - row.left + pad * 2, height: end - y };
  });
  measured.set(el, { key, lines });
  return lines;
}

export function clearLight(el: HTMLElement) {
  el.removeAttribute("data-lit");
  for (const name of ["background-image", "background-size", "background-position"]) el.style.removeProperty(name);
}

/** progress 0 = alle Zeilen im Dunkeln, 1 = fertig beleuchtet. */
export function paintLight(el: HTMLElement, progress: number) {
  const lines = progress < 1 ? textLines(el) : [];
  if (!lines.length) {
    clearLight(el);
    return;
  }
  const dark = "color-mix(in srgb, var(--lit-ink) 24%, transparent)";
  const images = lines.map((_, i) => {
    const at = -16 + 127 * Math.min(1, Math.max(0, progress * lines.length - i));
    return `linear-gradient(97deg, var(--lit-ink) ${(at - 9).toFixed(2)}%, var(--ruby-run) ${at.toFixed(2)}%, ${dark} ${(at + 9).toFixed(2)}%)`;
  });
  el.setAttribute("data-lit", "");
  el.style.setProperty("background-image", images.join(", "), "important");
  el.style.setProperty("background-size", lines.map((l) => l.width.toFixed(1) + "px " + l.height.toFixed(1) + "px").join(", "), "important");
  el.style.setProperty("background-position", lines.map((l) => l.x.toFixed(1) + "px " + l.y.toFixed(1) + "px").join(", "), "important");
}
const EXCLUDED = "nav, form, dialog, details, [role=dialog], [aria-live], [aria-hidden=true], [hidden], .sr-only, .booking-flow, .consent-banner, [data-wg-static], [data-lack], .pricing-vehicle";

export function observeRubyLight(root: HTMLElement) {
  if (typeof IntersectionObserver === "undefined") return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const controller = new AbortController();
  const { signal } = controller;
  const active = new Set<HTMLElement>();
  const below = new WeakSet<Element>();
  const seen = new WeakSet<Element>();
  let frame = 0;

  const clear = clearLight;
  const request = () => {
    if (!frame && !signal.aborted) frame = requestAnimationFrame(draw);
  };

  function draw() {
    frame = 0;
    if (still.matches) {
      active.forEach(clear);
      return;
    }
    // Attribute erst setzen, wenn React den Bereich übernommen hat.
    if (!takenOver(root)) return;
    const height = window.innerHeight;
    const end = window.scrollY + height >= document.documentElement.scrollHeight - 4;
    // Erst alles messen, dann schreiben. Der Stand kommt nur aus der Scrollposition:
    // 0, sobald die Überschrift unten ins Bild kommt, 1, wenn ihr unterer Rand die Mitte erreicht (Forge).
    const next = [...active].map((el) => {
      const rect = el.getBoundingClientRect();
      const target = end ? 1 : Math.min(1, Math.max(0, (height - rect.top) / (height / 2 + rect.height)));
      return { el, target };
    });
    for (const { el, target } of next) paintLight(el, target);
  }

  const titles = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, boundingClientRect: rect } of entries) {
      const el = target as HTMLElement;
      if (isIntersecting) active.add(el);
      else {
        active.delete(el);
        clear(el);
      }
    }
    request();
  });

  const bar = document.querySelector<HTMLElement>(".mobile-contact")?.offsetHeight ?? 0;
  const parts = new IntersectionObserver((entries) => {
    let order = 0;
    for (const { target, isIntersecting, boundingClientRect: rect } of entries) {
      if (!isIntersecting) {
        if (rect.top > 0) below.add(target);
        continue;
      }
      parts.unobserve(target);
      if (still.matches || !below.has(target) || target.matches(":focus-within")) continue;
      const el = target as HTMLElement;
      el.style.setProperty("--lit-delay", `${Math.min(order++, 5) * 110}ms`);
      el.setAttribute("data-lit-in", "");
      window.setTimeout(() => {
        el.removeAttribute("data-lit-in");
        el.style.removeProperty("--lit-delay");
      }, 2200);
    }
  }, { rootMargin: `0px 0px ${-bar}px 0px` });

  const watch = (scope: ParentNode) => {
    scope.querySelectorAll(TITLES).forEach((el) => {
      if (seen.has(el) || el.closest(EXCLUDED) || el.querySelector("a, button")) return;
      seen.add(el);
      titles.observe(el);
    });
    scope.querySelectorAll(PARTS).forEach((el) => {
      if (seen.has(el) || el.closest(".reel__ch--0, .phero, .pl-hero, form, dialog, details, .booking-flow, .consent-banner")) return;
      seen.add(el);
      parts.observe(el);
    });
  };
  watch(root);
  let queued = 0;
  const additions = new MutationObserver((records) => {
    if (queued || !records.some((record) => record.addedNodes.length)) return;
    queued = requestAnimationFrame(() => {
      queued = 0;
      watch(root);
    });
  });
  additions.observe(root, { subtree: true, childList: true });
  window.addEventListener("scroll", request, { passive: true, signal });
  window.addEventListener("resize", request, { signal });
  window.addEventListener("beforeprint", () => active.forEach(clear), { signal });
  still.addEventListener("change", request, { signal });
  return () => {
    controller.abort();
    cancelAnimationFrame(frame);
    cancelAnimationFrame(queued);
    additions.disconnect();
    titles.disconnect();
    parts.disconnect();
    active.forEach(clear);
  };
}
