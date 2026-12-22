// Run from any directory: node scripts/import-brand-logo.mjs /path/to/White-Gloss-Logo-Auto-korrigiert-transparent.png
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { icoFromPng } from "./brand-ico.mjs";

const name = "White-Gloss-Logo-Auto-korrigiert-transparent.png";
const input = process.argv[2];
if (process.argv.length !== 3 || basename(input) !== name)
  throw new Error(`Bitte den Pfad zur unveränderten Originaldatei ${name} angeben.`);

const root = fileURLToPath(new URL("../", import.meta.url));
const source = await readFile(input);
const { format, width, height, hasAlpha, pages } = await sharp(source).metadata();
if (format !== "png" || !hasAlpha || (pages ?? 1) !== 1)
  throw new Error("Als Quelle wird das transparente, einseitige Original-PNG benötigt.");
if (width !== 2258 || height !== 1079)
  throw new Error(`Das Original muss 2258 × 1079 Pixel haben. Geliefert wurden ${width} × ${height}.`);
const stats = await sharp(source).stats();
if (stats.isOpaque || stats.channels.at(-1).max === 0)
  throw new Error("Das Original muss sichtbare und transparente Bildbereiche enthalten.");
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const files = new Map([[`public/media/brand/${name}`, source]]);
const transparent = { r: 0, g: 0, b: 0, alpha: 0 };
const contain = { fit: "contain", background: transparent };
for (const width of [176, 280, 352, 440, 760]) {
  const scaled = sharp(source).resize({ width });
  files.set(
    `public/media/logo-${width}.webp`,
    await scaled.clone().webp({ quality: 90 }).toBuffer(),
  );
  if (width !== 760)
    files.set(
      `public/media/logo-${width}.avif`,
      await scaled.clone().avif({ quality: 75 }).toBuffer(),
    );
}
for (const width of [240, 360, 480, 720]) {
  files.set(
    `public/media/brand/wordmark-${width}.webp`,
    await sharp(source).resize({ width }).webp({ quality: 90 }).toBuffer(),
  );
}
for (const width of [440, 760])
  files.set(`public/wgd-logo-${width}.webp`, files.get(`public/media/logo-${width}.webp`));
files.set("public/wgd-document-logo.png", source);
for (const size of [48, 180, 192, 512]) {
  // A maskable icon's safe circle has a diameter of 80% of the square.
  // Reserve a centered square inside it so even the four logo corners remain visible.
  const pad = size === 512 ? Math.ceil((size * (1 - 0.8 / Math.SQRT2)) / 2) : 0;
  let icon = sharp(source).resize(size - 2 * pad, size - 2 * pad, contain);
  if (pad)
    icon = icon.extend({ left: pad, right: pad, top: pad, bottom: pad, background: transparent });
  // Das 192er-Icon lädt jede Seite früh: Farbpalette statt Vollfarbe, halbe Größe, kein sichtbarer Unterschied.
  const png = await icon.png(size === 192 ? { palette: true, quality: 100, effort: 10 } : {}).toBuffer();
  if (size === 180) {
    files.set("public/apple-touch-icon.png", png);
    files.set("public/__grok/icon-180.png", png);
  } else files.set(`public/favicon-${size}.png`, png);
}
const smallIcon = files.get("public/favicon-48.png");
files.set("public/favicon.ico", icoFromPng(smallIcon, 48));
files.set(
  "public/favicon.svg",
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><image width="48" height="48" href="data:image/png;base64,${smallIcon.toString("base64")}"/></svg>\n`,
  ),
);
const card = sharp(source).resize(1200, 630, contain);
files.set("public/media/brand/logo-og.png", await card.clone().png().toBuffer());
files.set(
  "public/og.jpg",
  await card.clone().flatten({ background: "#080a0d" }).jpeg({ quality: 85 }).toBuffer(),
);

const manifest = {
  width,
  height,
  sha256: digest(source),
  iconSha256: digest(files.get("public/favicon-192.png")),
};
files.set(
  "src/data/brand-logo.generated.json",
  Buffer.from(JSON.stringify(manifest, null, 2) + "\n"),
);

// Prepare every representation before changing versioned files. Each path is
// replaced atomically. The manifest is the final path, making retries idempotent.
for (const [path, bytes] of files) {
  const target = join(root, path);
  await mkdir(dirname(target), { recursive: true });
  const tmp = target + "." + process.pid + ".tmp";
  await writeFile(tmp, bytes);
  await rename(tmp, target);
}
console.log(`${files.size} Dateien geschrieben. Original SHA-256 ${manifest.sha256}`);
