/**
 * Bewegung der Dark-Edition-Startseite (Vorlage vom 25.11.2026, optimiert auf Studiofahrt-Video).
 * Scroll-gesteuertes Hero-Video (Studiofahrt), Kapitelwechsel, Parallaxe, Bildbühne,
 * horizontale Galerie, Einblendungen. Alles wird beim Verlassen der Seite
 * wieder abgebaut (Listener, Observer, Animation Frames, Blob-URL).
 */
import { scrollFilm } from "@/data/scroll-film";
import { loadSeekableVideo } from "@/lib/seekable-video";

type DeviceConnection = { saveData?: boolean; effectiveType?: string };
type DeviceNavigator = Navigator & { connection?: DeviceConnection };

export function darkFrameSrc(set: "d" | "m", index: number) {
  return `/media/dark/seq/${set}/${String(index + 1).padStart(3, "0")}.webp`;
}

/** Markiert einen .wgt-Bereich als bereit für Einblendungen (CSS .js/.is-ready). */
export function markDarkReady(root: HTMLElement) {
  root.classList.add("js");
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => root.classList.add("is-ready"));
  });
  return () => cancelAnimationFrame(frame);
}

export function initDarkHome(root: HTMLElement): () => void {
  const ac = new AbortController();
  const on = { passive: true, signal: ac.signal } as const;
  const $ = <T extends Element = HTMLElement>(s: string, c: ParentNode = root) => c.querySelector<T>(s);
  const $$ = <T extends Element = HTMLElement>(s: string, c: ParentNode = root) => [...c.querySelectorAll<T>(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const frames = new Set<number>();
  const raf = (fn: FrameRequestCallback) => {
    const id = requestAnimationFrame((t) => {
      frames.delete(id);
      fn(t);
    });
    frames.add(id);
    return id;
  };
  const observers: IntersectionObserver[] = [];
  const unready = markDarkReady(root);
  // Fortschrittslinie und Bildvorschau liegen außerhalb des React-Baums.
  const layer = document.createElement("div");
  layer.className = "wgt wgt-layer";
  document.body.appendChild(layer);

  /* ---------- Hero: Scroll-gesteuertes Studiofahrt-Video ---------- */
  const reelEl = $(".reel");
  const video = $<HTMLVideoElement>(".reel__video");
  const fill = $(".reel__fill");
  const nEl = $(".reel__n");
  const chs = $$(".reel__ch");
  const mobile = matchMedia(scrollFilm.mobileQuery);
  const short = matchMedia("(max-height: 560px)");
  const reduceMq = matchMedia("(prefers-reduced-motion: reduce)");
  const connection = (navigator as DeviceNavigator).connection;
  let activeVariant: "" | "d" | "m" = "";
  let releaseVideo: (() => void) | undefined;
  let videoFrame = 0;
  let started = false;
  let firstFrame = false;
  let failed = false;
  let lastSeek = -1;
  let want = 0;
  let smooth = 0;
  let rafOn = false;
  let chIdx = 0;

  const videoAllowed = () =>
    Boolean(video) &&
    !failed &&
    !reduceMq.matches &&
    !short.matches &&
    !connection?.saveData &&
    !["slow-2g", "2g", "3g"].includes(connection?.effectiveType ?? "");

  const endTime = () =>
    Math.max(0, (video && Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 8) - 1 / 24);

  const revealVideo = () => {
    if (ac.signal.aborted || !reelEl || !video || !videoAllowed() || video.readyState < 2) return;
    firstFrame = true;
    if (want > 0) reelEl.classList.add("is-live");
  };

  const seekVideo = () => {
    if (!video || !started || !videoAllowed() || video.seeking || video.readyState < 2) return;
    const next = Math.min(endTime(), Math.max(0, smooth * endTime()));
    if (Math.abs(video.currentTime - next) >= 1 / 48 && Math.abs(lastSeek - next) >= 1 / 48) {
      lastSeek = next;
      video.currentTime = next;
    }
  };

  const resetVideo = () => {
    if (video && videoFrame && video.cancelVideoFrameCallback) {
      video.cancelVideoFrameCallback(videoFrame);
    }
    videoFrame = 0;
    releaseVideo?.();
    releaseVideo = undefined;
    started = false;
    firstFrame = false;
    lastSeek = -1;
    activeVariant = "";
    reelEl?.classList.remove("is-live");
    if (video) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
  };

  const startVideo = () => {
    if (!reelEl || !video || !videoAllowed() || ac.signal.aborted || document.hidden) return;
    const variant: "d" | "m" = mobile.matches ? "m" : "d";
    if (started && variant === activeVariant) return;
    if (started && variant !== activeVariant) resetVideo();
    started = true;
    activeVariant = variant;
    video.preload = "auto";
    releaseVideo = loadSeekableVideo(
      video,
      variant === "m" ? scrollFilm.mobileVideo : scrollFilm.desktopVideo,
      () => {
        failed = true;
        resetVideo();
      },
    );
  };

  const onLoaded = () => {
    if (!video || !videoAllowed()) return;
    if (!firstFrame && video.requestVideoFrameCallback && !videoFrame) {
      videoFrame = video.requestVideoFrameCallback(() => {
        videoFrame = 0;
        revealVideo();
      });
    }
    if (!firstFrame) {
      lastSeek = Math.max(0.001, smooth * endTime());
      video.currentTime = lastSeek;
      revealVideo();
    }
  };

  const onSeeked = () => {
    if (!firstFrame) raf(revealVideo);
    seekVideo();
  };

  if (video) {
    video.addEventListener("loadeddata", onLoaded, { signal: ac.signal });
    video.addEventListener("seeked", onSeeked, { signal: ac.signal });
  }

  const tick = () => {
    smooth += (want - smooth) * 0.2;
    if (Math.abs(want - smooth) < 0.0015) smooth = want;
    seekVideo();
    if (smooth !== want) raf(tick);
    else rafOn = false;
  };

  const reel = () => {
    if (!reelEl) return;
    // Reduzierte Bewegung (auch nachträglich eingeschaltet) und flache Fenster:
    // statische Einleitung, ihre Links müssen bedienbar sein.
    if (reduceMq.matches || short.matches) {
      if (started) resetVideo();
      reelEl.classList.remove("is-live");
      want = 0;
      smooth = 0;
      if (chIdx !== 0) {
        chIdx = 0;
        reelEl.dataset.ch = "0";
        chs.forEach((c, j) => {
          c.classList.toggle("is-on", j === 0);
          c.setAttribute("aria-hidden", String(j !== 0));
          for (const a of c.querySelectorAll<HTMLElement>("a,button")) a.inert = j !== 0;
        });
      }
      return;
    }
    const r = reelEl.getBoundingClientRect();
    const total = r.height - innerHeight;
    const p = Math.min(1, Math.max(0, -r.top / (total || 1)));
    want = p;
    if (p === 0) {
      reelEl.classList.remove("is-live");
    } else if (r.bottom > 0) {
      startVideo();
      if (firstFrame) reelEl.classList.add("is-live");
    }
    if (!rafOn && smooth !== want) {
      rafOn = true;
      raf(tick);
    }
    if (fill) fill.style.transform = `scaleX(${p})`;
    const idx = p < 0.24 ? 0 : p < 0.6 ? 1 : 2;
    if (idx !== chIdx) {
      chIdx = idx;
      reelEl.dataset.ch = String(idx);
      if (nEl) nEl.textContent = `0${idx + 1}`;
      chs.forEach((c, j) => {
        c.classList.toggle("is-on", j === idx);
        c.setAttribute("aria-hidden", String(j !== idx));
        for (const a of c.querySelectorAll<HTMLElement>("a,button")) a.inert = j !== idx;
      });
    }
    const local = idx === 0 ? p / 0.24 : idx === 1 ? (p - 0.24) / 0.36 : (p - 0.6) / 0.4;
    chs[idx]?.style.setProperty("--d", String(Math.round(idx === 0 ? -local * 50 : (0.5 - local) * 40)));
  };
  if (reelEl) {
    mobile.addEventListener("change", () => {
      if (started) startVideo();
    }, { signal: ac.signal });
    reduceMq.addEventListener("change", reel, { signal: ac.signal });
    short.addEventListener("change", reel, { signal: ac.signal });
  }

  /* ---------- Scroll-Choreografie ---------- */
  let frameJob: (() => void) | null = null;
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
    const allPar = $$<HTMLElement>("[data-par]");
    allPar.forEach((i) => { i.style.transition = "none"; i.style.willChange = "transform"; });
    const pins = $$(".pin");

    const hg = $(".hg");
    const hgT = hg ? $(".hg__track", hg) : null;
    const wide = () => innerWidth > 820;
    let hgMax = 0;
    const hgSize = () => {
      if (!hg || !hgT) return;
      if (!wide()) { hg.style.removeProperty("--hgh"); return; }
      hgMax = Math.max(0, hgT.scrollWidth - innerWidth);
      hg.style.setProperty("--hgh", `${hgMax + innerHeight}px`);
    };
    if (hg) {
      hgSize();
      addEventListener("resize", hgSize, on);
      addEventListener("load", hgSize, on);
      $$<HTMLImageElement>("img", hg).forEach((img) => img.addEventListener("load", hgSize, on));
    }
    const galleryFrames = hg ? $$(".hg__f", hg) : [];
    const hgFrame = () => {
      if (!hg || !wide() || reduceMq.matches) return;
      const r = hg.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const t = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
      hg.style.setProperty("--hx", (t * hgMax).toFixed(1));
      hg.style.setProperty("--hp", t.toFixed(4));
      // Read all slide bounds before writing transforms, rather than
      // forcing another style/layout pass between each of the ten slides.
      const bounds = galleryFrames.map((f) => f.getBoundingClientRect());
      galleryFrames.forEach((f, i) => {
        const b = bounds[i];
        const c = (b.left + b.width / 2 - innerWidth / 2) / innerWidth;
        f.style.setProperty("--ix", (-c * 60 - b.width * 0.07).toFixed(1));
      });
    };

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

    frameJob = () => {
      const vh = innerHeight;
      const y = scrollY;
      const H = document.documentElement.scrollHeight - vh;
      prog.style.setProperty("--sp", H > 0 ? (y / H).toFixed(4) : "0");
      allPar.forEach((el) => {
        const parent = el.parentElement;
        if (!parent) return;
        const r = parent.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        const sp = Number(el.getAttribute("data-par"));
        const off = (r.top + r.height / 2 - vh / 2) * sp;
        el.style.transform = `translate3d(0,${off.toFixed(1)}px,0) scale(${sp > 0.1 ? 1.18 : 1.1})`;
      });
      hgFrame();
      pins.forEach((p) => {
        const r = p.getBoundingClientRect();
        const t = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh)));
        const e = Math.min(1, Math.max(0, (t + 0.15) / 0.75));
        const k = 1 - e * e * (3 - 2 * e);
        p.style.setProperty("--pc", k.toFixed(4));
        p.style.setProperty("--rx", (t * 38).toFixed(2));
      });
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
  let ticking = false;
  const onFrame = () => {
    ticking = false;
    reel();
    frameJob?.();
  };
  const req = () => {
    if (!ticking) { ticking = true; raf(onFrame); }
  };
  addEventListener("scroll", req, on);
  addEventListener("resize", req, on);
  onFrame();

  return () => {
    ac.abort();
    resetVideo();
    observers.forEach((o) => o.disconnect());
    mo.disconnect();
    frames.forEach((id) => cancelAnimationFrame(id));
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
