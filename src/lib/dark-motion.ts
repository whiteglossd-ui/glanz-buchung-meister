import { homeScrollFilm } from "@/lib/home-scroll-film";

/** Markiert einen .wgt-Bereich als bereit für Einblendungen (CSS .js/.is-ready). */
export function markDarkReady(root: HTMLElement) {
  root.classList.add("js");
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => root.classList.add("is-ready"));
  });
  return () => cancelAnimationFrame(frame);
}

/** Die Startseite beobachtet den nativen Scrollvorgang ausschließlich passiv. */
export function initDarkHome(root: HTMLElement): () => void {
  const ac = new AbortController();
  const on = { passive: true, signal: ac.signal } as const;
  const $ = <T extends Element = HTMLElement>(s: string, c: ParentNode = root) => c.querySelector<T>(s);
  const $$ = <T extends Element = HTMLElement>(s: string, c: ParentNode = root) => [...c.querySelectorAll<T>(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const observers: IntersectionObserver[] = [];
  const unready = markDarkReady(root);
  // Fortschrittslinie und Bildvorschau liegen außerhalb des React-Baums.
  const layer = document.createElement("div");
  layer.className = "wgt wgt-layer";
  document.body.appendChild(layer);

  /* ---------- Scroll-Choreografie ---------- */
  let readJob: ((vh: number) => void) | undefined;
  // Bildaufdecker immer beobachten: wird reduzierte Bewegung später abgeschaltet,
  // greift die verdeckende clip-path-Regel wieder und braucht ihr .is-in.
  const cio = new IntersectionObserver(
    (es) => es.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("is-in"); cio.unobserve(en.target); }
    }),
    { rootMargin: "0px 0px -10% 0px" },
  );
  observers.push(cio);
  $$(".clip").forEach((el) => cio.observe(el));

  if (!reduce) {
    const prog = document.createElement("div");
    prog.className = "progress";
    prog.setAttribute("aria-hidden", "true");
    layer.appendChild(prog);

    const auto = $$<HTMLElement>(".loc__img img, .process__img img");
    auto.forEach((i) => i.setAttribute("data-par", "-0.06"));
    const allPar = $$<HTMLElement>("[data-par]").map((el) => ({
      el,
      parent: el.parentElement,
      sp: Number(el.getAttribute("data-par")),
    }));
    allPar.forEach(({ el }) => { el.style.transition = "none"; el.style.willChange = "transform"; });
    const pins = $$(".pin");

    // Bildvorschau an Leistungslinks (nur Maus, breite Fenster)
    const PEEK: [string, string][] = [
      ["keramik", "beads-sq"], ["lackkorrektur", "hood-wide"], ["smart-repair", "inspection"],
      ["dellen", "inspection"], ["lederrep", "stitching"], ["lederpflege", "leather-wide"],
      ["innenraum", "cockpit-wide"], ["geruch", "towels"], ["leasing", "key"],
      ["scheinwerfer", "headlight-wide"], ["luxus", "profile-wide"], ["b2b", "foamwash"],
      ["ratgeber", "glove-towel"], ["fahrzeugaufbereitung", "foam-sq"], ["abholservice", "taillight"],
    ];
    if (matchMedia("(hover:hover) and (min-width:821px)").matches) {
      const peek = document.createElement("div");
      peek.className = "peek";
      peek.setAttribute("aria-hidden", "true");
      const pimg = document.createElement("img");
      pimg.alt = "";
      peek.appendChild(pimg);
      layer.appendChild(peek);
      $$<HTMLAnchorElement>(".svc a").forEach((a) => {
        const h = a.getAttribute("href") ?? "";
        const m = PEEK.find(([k]) => h.includes(k));
        if (!m) return;
        a.addEventListener("mouseenter", () => { pimg.src = `/media/dark/gen/${m[1]}-800.webp`; peek.classList.add("is-on"); }, on);
        a.addEventListener("mouseleave", () => peek.classList.remove("is-on"), on);
        a.addEventListener("mousemove", (e) => {
          peek.style.setProperty("--px", `${e.clientX + 28}px`);
          peek.style.setProperty("--py", `${e.clientY - 110}px`);
        }, on);
      });
    }

    // Strict read-then-write pass so no loop triggers forced synchronous layout.
    readJob = (vh: number) => {
      const y = scrollY;
      const H = y > 0 ? document.documentElement.scrollHeight - vh : 0;
      const parReads: Array<{ el: HTMLElement; sp: number; top: number; height: number }> = [];
      for (const item of allPar) {
        if (!item.parent) continue;
        const r = item.parent.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) continue;
        parReads.push({ el: item.el, sp: item.sp, top: r.top, height: r.height });
      }
      const pinReads = pins.map((p) => {
        const r = p.getBoundingClientRect();
        return { p, top: r.top, height: r.height };
      });

      // Pure write phase — zero layout reads below this line.
      prog.style.setProperty("--sp", H > 0 ? (y / H).toFixed(4) : "0");
      for (const { el, sp, top, height } of parReads) {
        const off = (top + height / 2 - vh / 2) * sp;
        el.style.transform = `translate3d(0,${off.toFixed(1)}px,0) scale(${sp > 0.1 ? 1.18 : 1.1})`;
      }
      for (const { p, top, height } of pinReads) {
        const t = Math.min(1, Math.max(0, (vh - top) / (vh + height)));
        const e = Math.min(1, Math.max(0, (t + 0.15) / 0.75));
        const k = 1 - e * e * (3 - 2 * e);
        p.style.setProperty("--pc", k.toFixed(4));
        p.style.setProperty("--rx", (t * 38).toFixed(2));
      }
    };
  }

  /* ---------- Einblendungen ---------- */
  const rio = new IntersectionObserver(
    (es) => es.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target as HTMLElement;
      const sibs = [...(el.parentElement?.children ?? [])].filter((c) => c.hasAttribute("data-reveal"));
      el.style.transitionDelay = `${Math.min(sibs.indexOf(el), 4) * 0.09}s`;
      el.classList.add("is-in");
      rio.unobserve(el);
    }),
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
  );
  observers.push(rio);
  $$("[data-reveal]").forEach((el) => rio.observe(el));
  // React kann Teilbäume nach dem Start neu erzeugen (Suspense, Client-Rendering
  // nach der Hydration). Ohne Nachbeobachtung blieben sie unsichtbar.
  const mo = new MutationObserver((records) => {
    for (const r of records)
      r.addedNodes.forEach((n) => {
        if (!(n instanceof HTMLElement)) return;
        const found = n.matches("[data-reveal]") ? [n] : [];
        found.push(...n.querySelectorAll<HTMLElement>("[data-reveal]"));
        found.forEach((el) => { if (!el.classList.contains("is-in")) rio.observe(el); });
      });
  });
  mo.observe(root, { childList: true, subtree: true });

  /* ---------- Vorher/Nachher ---------- */
  const cmp = $(".compare");
  const range = cmp ? $<HTMLInputElement>(".compare__range", cmp) : null;
  range?.addEventListener("input", () => cmp!.style.setProperty("--pos", `${range.value}%`), { signal: ac.signal });

  /* ---------- Scroll-Schleife ---------- */
  const reel = $(".reel");
  const updateFilm = reel && homeScrollFilm(reel, req, ac.signal);
  let frame = 0;
  const onFrame = () => {
    frame = 0;
    const bounds = reel?.getBoundingClientRect();
    readJob?.(innerHeight);
    if (bounds) updateFilm?.(bounds);
  };
  function req() {
    if (!frame) frame = requestAnimationFrame(onFrame);
  }
  if (readJob || updateFilm) {
    document.addEventListener("visibilitychange", req, on);
    addEventListener("scroll", req, on);
    addEventListener("resize", req, on);
    req();
  }

  return () => {
    ac.abort();
    observers.forEach((o) => o.disconnect());
    mo.disconnect();
    cancelAnimationFrame(frame);
    unready();
    layer.remove();
  };
}

/** Zahl weich hochzählen (Paketpreise beim Wechsel der Fahrzeugklasse). */
export function tweenNumber(el: HTMLElement, to: number) {
  // Endwert exakt mit Cent (z. B. 186,25), Zwischenstände ganzzahlig.
  const exact = (n: number) => {
    const cents = Math.round(n * 100) / 100;
    const whole = Number.isInteger(cents);
    return new Intl.NumberFormat("de-DE", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(cents);
  };
  const fmt = (n: number) => (n === to ? exact(n) : exact(Math.round(n)));
  const from = Number(el.dataset.v) || Number(el.dataset.base) || 0;
  el.dataset.v = String(to);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || from === to) {
    el.textContent = fmt(to);
    return;
  }
  const t0 = performance.now();
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / 700);
    const e = 1 - Math.pow(1 - k, 4);
    el.textContent = k < 1 ? fmt(from + (to - from) * e) : exact(to);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
