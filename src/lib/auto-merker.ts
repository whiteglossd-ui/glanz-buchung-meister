/**
 * Das Auto von der Startseite in den Konfigurator (Lars, 31.12.2026: Auto eingeben, Preis sehen, fertig).
 * Der Text bleibt nur im Arbeitsspeicher dieser Seite: nichts in der Adresse, nichts gespeichert, nichts übertragen.
 */
let gemerkt = "";

export function merkeAuto(text: string) {
  gemerkt = text.trim().slice(0, 120);
}

/** Liefert den Text genau einmal. */
export function nimmAuto() {
  const text = gemerkt;
  gemerkt = "";
  return text;
}
