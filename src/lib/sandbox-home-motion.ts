import { exitOnScrollDown } from "@/lib/page-motion";
import { clearLight, paintLight } from "@/lib/ruby-light";

/**
 * Scrollgekoppelte Kapitel der Startseite im Sandbox-Aufbau (15.12.2026):
 * Hero-Ausstieg, Statement, Hintergrund-Parallaxe und Auftritt der Blöcke.
 * Die Seite scrollt überall normal weiter. Nur die Kundenfotos stapeln sich (Auftrag 30.12.2026):
 * Jedes Foto bleibt stehen, bis sich das nächste darübergeschoben hat.
 * Alles läuft nur beim Herunterscrollen. Beim Zurückscrollen bleibt der erreichte Stand stehen.
 * Nur Klassen und transform werden gesetzt; ohne Bewegung (reduced motion)
 * oder in flachen Fenstern zeigt das CSS alle Inhalte statisch.
 */
export function sandboxHomeMotion(root: HTMLElement, signal: AbortSignal) {
  const still = matchMedia("(prefers-reduced-motion: reduce), (max-height: 560px)");
  const stmt = root.querySelector<HTMLElement>(".sh-stmt");
  const stmtP = stmt?.querySelector<HTMLElement>(".sh-stmt__p");
  const stack = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)].map((shot) => ({
    shot,
    title: shot.querySelector<HTMLElement>("h3"),
  }));
  const shots = stack(".sh-shot");
  // Die vier Schritte stapeln sich genauso (Auftrag 31.12.2026).
  const stacks = [shots, stack(".sh-step")];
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

  /** --in: Weg des Fotos vom unteren Rand bis zum Anschlag. --out: wie weit das nächste es verdeckt. */
  function drawStack(shots: ReturnType<typeof stack>) {
    const entered = shots.map(({ shot }) => Math.min(1, Math.max(0, 1 - shot.getBoundingClientRect().top / innerHeight)));
    shots.forEach(({ shot, title }, i) => {
      shot.style.setProperty("--in", entered[i].toFixed(4));
      shot.style.setProperty("--out", (entered[i + 1] ?? 0).toFixed(4));
      // Das Rubinlicht ist durch die Überschrift gelaufen, sobald das Foto steht.
      const lit = Math.max(0, (entered[i] - 0.4) / 0.6);
      if (title) paintLight(title, lit);
    });
  }
  function clearShots() {
    for (const { shot, title } of stacks.flat()) {
      shot.style.removeProperty("--in");
      shot.style.removeProperty("--out");
      if (title) clearLight(title);
    }
  }

  function update() {
    pending = 0;
    if (still.matches) {
      stmtP?.classList.add("on");
      hero?.style.removeProperty("--sh-p");
      backdrops.forEach(({ image }) => { image.style.transform = ""; });
      clearShots();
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
    stacks.forEach(drawStack);
    if (stmt) {
      const satz = stmt.querySelector<HTMLElement>("h2") ?? stmt;
      // Wie das Rubinlicht: Der Stand folgt dem Scrollen in beide Richtungen, er bleibt nicht stehen.
      read = stmt.getBoundingClientRect().top >= innerHeight ? 0 : progress(satz);
      stmtP?.classList.toggle("on", read > 0.82);
    }
    if (settling) request();
  }

  const request = () => {
    if (!pending && !signal.aborted) pending = requestAnimationFrame(update);
  };
  // Mit der Tastatur zurück: Ein verdecktes Foto kommt nach vorn, sobald sein Link den Fokus bekommt.
  shots.forEach(({ shot }, i) => shot.addEventListener("focusin", () => {
    const next = shots[i + 1]?.shot;
    if (still.matches || !next) return;
    // Der Browser rollt den Link selbst ins Bild. Danach nachsehen, ob das nächste Foto ihn noch verdeckt.
    setTimeout(() => {
      if (!shot.contains(document.activeElement)) return;
      if (next.getBoundingClientRect().top >= innerHeight) return;
      // Stehende Fotos melden keine eigene Position, deshalb aus Höhe und Abstand berechnet.
      const pitch = shot.offsetHeight + parseFloat(getComputedStyle(shot).marginBottom);
      const start = (shot.parentElement?.getBoundingClientRect().top ?? 0) + scrollY;
      window.scrollTo({ top: start + i * pitch, behavior: "instant" });
    }, 120);
  }, { signal }));
  // Lichtreflex auf den Metallic-Paketen folgt der Maus (nur Optik, das CSS schaltet ihn am PC ein).
  for (const card of root.querySelectorAll<HTMLElement>(".sh-pkg")) {
    card.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse" || still.matches) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${(event.clientX - box.left).toFixed(0)}px`);
      card.style.setProperty("--my", `${(event.clientY - box.top).toFixed(0)}px`);
    }, { passive: true, signal });
  }
  addEventListener("scroll", request, { passive: true, signal });
  addEventListener("resize", request, { signal });
  still.addEventListener("change", request, { signal });
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(pending);
    hero?.style.removeProperty("--sh-p");
    backdrops.forEach(({ image }) => { image.style.transform = ""; });
    clearShots();
  }, { once: true });
  request();
  revealBlocks(root, still, signal);
}

const BLOCKS = ".sh-auto__feld, .sh-tabs, .sh-pkg, .sh-pk__note, .sh-partner, .sh-stp, .sh-cta, .sh-acc, .sh-loc__switch";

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
        [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "translateY(0)" }],
        { id: "sh-rise", duration: 1200, delay: order++ * 100, easing: "cubic-bezier(.23, 1, .32, 1)", fill: "backwards" },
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
