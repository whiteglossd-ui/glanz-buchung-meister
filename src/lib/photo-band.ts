/** Breite Bilder der Unterseiten: --in läuft von 0 (unterer Rand) bis 1 (Bildmitte erreicht).
 * Ohne Skript und bei reduzierter Bewegung stehen die Bilder sofort in voller Breite. */
export function observePhotoBands(root: HTMLElement) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const controller = new AbortController();
  const { signal } = controller;
  const bands = root.getElementsByClassName("ph-band") as HTMLCollectionOf<HTMLElement>;
  let frame = 0;

  function draw() {
    frame = 0;
    const height = window.innerHeight;
    const next = [...bands].map((band) => {
      const rect = band.getBoundingClientRect();
      return { band, open: Math.min(1, Math.max(0, (height - rect.top) / (height * 0.5 + rect.height / 2))) };
    });
    for (const { band, open } of next) {
      if (still.matches) band.style.removeProperty("--in");
      else band.style.setProperty("--in", open.toFixed(4));
    }
  }
  const request = () => {
    if (!frame && !signal.aborted) frame = requestAnimationFrame(draw);
  };
  window.addEventListener("scroll", request, { passive: true, signal });
  window.addEventListener("resize", request, { signal });
  still.addEventListener("change", request, { signal });
  request();
  return () => {
    controller.abort();
    cancelAnimationFrame(frame);
    for (const band of bands) band.style.removeProperty("--in");
  };
}
