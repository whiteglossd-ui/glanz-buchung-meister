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
    const raw = Buffer.alloc(100 * 50 * 4, 255);
    const params = { raw: { width: 100, height: 50, channels: 4 } };
    await writeFile(input, await sharp(raw, params).png().toBuffer());
    assert.throws(run, /transparent/);
    assert.ok(!(await readdir(temp)).includes("public"));
    raw[3] = 0;
    await writeFile(input, await sharp(raw, params).png().toBuffer());
    run();
    const publicFile = (name) => readFile(join(temp, "public", name));
    const original = await readFile(input);
    assert.deepEqual(await publicFile("media/brand/" + file), original);
    const digest = (data) => createHash("sha256").update(data).digest("hex");
    const manifest = JSON.parse(
      await readFile(join(temp, "src/data/brand-logo.generated.json"), "utf8"),
    );
    assert.deepEqual(manifest, {
      width: 100,
      height: 50,
      sha256: digest(original),
      iconSha256: digest(await publicFile("favicon-192.png")),
    });
    for (const [asset, width, height] of [
      ["media/logo-760.webp", 760, 380],
      ["media/logo-280.avif", 280, 140],
      ["media/brand/wordmark-360.webp", 360, 180],
      ["media/brand/logo-og.png", 1200, 630],
      ["__grok/icon-180.png", 180, 180],
      ["favicon-512.png", 512, 512],
    ]) {
      const m = await sharp(await publicFile(asset)).metadata();
      assert.deepEqual([m.width, m.height, m.hasAlpha], [width, height, true], asset);
    }
    const mask = await sharp(await publicFile("favicon-512.png"))
      .trim({ background: "#00000000" })
      .toBuffer({ resolveWithObject: true });
    assert.ok(Math.hypot(mask.info.width, mask.info.height) <= 512 * 0.8);
    const ico = await publicFile("favicon.ico");
    assert.deepEqual(ico.subarray(22), await publicFile("favicon-48.png"));
    execFileSync(process.execPath, [join(temp, "scripts/write-favicon.mjs")]);
    assert.deepEqual(await publicFile("favicon.ico"), ico);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});
