/**
 * Der Router setzt nach jedem Seitenaufbau an den Seitenanfang zurück, auch
 * nach dem allerersten. Das HTML steht aber schon vorher da: Wer bei langsamem
 * Netz bereits gescrollt hatte, sprang beim Start der Seite wieder nach oben.
 * Nur der erste Aufbau lässt die Position stehen, danach stellt der Router den
 * Wert selbst zurück und jeder Seitenwechsel beginnt oben.
 */
export function keepScrollOnFirstRender<T extends { _scroll: { n: boolean } }>(router: T): T {
  router._scroll.n = false;
  return router;
}
