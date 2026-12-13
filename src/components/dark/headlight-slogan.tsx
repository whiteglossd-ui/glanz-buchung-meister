import { useEffect, useId, useRef, useState } from "react";
import "./headlight-slogan.css";

const IMG = "/media/dark/gen";

export function HeadlightSlogan() {
  const ribbon = useRef<HTMLDivElement>(null);
  const id = useId();
  const [mode, setMode] = useState<"static" | "running" | "paused">("static");
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const element = ribbon.current;
    if (!element || typeof IntersectionObserver === "undefined" || !window.matchMedia) return;

    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    if (!motion.addEventListener) return;
    let visible = false;
    const update = () => {
      if (!motion.matches) setMode("static");
      else setMode(visible && !document.hidden ? "running" : "paused");
    };
    const observer = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      update();
    });
    observer.observe(element);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  // Eine bewusste Pause bleibt auch beim Zurückscrollen und beim Tabwechsel erhalten.
  const state = paused && mode === "running" ? "paused" : mode;
  const slogan = (
    <>
      <strong>NO COMPROMISE.</strong> <strong>ONLY RESULTS.</strong>
    </>
  );

  return (
    <div className="pin">
      <div className="pin__stick" data-ribbon={state}>
        <figure className="pin__img" aria-hidden="true">
          <img
            src={`${IMG}/headlight-wide-1600.webp`}
            srcSet={`${IMG}/headlight-wide-800.webp 800w, ${IMG}/headlight-wide-1600.webp 1600w`}
            sizes="100vw"
            alt=""
            width="1600"
            height="900"
            loading="lazy"
            decoding="async"
          />
        </figure>
        <div className="ribbon" lang="en" id={id} ref={ribbon}>
          <div className="ribbon__track">
            <span className="ribbon__copy">{slogan}</span>
            {mode !== "static" && (
              <span className="ribbon__copy" aria-hidden="true">
                {slogan}
              </span>
            )}
          </div>
        </div>
        {mode !== "static" && (
          <button
            type="button"
            className="ribbon__toggle"
            aria-controls={id}
            aria-label={paused ? "Laufschrift fortsetzen" : "Laufschrift pausieren"}
            onClick={() => setPaused((value) => !value)}
          >
            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
              <path d={paused ? "M3 1 15 8 3 15Z" : "M3 2h3v12H3zM10 2h3v12h-3z"} />
            </svg>
            {paused ? "Fortsetzen" : "Pausieren"}
          </button>
        )}
      </div>
    </div>
  );
}
