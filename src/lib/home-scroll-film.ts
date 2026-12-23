import { scrollFilm } from "@/data/scroll-film";
import { loadSeekableVideo } from "@/lib/seekable-video";

// Studiofahrt zur Fahrertür (15.12.2026): 136 Bilder bei 24 fps, jedes ein Schlüsselbild.
const fps = 24;
// Ruhige Fahrt: Das angezeigte Bild folgt der Scrollposition weich (ease) und
// höchstens maxStep Filmbilder je 60-Hz-Bildschirmbild, auch bei schnellem Wischen.
const ease = 0.12;
const maxStep = 0.8;

type Connection = EventTarget & { saveData?: boolean; effectiveType?: string };

/** Die Seite scrollt frei. Nur der Bildstand folgt der Position der beiden
 * Kapitel. Es gibt weder Autoplay noch einen eigenen Scrollbereich. */
export function homeScrollFilm(reel: HTMLElement, signal: AbortSignal) {
  const mobile = matchMedia(scrollFilm.mobileQuery);
  const still = matchMedia("(prefers-reduced-motion: reduce), (max-height: 560px)");
  const connection = (navigator as Navigator & { connection?: Connection }).connection;
  const picture = reel.querySelector(".reel__media picture");
  const media = reel.querySelector<HTMLElement>(".reel__media");
  const hero = reel.querySelector<HTMLElement>(".reel__ch--0");
  const inside = reel.querySelector<HTMLElement>(".reel__chapter--inside");
  let pending = 0;
  let video: HTMLVideoElement | undefined;
  let release: (() => void) | undefined;
  let failed = false;
  let progress = 0;
  let frame = 0;
  // Gleitende Filmposition in Bildern und zuletzt angefordertes Bild.
  let shown = 0;
  let shownFrame = 0;
  let lastTick = 0;

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    release?.();
    release = undefined;
    video?.remove();
    video = undefined;
    shown = 0;
    shownFrame = 0;
    lastTick = 0;
  }

  function fail() {
    failed = true;
    reset();
  }

  // Coalesce wheel/touch bursts. Never interrupt an outstanding decoder seek.
  function seek(now: number) {
    frame = 0;
    if (
      document.hidden ||
      !video ||
      video.readyState < 2 ||
      !Number.isFinite(video.duration)
    ) {
      lastTick = 0;
      return;
    }
    const last = Math.max(0, Math.round(video.duration * fps) - 1);
    const target = progress * last;
    // Einstieg weiter unten oder spät geladen: gleich das passende Bild statt einer Aufholjagd.
    if (!shownFrame && !shown && target > fps) shown = target;
    // Bildschirmrate-unabhängig: 1 entspricht einem 60-Hz-Bild, Pausen zählen nicht.
    const dt = lastTick ? Math.min(3, Math.max(0.25, (now - lastTick) / (1000 / 60))) : 1;
    lastTick = now;
    const delta = target - shown;
    if (Math.abs(delta) <= 0.5) shown = target;
    else {
      const step = Math.min(Math.abs(delta) * ease * dt, maxStep * dt);
      shown += Math.sign(delta) * Math.max(step, Math.min(0.5, Math.abs(delta)));
    }
    const next = progress === 0 && shown === 0 ? 0 : Math.round(shown);
    if (!video.seeking && next !== shownFrame) {
      shownFrame = next;
      // Bildmitte anfordern, damit Rundung nie auf das Nachbarbild fällt.
      video.currentTime = next === 0 ? 0 : (next + 0.5) / fps;
    }
    video.classList.toggle("is-live", shownFrame > 0 && progress > 0);
    if (shown !== target || next !== shownFrame) scheduleSeek();
    else lastTick = 0;
  }

  function scheduleSeek() {
    if (!frame) frame = requestAnimationFrame(seek);
  }

  function start() {
    const film = document.createElement("video");
    film.className = "reel__video";
    film.muted = true;
    film.preload = "auto";
    film.playsInline = true;
    film.disablePictureInPicture = true;
    film.setAttribute("aria-hidden", "true");
    const onReady = () => {
      if (film === video) scheduleSeek();
    };
    film.addEventListener("loadeddata", onReady, { once: true });
    film.addEventListener("seeked", onReady);
    film.addEventListener("error", () => {
      if (film === video) fail();
    });
    video = film;
    picture?.after(film);
    const source = mobile.matches ? scrollFilm.mobileVideo : scrollFilm.desktopVideo;
    release = loadSeekableVideo(film, source, fail);
  }

  signal.addEventListener(
    "abort",
    () => {
      cancelAnimationFrame(pending);
      reset();
    },
    { once: true },
  );
  mobile.addEventListener(
    "change",
    () => {
      reset();
      requestUpdate();
    },
    { signal },
  );
  still.addEventListener("change", requestUpdate, { signal });
  connection?.addEventListener("change", requestUpdate, { signal });

  window.addEventListener("scroll", requestUpdate, { passive: true, signal });
  window.addEventListener("resize", requestUpdate, { signal });
  document.addEventListener("visibilitychange", requestUpdate, { signal });

  function requestUpdate() {
    if (!pending && !signal.aborted) pending = requestAnimationFrame(update);
  }

  function update() {
    pending = 0;
    if (
      failed ||
      !picture ||
      !media ||
      still.matches ||
      connection?.saveData ||
      ["slow-2g", "2g", "3g"].includes(connection?.effectiveType ?? "")
    ) {
      if (video) reset();
      return;
    }
    if (document.hidden || !reel.isConnected) return;
    const { top, bottom, height } = reel.getBoundingClientRect();
    if (bottom <= 0 || top > window.innerHeight) return;
    // Sandbox-Aufbau: Der Hero mit Standbild deckt den Film ab. Die Fahrt beginnt erst,
    // wenn der Hero zur Hälfte aus dem Bild ist und das erste Kapitel sichtbar wird.
    // Steht der Innenraum-Text mittig, ist die offene Tür erreicht (80 % des Films). Der Rest
    // läuft langsam hinter dem Statement weiter, damit nach dem Film keine schwarze Fläche folgt.
    const lead = (hero?.offsetHeight ?? 0) * 0.5;
    const stage = media.offsetHeight;
    const door = inside ? inside.offsetTop + (inside.offsetHeight - stage) / 2 : height - stage;
    const scrolled = -top;
    const wanted = scrolled <= door
      ? Math.max(0, (scrolled - lead) / Math.max(1, door - lead)) * 0.8
      : Math.min(1, 0.8 + (0.2 * (scrolled - door)) / Math.max(1, (height - stage - door) * 0.8));
    // Der Film läuft nur vorwärts (Lars, 23.12.2026): Beim Zurückscrollen bleibt das erreichte Bild
    // stehen. Ganz oben deckt der Hero den Film ab, dort springt er unsichtbar auf den Anfang.
    progress = scrolled <= 0 ? 0 : Math.max(progress, wanted);
    if (!progress) shown = 0;
    // Mit #buchung bleibt nur ein schmaler Streifen hinter dem Header.
    // Bei direktem Einstieg dort erst auf dem Rückweg in die Fahrt laden.
    if (!video && -top > 0 && progress < 1) start();
    if (!video) return;
    if (!progress) video.classList.remove("is-live");
    scheduleSeek();
  }
  requestUpdate();
}
