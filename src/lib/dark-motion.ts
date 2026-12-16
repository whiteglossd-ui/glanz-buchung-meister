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

export { tweenNumber } from "@/lib/tween-number";
