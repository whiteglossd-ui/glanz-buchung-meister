import { createHash } from "node:crypto";
import { deflateSync } from "node:zlib";
import { BAUSTEINE, type Baustein } from "./konfigurator-bausteine.mjs";
import { FASSUNG_FOTO_PFAD, type FotoEintrag, type KarteInhalt, type SeitenInhalte } from "./fassung.server.ts";

/**
 * Etappe 7: Probe-Inhalte für den isolierten Prüfserver (`/konfigurator?probe=fassung`).
 * Zeigt, wie Erklärungen und Fotos aus einer veröffentlichten Fassung auf der Seite aussehen.
 * Nur mit KONFIGURATOR_PROBE=1 im isolierten GitHub-Prüflauf, nie auf dem Webseiten-Server.
 * Fotos sind im Code erzeugte Farbverläufe, keine echten Bilder.
 */
const PROBE = [
  { key: "baustein:motorraum", text: "Beispieltext aus der Panel-Fassung: Motorraum schonend reinigen.", von: [24, 30, 40], bis: [92, 104, 124], alt: "Probe-Foto Motorraum (Farbverlauf)" },
  // Nur Foto, kein Text: Die Karte behält ihren eingebauten Text.
  { key: "baustein:kunststoffpflege", text: null, von: [40, 28, 22], bis: [120, 92, 70], alt: "Probe-Foto Kunststoffpflege (Farbverlauf)" },
  { key: "aufschlag:innen", text: "Beispieltext aus der Panel-Fassung: Wähle die Stufe, die deinem Innenraum am nächsten kommt.", von: [20, 26, 30], bis: [70, 86, 96], alt: "Probe-Foto Innenraum (Farbverlauf)" },
  { key: "option:aussen:mittel", text: null, von: [26, 34, 30], bis: [88, 112, 98], alt: "Probe-Foto Außen mittel (Farbverlauf)" },
  { key: "extra:tierhaare", text: null, von: [30, 30, 30], bis: [110, 110, 110], alt: "Probe-Foto Tierhaare (Farbverlauf)" },
] as const;

const WIDTH = 960;
const HEIGHT = 640;
const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes: Uint8Array) {
  let c = 0xffffffff;
  for (const byte of bytes) c = CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array) {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  out.set(new TextEncoder().encode(type), 4);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}
/** Diagonaler Farbverlauf als PNG (RGB, 8 Bit). */
function gradientPng(von: readonly number[], bis: readonly number[]) {
  const raw = new Uint8Array(HEIGHT * (1 + WIDTH * 3));
  for (let y = 0; y < HEIGHT; y += 1) {
    const row = y * (1 + WIDTH * 3);
    for (let x = 0; x < WIDTH; x += 1) {
      const t = (x / WIDTH + y / HEIGHT) / 2;
      for (let c = 0; c < 3; c += 1) raw[row + 1 + x * 3 + c] = Math.round(von[c] + (bis[c] - von[c]) * t);
    }
  }
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, WIDTH);
  view.setUint32(4, HEIGHT);
  header.set([8, 2, 0, 0, 0], 8);
  const parts = [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", header), chunk("IDAT", deflateSync(raw)), chunk("IEND", new Uint8Array())];
  const png = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    png.set(part, offset);
    offset += part.length;
  }
  return png;
}

let cache: { fotos: Map<string, FotoEintrag>; inhalte: Record<string, KarteInhalt> } | null = null;
function build() {
  if (cache) return cache;
  const fotos = new Map<string, FotoEintrag>();
  const inhalte: Record<string, KarteInhalt> = {};
  for (const probe of PROBE) {
    const bytes = gradientPng(probe.von, probe.bis);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    fotos.set(sha256, { bytes, mime: "image/png" });
    inhalte[probe.key] = { text: probe.text, foto: { src: FASSUNG_FOTO_PFAD + sha256, alt: probe.alt, width: WIDTH, height: HEIGHT } };
  }
  cache = { fotos, inhalte };
  return cache;
}
export const probeInhalte = () => build().inhalte;
/** Eingebaute Bausteine, zwei davon mit Beispiel-Text und -Foto. */
export const probeBausteine = (): Baustein[] => BAUSTEINE.map((b) => {
  const probe = build().inhalte[`baustein:${b.id}`];
  return probe ? { ...b, text: probe.text ?? b.text, foto: probe.foto } : b;
});
export const probeFoto = (sha256: string) => build().fotos.get(sha256) ?? null;

/** Etappe 7T: Probe-Texte und -FAQ (nur isolierte CI mit ?probe=1). Sichtbar als Beispiel, nie echte Inhalte. */
export function probeSeitenInhalte(): SeitenInhalte {
  return {
    texte: {
      "seite:intro": "Beispieltext aus der Panel-Fassung: Einleitung der Seite, im Panel bearbeitet und veröffentlicht.",
      "frage:lack": "Beispieltext aus der Panel-Fassung: Frage zum Lack.",
      "ziel:alltag": "Beispieltext aus der Panel-Fassung: Ziel Alltag.",
      "abschnitt:innen:tipp": "Beispieltext aus der Panel-Fassung: Tipp zum Innenraum.",
      "abschnitt:uebersicht:text": "Beispieltext aus der Panel-Fassung: Erklärung zur Übersicht.",
    },
    faq: [
      { frage: "Beispielfrage aus der Panel-Fassung?", antwort: "Beispielantwort aus der Panel-Fassung. Im Panel als FAQ für /konfigurator veröffentlicht." },
    ],
  };
}
