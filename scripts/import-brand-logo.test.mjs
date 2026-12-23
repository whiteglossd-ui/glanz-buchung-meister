import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import test from "node:test";
import sharp from "sharp";

const repo = fileURLToPath(new URL("../", import.meta.url));
const file = "White-Gloss-Logo-Auto-korrigiert-transparent.png";

test("logo import preserves source bytes, transparency, image dimensions and icon safe area", async () => {
  const temp = await mkdtemp(join(tmpdir(), "brand-import-"));
  try {
    await mkdir(join(temp, "scripts"));
    await symlink(join(repo, "node_modules"), join(temp, "node_modules"), "dir");
    for (const script of ["import-brand-logo.mjs", "brand-ico.mjs", "write-favicon.mjs"])
      await copyFile(join(repo, "scripts", script), join(temp, "scripts", script));
    const input = join(temp, file);
    const run = () =>
      execFileSync(process.execPath, [join(temp, "scripts/import-brand-logo.mjs"), input], {
        stdio: "pipe",
      });
    // Generic RGBA pixels exist only in this test's private directory.
    const width = 2258;
    const height = 1079;
    const raw = Buffer.alloc(width * height * 4);
    const params = { raw: { width, height, channels: 4 } };
    for (const fill of [0, 255]) {
      raw.fill(fill);
      await writeFile(input, await sharp(raw, params).png().toBuffer());
      assert.throws(run, /sichtbare und transparente Bildbereiche/);
    }
    raw.fill(0, 0, width * 100 * 4);
    await writeFile(input, await sharp(raw, params).resize(2048, 979).png().toBuffer());
    assert.throws(run, /2258 × 1079/);
    assert.ok(!(await readdir(temp)).includes("public"));
    await writeFile(input, await sharp(raw, params).png().toBuffer());
    run();
    const publicFile = (name) => readFile(join(temp, "public", name));
    const original = await readFile(input);
    assert.deepEqual(await publicFile("media/brand/" + file), original);
    assert.deepEqual(await publicFile("wgd-document-logo.png"), original);
    const digest = (data) => createHash("sha256").update(data).digest("hex");
    const manifest = JSON.parse(
      await readFile(join(temp, "src/data/brand-logo.generated.json"), "utf8"),
    );
    assert.deepEqual(manifest, {
      width,
      height,
      sha256: digest(original),
      iconSha256: digest(await publicFile("favicon-192.png")),
    });
    async function checkAsset(asset, w, h, alpha = true) {
      const bytes = await publicFile(asset);
      assert.ok(bytes.length > 0, asset);
      const m = await sharp(bytes).metadata();
      assert.deepEqual([m.width, m.height, m.hasAlpha], [w, h, alpha], asset);
      if (alpha) assert.equal((await sharp(bytes).stats()).isOpaque, false, asset);
    }
    const scaledHeight = (w) => Math.round(w * height / width);
    for (const w of [176, 280, 352, 440, 760]) {
      await checkAsset(`media/logo-${w}.webp`, w, scaledHeight(w));
      if (w !== 760) await checkAsset(`media/logo-${w}.avif`, w, scaledHeight(w));
    }
    for (const w of [240, 360, 480, 720])
      await checkAsset(`media/brand/wordmark-${w}.webp`, w, scaledHeight(w));
    for (const w of [440, 760])
      assert.deepEqual(await publicFile(`wgd-logo-${w}.webp`), await publicFile(`media/logo-${w}.webp`));
    for (const size of [48, 192, 512]) await checkAsset(`favicon-${size}.png`, size, size);
    await checkAsset("apple-touch-icon.png", 180, 180);
    assert.deepEqual(await publicFile("__grok/icon-180.png"), await publicFile("apple-touch-icon.png"));
    await checkAsset("media/brand/logo-og.png", 1200, 630);
    await checkAsset("og.jpg", 1200, 630, false);
    const mask = await sharp(await publicFile("favicon-512.png"))
      .trim({ background: "#00000000" })
      .toBuffer({ resolveWithObject: true });
    assert.ok(Math.hypot(mask.info.width, mask.info.height) <= 512 * 0.8);
    const ico = await publicFile("favicon.ico");
    const icon = await publicFile("favicon-48.png");
    assert.deepEqual(ico.subarray(22), icon);
    const svg = (await publicFile("favicon.svg")).toString();
    assert.ok(svg.includes("data:image/png;base64," + icon.toString("base64")));
    execFileSync(process.execPath, [join(temp, "scripts/write-favicon.mjs")]);
    assert.deepEqual(await publicFile("favicon.ico"), ico);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});

test("public header serves the live wordmark, or the compact imported logo, as a plain WebP image", async () => {
  const source = await readFile(join(repo, "src/components/dark/dark-chrome.tsx"), "utf8");
  assert.match(source, /originalLogoHref\s*\? \{\s*src: "\/media\/logo-176\.webp",\s*srcSet: logoWebpSrcSet,\s*sizes: HEADER_LOGO_SIZES/);
  assert.match(source, /: \{\s*src: `\$\{BRAND\}\/wordmark-360\.webp`,\s*srcSet: WORDMARK_SRCSET/);
  assert.doesNotMatch(source, /logoAvifSrcSet/);
  assert.doesNotMatch(source, /<picture>/);
});
