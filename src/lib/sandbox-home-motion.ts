import { exitOnScrollDown } from "@/lib/page-motion";
import { scrollChapter } from "@/lib/scroll-chapter";

/**
 * Scrollgekoppelte Kapitel der Startseite im Sandbox-Aufbau (15.12.2026):
 * Hero-Ausstieg, Statement Wort für Wort, Ablauf als fixiertes Kapitel,
 * horizontale Galerie, Hintergrund-Parallaxe und Auftritt der Pakete.
 * Alles läuft nur beim Herunterscrollen. Beim Zurückscrollen bleibt der erreichte Stand stehen.
 * Nur Klassen und transform werden gesetzt; ohne Bewegung (reduced motion)
 * oder in flachen Fenstern zeigt das CSS alle Inhalte statisch.
 */
export function sandboxHomeMotion(root: HTMLElement, signal: AbortSignal) {
  const still = matchMedia("(prefers-reduced-motion: reduce), (max-height: 560px)");
  const wide = matchMedia("(min-width: 900px)");
  const stmt = root.querySelector<HTMLElement>(".sh-stmt");
  const words = stmt ? [...stmt.querySelectorAll<HTMLElement>(".sh-word")] : [];
  const stmtP = stmt?.querySelector<HTMLElement>(".sh-stmt__p");
  const pin = root.querySelector<HTMLElement>(".sh-pin");
  const steps = pin ? [...pin.querySelectorAll<HTMLElement>(".sh-step")] : [];
  const bars = pin ? [...pin.querySelectorAll<HTMLElement>(".sh-prog i")] : [];
  const shots = pin ? [...pin.querySelectorAll<HTMLElement>(".sh-shots img")] : [];
  const hs = root.querySelector<HTMLElement>(".sh-hs");
  const track = hs?.querySelector<HTMLElement>(".sh-track");
  const hsBar = hs?.querySelector<HTMLElement>(".sh-hs__bar i");
  const hero = root.querySelector<HTMLElement>(".reel__ch--0");
  const backdrops = [...root.querySelectorAll<HTMLElement>(".sbs__bg")].flatMap((frame) => {
    const image = frame.querySelector<HTMLElement>("img");
    return image ? [{ frame, image }] : [];
  });
  let pending = 0;
  let dist = 0;
  let lastY = scrollY;
  let up = false;
  let exit = 0;
  let read = 0;
  const depth = new Map<HTMLElement, number>();

  const progress = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
  };

  // Die Höhe des Abschnitts legt das CSS fest (Spurbreite aus dem Markup); hier wird sie nur gelesen.
  const hsIn = hs?.querySelector<HTMLElement>(".sh-hs__in");
  function measure() {
    if (!hs || !track || !hsIn) return;
    if (still.matches || !wide.matches) {
      track.style.transform = "";
      dist = 0;
      return;
    }
    dist = Math.max(0, hs.offsetHeight - hsIn.offsetHeight);
  }
  function drawTrack(p: number) {
    if (!track || dist <= 0) return;
    track.style.transform = `translate3d(${-p * dist}px,0,0)`;
    if (hsBar) hsBar.style.transform = `scaleX(${p})`;
  }
  function drawSteps(p: number) {
    const index = Math.min(steps.length - 1, Math.floor(p * steps.length));
    steps.forEach((s, i) => s.classList.toggle("on", i === index));
    bars.forEach((b, i) => b.classList.toggle("on", i <= index));
    shots.forEach((img, i) => img.classList.toggle("on", i <= index));
  }

  function update() {
    pending = 0;
    if (still.matches) {
      words.forEach((w) => w.classList.add("on"));
      stmtP?.classList.add("on");
      steps.forEach((s) => s.classList.add("on"));
      hero?.style.removeProperty("--sh-p");
      backdrops.forEach(({ image }) => { image.style.transform = ""; });
      return;
    }
    if (scrollY !== lastY) up = scrollY < lastY;
    lastY = scrollY;
    let settling = false;
    // Hero: Das CSS zoomt das Bild zurück und blendet den Text aus.
    if (hero) {
      const natural = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / Math.max(1, hero.offsetHeight)));
      exit = exitOnScrollDown(exit, natural, up);
      settling = exit !== (up || natural >= 1 ? 0 : natural);
      hero.style.setProperty("--sh-p", exit.toFixed(3));
    }
    // Grauschleier-Bilder laufen langsamer als der Inhalt (nur dekorative Flächen).
    for (const { frame, image } of backdrops) {
      const { top, bottom, height } = frame.getBoundingClientRect();
      if (top > innerHeight) depth.delete(frame);
      if (bottom < 0 || top > innerHeight) continue;
      const k = Math.min(depth.get(frame) ?? 1, (top + height / 2 - innerHeight / 2) / (innerHeight + height));
      depth.set(frame, k);
      image.style.transform = `translate3d(0,${(k * -14).toFixed(2)}%,0) scale(1.08)`;
    }
    if (stmt) {
      read = stmt.getBoundingClientRect().top >= innerHeight ? 0 : Math.max(read, progress(stmt));
      const lit = Math.round(Math.min(1, read * 1.25) * words.length);
      words.forEach((w, i) => w.classList.toggle("on", i < lit));
      stmtP?.classList.toggle("on", read > 0.82);
    }
    if (settling) request();
  }

  const request = () => {
    if (!pending && !signal.aborted) pending = requestAnimationFrame(update);
  };
  const remeasure = () => {
    measure();
    request();
  };
  // Tastatur: Fokus in der seitwärts laufenden Spur scrollt die Seite zur Karte,
  // statt den abgeschnittenen Rahmen zu verschieben.
  track?.addEventListener("focusin", (event) => {
    if (!hs || !hsIn || dist <= 0) return;
    hsIn.scrollLeft = 0;
    const card = (event.target as HTMLElement).closest<HTMLElement>(".sh-card");
    if (!card) return;
    const pad = parseFloat(getComputedStyle(track).paddingLeft) || 0;
    const p = Math.min(1, Math.max(0, (card.offsetLeft + card.offsetWidth + pad - innerWidth) / dist));
    const top = hs.getBoundingClientRect().top + scrollY + p * (hs.offsetHeight - innerHeight);
    scrollTo({ top, behavior: "instant" });
  }, { signal });
  if (pin && steps.length) scrollChapter(pin, () => !still.matches, drawSteps, signal);
  if (hs && hsIn && track) scrollChapter(hs, () => !still.matches && wide.matches, drawTrack, signal);
  addEventListener("scroll", request, { passive: true, signal });
  addEventListener("resize", remeasure, { signal });
  still.addEventListener("change", remeasure, { signal });
  wide.addEventListener("change", remeasure, { signal });
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(pending);
    if (track) track.style.transform = "";
    hero?.style.removeProperty("--sh-p");
    backdrops.forEach(({ image }) => { image.style.transform = ""; });
  }, { once: true });
  remeasure();
  revealBlocks(root, still, signal);
}

const BLOCKS = ".sh-tabs, .sh-pkg, .sh-pk__note, .sh-partner, .sh-stp, .sh-cta, .sh-acc, .sh-loc__switch";

/**
 * Auftritt wie in der Sandbox: Karten steigen gestaffelt auf, Paketpreise zählen hoch.
 * Der Ausgangszustand steht nie im CSS. Ohne JavaScript, im Server-HTML und für
 * Suchmaschinen bleiben alle Texte, Links und Preise sofort vollständig da.
 * Der Buchungsbereich (.sh-end) ist ausgenommen.
 */
function revealBlocks(root: HTMLElement, still: MediaQueryList, signal: AbortSignal) {
  if (typeof IntersectionObserver === "undefined" || typeof Element.prototype.animate !== "function") return;
  const below = new WeakSet<Element>();
  const running = new Set<Animation>();
  const stop = () => {
    running.forEach((animation) => animation.cancel());
    running.clear();
  };
  const observer = new IntersectionObserver((entries) => {
    let order = 0;
    for (const { target, isIntersecting, boundingClientRect: rect, rootBounds } of entries) {
      // Der erste Bericht merkt sich, was beim Laden noch unterhalb des Fensters liegt.
      if (!isIntersecting) {
        if (rect.top >= (rootBounds?.bottom ?? innerHeight)) below.add(target);
        continue;
      }
      observer.unobserve(target);
      if (still.matches || !below.has(target) || target.matches(":focus-within")) continue;
      const animation = target.animate(
        [{ opacity: 0, transform: "translateY(28px)" }, { opacity: 1, transform: "translateY(0)" }],
        { id: "sh-rise", duration: 900, delay: order++ * 100, easing: "cubic-bezier(.23, 1, .32, 1)", fill: "backwards" },
      );
      running.add(animation);
      animation.onfinish = animation.oncancel = () => running.delete(animation);
    }
  });
  root.querySelectorAll(BLOCKS).forEach((el) => {
    if (!el.closest(".sh-end")) observer.observe(el);
  });
  for (const event of ["beforeprint", "pagehide"]) addEventListener(event, stop, { signal });
  still.addEventListener("change", stop, { signal });
  signal.addEventListener("abort", () => {
    observer.disconnect();
    stop();
  }, { once: true });
}
