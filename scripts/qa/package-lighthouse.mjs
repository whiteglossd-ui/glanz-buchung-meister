import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
import { existingLhciPackage } from "./lhci-tool.mjs";
import { qaBase, lighthouseBase } from "./ports.mjs";
import assert from "node:assert/strict";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
assertIsolatedGithubCi();
assert.ok(process.env.QA_RUN_ID);
assert.equal(process.env.FRONTEND_BASE_URL, qaBase);
const transport = JSON.parse(await readFile(".qa-output/lighthouse-transport.json", "utf8"));
assert.equal(transport.runId, process.env.QA_RUN_ID);
assert.equal(transport.origin, lighthouseBase);
const req = createRequire(await existingLhciPackage());
const pkg = req.resolve("lighthouse/package.json");
const { default: lighthouse } = await import(pathToFileURL(req.resolve("lighthouse")));
const { default: desktop } = await import(
  pathToFileURL(resolve(dirname(pkg), "core/config/desktop-config.js"))
);
const { launch } = await import(pathToFileURL(createRequire(pkg).resolve("chrome-launcher")));
const categories = ["performance", "accessibility", "best-practices", "seo"];
await mkdir(".qa-output/packages", { recursive: true });
for (const profile of ["mobile", "desktop"]) {
  for (const slug of ["classic", "signature", "ceramic"]) {
    const chrome = await launch({
      chromePath: chromium.executablePath(),
      chromeFlags: [
        "--headless",
        "--no-sandbox",
        "--disable-dev-shm-usage",
        "--ignore-certificate-errors-spki-list=" + transport.spkiPin,
      ],
    });
    try {
      const url = lighthouseBase + "/pakete/" + slug;
      const { lhr } = await lighthouse(
        url,
        {
          port: chrome.port,
          onlyCategories: categories,
          throttlingMethod: "simulate",
          logLevel: "error",
          extraHeaders: { "x-forwarded-host": "white-gloss.de" },
        },
        profile === "desktop" ? desktop : undefined,
      );
      assert.equal(lhr.finalDisplayedUrl, url);
      assert.ok(!lhr.runtimeError);
      await writeFile(".qa-output/packages/" + profile + "-" + slug + ".json", JSON.stringify(lhr));
      const shifts = lhr.audits["layout-shift-elements"]?.details?.items ?? [];
      console.log("Shifts",profile,slug,JSON.stringify(shifts.slice(0,4).map(s=>[s.node?.selector,s.score])));
      console.log(
        profile,
        slug,
        ...categories.map((c) => Math.round(lhr.categories[c].score * 100)),
        lhr.audits["largest-contentful-paint"].numericValue,
        lhr.audits["cumulative-layout-shift"].numericValue,
      );
    } finally {
      await chrome.kill();
    }
  }
}
