/**
 * Scrollgekoppelte Kapitel der Startseite im Sandbox-Aufbau (15.12.2026):
 * Statement Wort für Wort, Ablauf als fixiertes Kapitel, horizontale Galerie.
 * Nur Klassen und transform werden gesetzt; ohne Bewegung (reduced motion)
 * oder in flachen Fenstern zeigt das CSS alle Inhalte statisch.
 */
export function sandboxHomeMotion(root: HTMLElement, signal: AbortSignal) {
  const still = matchMedia("(prefers-reduced-motion: reduce), (max-height: 560px)");
  const wide = matchMedia("(min-width: 900px)");
  const stmt = root.querySelector<HTMLElement>(".sh-stmt");
  const words = stmt ? [...stmt.querySelectorAll<HTMLElement>(".sh-word")] : [];
  const stmtP = stmt?.querySelector<HTMLElement>(".sh-stmt__p");
  const pin = root.querySelector<HTMLElement>(".sh-pin");
  const steps = pin ? [...pin.querySelectorAll<HTMLElement>(".sh-step")] : [];
  const bars = pin ? [...pin.querySelectorAll<HTMLElement>(".sh-prog i")] : [];
  const shots = pin ? [...pin.querySelectorAll<HTMLElement>(".sh-shots img")] : [];
  const hs = root.querySelector<HTMLElement>(".sh-hs");
  const track = hs?.querySelector<HTMLElement>(".sh-track");
  const hsBar = hs?.querySelector<HTMLElement>(".sh-hs__bar i");
  let pending = 0;
  let dist = 0;

  const progress = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
  };

  // Die Höhe des Abschnitts legt das CSS fest (Spurbreite aus dem Markup); hier wird sie nur gelesen.
  const hsIn = hs?.querySelector<HTMLElement>(".sh-hs__in");
  function measure() {
    if (!hs || !track || !hsIn) return;
    if (still.matches || !wide.matches) {
      track.style.transform = "";
      dist = 0;
      return;
    }
    dist = Math.max(0, hs.offsetHeight - hsIn.offsetHeight);
  }

  function update() {
    pending = 0;
    if (still.matches) {
      words.forEach((w) => w.classList.add("on"));
      stmtP?.classList.add("on");
      steps.forEach((s) => s.classList.add("on"));
      return;
    }
    if (stmt) {
      const p = progress(stmt);
      const lit = Math.round(Math.min(1, p * 1.25) * words.length);
      words.forEach((w, i) => w.classList.toggle("on", i < lit));
      stmtP?.classList.toggle("on", p > 0.82);
    }
    if (pin && steps.length) {
      const index = Math.min(steps.length - 1, Math.floor(progress(pin) * steps.length));
      steps.forEach((s, i) => s.classList.toggle("on", i === index));
      bars.forEach((b, i) => b.classList.toggle("on", i <= index));
      shots.forEach((img, i) => img.classList.toggle("on", i <= index));
    }
    if (hs && track && dist > 0) {
      const p = progress(hs);
      track.style.transform = `translate3d(${-p * dist}px,0,0)`;
      if (hsBar) hsBar.style.transform = `scaleX(${p})`;
    }
  }

  const request = () => {
    if (!pending && !signal.aborted) pending = requestAnimationFrame(update);
  };
  const remeasure = () => {
    measure();
    request();
  };
  // Tastatur: Fokus in der seitwärts laufenden Spur scrollt die Seite zur Karte,
  // statt den abgeschnittenen Rahmen zu verschieben.
  track?.addEventListener("focusin", (event) => {
    if (!hs || !hsIn || dist <= 0) return;
    hsIn.scrollLeft = 0;
    const card = (event.target as HTMLElement).closest<HTMLElement>(".sh-card");
    if (!card) return;
    const pad = parseFloat(getComputedStyle(track).paddingLeft) || 0;
    const p = Math.min(1, Math.max(0, (card.offsetLeft + card.offsetWidth + pad - innerWidth) / dist));
    const top = hs.getBoundingClientRect().top + scrollY + p * (hs.offsetHeight - innerHeight);
    scrollTo({ top, behavior: "instant" });
  }, { signal });
  addEventListener("scroll", request, { passive: true, signal });
  addEventListener("resize", remeasure, { signal });
  still.addEventListener("change", remeasure, { signal });
  wide.addEventListener("change", remeasure, { signal });
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(pending);
    if (track) track.style.transform = "";
  }, { once: true });
  remeasure();
}
