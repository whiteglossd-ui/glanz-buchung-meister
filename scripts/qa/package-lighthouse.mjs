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
  for (const slug of ["classic", "signature", "ceramic", "visitenkarte"]) {
    const path = slug === "visitenkarte" ? "/visitenkarte.html" : "/pakete/" + slug;
    const scores = [];
    for (let sample = 1; sample <= 3; sample++) {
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
        const url = lighthouseBase + path;
        const { lhr, artifacts } = await lighthouse(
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
        await writeFile(
          ".qa-output/packages/" + profile + "-" + slug + "-" + sample + ".json",
          JSON.stringify(lhr),
        );
        scores.push({
          ...Object.fromEntries(categories.map(name => [name, Math.round(100 * lhr.categories[name].score)])),
          lcp: lhr.audits["largest-contentful-paint"].numericValue,
          cls: lhr.audits["cumulative-layout-shift"].numericValue,
        });
        const settings = lhr.configSettings;
        if (sample === 1 && slug === "classic")
          console.log(
            "CONFIG",
            profile,
            JSON.stringify([
              lhr.lighthouseVersion,
              settings.screenEmulation,
              settings.throttling,
              settings.disableStorageReset,
            ]),
          );
        if (sample === 1) {
          const events = artifacts.Trace.traceEvents;
          const start =
            events.find(
              (e) => e.name === "navigationStart" && e.args?.data?.documentLoaderURL === url,
            )?.ts ?? events[0].ts;
          const fonts = artifacts.DevtoolsLog.filter(m => m.method==="Network.responseReceived" && m.params.type==="Font")
            .map(m => [Math.round(m.params.timestamp*1000-start/1000),new URL(m.params.response.url).pathname]);
          console.log("FONT",profile,slug,JSON.stringify(fonts));
          const shifts = events
            .filter(
              (e) =>
                e.name === "LayoutShift" && e.args?.data?.score > 0 && !e.args.data.had_recent_input,
            )
            .map((e) => [
              Math.round((e.ts - start) / 1000),
              e.args.data.score,
              e.args.data.impacted_nodes?.map((n) => [n.debug_name, n.old_rect, n.new_rect]),
            ]);
          console.log("SHIFT", profile, slug, JSON.stringify(shifts).slice(0, 2400));
          console.log(
            "CULPRITS",
            profile,
            slug,
            JSON.stringify(
              lhr.audits["cls-culprits-insight"]?.details ??
                lhr.audits["layout-shifts"]?.details ??
                {},
            ).slice(0, 1700),
          );
          await writeFile(
            ".qa-output/packages/" + profile + "-" + slug + "-shifts.json",
            JSON.stringify(shifts),
          );
        }
        console.log(
          "SAMPLE",
          profile,
          slug,
          sample,
          ...categories.map((c) => Math.round(lhr.categories[c].score * 100)),
          lhr.audits["largest-contentful-paint"].numericValue,
          lhr.audits["cumulative-layout-shift"].numericValue,
        );
      } finally {
        await chrome.kill();
      }
    }
    const median = Object.fromEntries(Object.keys(scores[0]).map(key =>
      [key, scores.map(row => row[key]).sort((a, b) => a - b)[1]]));
    console.log("MEDIAN", profile, path, JSON.stringify(median));
    if (profile === "mobile") {
      assert.ok(median.performance >= 99, path + " performance median >=99");
      assert.ok(median.lcp < 2500, path + " LCP median <2500 ms");
    }
    assert.ok(median.cls < 0.1, path + " CLS median <0.1");
    assert.equal(median.accessibility, 100, path + " accessibility");
    assert.equal(median["best-practices"], 100, path + " best practices");
    if (slug !== "visitenkarte") assert.equal(median.seo, 100, path + " SEO");
  }
}
