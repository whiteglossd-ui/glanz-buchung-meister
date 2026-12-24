import { packageFocus } from "./package-focus.mjs";
// Browser engines run only against this run's isolated production build in Linux CI.
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
assertIsolatedGithubCi();
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { qaBase, controlBase } from "./ports.mjs";
import { qaClientHeaders } from "./client-identity.mjs";
import { prepareBrowserFixture } from "./browser-fixture.mjs";
import { displayedPriceEquals } from "./displayed-price.mjs";
import { observePageReads } from "./read-completion.mjs";
import { decodedGalleryImage } from "./gallery-image.mjs";
import { assertBrowserDiagnostics, createBrowserDiagnostics } from "../browser-diagnostics.mjs";
import { verifyInitialRundumHero, verifyRundumUi } from "./rundum-ui.mjs";

const output = resolve(".qa-output/cross-browser");
await mkdir(output, { recursive: true });
const report = {
  status: "running",
  scope: "Playwright Firefox and WebKit on Linux, 390px and 1440px viewports. WebKit is not a real Safari/iOS test; no physical device or native Windows/macOS browser claim.",
  films: [], checks: [], diagnostics: [], failures: [], screenshots: [], reviews: [], reviewRequests: [], galleryImages: [], galleryTransitions: [],
};
const diagnostics = [];
const engineNames = ["firefox", "webkit"], viewportWidths = [390, 1440];
const expectedChecksPerScenario = 10; // four pages, initial Rundum CTA, Rundum form, navigation, business links, booking, contact card

async function rejectConsent(page) {
  const reject = page.getByRole("button", { name: "Ablehnen", exact: true });
  if (await reject.isVisible()) await reject.click();
}
async function screenshot(page, name) {
  await page.screenshot({ path: resolve(output, name) });
  report.screenshots.push(name);
}
const isReviewsRequest = (request) => request.method() === "GET" && request.url() === `${qaBase}/api/google-reviews`;
async function verifyHomepageReviews(page, label, action) {
  await action();
  const rating = page.locator(".reel a#bewertungen");
  const href = await rating.getAttribute("href");
  assert.equal((await rating.textContent()).replace(/\s+/g, " ").trim(), "★★★★★ 4,9 von 5 · 22 Google-Bewertungen");
  assert.equal(href, "https://www.google.com/maps?cid=6247539959424569458");
  assert.equal(await rating.getAttribute("target"), "_blank");
  assert.equal(await rating.getAttribute("rel"), "noopener noreferrer");
  assert.equal(await page.locator("section#bewertungen, .wg-reviews__heading").count(), 0);
  assert.equal(report.reviewRequests.length, 0, "No review feed is requested for the static hero link");
  report.reviews.push({ label, href });
}

async function verifyFirefoxFilm(page, diagnostic, label) {
  const section = page.locator("#ergebnisse");
  const play = section.getByRole("button", { name: "Kundenfilm abspielen", exact: true });
  await play.click();
  await page.waitForFunction(() => {
    const v = document.querySelector("#ergebnisse video");
    if (v?.error) throw new Error(v.error.message);
    return v && !v.paused && v.readyState >= 2 && v.currentTime > 0.1;
  });
  report.films.push({ label, ...await diagnostic.confirmShowcasePlayback(page) });
  await section.getByRole("button", { name: "Kundenfilm pausieren", exact: true }).click();
  await play.waitFor({ state: "visible" });
  assert.equal(await section.locator("video").evaluate((v) => v.paused), true);
}

async function verifyLayout(page, label) {
  report.lastLayout = { label, stage: "heading" };
  assert.equal(await page.locator("h1").count(), 1, `${label}: one H1`);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  report.lastLayout.stage = "scroll-layout";
  for (const top of [0, Math.floor(height / 2), height]) {
    await page.evaluate((y) => window.scrollTo(0, y), top);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 2, `${label}: overflow ${overflow}px at ${top}`);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  report.lastLayout.stage = "visible-images";
  await page.waitForFunction(() => [...document.images].filter((image) => {
    const box = image.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < innerHeight && getComputedStyle(image).visibility !== "hidden";
  }).every((image) => image.complete && image.naturalWidth > 0));
  report.lastLayout.stage = "finished";
}

async function verifyContactCard(page, label) {
  await page.emulateMedia({ colorScheme: "light" });
  const response = await page.goto(`${qaBase}/visitenkarte.html`, { waitUntil: "load" });
  assert.equal(response.status(), 200, `${label}: the printed QR destination loads`);
  const hours = page.getByRole("region", { name: "Werkstattzeiten" });
  assert.ok(await hours.isVisible(), `${label}: Werkstattzeiten auf der Visitenkarte`);
  assert.match((await hours.innerText()).replace(/\s+/g, " "), /Mo–Fr 09:00–17:00 Uhr · Sa & So geschlossen · Termine & Abholungen nur nach Absprache innerhalb der Öffnungszeiten/);
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme), "dark",
    `${label}: QR page uses the site's dark palette even in a light device theme`);
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${label}: QR layout fits the viewport`);
  const actions = page.locator("nav.actions a");
  assert.deepEqual(await actions.allTextContents(), ["Kontakt speichern", "Anrufen", "WhatsApp", "Termin anfragen", "Pakete und Preise"]);
  await actions.first().focus();
  await page.keyboard.press("Tab");
  assert.ok(await actions.nth(1).evaluate(el => el.matches(":focus-visible") && parseFloat(getComputedStyle(el).outlineWidth) >= 2),
    `${label}: QR keyboard focus is visible`);
  assert.equal(await actions.first().getAttribute("href"), "/visitenkarte.vcf");
  await screenshot(page, `${label}-visitenkarte-dunkel.png`);
  report.checks.push(`${label}: dark contact card, five actions, visible keyboard focus and vCard download`);
}

try {
  assert.ok(process.env.QA_RUN_ID);
  const identity = await fetch(controlBase + "/identity", { signal: AbortSignal.timeout(5000) });
  assert.equal(identity.status, 200);
  assert.equal(identity.headers.get("x-qa-run-id"), process.env.QA_RUN_ID);
  assert.deepEqual(await identity.json(), { isolated: true, database: "in-memory-pglite", externalFetch: "blocked" });
  report.fixture = await prepareBrowserFixture({ scenario: "cross-browser" });
  const engines = await import("playwright");
  for (const name of engineNames) {
    let browser;
    try {
      browser = await engines[name].launch({ headless: true });
      for (const width of viewportWidths) {
        const context = await browser.newContext({ viewport: { width, height: width < 700 ? 844 : 1000 }, hasTouch: width < 700, reducedMotion: "reduce", serviceWorkers: "block", extraHTTPHeaders: qaClientHeaders("cross-browser", `${name}-${width}`) });
        const diagnostic = createBrowserDiagnostics({ origin: qaBase, label: `${name}-${width}` });
        diagnostics.push(diagnostic);
        await context.route("**/*", (route) => diagnostic.allowRequest(route.request()) ? route.continue() : route.abort());
        const page = await context.newPage();
        const pageReads = observePageReads(page, qaBase);
        let phase = "open";
        const started = Date.now();
        const traceReviews = (request, event, details = {}) => {
          if (isReviewsRequest(request)) report.reviewRequests.push({ label: `${name}-${width}`, phase, event, elapsedMs: Date.now() - started, endpoint: "/api/google-reviews", ...details });
        };
        page.on("request", (request) => traceReviews(request, "request"));
        page.on("response", (response) => traceReviews(response.request(), "response", { status: response.status() }));
        page.on("requestfinished", (request) => traceReviews(request, "finished"));
        page.on("requestfailed", (request) => traceReviews(request, "failed", { error: request.failure()?.errorText }));
        page.setDefaultTimeout(15000);
        diagnostic.attach(page);
        try {
          const checksBeforeScenario = report.checks.length;
          for (const path of ["/", "/abholservice/nagold", "/leistungen/keramikversiegelung", "/galerie"]) {
            if (path !== "/") {
              // A stationary pointer can hover a booking link as the layout check scrolls.
              // Move it to the viewport margin and finish the outgoing page's reads before goto.
              await page.mouse.move(1, 1);
              await pageReads.complete(`${name}-${width}: before loading ${path}`);
            }
            phase = `navigate/layout:${path}`;
            const visit = async () => {
              const response = await page.goto(qaBase + path, { waitUntil: "networkidle" });
              assert.equal(response.status(), 200, `${name} ${path}`);
              if (path === "/") report.checks.push(await verifyInitialRundumHero(page, {
                label: `${name}-${width}`,
                documentHtml: await response.text(),
                screenshot: (filename) => screenshot(page, filename),
              }));
              else await rejectConsent(page);
              await verifyLayout(page, `${name} ${width} ${path}`);
            };
            if (path === "/") {
              await verifyHomepageReviews(page, `${name}-${width}: before next navigation`, visit);
              if (name === "firefox") await verifyFirefoxFilm(page, diagnostic, `${name}-${width}: first visit`);
              report.checks.push(await verifyRundumUi(page, {
                label: `${name}-${width}`,
                screenshot: async (filename, target, options) => {
                  if (options) await page.screenshot({ path: resolve(output, filename), ...options });
                  else await target.screenshot({ path: resolve(output, filename) });
                  report.screenshots.push(filename);
                },
              }));
              await page.evaluate(() => window.scrollTo(0, 0));
            } else await visit();
            await screenshot(page, `${name}-${width}-${path.replace(/\W+/g, "-") || "home"}.png`);
            report.checks.push(`${name} ${width}px ${path}: status, H1, visible images and horizontal layout`);
          }

          const trigger = page.locator(".customer-photo-trigger").first();
          await trigger.click();
          const viewer = page.locator("dialog.customer-photo-dialog");
          await viewer.waitFor({ state: "visible" });
          const viewerImage = viewer.locator(".customer-photo-viewer > img");
          const gallerySources = await page.locator(".customer-photo-trigger > img").evaluateAll((images) =>
            images.map((image) => ({
              src: image.src,
              candidates: image.srcset.split(",").filter(Boolean).map((candidate) =>
                new URL(candidate.trim().split(/\s+/)[0], image.baseURI).href),
            })),
          );
          assert.ok(gallerySources.length >= 2, "The keyboard scenario needs two gallery images");
          // Wait for the selected lightbox image before replacing/removing its <img>.
          // Otherwise this test can cancel its own download (Firefox NS_BINDING_ABORTED).
          report.galleryImages.push({ label: `${name}-${width}`, index: 1, ...await viewerImage.evaluate(decodedGalleryImage, gallerySources[0]) });
          await page.keyboard.press("ArrowRight");
          await page.waitForFunction(() => document.querySelector("dialog.customer-photo-dialog .kicker")?.textContent?.includes("Bild 2 von"));
          report.galleryImages.push({ label: `${name}-${width}`, index: 2, ...await viewerImage.evaluate(decodedGalleryImage, gallerySources[1]) });
          assert.equal(await viewer.locator(".customer-photo-viewer > img").evaluate((image) => getComputedStyle(image).objectFit), "contain");
          if (width === 390) {
            await viewerImage.evaluate((image) => {
              for (const [type, x] of [["touchstart", 60], ["touchend", 210]]) {
                const touch = { clientX: x, clientY: 120 };
                image.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), {
                  touches: type === "touchend" ? [] : [touch],
                  changedTouches: [touch],
                }));
              }
            });
            await page.waitForFunction(() => document.querySelector("dialog.customer-photo-dialog .kicker")?.textContent?.includes("Bild 1 von"));
            await viewerImage.evaluate(decodedGalleryImage, gallerySources[0]);
          }
          await page.keyboard.press("Escape");
          await viewer.waitFor({ state: "hidden" });
          assert.ok(await trigger.evaluate((element) => document.activeElement === element));

          const menu = page.getByRole("button", { name: "Menü öffnen", exact: true });
          await menu.focus();
          await page.keyboard.press("Enter");
          const dialog = page.getByRole("dialog", { name: "Hauptnavigation", exact: true });
          await dialog.waitFor({ state: "visible" });
          const controls = dialog.locator('a[href],button:not([disabled])');
          await controls.first().focus();
          await page.keyboard.press("Shift+Tab");
          assert.ok(await controls.last().evaluate((element) => element === document.activeElement));
          await page.keyboard.press("Tab");
          assert.ok(await controls.first().evaluate((element) => element === document.activeElement));
          await page.keyboard.press("Escape");
          await dialog.waitFor({ state: "hidden" });
          assert.ok(await menu.evaluate((element) => element === document.activeElement));
          const skip = page.getByRole("link", { name: "Zum Inhalt springen", exact: true });
          await skip.focus();
          await page.keyboard.press("Enter");
          assert.equal(await page.evaluate(() => document.activeElement?.id), "main-content");
          report.checks.push(`${name} ${width}px: gallery keys/focus return, menu focus trap/Escape and skip link`);

          // Scroll the lazy comparison into view and wait for the exact selected
          // image bytes before this client-side transition can remove the gallery.
          const comparison = page.getByRole("slider", { name: "Vorher-Nachher-Vergleich der Lackaufbereitung" });
          await comparison.scrollIntoViewIfNeeded();
          const frame = await comparison.evaluate((node) => {
            const rect = node.getBoundingClientRect();
            return { left: rect.left, right: rect.right, width: rect.width, height: rect.height,
              viewportWidth: innerWidth, viewportHeight: innerHeight };
          });
          assert.ok(frame.left >= -1 && frame.right <= frame.viewportWidth + 1 && frame.height < frame.viewportHeight,
            `${name} ${width}px: the complete comparison fits the viewport: ${JSON.stringify(frame)}`);
          assert.ok(Math.abs(frame.height - frame.width * 904 / 1200) <= 2,
            `${name} ${width}px: the comparison keeps both images at their original ratio`);
          const pictureSelector = ".gallery-cover img, .gallery-comparison [role=slider] img";
          const galleryPictures = page.locator(pictureSelector);
          assert.equal(await galleryPictures.count(), 3, "Cover and both comparison images must be present");
          await page.waitForFunction((selector) =>
            [...document.querySelectorAll(selector)].every((image) => image.complete && image.naturalWidth > 0),
            pictureSelector,
          );
          const transition = { label: `${name}-${width}`, decoded: [], requests: [] };
          report.galleryTransitions.push(transition);
          for (const picture of await galleryPictures.all()) {
            const expected = await picture.evaluate((image) => {
              const sources = [...image.parentElement.querySelectorAll("source"), image];
              return {
                src: image.src,
                candidates: sources.flatMap((source) => source.srcset.split(",").filter(Boolean).map((value) =>
                  new URL(value.trim().split(/\s+/)[0], image.baseURI).href)),
              };
            });
            transition.decoded.push(await picture.evaluate(decodedGalleryImage, expected));
          }
          const recordGalleryImage = (event) => (request) => {
            const path = new URL(request.url()).pathname;
            if (request.resourceType() === "image" && /^\/media\/(compare-before|compare-after|atelier)-/.test(path)) {
              transition.requests.push({ event, path, phase, page: new URL(page.url()).pathname });
            }
          };
          page.on("request", recordGalleryImage("start"));
          page.on("requestfinished", recordGalleryImage("finished"));
          page.on("requestfailed", recordGalleryImage("failed"));
          await page.evaluate(() => window.scrollTo(0, 0));
          // Let intent preloads started during the keyboard/menu checks finish first.
          // Otherwise the next page.goto cancels the test's own request ("Load request cancelled").
          await pageReads.complete(`${name}-${width}: gallery and keyboard navigation`);
          phase = "business-menu";
          const businessNav = dialog.getByRole("navigation", { name: "Mehr", exact: true });
          const businessFooter = page.getByRole("navigation", { name: "Geschäftskunden (Fußzeile)", exact: true });
          const openBusinessMenu = async () => {
            await menu.click();
            await dialog.waitFor({ state: "visible" });
            await businessNav.waitFor({ state: "visible" });
          };
          // Start from the hydrated gallery with the real link, rather than
          // replacing the document (and its preloads) with page.goto().
          await openBusinessMenu();
          await pageReads.complete(`${name}-${width}: decoded gallery pictures and business menu ready`);
          phase = "gallery-to-business-link";
          await businessNav.getByRole("link", { name: "Geschäftskunden", exact: true }).click();
          await page.waitForURL((url) => url.pathname === "/b2b" && !url.hash);
          await dialog.waitFor({ state: "hidden" });
          await page.getByRole("heading", { level: 1, name: "Firmenkunden, Flotten, Autohäuser.", exact: true }).waitFor();
          for (const [label, id, heading] of [
            ["Firmen- & Poolfahrzeuge", "firmenfahrzeuge", "Firmen- & Poolfahrzeuge"],
            ["Flotten & Fuhrpark", "fuhrpark", "Flotten- & Fuhrparkreinigung"],
            ["Autohäuser & Fahrzeughandel", "autohaeuser", "Autohäuser & Fahrzeughandel"],
            ["Leasingrückläufer", "leasingruecklaeufer", "Leasingrückläufer"],
          ]) {
            // Das Menü führt nur noch einmal zu /b2b (Lars, 24.12.2026: keine doppelten Ziele).
            // Die Sprungziele der Seite stehen vollständig in der Fußzeile.
            await businessFooter.getByRole("link", { name: label, exact: true }).click();
            await page.waitForURL((url) => url.pathname === "/b2b" && url.hash === `#${id}`);
            const section = page.locator(`section#${id}`);
            assert.equal(await section.getByRole("heading", { level: 2, name: heading, exact: true }).count(), 1);
            await page.waitForFunction((target) => {
              const section = document.getElementById(target);
              const header = document.querySelector("[data-site-header]");
              if (!section || !header) return false;
              const top = section.getBoundingClientRect().top;
              return top >= Math.max(0, header.getBoundingClientRect().bottom) - 2 && top < innerHeight * 0.8;
            }, id);
          }
          report.checks.push(`${name} ${width}px: the business menu link and all four footer links land below the header`);
          await pageReads.complete(`${name}-${width}: business navigation`);
          phase = "booking";
          await verifyHomepageReviews(page, `${name}-${width}: before context close`, async () => {
          await page.goto(`${qaBase}/#buchung`, { waitUntil: "networkidle" });
          await rejectConsent(page);
          await page.locator('.quick-links a[aria-controls="paket-formular"]').click();
          await page.locator("form.booking-flow").waitFor().catch(async (error) => {
            const state = await page.evaluate(() => ({
              fragment: location.hash, active: document.activeElement?.outerHTML.slice(0, 130),
              ready: !!document.querySelector(".wgt-root.is-ready"),
              open: document.querySelector(".quick-links a")?.ariaExpanded,
              panel: document.querySelector("#paket-formular")?.outerHTML.slice(0, 250),
            }));
            throw new Error(`${name}-${width}: classic form ${JSON.stringify(state)}`, { cause: error });
          });
          await page.locator('input[name="klasse"][value="kompakt"]').check();
          await page.locator('input[name="paket"][value="premium"]').check();
          await page.locator(".booking-steps button").nth(1).click();
          const extras = page.locator("details.booking-extras");
          if (!(await extras.evaluate((element) => element.open))) await extras.locator("summary").click();
          assert.equal(await page.locator("#extra-keramik-ultra").count(), 0);
          await page.locator("#extra-felgen").check();
          await page.waitForFunction(displayedPriceEquals, { selector: ".booking-price strong", expected: "ab 499 €" }).catch(async () => {
            throw new Error(`Expected booking starting price ab 499 EUR; actual display: ${JSON.stringify(await page.locator(".booking-price strong").textContent())}`);
          });
          assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 2);
          await screenshot(page, `${name}-${width}-booking.png`);
          report.checks.push(`${name} ${width}px: real booking selection totals 499 EUR without submission`);
          });
          if (name === "firefox") await verifyFirefoxFilm(page, diagnostic, `${name}-${width}: return`);
          phase = "contact-card";
          await pageReads.complete(`${name}-${width}: booking`);
          await verifyContactCard(page, `${name}-${width}`);
          await packageFocus(page,name,width);
          assert.equal(report.checks.length - checksBeforeScenario, expectedChecksPerScenario,
            `${name} ${width}px must complete every page, Rundum, gallery/navigation, booking and contact card check`);
        } finally {
          phase = "context-close";
          await context.close();
        }
      }
    } catch (error) {
      report.failures.push({ engine: name, message: error.stack ?? String(error) });
    } finally {
      await browser?.close();
    }
  }
  assertBrowserDiagnostics(diagnostics);
  assert.equal(report.failures.length, 0, JSON.stringify(report.failures, null, 2));
  assert.equal(report.checks.length, engineNames.length * viewportWidths.length * expectedChecksPerScenario, "Every engine and viewport must complete all checks");
  assert.equal(report.films.length, 4, "Both Firefox visits must decode, play and pause the film at each width");
  assert.equal(report.reviews.length, 8, "Both homepage visits must verify the hero rating before navigation/close for every engine and viewport");
  assert.equal(report.galleryImages.length, 8, "Both full-size gallery images must decode before switching/closing for every engine and viewport");
  report.status = "passed";
} catch (error) {
  report.status = "failed";
  report.error = error.stack ?? String(error);
  process.exitCode = 1;
} finally {
  report.diagnostics = diagnostics.map((item) => item.snapshot());
  await writeFile(resolve(output, "results.json"), JSON.stringify(report, null, 2));
}
console.log(JSON.stringify(report, null, 2));
console.log("Cross-browser read evidence: " + JSON.stringify({ status: report.status, failures: report.failures, lastLayout: report.lastLayout, links: report.reviews, reads: report.reviewRequests, gallery: report.galleryImages, galleryTransitions: report.galleryTransitions, errors: report.diagnostics.flatMap((item) => item.errors) }));
