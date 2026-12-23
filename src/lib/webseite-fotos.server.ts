import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import plaetze from "../data/foto-plaetze.generated.json" with { type: "json" };

/**
 * Fotos, die der Betreiber im Panel ausgetauscht hat. Jedes Foto entsteht in genau den Maßen und Formaten der
 * eingebauten Dateien und wird unter denselben Adressen ausgeliefert (`server/live-fotos.ts`). Seiten, Aufbau und
 * Beschnitt bleiben dadurch unverändert. Fehlt etwas, zeigt die Webseite das eingebaute Foto.
 */
export type Foto = { sha256: string; fokus: [number, number]; alt: string };
export type Fotos = Record<string, Foto>;
export type FotoDatei = { bytes: Uint8Array<ArrayBuffer>; type: string; etag: string };
type Platz = { hell?: number; dateien: Record<string, number[]> };

export const FOTO_MAX_BYTES = 8 * 1024 * 1024;
const PLAETZE = plaetze as unknown as Record<string, Platz>;
const TYPES: Record<string, string> = { avif: "image/avif", webp: "image/webp", jpg: "image/jpeg" };
/** Ändert sich die Umrechnung, entstehen neue Dateien statt alter Zwischenstände. */
const REZEPT = "1";

const percent = (value: unknown): value is number => typeof value === "number" && value >= 0 && value <= 100;

/** Unbekannte Plätze werden übergangen (Panel darf neuer sein). Ein fehlerhafter Eintrag macht die Fassung ungültig (`null`). */
export function checkFotos(value: unknown): Fotos | null {
  if (value === undefined) return {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const result: Fotos = {};
  for (const [key, entry] of Object.entries(value as Record<string, Partial<Foto> | null>)) {
    if (!Object.hasOwn(PLAETZE, key)) continue;
    const { sha256, fokus, alt } = entry ?? {};
    if (typeof sha256 !== "string" || !/^[a-f0-9]{64}$/.test(sha256)) return null;
    if (!Array.isArray(fokus) || fokus.length !== 2 || !fokus.every(percent)) return null;
    if (typeof alt !== "string" || !alt.trim() || alt.length > 200) return null;
    result[key] = { sha256, fokus: [fokus[0], fokus[1]], alt };
  }
  return result;
}

/** Ausschnitt in Zielgröße. `fokus` in Prozent: 0 = links/oben, 50 = Mitte, 100 = rechts/unten. */
export async function fotoVariante(
  original: Uint8Array,
  file: string,
  [width, height]: number[],
  fokus: Foto["fokus"],
  hell?: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const source = sharp(original, { limitInputPixels: 50_000_000, failOn: "error" });
  const meta = await source.metadata();
  const scale = Math.max(width / meta.width, height / meta.height);
  const full = [Math.max(width, Math.round(meta.width * scale)), Math.max(height, Math.round(meta.height * scale))];
  let image = source.resize({ width: full[0], height: full[1], fit: "fill" }).extract({
    left: Math.round(((full[0] - width) * fokus[0]) / 100),
    top: Math.round(((full[1] - height) * fokus[1]) / 100),
    width,
    height,
  });
  if (hell) {
    // Auf diesen Bildern steht heller Text. Ein helles Foto wird so weit abgedunkelt, dass er lesbar bleibt.
    const { channels } = await sharp(original).resize(64, 64, { fit: "fill" }).greyscale().stats();
    const factor = Math.min(1, hell / Math.max(1, channels[0].mean));
    if (factor < 1) image = image.linear(factor, 0);
  }
  image = image.toColourspace("srgb");
  const type = file.slice(file.lastIndexOf(".") + 1);
  const output =
    type === "avif" ? image.avif({ quality: 55, effort: 3 })
    : type === "webp" ? image.webp({ quality: 82 })
    : image.jpeg({ quality: 84, mozjpeg: true });
  return new Uint8Array(await output.toBuffer());
}

/** Zwischenspeicher über Neustarts hinweg. Nur ein eigener, privater Ordner wird benutzt, sonst keiner. */
async function privateDirectory(path: string): Promise<string | null> {
  try {
    await mkdir(path, { recursive: true, mode: 0o700 });
    const info = await lstat(path);
    const own = info.isDirectory() && (typeof process.getuid !== "function" || info.uid === process.getuid());
    return own && (info.mode & 0o022) === 0 ? path : null;
  } catch {
    return null;
  }
}

export type FotoRegister = Map<string, FotoDatei>;
/** Server-Plugin und Seiten liegen in getrennten Bündeln. Beide benutzen dieses eine Verzeichnis im Prozess. */
export const FOTO_REGISTER = Symbol.for("white-gloss.webseite-fotos");
export function fotoRegister(): FotoRegister {
  const shared = globalThis as unknown as Record<symbol, FotoRegister | undefined>;
  return (shared[FOTO_REGISTER] ??= new Map());
}

export function createFotoSync(options: {
  fetchFoto: (sha256: string) => Promise<Uint8Array>;
  register?: FotoRegister;
  cacheDir?: string | null;
}) {
  const register = options.register ?? fotoRegister();
  const shown = new Map<string, string>();
  const cacheDir = options.cacheDir === null ? Promise.resolve(null) : privateDirectory(options.cacheDir ?? join(tmpdir(), "white-gloss-fotos"));

  async function prepare(foto: Foto, platz: Platz) {
    const cache = await cacheDir;
    let original: Uint8Array | undefined;
    const files: [string, FotoDatei][] = [];
    // Nacheinander: Die Umrechnung darf Besucher nicht ausbremsen.
    for (const [file, size] of Object.entries(platz.dateien)) {
      const id = createHash("sha256").update(JSON.stringify([REZEPT, foto.sha256, foto.fokus, platz.hell ?? 0, file, size])).digest("hex");
      const path = cache && join(cache, id);
      let bytes = path ? await readFile(path).then((data) => new Uint8Array(data), () => undefined) : undefined;
      if (!bytes?.byteLength) {
        if (!original) {
          original = await options.fetchFoto(foto.sha256);
          if (createHash("sha256").update(original).digest("hex") !== foto.sha256) throw new Error("Prüfsumme des Fotos passt nicht.");
        }
        bytes = await fotoVariante(original, file, size, foto.fokus, platz.hell);
        if (path) {
          const temporary = `${path}.${process.pid}`;
          await writeFile(temporary, bytes, { mode: 0o600 }).then(() => rename(temporary, path)).catch(() => undefined);
        }
      }
      files.push([file, { bytes, type: TYPES[file.slice(file.lastIndexOf(".") + 1)], etag: `"${id.slice(0, 32)}"` }]);
    }
    return files;
  }

  /** Stellt genau diese Fotos ein. Ein Platz wechselt erst, wenn alle seine Dateien fertig sind. `false`: später noch einmal. */
  return async function sync(fotos: Fotos): Promise<boolean> {
    let complete = true;
    for (const [key, platz] of Object.entries(PLAETZE)) {
      const foto = fotos[key];
      const wanted = foto ? JSON.stringify([foto.sha256, foto.fokus]) : undefined;
      if (shown.get(key) === wanted) continue;
      if (!foto) {
        for (const file of Object.keys(platz.dateien)) register.delete(file);
        shown.delete(key);
        continue;
      }
      try {
        for (const [file, data] of await prepare(foto, platz)) register.set(file, data);
        shown.set(key, wanted!);
      } catch {
        complete = false;
      }
    }
    return complete;
  };
}

/** Beschreibungen je Bildadresse, für die Seiten. */
export const fotoTexte = (fotos: Fotos) =>
  Object.fromEntries(Object.entries(fotos).flatMap(([key, { alt }]) => Object.keys(PLAETZE[key].dateien).map((file) => [file, alt])));
