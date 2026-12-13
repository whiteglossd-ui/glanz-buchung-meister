import { scrollFilm } from "@/data/scroll-film";
import { loadSeekableVideo } from "@/lib/seekable-video";

// Die freigegebene Studiofahrt vom 11. Dezember hat 192 Bilder bei 24 fps.
const fps = 24;

type Connection = EventTarget & { saveData?: boolean; effectiveType?: string };

/** Die Seite scrollt frei. Nur der Bildstand folgt der Position der beiden
 * Kapitel. Es gibt weder Autoplay noch einen eigenen Scrollbereich. */
export function homeScrollFilm(reel: HTMLElement, signal: AbortSignal) {
  const mobile = matchMedia(scrollFilm.mobileQuery);
  const still = matchMedia("(prefers-reduced-motion: reduce), (max-height: 560px)");
  const connection = (navigator as Navigator & { connection?: Connection }).connection;
  const picture = reel.querySelector(".reel__media picture");
  const media = reel.querySelector<HTMLElement>(".reel__media");
  let pending = 0;
  let video: HTMLVideoElement | undefined;
  let release: (() => void) | undefined;
  let failed = false;
  let progress = 0;
  let frame = 0;

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    release?.();
    release = undefined;
    video?.remove();
    video = undefined;
  }

  function fail() {
    failed = true;
    reset();
  }

  // Coalesce wheel/touch bursts. Never interrupt an outstanding decoder seek.
  function seek() {
    frame = 0;
    if (
      document.hidden ||
      !video ||
      video.seeking ||
      video.readyState < 2 ||
      !Number.isFinite(video.duration)
    )
      return;
    const last = Math.round(video.duration * fps) - 1;
    const current = Math.round(video.currentTime * fps);
    const target = Math.round(progress * last);
    video.classList.toggle("is-live", current > 0 && progress > 0);
    if (current === target) return;
    const step = Math.max(-14, Math.min(14, target - current));
    video.currentTime = (progress === 0 ? 0 : current + step) / fps;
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
    progress = Math.min(1, Math.max(0, -top / Math.max(1, height - media.offsetHeight)));
    // Mit #buchung bleibt nur ein schmaler Streifen hinter dem Header.
    // Bei direktem Einstieg dort erst auf dem Rückweg in die Fahrt laden.
    if (!video && progress > 0 && progress < 1) start();
    if (!video) return;
    if (!progress) video.classList.remove("is-live");
    scheduleSeek();
  }
  requestUpdate();
}
