/** Zahl weich hochzählen (Paketpreise beim Wechsel der Fahrzeugklasse). */
export function tweenNumber(el: HTMLElement, to: number, duration = 700) {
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
    const k = motion.matches ? 1 : Math.min(1, (t - t0) / duration);
    const e = 1 - Math.pow(1 - k, 4);
    el.textContent = k < 1 ? fmt(from + (to - from) * e) : exact(to);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
