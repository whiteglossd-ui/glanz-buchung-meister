import { homeScrollFilm } from "@/lib/home-scroll-film";
import { sandboxHomeMotion } from "@/lib/sandbox-home-motion";

/** Allgemeine Text- und Bildbewegung liegt in page-motion. */
export function initDarkHome(root: HTMLElement): () => void {
  root.classList.add("is-ready");
  const ac = new AbortController();
  const reel = root.querySelector<HTMLElement>(".reel");
  if (reel) homeScrollFilm(reel, ac.signal);
  sandboxHomeMotion(root, ac.signal);
  const on = { passive: true, signal: ac.signal } as const;
  const layer = document.createElement("div");
  layer.className = "wgt wgt-layer";

  // Bildvorschau an Leistungslinks (nur Maus, breite Fenster)
  const PEEK: [string, string][] = [
    ["keramik", "beads-sq"],
    ["lackkorrektur", "hood-wide"],
    ["smart-repair", "inspection"],
    ["dellen", "inspection"],
    ["lederrep", "stitching"],
    ["lederpflege", "leather-wide"],
    ["innenraum", "cockpit-wide"],
    ["geruch", "towels"],
    ["leasing", "key"],
    ["scheinwerfer", "headlight-wide"],
    ["luxus", "/media/dark/customer-selection/own-11-480.webp"],
    ["b2b", "foamwash"],
    ["ratgeber", "glove-towel"],
    ["fahrzeugaufbereitung", "foam-sq"],
    ["abholservice", "taillight"],
  ];
  if (
    matchMedia("(hover:hover) and (min-width:821px) and (prefers-reduced-motion: no-preference)")
      .matches
  ) {
    document.body.appendChild(layer);
    const peek = document.createElement("div");
    peek.className = "peek";
    peek.setAttribute("aria-hidden", "true");
    const pimg = document.createElement("img");
    pimg.alt = "";
    peek.appendChild(pimg);
    layer.appendChild(peek);
    root.querySelectorAll<HTMLAnchorElement>(".svc a").forEach((a) => {
      const h = a.getAttribute("href") ?? "";
      const m = PEEK.find(([k]) => h.includes(k));
      if (!m) return;
      a.addEventListener(
        "mouseenter",
        () => {
          pimg.src = m[1].startsWith("/") ? m[1] : `/media/dark/gen/${m[1]}-800.webp`;
          peek.classList.add("is-on");
        },
        on,
      );
      a.addEventListener("mouseleave", () => peek.classList.remove("is-on"), on);
      a.addEventListener(
        "mousemove",
        (e) => {
          peek.style.setProperty("--px", `${e.clientX + 28}px`);
          peek.style.setProperty("--py", `${e.clientY - 110}px`);
        },
        on,
      );
    });
  }

  return () => {
    ac.abort();
    layer.remove();
    root.classList.remove("is-ready");
  };
}

/** Zahl weich hochzählen (Paketpreise beim Wechsel der Fahrzeugklasse). */
export function tweenNumber(el: HTMLElement, to: number) {
  // Endwert exakt mit Cent (z. B. 186,25), Zwischenstände ganzzahlig.
  const exact = (n: number) => {
    const cents = Math.round(n * 100) / 100;
    const whole = Number.isInteger(cents);
    return new Intl.NumberFormat("de-DE", {
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(cents);
  };
  const fmt = (n: number) => (n === to ? exact(n) : exact(Math.round(n)));
  const from = Number(el.dataset.v) || Number(el.dataset.base) || 0;
  el.dataset.v = String(to);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  if (motion.matches || from === to) {
    el.textContent = fmt(to);
    return;
  }
  const t0 = performance.now();
  const step = (t: number) => {
    if (el.dataset.v !== String(to)) return;
    const k = motion.matches ? 1 : Math.min(1, (t - t0) / 700);
    const e = 1 - Math.pow(1 - k, 4);
    el.textContent = k < 1 ? fmt(from + (to - from) * e) : exact(to);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
