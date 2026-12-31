import { scrollFilm } from "@/data/scroll-film";
import { loadSeekableVideo } from "@/lib/seekable-video";

// Studiofahrt zur Fahrertür (15.12.2026): 136 Bilder bei 24 fps, jedes ein Schlüsselbild.
const fps = 24;
// Ruhige Fahrt: Das angezeigte Bild folgt der Scrollposition weich (ease) und
// höchstens maxStep Filmbilder je 60-Hz-Bildschirmbild, auch bei schnellem Wischen.
const ease = 0.12;
const maxStep = 0.8;

type Connection = EventTarget & { saveData?: boolean; effectiveType?: string };

/** Die Seite scrollt frei, Bildstand und Bildausschnitt folgen der Position. Das Intro liegt im
 * selben Rahmen: Der Scrollfilm beginnt mit dessen letztem Bild (Auftrag 30.12.2026). */
export function homeScrollFilm(reel: HTMLElement, signal: AbortSignal) {
  const mobile = matchMedia(scrollFilm.mobileQuery);
  const still = matchMedia("(prefers-reduced-motion: reduce), (max-height: 560px)");
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  const connection = (navigator as Navigator & { connection?: Connection }).connection;
  const picture = reel.querySelector(".reel__media picture");
  const media = reel.querySelector<HTMLElement>(".reel__media");
  const hero = reel.querySelector<HTMLElement>(".reel__ch--0");
  const frameBox = reel.querySelector<HTMLElement>(".reel__stage");
  const inside = reel.querySelector<HTMLElement>(".reel__chapter--inside");
  // Beide Kapitelfotos öffnen sich mit --in.
  const chapters = [...reel.querySelectorAll<HTMLElement>(".reel__chapter")];
  let pending = 0;
  let video: HTMLVideoElement | undefined;
  let light: HTMLImageElement | undefined;
  let release: (() => void) | undefined;
  let failed = false;
  let warm = false;
  let progress = 0;
  // Weitester erreichter Filmstand seit dem Seitenanfang.
  let peak = 0;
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
    light?.remove();
    light = undefined;
    shown = 0;
    shownFrame = 0;
    lastTick = 0;
    peak = 0;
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
    // Am Handy übernimmt der Film erst bildfüllend. Bis dahin schaltet dieses Standbild die
    // Scheinwerfer ein (Lars, 31.12.2026). Die Deckkraft folgt --cam im Stylesheet.
    if (mobile.matches) {
      light = document.createElement("img");
      light.className = "reel__light";
      light.alt = "";
      light.decoding = "async";
      light.src = scrollFilm.mobileLight;
      film.before(light);
    }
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
  quiet.addEventListener("change", requestUpdate, { signal });
  connection?.addEventListener("change", requestUpdate, { signal });

  window.addEventListener("scroll", requestUpdate, { passive: true, signal });
  window.addEventListener("resize", requestUpdate, { signal });
  document.addEventListener("visibilitychange", requestUpdate, { signal });

  // Am PC lädt der Film vor, sobald das Intro durch ist und sich Maus, Rad oder Tastatur rühren.
  // Wer die Seite nur kurz öffnet, lädt ihn nie.
  // Handys holen nach dem Intro nur die Datei in den Zwischenspeicher, damit die Fahrt beim
  // ersten Wischen sofort da ist. Bei Datensparmodus oder langsamem Netz passiert das nicht.
  const intro = reel.querySelector<HTMLVideoElement>(".sh-hero__film");
  const prepare = () => {
    warm = !mobile.matches;
    requestUpdate();
  };
  const slow = () =>
    still.matches || connection?.saveData || ["slow-2g", "2g", "3g"].includes(connection?.effectiveType ?? "");
  intro?.addEventListener(
    "ended",
    () => {
      if (!mobile.matches || video || slow()) return;
      void fetch(scrollFilm.mobileVideo, { signal, credentials: "same-origin", priority: "low" })
        .then((response) => response.blob())
        .catch(() => undefined);
    },
    { once: true, signal },
  );
  const intent = new AbortController();
  const stirred = () => {
    if (intro && !intro.ended && !intro.dataset.blocked && !intro.error) return;
    intent.abort();
    prepare();
  };
  signal.addEventListener("abort", () => intent.abort(), { once: true });
  for (const event of ["pointermove", "wheel", "keydown"])
    window.addEventListener(event, stirred, { passive: true, signal: intent.signal });
  signal.addEventListener("abort", () => {
    clearCamera();
    for (const chapter of chapters) chapter.style.removeProperty("--in");
  }, { once: true });

  /** Weg, auf dem der Rahmen vom Hero-Ausschnitt bildfüllend wird. */
  const approach = () => (hero?.offsetHeight ?? 0) * (mobile.matches ? 0.6 : 0.8);
  function clearCamera() {
    reel.style.removeProperty("--cam");
    for (const name of ["--zx", "--zy", "--zs"]) frameBox?.style.removeProperty(name);
  }
  /** 0 am Seitenanfang, 1 sobald der Rahmen seinen Weg zurückgelegt hat, mit weichem Anfang und Ende. */
  function approachStep() {
    const p = Math.min(1, Math.max(0, -reel.getBoundingClientRect().top / Math.max(1, approach())));
    return p * p * (3 - 2 * p);
  }
  function moveCamera() {
    if (still.matches) {
      clearCamera();
      for (const chapter of chapters) chapter.style.removeProperty("--in");
      // Handy quer: kein Film, das Standbild kommt beim Scrollen nur sanft näher.
      if (!quiet.matches) frameBox?.style.setProperty("--zs", (1 + 0.06 * approachStep()).toFixed(4));
      return;
    }
    const cam = approachStep();
    reel.style.setProperty("--cam", cam.toFixed(4));
    // Vom Hero-Ausschnitt bis bildfüllend, Mitte auf Mitte. Die Handyversion zeigt 810 von 1920 Bildpunkten.
    if (frameBox && media) {
      const width = media.offsetWidth;
      const height = media.offsetHeight;
      const full = mobile.matches ? (width * 1920) / 810 : Math.max(width, (height * 16) / 9);
      const x = width / 2 - frameBox.offsetLeft - frameBox.offsetWidth / 2;
      const y = height / 2 - frameBox.offsetTop - frameBox.offsetHeight / 2;
      frameBox.style.setProperty("--zx", (x * cam).toFixed(2) + "px");
      frameBox.style.setProperty("--zy", (y * cam).toFixed(2) + "px");
      frameBox.style.setProperty("--zs", (1 + (full / frameBox.offsetWidth - 1) * cam).toFixed(4));
    }
    // Die Kapitelfotos öffnen sich über dem weiterlaufenden Film.
    const view = window.innerHeight;
    const tops = chapters.map((chapter) => chapter.getBoundingClientRect().top);
    chapters.forEach((chapter, i) => {
      const open = Math.min(1, Math.max(0, (view * 0.7 - tops[i]) / (view * 0.6)));
      chapter.style.setProperty("--in", (open * open * (3 - 2 * open)).toFixed(4));
    });
  }

  function requestUpdate() {
    if (!pending && !signal.aborted) pending = requestAnimationFrame(update);
  }

  function update() {
    pending = 0;
    moveCamera();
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
    // Am PC fährt der Film sofort mit. Die Handyversion ist enger geschnitten und übernimmt erst,
    // wenn der Rahmen genau ihren Ausschnitt erreicht hat. Früher entstünde ein sichtbarer Sprung.
    // Steht der zweite Kapiteltext mittig, sind 80 % des Films erreicht. Der Rest läuft langsam
    // hinter dem Statement weiter, damit nach dem Film keine schwarze Fläche folgt.
    const lead = mobile.matches ? approach() : 0;
    const stage = media.offsetHeight;
    const door = inside ? inside.offsetTop + (inside.offsetHeight - stage) / 2 : height - stage;
    const scrolled = -top;
    const wanted = scrolled <= door
      ? Math.max(0, (scrolled - lead) / Math.max(1, door - lead)) * 0.8
      : Math.min(1, 0.8 + (0.2 * (scrolled - door)) / Math.max(1, (height - stage - door) * 0.8));
    // Der Film läuft nur vorwärts (Lars, 23.12.2026): Beim Zurückscrollen bleibt das erreichte Bild
    // stehen. Erst wenn der Hero wieder ins Bild kommt, fährt er am PC auf das erste Bild zurück.
    // Das ist zugleich das letzte Bild des Intros, deshalb gibt es oben keinen Schnitt.
    const rewind = mobile.matches ? 0 : (hero?.offsetHeight ?? 0) * 0.5;
    peak = scrolled <= lead ? 0 : Math.max(peak, wanted);
    progress = scrolled < rewind ? Math.max(wanted, (peak * Math.max(0, scrolled)) / rewind) : peak;
    if (!progress) shown = 0;
    // Mit #buchung bleibt nur ein schmaler Streifen hinter dem Header.
    // Bei direktem Einstieg dort erst auf dem Rückweg in die Fahrt laden.
    if (!video && (warm || -top > 0) && progress < 1) start();
    if (!video) return;
    if (!progress) video.classList.remove("is-live");
    scheduleSeek();
  }
  requestUpdate();
}
