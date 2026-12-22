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
const failures = [];
const results = [];

function qrDiagnostics(lhr, artifacts) {
  const numeric = (id) => lhr.audits[id]?.numericValue ?? null;
  const observed = lhr.audits.metrics?.details?.items?.[0] ?? {};
  const lcp = artifacts.TraceElements?.find(
    (item) => item.traceEventType === "largest-contentful-paint",
  );
  // For image LCP use the trace's image URL (including a responsive source),
  // rather than assuming that the DOM src attribute was the downloaded file.
  const imagePaint =
    lcp?.type === "image"
      ? artifacts.Trace.traceEvents.findLast(
          (event) =>
            event.name === "LargestImagePaint::Candidate" &&
            event.args?.data?.DOMNodeId === lcp.nodeId,
        )
      : null;
  const phases = lhr.audits["lcp-phases-insight"]?.details?.items?.find(
    (item) => item.type === "table",
  );
  const failedSeo = lhr.categories.seo.auditRefs
    .filter(({ id }) => {
      const audit = lhr.audits[id];
      return (
        (typeof audit.score === "number" && audit.score < 1) || audit.scoreDisplayMode === "error"
      );
    })
    .map(({ id }) => ({
      id,
      score: lhr.audits[id].score,
      reason: lhr.audits[id].errorMessage ?? lhr.audits[id].displayValue,
    }));
  return {
    fcpMs: numeric("first-contentful-paint"),
    tbtMs: numeric("total-blocking-time"),
    siMs: numeric("speed-index"),
    simulatedLcpMs: numeric("largest-contentful-paint"),
    observedLcpMs: observed.observedLargestContentfulPaint ?? null,
    lcpSelector: lcp?.node?.selector ?? null,
    lcpType: lcp?.type ?? null,
    lcpResourceUrl: imagePaint?.args.data.imageUrl ?? null,
    observedLcpPhasesMs: Object.fromEntries(
      (phases?.items ?? []).map(({ phase, duration }) => [phase, duration]),
    ),
    failedSeo,
  };
}

await mkdir(".qa-output/packages", { recursive: true });
for (const profile of ["mobile", "desktop"]) {
  for (const slug of ["classic", "signature", "ceramic", "visitenkarte"]) {
    const path = slug === "visitenkarte" ? "/visitenkarte.html" : "/pakete/" + slug;
    const scores = [];
    for (let sample = 1; sample <= 3; sample++) {
      const label = `${profile} ${path} #${sample}`;
      let recorded = false;
      // Same recovery as homepage Lighthouse: NO_NAVSTART is an incomplete
      // Chrome trace, not a score. Keep three valid samples and every threshold.
      for (let attempt = 1; attempt <= 2 && !recorded; attempt++) {
        let chrome;
        try {
          chrome = await launch({
            chromePath: chromium.executablePath(),
            chromeFlags: [
              "--headless",
              "--no-sandbox",
              "--disable-dev-shm-usage",
              "--ignore-certificate-errors-spki-list=" + transport.spkiPin,
            ],
          });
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
          const invalidNavstart = lhr.runtimeError?.code === "NO_NAVSTART" && attempt === 1;
          await writeFile(
            ".qa-output/packages/" +
              profile +
              "-" +
              slug +
              "-" +
              sample +
              (invalidNavstart ? "-invalid-" + attempt : "") +
              ".json",
            JSON.stringify(lhr),
          );
          if (invalidNavstart) {
            console.log(
              "SAMPLE-RETRY",
              label,
              "missing navigation trace; preserve invalid report and retry once",
            );
            continue;
          }
          assert.equal(lhr.finalDisplayedUrl, url);
          assert.ok(!lhr.runtimeError, JSON.stringify(lhr.runtimeError));
          const row = {
            ...Object.fromEntries(
              categories.map((name) => {
                const score = lhr.categories[name]?.score;
                assert.ok(Number.isFinite(score), `Missing ${name} score`);
                return [name, Math.round(100 * score)];
              }),
            ),
            lcp: lhr.audits["largest-contentful-paint"].numericValue,
            cls: lhr.audits["cumulative-layout-shift"].numericValue,
          };
          assert.ok(Number.isFinite(row.cls) && Number.isFinite(row.lcp), "Missing CLS or LCP");
          scores.push(row);
          const diagnostics = slug === "visitenkarte" ? qrDiagnostics(lhr, artifacts) : undefined;
          results.push({ profile, path, sample, ...row, diagnostics });
          if (diagnostics) console.log("QR-DIAG", label, JSON.stringify(diagnostics));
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
            const fonts = artifacts.DevtoolsLog.filter(
              (m) => m.method === "Network.responseReceived" && m.params.type === "Font",
            ).map((m) => [
              Math.round(m.params.timestamp * 1000 - start / 1000),
              new URL(m.params.response.url).pathname,
            ]);
            console.log("FONT", profile, slug, JSON.stringify(fonts));
            const shifts = events
              .filter(
                (e) =>
                  e.name === "LayoutShift" &&
                  e.args?.data?.score > 0 &&
                  !e.args.data.had_recent_input,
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
          recorded = true;
        } catch (error) {
          failures.push(`${label}: ${error.message}`);
          console.error("SAMPLE-ERROR", label, error.message);
          recorded = true;
        } finally {
          if (chrome) {
            try {
              await chrome.kill();
            } catch (error) {
              failures.push(`${label}: Chrome cleanup: ${error.message}`);
            }
          }
        }
      }
    }
    const label = `${profile} ${path}`;
    if (scores.length !== 3) {
      failures.push(`${label}: completed ${scores.length}/3 samples`);
      continue;
    }
    const median = Object.fromEntries(
      Object.keys(scores[0]).map((key) => [
        key,
        scores.map((row) => row[key]).sort((a, b) => a - b)[1],
      ]),
    );
    console.log("MEDIAN", profile, path, JSON.stringify(median));
    const requireMetric = (ok, expectation) => {
      if (!ok) failures.push(`${label}: ${expectation}`);
    };
    if (profile === "mobile") {
      requireMetric(median.performance >= 99, "performance median >=99");
      requireMetric(median.lcp < 2500, "LCP median <2500 ms");
    }
    requireMetric(median.cls < 0.1, "CLS median <0.1");
    requireMetric(median.accessibility === 100, "accessibility median 100");
    requireMetric(median["best-practices"] === 100, "best-practices median 100");
    if (slug !== "visitenkarte") requireMetric(median.seo === 100, "SEO median 100");
  }
}
await writeFile(
  ".qa-output/packages/lighthouse-results.json",
  JSON.stringify({ results, failures }, null, 2),
);
if (failures.length) throw Error(failures.join("\n"));
