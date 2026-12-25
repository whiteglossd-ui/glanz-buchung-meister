import { exitOnScrollDown } from "@/lib/page-motion";

/**
 * Scrollgekoppelte Kapitel der Startseite im Sandbox-Aufbau (15.12.2026):
 * Hero-Ausstieg, Statement Wort für Wort, Hintergrund-Parallaxe und Auftritt der Blöcke.
 * Kein Abschnitt hält die Seite fest (Lars, 25.12.2026): Ablauf und Galerie scrollen normal mit,
 * die Galerie lässt sich seitwärts wischen oder mit den Pfeilen blättern.
 * Alles läuft nur beim Herunterscrollen. Beim Zurückscrollen bleibt der erreichte Stand stehen.
 * Nur Klassen und transform werden gesetzt; ohne Bewegung (reduced motion)
 * oder in flachen Fenstern zeigt das CSS alle Inhalte statisch.
 */
export function sandboxHomeMotion(root: HTMLElement, signal: AbortSignal) {
  const still = matchMedia("(prefers-reduced-motion: reduce), (max-height: 560px)");
  const stmt = root.querySelector<HTMLElement>(".sh-stmt");
  const words = stmt ? [...stmt.querySelectorAll<HTMLElement>(".sh-word")] : [];
  const stmtP = stmt?.querySelector<HTMLElement>(".sh-stmt__p");
  const track = root.querySelector<HTMLElement>(".sh-track");
  const trackBar = root.querySelector<HTMLElement>(".sh-hs__bar i");
  const trackButtons = [...root.querySelectorAll<HTMLButtonElement>("[data-track]")];
  const hero = root.querySelector<HTMLElement>(".reel__ch--0");
  const backdrops = [...root.querySelectorAll<HTMLElement>(".sbs__bg")].flatMap((frame) => {
    const image = frame.querySelector<HTMLElement>("img");
    return image ? [{ frame, image }] : [];
  });
  let pending = 0;
  let lastY = scrollY;
  let up = false;
  let exit = 0;
  let read = 0;
  const depth = new Map<HTMLElement, number>();

  /** 0, wenn der Satz unten ins Bild kommt, 1, sobald er in der Mitte steht. */
  const progress = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    return Math.min(1, Math.max(0, (innerHeight * 0.95 - r.top) / (innerHeight * 0.45 + r.height / 2)));
  };

  // Galerie: Der Balken zeigt, wie weit man geblättert hat. Am Anfang und Ende ruht der passende Pfeil.
  function drawTrack() {
    if (!track) return;
    const weg = track.scrollWidth - track.clientWidth;
    const p = weg > 0 ? Math.min(1, Math.max(0, track.scrollLeft / weg)) : 1;
    if (trackBar) trackBar.style.transform = `scaleX(${p})`;
    for (const button of trackButtons) button.disabled = weg <= 0 || (button.dataset.track === "1" ? p >= 0.995 : p <= 0.005);
  }

  function update() {
    pending = 0;
    if (still.matches) {
      words.forEach((w) => w.classList.add("on"));
      stmtP?.classList.add("on");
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
      const satz = stmt.querySelector<HTMLElement>("h2") ?? stmt;
      read = stmt.getBoundingClientRect().top >= innerHeight ? 0 : Math.max(read, progress(satz));
      const lit = Math.round(Math.min(1, read * 1.1) * words.length);
      words.forEach((w, i) => w.classList.toggle("on", i < lit));
      stmtP?.classList.toggle("on", read > 0.82);
    }
    if (settling) request();
  }

  const request = () => {
    if (!pending && !signal.aborted) pending = requestAnimationFrame(update);
  };
  for (const button of trackButtons)
    button.addEventListener("click", () => {
      track?.scrollBy({ left: Number(button.dataset.track) * track.clientWidth * 0.8, behavior: still.matches ? "auto" : "smooth" });
    }, { signal });
  track?.addEventListener("scroll", drawTrack, { passive: true, signal });
  addEventListener("scroll", request, { passive: true, signal });
  addEventListener("resize", () => { drawTrack(); request(); }, { signal });
  still.addEventListener("change", request, { signal });
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(pending);
    hero?.style.removeProperty("--sh-p");
    backdrops.forEach(({ image }) => { image.style.transform = ""; });
  }, { once: true });
  drawTrack();
  request();
  revealBlocks(root, still, signal);
}

const BLOCKS = ".sh-step, .sh-track, .sh-tabs, .sh-pkg, .sh-pk__note, .sh-partner, .sh-stp, .sh-cta, .sh-acc, .sh-loc__switch";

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
