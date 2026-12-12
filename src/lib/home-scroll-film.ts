import { scrollFilm } from "@/data/scroll-film";
import { loadSeekableVideo } from "@/lib/seekable-video";

// The two 3-second edits use 24 fps. The dissolve spans frames 18–24.
const fps = 24;
const scrollFraction = 0.55;

type Connection = EventTarget & { saveData?: boolean; effectiveType?: string };

/** The text scrolls normally. Only the decorative background follows the first
 * half screen of travel, leaving the cockpit visible as the hero scrolls out. */
export function homeScrollFilm(reel: HTMLElement, requestUpdate: () => void, signal: AbortSignal) {
  const mobile = matchMedia(scrollFilm.mobileQuery);
  const still = matchMedia("(prefers-reduced-motion: reduce), (max-height: 560px)");
  const connection = (navigator as Navigator & { connection?: Connection }).connection;
  const picture = reel.querySelector("picture");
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
    if (!video || video.seeking || video.readyState < 2 || !Number.isFinite(video.duration)) return;
    const last = Math.round(video.duration * fps) - 1;
    const current = Math.round(video.currentTime * fps);
    const target = Math.round(progress * last);
    video.classList.toggle("is-live", current > 0 && progress > 0);
    if (current === target) return;
    const step = Math.max(-5, Math.min(5, target - current));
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
    const source = mobile.matches ? scrollFilm.shortMobileVideo : scrollFilm.shortDesktopVideo;
    release = loadSeekableVideo(film, source, fail);
  }

  signal.addEventListener("abort", reset, { once: true });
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

  return ({ top, bottom, height }: DOMRect) => {
    if (
      failed ||
      !picture ||
      still.matches ||
      connection?.saveData ||
      ["slow-2g", "2g", "3g"].includes(connection?.effectiveType ?? "")
    ) {
      if (video) reset();
      return;
    }
    if (bottom <= 0 || document.hidden) return;
    progress = Math.min(1, Math.max(0, -top / (height * scrollFraction)));
    if (!video && progress > 0) start();
    if (!video) return;
    if (!progress) video.classList.remove("is-live");
    video.style.transform = `translateY(${Math.max(0, -top * 0.5)}px)`;
    scheduleSeek();
  };
}
