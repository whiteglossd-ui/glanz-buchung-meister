// Jede öffentliche Seite auf Handy und PC: Aufbau, Schriftgrößen, Scroll-Auftritte und Bildnachweis.
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
assertIsolatedGithubCi();
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { webkit } from "playwright";
import { qaBase } from "./ports.mjs";
import { qaClientHeaders } from "./client-identity.mjs";

const output = resolve(".qa-output/page-gallery");
await mkdir(output, { recursive: true });
const cities = /^\/(abholservice|leistungen\/[^/]+|fahrzeugaufbereitung|autofolierung)\/./;
const sitemap = await (await fetch(`${qaBase}/sitemap.xml`)).text();
const all = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
// Ortsseiten und Beiträge teilen sich je einen Aufbau: ein Beispiel genügt.
const guides = all.filter((path) => /^\/ratgeber\/./.test(path));
const towns = all.filter((path) => cities.test(path));
const paths = [...new Set([
  ...all.filter((path) => !guides.includes(path) && !towns.includes(path)),
  ...guides.slice(0, 1), ...towns.slice(0, 1), "/konfigurator",
])];
assert.ok(paths.length > 15, `Expected the public pages, got ${paths.length}`);

const devices = [
  { name: "handy", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  { name: "pc", viewport: { width: 1440, height: 900 } },
];
const report = { pages: [], motion: [], failures: [] };
const check = async (label, action) => {
  try {
    await action();
  } catch (error) {
    report.failures.push(`${label}: ${error.message}`);
  }
};
const scrollThrough = (page, step, pause) => page.evaluate(async ([step, pause]) => {
  for (let top = 0; top < document.documentElement.scrollHeight; top += step) {
    window.scrollTo({ top, behavior: "instant" });
    await new Promise((done) => setTimeout(done, pause));
  }
}, [step, pause]);
const text = (page) => page.locator("main").evaluate((main) =>
  [...main.querySelectorAll("h1, h2, h3")].map((heading) => heading.textContent));

const browser = await webkit.launch();
try {
  for (const { name, ...device } of devices) {
    const open = async (scenario, reducedMotion) => {
      const context = await browser.newContext({
        ...device, reducedMotion, serviceWorkers: "block",
        extraHTTPHeaders: qaClientHeaders("cross-browser", `${scenario}-${name}`),
      });
      await context.route("**/*", (route) => new URL(route.request().url()).origin === qaBase ? route.continue() : route.abort());
      const page = await context.newPage();
      page.setDefaultTimeout(15_000);
      return { context, page };
    };
    const visit = async (page, path) => {
      const response = await page.goto(qaBase + path, { waitUntil: "load" });
      assert.equal(response.status(), 200);
      await page.waitForTimeout(400);
      const reject = page.getByRole("button", { name: "Ablehnen", exact: true });
      if (await reject.isVisible()) await reject.click();
    };

    for (const path of paths) {
      await check(`${name} ${path}`, async () => {
        const { context, page } = await open(`gallery-${path}`, "reduce");
        try {
          await visit(page, path);
          // Abschnitte außerhalb des Bildschirms malt der Browser sonst nicht, auf dem Gesamtbild fehlen sie dann.
          await page.addStyleTag({ content: "*{content-visibility:visible!important}" });
          await scrollThrough(page, 700, 50);
          const layout = await page.evaluate(() => ({
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            smallest: Math.min(...[...document.querySelectorAll("main :is(p, li, a, button, h2, h3)")]
              .filter((el) => el.getClientRects().length && el.textContent.trim())
              .map((el) => Number.parseFloat(getComputedStyle(el).fontSize))),
          }));
          await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
          await page.waitForTimeout(150);
          await page.screenshot({
            path: resolve(output, `${name}${path.replaceAll("/", "_")}.jpg`), type: "jpeg", quality: 72, fullPage: true,
          });
          report.pages.push({ device: name, path, ...layout });
          assert.ok(layout.overflow <= 2, `overflow ${layout.overflow}px`);
        } finally {
          await context.close();
        }
      });
    }

    for (const path of ["/", "/galerie", "/leistungen", "/preise"]) {
      await check(`${name} ${path} motion`, async () => {
        const { context, page } = await open(`motion-${path}`, "no-preference");
        try {
          await visit(page, path);
          const before = await text(page);
          await scrollThrough(page, 120, 40);
          await page.waitForTimeout(2_500);
          // Der Preisrechner lädt erst beim Scrollen und bringt eigene Überschriften mit.
          const after = await text(page);
          assert.deepEqual(before.filter((heading) => !after.includes(heading)), [], "headings keep their text after the entrance");
          const left = await page.evaluate(() => document.getAnimations()
            .filter(({ id }) => /^wg-(unfold|open|rise)$/.test(id)).length);
          assert.equal(left, 0, "no entrance stays behind at the end of the page");
          assert.equal(await page.locator("main :is(h2, h3) > span[aria-hidden=true][style*='position: absolute']").count(), 0);
          report.motion.push({ device: name, path });
        } finally {
          await context.close();
        }
      });
    }
  }
} finally {
  await browser.close();
  await writeFile(resolve(output, "results.json"), JSON.stringify(report, null, 2));
}
console.log(JSON.stringify(report));
assert.deepEqual(report.failures, []);
