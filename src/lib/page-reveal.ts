/**
 * Scroll-Auftritte für alle öffentlichen Seiten (Inhaberauftrag 22.12.2026):
 * Überschriften fahren Wort für Wort hoch, Bilder öffnen sich, Listen steigen
 * gestaffelt auf. Jeder Auftritt läuft einmal und nur beim Herunterscrollen.
 * Kein Ausgangszustand steht im CSS: ohne Skript, im Server-HTML und für
 * Suchmaschinen ist alles sofort sichtbar. Texte, Größen und Abstände bleiben.
 */
const EASE_OUT = "cubic-bezier(.23, 1, .32, 1)";
const EASE_IN_OUT = "cubic-bezier(.77, 0, .175, 1)";

const CLEAR = "rgba(0, 0, 0, 0)";

function textNodes(root: Node) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  return nodes;
}

/** Hat React den Bereich nach dem Laden schon übernommen? React markiert jedes Element,
 * sobald es samt Inhalt abgeglichen ist, den umgebenden Bereich also zuletzt. Eine
 * Wortkopie davor wäre für React ein fremdes Element: Es meldet Fehler 418 und baut die
 * Seite neu auf (langsame Handys, sofortiges Scrollen). Ändert React den Namen der
 * Markierung, bewegt sich die Überschrift nur als Ganzes. */
export function takenOver(area: Element | null) {
  return Boolean(area && Object.keys(area).some((key) => key.startsWith("__reactFiber$")));
}

/** Legt für die Dauer des Auftritts eine Kopie der Überschrift in Wörtern über
 * das unsichtbare Original. Das Original bleibt an seinem Platz: React, Screenreader
 * und Suchmaschinen sehen immer denselben Text. Bricht die Kopie anders um als das
 * Original, entfällt sie und die Überschrift bewegt sich als Ganzes. */
export function splitWords(title: HTMLElement) {
  if (!takenOver(title.closest("main"))) return;
  const boxes: DOMRect[] = [];
  const range = document.createRange();
  for (const node of textNodes(title)) {
    for (const match of node.data.matchAll(/\S+/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const rects = range.getClientRects();
      if (rects.length !== 1) return;
      boxes.push(rects[0]);
    }
  }
  if (boxes.length < 2) return;

  const style = getComputedStyle(title);
  const copy = document.createElement("span");
  copy.setAttribute("aria-hidden", "true");
  copy.append(...[...title.childNodes].map((node) => node.cloneNode(true)));
  copy.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
  const words: HTMLElement[] = [];
  for (const node of textNodes(copy)) {
    const parts = document.createDocumentFragment();
    for (const part of node.data.split(/(\s+)/)) {
      if (!part.trim()) {
        parts.append(part);
        continue;
      }
      const word = document.createElement("span");
      word.style.display = "inline-block";
      word.textContent = part;
      words.push(word);
      parts.append(word);
    }
    node.replaceWith(parts);
  }
  copy.style.cssText = `position:absolute;inset:0;display:block;padding:${style.padding};pointer-events:none;-webkit-text-fill-color:${style.color}`;
  const previous = title.getAttribute("style");
  const restore = () => {
    copy.remove();
    if (previous === null) title.removeAttribute("style");
    else title.setAttribute("style", previous);
  };
  if (style.position === "static") title.style.position = "relative";
  title.style.setProperty("-webkit-text-fill-color", CLEAR);
  // Erst prüfen, ob das Original wirklich verdeckt ist, dann die Kopie einhängen.
  const visible = [...title.querySelectorAll("*")].some(
    (el) => getComputedStyle(el).getPropertyValue("-webkit-text-fill-color") !== CLEAR,
  );
  title.append(copy);
  const moved = words.length !== boxes.length || words.some((word, i) => {
    const rect = word.getBoundingClientRect();
    return Math.abs(rect.left - boxes[i].left) > 2 || Math.abs(rect.top + rect.height / 2 - boxes[i].top - boxes[i].height / 2) > 4;
  });
  if (visible || moved) {
    restore();
    return;
  }
  return { words, restore };
}

const STILL = [
  // Eigene Bewegung oder eigene Bedienung.
  ".reel", ".phero", ".pl-hero", ".sbs__bg", ".atmo", ".pin__stick", ".sh-stmt", ".sh-pin", ".sh-hs",
  ".paint-comparison", ".compare-slider", ".sh-end", ".booking-flow", ".quick-card",
  "nav", "form", "dialog", "[role=dialog]", "[aria-live]", "[hidden]", ".sr-only", "[data-wg-static]",
].join(",");
// Karten der Startseite bewegt sandbox-home-motion bereits als Ganzes.
const HOME_BLOCKS = ".sh-tabs, .sh-pkg, .sh-pk__note, .sh-partner, .sh-stp, .sh-cta, .sh-acc, .sh-loc__switch";
const BLOCKS = "li, details, dl > div";
// Diese Teile haben im Block schon ihren eigenen Auftritt.
const OWN_MOTION = "h2, h3, p, img, dt, .h3";

export function observeReveals(root: HTMLElement) {
  if (typeof IntersectionObserver === "undefined" || typeof Element.prototype.animate !== "function") return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce), (max-height: 560px)");
  const controller = new AbortController();
  const { signal } = controller;
  const below = new WeakSet<Element>();
  const armed = new Map<Element, Animation>();
  const running = new Set<Animation>();
  const stop = () => {
    armed.forEach((animation) => animation.cancel());
    running.forEach((animation) => animation.cancel());
    armed.clear();
    running.clear();
  };

  // Bilder: kurz vor dem Einlaufen vorbereiten, erst im Fenster öffnen. So
  // springt nie ein bereits sichtbarer Bildstreifen zurück.
  const open = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      open.unobserve(target);
      const animation = armed.get(target);
      if (!animation) continue;
      armed.delete(target);
      running.add(animation);
      animation.play();
    }
  }, { rootMargin: "0px 0px -14% 0px" });
  const arm = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, boundingClientRect: rect } of entries) {
      if (!isIntersecting) {
        if (rect.top >= window.innerHeight) below.add(target);
        continue;
      }
      arm.unobserve(target);
      if (still.matches || !below.has(target) || rect.top < window.innerHeight * 0.8) continue;
      if (rect.width < 160 || rect.height < 110) continue;
      const animation = target.animate(
        [
          { clipPath: "inset(12% 6% round 18px)", transform: "scale(1.08)" },
          { clipPath: "inset(0% 0% round 0px)", transform: "scale(1)" },
        ],
        { id: "wg-open", duration: 1200, easing: EASE_IN_OUT, fill: "backwards" },
      );
      animation.pause();
      animation.onfinish = animation.oncancel = () => running.delete(animation);
      armed.set(target, animation);
      open.observe(target);
    }
  }, { rootMargin: "0px 0px 12% 0px" });

  const rise = new IntersectionObserver((entries) => {
    let order = 0;
    for (const { target, isIntersecting, boundingClientRect: rect } of entries) {
      if (!isIntersecting) {
        if (rect.top >= window.innerHeight) below.add(target);
        continue;
      }
      rise.unobserve(target);
      if (
        still.matches || !below.has(target) || rect.top < window.innerHeight * 0.55 ||
        target.matches(":focus-within") || target.closest(":target")
      ) continue;
      const animation = target.animate(
        [{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "translateY(0)" }],
        { id: "wg-rise", duration: 800, delay: Math.min(order++, 6) * 60, easing: EASE_OUT, fill: "backwards" },
      );
      running.add(animation);
      animation.onfinish = animation.oncancel = () => running.delete(animation);
    }
  });

  const seen = new WeakSet<Element>();
  const watch = (scope: ParentNode) => {
    scope.querySelectorAll("img").forEach((image) => {
      if (seen.has(image) || image.closest(STILL)) return;
      seen.add(image);
      arm.observe(image);
    });
    scope.querySelectorAll(BLOCKS).forEach((block) => {
      if (seen.has(block) || block.closest(STILL) || block.closest(HOME_BLOCKS)) return;
      if (block.parentElement?.closest(BLOCKS)) return;
      if (block.tagName !== "DETAILS" && block.querySelector(OWN_MOTION)) return;
      seen.add(block);
      rise.observe(block);
    });
  };
  watch(root);
  // Nachgeladene Abschnitte und Filter der Fotogalerie.
  let queued = 0;
  const additions = new MutationObserver((records) => {
    if (queued || !records.some((record) => record.addedNodes.length)) return;
    queued = requestAnimationFrame(() => {
      queued = 0;
      watch(root);
    });
  });
  additions.observe(root, { subtree: true, childList: true });
  for (const event of ["beforeprint", "pagehide", "hashchange", "popstate", "beforematch"])
    window.addEventListener(event, stop, { capture: true, signal });
  still.addEventListener("change", stop, { signal });
  return () => {
    controller.abort();
    cancelAnimationFrame(queued);
    additions.disconnect();
    for (const observer of [arm, open, rise]) observer.disconnect();
    stop();
  };
}
