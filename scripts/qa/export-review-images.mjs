import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";

assertIsolatedGithubCi();
// Only screenshots of this run's synthetic fixtures/public website are exported.
// Original PNGs remain in the normal artifact; compact copies also travel in the
// decoded job log when an audit client cannot download binary ZIP artifacts.
const packageImages = [390, 1366].flatMap(width =>
  ["classic","signature","ceramic","high-end"].flatMap(slug =>
    ["", "-card", "-selection", "-total"].map(step => `packages/${width}-${slug}${step}.png`)));
const qrScreenshots = [390, 1366].flatMap(width => {
  const pages = ["start", "preise", "leistungen", "pakete-classic", "pakete-signature", "pakete-ceramic", "pakete-high-end", "visitenkarte"];
  const cardViews = ["start-karten", "preise-karten"].flatMap(name =>
    width === 390 ? ["classic", "signature", "ceramic", "high-end"].map(slug => name + "-" + slug) : [name]);
  return [...pages, ...cardViews].map(name => `qr-review/${name}-${width}.png`);
});
const files = [
  ...qrScreenshots,
  ...packageImages,
  ...[390, 1440].flatMap((width) => [`booking-ui/chromium-${width}-rundum-initial-first-visit.png`, `booking-ui/chromium-${width}-rundum-initial-consent-dismissed.png`]),
  ...[320, 768, 1024, 1440].flatMap((width) => [`booking-ui/chromium-${width}-rundum-intro.png`, `booking-ui/chromium-${width}-rundum-form.png`]),
  ...[320, 390, 768, 900, 959, 960, 1024, 1440].map((width) => `review-header-${width}.png`),
  ...[390, 1440].map((width) => `review-booking-target-${width}.png`),
  ...["home", "leistungen", "luxusfahrzeuge"].flatMap((page) =>
    [390, 1440].map((width) => `reference-${page}-${width}-1x.jpg`)),
  ...["mobile", "desktop"].flatMap((device) =>
    ["depth", "reduced"].map((stage) => `hero-stability/${device}-${stage}.png`)),
  "hero-stability/landscape-first-visit.png",
  "hero-stability/narrow-mobile-first-visit.png",
  "hero-stability/compact-desktop-first-visit.png",
  "booking-ui/desktop-package-1.png",
  "booking-ui/desktop-package-2.png",
  "booking-ui/desktop-package-3.png",
  "booking-ui/desktop-packages-reduced-motion.png",
  "booking-ui/desktop-1280-kontakt.png",
  "booking-ui/mobile-390-auswahl.png",
  "booking-ui/mobile-390-kontakt.png",
  "mobile-390--abholservice-nagold.png",
  // The independent Studio job produces only these fixtures. Keep its existing
  // evidence available without adding another five images to the public run.
  "website-studio/desktop-preview.png",
  "website-studio/desktop-media.png",
  "website-studio/mobile-editor.png",
  "website-studio/mobile-legacy-editor.png",
  "website-studio/mobile-login.png",
];
const output = resolve(".qa-output/review-images");
await mkdir(output, { recursive: true });
let exported = 0;
for (const file of files) {
  if (exported >= 43 + packageImages.length + qrScreenshots.length) break;
  let source;
  try { source = await readFile(resolve(".qa-output", file)); }
  catch (error) {
    if (error.code === "ENOENT") { console.log(`REVIEW_IMAGE_MISSING:${file}`); continue; }
    throw error;
  }
  const picture = sharp(source);
  // Preserve the requested 390/1366 pixel screenshots and full QR page heights.
  if (!qrScreenshots.includes(file))
    picture.resize({ width: 1200, height: 1500, fit: "inside", withoutEnlargement: true });
  const { data, info } = await picture.jpeg({ quality: 80 }).toBuffer({ resolveWithObject: true });
  const name = file.replaceAll("/", "-").replace(/\.png$/, ".jpg");
  await writeFile(resolve(output, name), data);
  console.log("WG_REVIEW_IMAGE:" + JSON.stringify({ name, width: info.width, height: info.height, sha256: createHash("sha256").update(data).digest("hex"), data: data.toString("base64") }));
  exported++;
}

