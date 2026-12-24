// Browser execution is restricted to the existing isolated Linux GitHub CI job.
// Exercises the booking selection, price summary, gallery viewer and responsive
// layout. Only same-origin GET requests are allowed; nothing is submitted.
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
assertIsolatedGithubCi();
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { contrastRatio } from "../../src/lib/contrast.ts";
import { extras, packages, vehicleClasses } from "../../src/data/site.ts";
import { qaBase } from "./ports.mjs";
import { qaClientHeaders } from "./client-identity.mjs";
import { prepareBrowserFixture } from "./browser-fixture.mjs";
import { assertBrowserDiagnostics, createBrowserDiagnostics } from "../browser-diagnostics.mjs";
import { verifyQuickContacts, verifyInitialRundumHero, verifyRundumUi, verifyRundumIntentLoading, iconPreloadObservations, rundumArrivalObservations } from "./rundum-ui.mjs";
import { completeSuccessfulRead, observeReadDuringAction } from "./read-completion.mjs";

const output = ".qa-output/booking-ui";
await mkdir(output, { recursive: true });
const results = [];
const diagnostics = [];
const requestable = extras.filter((extra) => extra.requestable !== false);
assert.equal(requestable.length, 12, "Twelve bookable extras remain after retiring ceramic layers");

const browser = await chromium.launch({ headless: true });

async function openContext(options, beforeRead) {
  const context = await browser.newContext({ ...options, serviceWorkers: "block", extraHTTPHeaders: qaClientHeaders("booking-ui", `context-${diagnostics.length}`) });
  const diagnostic = createBrowserDiagnostics({ origin: qaBase, label: `${options.viewport.width}x${options.viewport.height}` });
  const closeContext = context.close.bind(context);
  context.close = async (...args) => {
    diagnostic.beginTeardown();
    return closeContext(...args);
  };
  diagnostics.push(diagnostic);
  const assets = [];
  await context.route("**/*", async (route) => {
    const request = route.request();
    if (!diagnostic.allowRequest(request)) return route.abort();
    const path = new URL(request.url()).pathname;
    assets.push(path);
    if (beforeRead) await beforeRead(path);
    return route.continue();
  });
  const page = await context.newPage();
  diagnostic.attach(page);
  await diagnostic.observeShowcaseMetadata(page);
  return { context, page, assets };
}

// These primary actions use a steel gradient. Check the actual painted text
// against every stop, so either a transparent button or pale text is caught.
async function assertPrimaryContrast(button) {
  const { ink, fill } = await button.evaluate((element) => {
    const style = getComputedStyle(element);
    return { ink: style.webkitTextFillColor || style.color, fill: style.backgroundImage };
  });
  const colors = fill.match(/rgb\([^)]+\)/g) ?? [];
  const hex = (rgb) => rgb.match(/\d+/g).map((value) => Number(value).toString(16).padStart(2, "0")).join("");
  assert.ok(colors.length > 0, "Primary action has a visible gradient");
  for (const stop of colors) assert.ok(contrastRatio(hex(ink), hex(stop)) >= 4.5, ink + " on " + stop);
}

async function dismissConsent(page) {
  const reject = page.getByRole("button", { name: "Ablehnen" });
  if (await reject.isVisible().catch(() => false)) await reject.click();
}

async function openClassic(page) {
  const link = page.locator('.quick-links a[aria-controls="paket-formular"][aria-expanded="false"]');
  if (await link.count()) await link.click();
  await page.locator("form.booking-flow").waitFor();
}

async function checkStepOffset(page, number) {
  await page.waitForFunction((step) => {
    const nav = document.querySelector(".booking-steps"), header = document.querySelector("[data-site-header]");
    const top = nav.getBoundingClientRect().top;
    return nav.querySelector(".booking-progress").textContent.includes("Schritt " + step + " von 3") &&
      top >= header.offsetHeight - 1 && nav.getBoundingClientRect().bottom < innerHeight &&
      parseFloat(getComputedStyle(nav).scrollMarginTop) >= header.offsetHeight;
  }, number, { timeout: 5000 });
}

// Preissystem V10 (Lars, 22.12.2026), bewusst als feste Zahlen: Paketpreis × Fahrzeugklasse, volle Euro mit Endziffer 9.
const classPrices = {
  basis: { kompakt: "169", suv: "209", transporter: "259" },
  premium: { kompakt: "379", suv: "469", transporter: "589" },
  keramik: { kompakt: "599", suv: "749", transporter: "929" },
  highend: { kompakt: "1.199", suv: "1.499", transporter: "1.859" },
};
async function verifyQuickBooking(page) {
  const card = page.locator(".quick-card");
  const packButtons = card.locator(".quick-pills").first();
  const classButtons = card.locator(".quick-pills--vehicle");
  assert.equal(await packButtons.getByRole("button").count(), 4);
  for (const pack of [...packages, null]) {
    const name = pack?.name.replace(/^White-Gloss /, "") ?? "Beratung";
    if (pack) await packButtons.getByRole("button", { name, exact: true }).click();
    else await card.getByRole("radio", { name: "Brauche Beratung", exact: true }).check();
    for (const vehicle of vehicleClasses) {
      await classButtons.getByRole("button", { name: vehicle.label, exact: true }).click();
      await verifyQuickContacts(page, { pack: name, vehicle: vehicle.label });
      const expected = pack ? `ab ${classPrices[pack.id][vehicle.id]} €` : "Nach Beratung";
      assert.equal(flat(await card.locator(".quick-total span").textContent()), name + " · " + vehicle.label);
      assert.ok(flat(await card.locator(".quick-total strong").textContent()).startsWith(expected), expected);
      assert.equal(await card.locator('input[name="paket"]:checked').inputValue(), pack?.id ?? "offen");
      assert.equal(await card.locator('input[name="klasse"]:checked').inputValue(), vehicle.id);
    }
  }
  results.push("All 15 package and vehicle combinations match the form, prices and both WhatsApp messages");
}

async function openBooking(page, path = "/") {
  await page.goto(`${qaBase}${path}#buchung`, { waitUntil: "networkidle" });
  await dismissConsent(page);
  await openClassic(page);
  assert.equal(await page.locator("form.booking-flow #city, form.booking-flow #slot").count(), 0,
    "The extras and contact controls mount only when their step is opened");
  await placeBelowHeader(page, "form.booking-flow");
}

const flat = (value) => (value ?? "").replace(/\s+/g, " ").trim();

async function expectText(page, selector, expected, label) {
  await page
    .waitForFunction(
      ([sel, value]) =>
        (document.querySelector(sel)?.textContent ?? "").replace(/\s+/g, " ").includes(value),
      [selector, expected],
      { timeout: 5000 },
    )
    .catch(async () => {
      const actual = flat(await page.locator(selector).first().textContent());
      throw new Error(`${label}: expected "${expected}" in ${selector}, got "${actual}"`);
    });
  results.push(`${label}: ${expected}`);
}

async function overflow(page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

async function placeBelowHeader(page, selector) {
  const target = page.locator(selector).first();
  await target.waitFor({ state: "visible" });
  await page.evaluate(() => document.fonts.ready);
  let geometry;
  for (let attempt = 0; attempt < 3; attempt++) {
    await target.evaluate((element) => {
      const headerBottom = document.querySelector("[data-site-header]")?.getBoundingClientRect().bottom ?? 0;
      window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top - headerBottom - 16, behavior: "instant" });
      window.__qaBookingViewport = { top: element.getBoundingClientRect().top, headerBottom, since: performance.now() };
    });
    // Lazy content and fonts can change the position after the URL fragment was
    // resolved. Confirm the real viewport position, not just display:visible.
    await page.waitForFunction((target) => {
      const element = document.querySelector(target);
      if (!element) return false;
      const top = element.getBoundingClientRect().top;
      const headerBottom = document.querySelector("[data-site-header]")?.getBoundingClientRect().bottom ?? 0;
      const probe = window.__qaBookingViewport;
      if (Math.abs(top - probe.top) > 0.5 || Math.abs(headerBottom - probe.headerBottom) > 0.5) {
        probe.top = top;
        probe.headerBottom = headerBottom;
        probe.since = performance.now();
      }
      return performance.now() - probe.since >= 200;
    }, selector, { timeout: 5000 });
    geometry = await target.evaluate((element) => ({
      top: element.getBoundingClientRect().top,
      headerBottom: document.querySelector("[data-site-header]")?.getBoundingClientRect().bottom ?? 0,
      viewportHeight: innerHeight,
    }));
    if (Math.abs(geometry.top - geometry.headerBottom - 16) <= 2 && geometry.top < geometry.viewportHeight) return;
  }
  assert.fail(`${selector}: could not establish a stable position below the header: ${JSON.stringify(geometry)}`);
}

async function captureBookingStep(page, filename, { includeSteps = false } = {}) {
  await placeBelowHeader(page, includeSteps ? "form.booking-flow" : ".booking-step-title");
  const state = await page.locator("form.booking-flow").evaluate((form) => {
    const title = form.querySelector(".booking-step-title");
    const panel = form.querySelector(".booking-step-panel:not([hidden])");
    const current = form.querySelector('.booking-steps button[aria-current="step"]');
    const titleBox = title.getBoundingClientRect();
    return {
      title: title.textContent.replace(/\s+/g, " ").trim(),
      current: current.textContent.replace(/^\s*\d+\.\s*/, "").replace(/\s+/g, " ").trim(),
      titleVisible: titleBox.top >= (document.querySelector("[data-site-header]")?.getBoundingClientRect().bottom ?? 0) && titleBox.bottom < innerHeight,
      panelVisible: panel.getBoundingClientRect().top < innerHeight,
    };
  });
  assert.equal(state.title, state.current, "The screenshot must show the current booking step");
  assert.ok(state.titleVisible && state.panelVisible,
    `The current step heading and its form content must be in the screenshot: ${JSON.stringify(state)}`);
  await page.screenshot({ path: `${output}/${filename}` });
}

async function bookingLayout(page, { desktop, embedded }) {
  const geometry = await page.locator("form.booking-flow").evaluate((form) => {
    const rect = (element) => element.getBoundingClientRect().toJSON();
    const price = form.querySelector(".booking-price");
    const panel = form.querySelector(".booking-step-panel:not([hidden])");
    const title = form.querySelector(".booking-step-title");
    const home = form.closest("[data-booking-form]") ? form.closest("#buchung") : null;
    const homeForm = home?.querySelector("[data-booking-form]");
    const homeStyle = homeForm ? getComputedStyle(homeForm) : null;
    return {
      embedded: Boolean(home),
      form: rect(form),
      steps: rect(form.querySelector(".booking-steps")),
      price: rect(price),
      panel: rect(panel),
      title: rect(title),
      actions: rect(form.querySelector(".booking-actions")),
      columns: getComputedStyle(form).gridTemplateColumns.split(/\s+/).length,
      pricePosition: getComputedStyle(price).position,
      excess: form.scrollWidth - form.clientWidth,
      home: home ? {
        promise: rect(home.querySelector("[data-booking-promise]")),
        card: rect(homeForm),
        contentWidth: homeForm.clientWidth - parseFloat(homeStyle.paddingLeft) - parseFloat(homeStyle.paddingRight),
        split: matchMedia("(min-width: 1080px)").matches,
      } : null,
    };
  });
  assert.equal(geometry.embedded, embedded, "The requested booking layout is actually mounted");
  assert.ok(geometry.excess <= 2, "The configurator itself has no horizontal overflow");
  if (embedded) {
    assert.equal(geometry.columns, 1, "The homepage form has one real column, with no implicit price column");
    assert.equal(geometry.pricePosition, "static", "The homepage price stays in normal document flow");
    assert.ok(Math.abs(geometry.form.width - geometry.home.contentWidth) <= 2,
      "The homepage configurator uses the full available width inside its card");
    for (const child of ["steps", "price", "title", "panel", "actions"]) {
      assert.ok(Math.abs(geometry[child].left - geometry.form.left) <= 2 &&
        Math.abs(geometry[child].width - geometry.form.width) <= 2,
      `Homepage ${child} uses the full form column: ${JSON.stringify(geometry)}`);
    }
    assert.ok(geometry.steps.bottom <= geometry.price.top + 2 &&
      geometry.price.bottom <= geometry.title.top + 2 &&
      geometry.title.bottom <= geometry.panel.top + 2 &&
      geometry.panel.bottom <= geometry.actions.top + 2,
    "Homepage steps, price, title, active panel and actions follow each other without overlap");
    if (geometry.home.split) {
      assert.ok(geometry.home.promise.right <= geometry.home.card.left,
        "The desktop homepage promise and form occupy separate side-by-side columns");
    } else {
      assert.ok(geometry.home.card.bottom <= geometry.home.promise.top,
        "The narrower homepage stacks its promise below the full-width form card");
    }
  } else if (desktop) {
    assert.equal(geometry.columns, 2, "The standalone desktop calculator retains two columns");
    assert.equal(geometry.pricePosition, "sticky", "The standalone desktop price remains sticky in its side column");
    assert.ok(geometry.price.left >= geometry.panel.right,
      "The standalone desktop price summary must not cover the active form step");
  } else {
    assert.equal(geometry.columns, 1, "The standalone mobile calculator uses one column");
    assert.notEqual(geometry.pricePosition, "fixed", "The mobile price must not cover form controls");
    assert.ok(geometry.price.bottom <= geometry.title.top + 1,
      "The compact mobile price stays above the active step heading");
  }
  results.push(`${embedded ? "Homepage" : "Standalone"} ${desktop ? "desktop" : "mobile"} booking layout: usable form width and non-overlapping price`);
}

// Sandbox layout (owner request 15.12.2026): the slogan is a thin outline band that
// slides sideways only while the page scrolls. It exposes the slogan once and draws the additional lettering with CSS.
async function checkSloganMarquee(page, width) {
  const band = page.locator(".mq");
  assert.equal(await band.count(), 1, "The homepage has one slogan band");
  assert.equal(await page.locator(".pin__stick, .ribbon__toggle").count(), 0, "The former headlight block is gone");
  await band.evaluate((element) => element.scrollIntoView({ behavior: "instant", block: "center" }));
  const reduced = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const read = () => band.evaluate((element) => {
    const track = element.querySelector(".mq__t");
    const style = getComputedStyle(track);
    return {
      accessible: !element.closest('[aria-hidden="true"], [hidden], [inert]'),
      copies: getComputedStyle(track.querySelector('[data-slogan-copy][aria-hidden="true"]'), "::after").content,
      text: track.textContent,
      color: style.color,
      stroke: style.webkitTextStrokeWidth,
      transform: style.transform,
      left: track.getBoundingClientRect().left,
      height: element.getBoundingClientRect().height,
      overflow: document.documentElement.scrollWidth - innerWidth,
    };
  });
  const first = await read();
  assert.equal(first.accessible, true, "The band exposes one slogan to assistive technology");
  assert.equal(first.text, "No Compromise. Only Results.");
  assert.equal(first.copies.match(/No Compromise\. Only Results\./g)?.length, 2, "Two further copies are visually rendered by CSS");
  assert.equal(first.color, "rgba(0, 0, 0, 0)", "The band uses outline lettering");
  assert.equal(first.stroke, "1px");
  assert.ok(first.overflow <= 0, "The slogan band never widens the page");
  assert.ok(first.height < (width < 700 ? 260 : 400), `The band stays slim (${first.height}px)`);
  if (reduced) {
    assert.equal(first.transform, "none", "Reduced motion keeps the band still");
    results.push(`Slogan band @${width}: slim outline band, static with reduced motion`);
    return;
  }
  await page.evaluate(() => window.scrollBy({ top: 120, behavior: "instant" }));
  await page.waitForFunction((initial) =>
    Math.abs(document.querySelector(".mq__t").getBoundingClientRect().left - initial) > 20,
  first.left, { timeout: 3000 });
  results.push(`Slogan band @${width}: slim outline band that slides with scrolling`);
}

// Dark Edition (Inhaberauftrag 25.11.2026): packages as rows with vehicle-class
// tabs, results as a comparison and a single inline film.
async function checkMediaCollections(page, width) {
  const packages = page.locator("#preise");
  assert.equal(await page.locator("#pakete").count(), 1, "The package anchor remains available");
  assert.equal(await packages.locator(".prow").count(), 4, "All four packages remain available");
  // Sandbox layout (owner request 15.12.2026): package rows are text-only; the photos live in the gallery.
  assert.equal(await packages.locator("img").count(), 0, "Package rows carry no images");
  const firstPrice = packages.locator(".prow__price .num").first();
  await packages.getByRole("radio", { name: "SUV / Limousine", exact: true }).click();
  await page.waitForFunction(() => document.querySelector("#preise .prow__price .num")?.textContent?.trim() === "209");
  await packages.getByRole("radio", { name: "Kompaktklasse", exact: true }).click();
  await page.waitForFunction(() => document.querySelector("#preise .prow__price .num")?.textContent?.trim() === "169");
  assert.equal(flat(await firstPrice.textContent()), "169");

  const resultSection = page.locator("#ergebnisse");
  // The paint comparison follows the gallery as its own chapter.
  const comparisonSection = page.locator("section.sh-ba");
  assert.equal(await comparisonSection.locator(".paint-comparison").count(), 1);
  assert.ok(await page.evaluate(() => {
    const results = document.getElementById("ergebnisse"), comparison = document.querySelector("section.sh-ba");
    return results.compareDocumentPosition(comparison) & Node.DOCUMENT_POSITION_FOLLOWING;
  }), "The comparison follows the results gallery");
  assert.equal(await page.locator('video:not(.reel .reel__video[aria-hidden="true"])').count(), 1,
    "The combined customer film remains the only player besides the decorative scroll film");
  const player = resultSection.locator('video[src="/videos/white-gloss-showcase.mp4"]');
  assert.equal(await player.getAttribute("poster"), "/videos/white-gloss-showcase.webp");
  assert.equal(await player.getAttribute("preload"), "metadata");
  assert.ok(await player.evaluate((v) => v.playsInline && v.hasAttribute("webkit-playsinline") && v.paused));
  const comparison = comparisonSection.getByRole("slider", { name: "Vorher-Nachher-Vergleich der Lackaufbereitung", exact: true });
  await comparison.scrollIntoViewIfNeeded();
  const comparisonSize = await comparison.evaluate((node) => {
    const frame = node.getBoundingClientRect();
    const booking = document.querySelector(".sh-end .quick-card").getBoundingClientRect();
    const header = document.querySelector(".hdr").getBoundingClientRect();
    return { width: frame.width, height: frame.height, bookingWidth: booking.width, viewport: innerHeight, header: header.height };
  });
  assert.ok(comparisonSize.width <= comparisonSize.bookingWidth + 2,
    `The comparison should be no wider than the booking card: ${JSON.stringify(comparisonSize)}`);
  assert.ok(comparisonSize.height + comparisonSize.header <= comparisonSize.viewport + 2,
    `The complete comparison should fit below the header: ${JSON.stringify(comparisonSize)}`);
  assert.ok(Math.abs(comparisonSize.height - comparisonSize.width * 904 / 1200) <= 2,
    "The comparison retains the original image ratio");
  assert.equal(await comparison.evaluate((node) => getComputedStyle(node).touchAction), "pan-y");
  const photos = comparison.locator("img");
  assert.equal(await photos.count(), 2);
  for (const image of await photos.all()) {
    await image.evaluate(async (element) => {
      // Lazy images inside the clipped comparison may stay deferred; load explicitly.
      element.loading = "eager";
      await element.decode();
      if (!element.naturalWidth) throw new Error("Comparison image must decode");
    });
  }
  await comparison.focus();
  const layers = () => photos.evaluateAll((images) => images.map((image) =>
    [image.offsetLeft, image.offsetTop, image.offsetWidth, image.offsetHeight, getComputedStyle(image).transform]));
  const frames = await layers();
  assert.deepEqual(frames[0].slice(0, 4), frames[1].slice(0, 4), "Both photos share a fixed frame");
  const position = async () => Number(await comparison.getAttribute("aria-valuenow"));
  // Zwei Bilder abwarten, damit eine Bewegung vom Hinscrollen fertig übernommen ist.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 100)))));
  const before = await position();
  // Beim Herunterscrollen gibt der Regler das Ergebnis von selbst frei, bei reduzierter Bewegung bleibt er in der Mitte.
  const still = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  assert.ok(still ? before === 50 : before > 0 && before <= 50, `Unexpected comparison start ${before}`);
  const scrollBefore = await page.evaluate(() => scrollY);
  await comparison.press("ArrowRight");
  // The slider applies its ARIA value and clipping mask together on the next animation frame.
  await comparison.and(page.locator(`[aria-valuenow="${before + 5}"]`)).waitFor({ timeout: 3000 });
  assert.equal(await position(), before + 5, "The comparison reacts to the keyboard");
  assert.ok(Math.abs(await page.evaluate(() => scrollY) - scrollBefore) <= 1, "Comparison keyboard input must not scroll the page");

  assert.deepEqual(await layers(), frames, "Moving the divider must not move or resize either photo");
  await checkSloganMarquee(page, width);
  if (width === 375) {
    // The small-width checks start with reduced motion. Verify a live change
    // in both directions on the same page, including the band settling back to rest.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await checkSloganMarquee(page, width);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await checkSloganMarquee(page, width);
  }

  // preload=metadata can finish before the first click. Verify the actual decoder
  // and a fresh byte-range read without racing a previous preload.
  const source = await player.evaluate((v) => v.src);
  const bytes = await page.request.get(source, { headers: { Range: "bytes=0-31" } });
  assert.equal(bytes.status(), 206);
  assert.equal(bytes.headers()["accept-ranges"], "bytes");
  assert.match(bytes.headers()["content-range"], /^bytes 0-31\/\d+$/);
  assert.equal((await bytes.body()).length, 32);
  assert.equal((await bytes.body()).subarray(4, 8).toString(), "ftyp");
  await bytes.dispose();
  const tabs = page.context().pages().length;
  const beforeUrl = page.url();
  // On wide screens the gallery moves sideways with the page scroll; the film is its first card.
  // Narrow or reduced-motion layouts scroll the track natively instead.
  await page.evaluate(() => {
    const section = document.getElementById("ergebnisse");
    const track = section.querySelector(".sh-track");
    if (getComputedStyle(track).overflowX === "auto")
      section.querySelector("video").scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
    else scrollTo({ top: section.getBoundingClientRect().top + scrollY, behavior: "instant" });
  });
  await page.waitForFunction(() => {
    const box = document.querySelector("#ergebnisse video").getBoundingClientRect();
    return box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight;
  }, null, { timeout: 5000 });
  await player.click();
  await page.waitForFunction(() => {
    const video = document.querySelector("#ergebnisse video");
    if (video?.error) throw new Error(`Customer video decoding failed: ${video.error.message}`);
    return video && video.readyState >= 3 && video.videoWidth > 0 && !video.paused && video.currentTime > 0;
  }, null, { timeout: 15000 });
  assert.equal(await player.evaluate((v) => v.videoWidth === 720 && v.videoHeight === 1280 && v.duration === 35), true);
  assert.equal(page.url(), beforeUrl);
  assert.equal(page.context().pages().length, tabs);
  assert.equal(await page.locator("dialog[open], [role=dialog]:visible").count(), 0);
  assert.equal(await page.evaluate(() => Boolean(document.fullscreenElement)), false);
  await resultSection.getByRole("button", { name: "Kundenfilm pausieren" }).click();
  assert.ok(await player.evaluate((v) => v.paused));
  // The media element changes .paused before its asynchronous pause event.
  await resultSection.getByRole("button", { name: "Kundenfilm abspielen", exact: true }).waitFor({ state: "visible" });
  assert.equal(await resultSection.getByRole("button", { name: "Kundenfilm abspielen" }).count(), 1);
  results.push(`Packages, comparison and film @${width}: images, exact class prices, keyboard comparison and inline video`);
}

try {
  await prepareBrowserFixture({ scenario: "booking-ui" });
  for (const width of [390, 1440]) {
    const { context, page } = await openContext({ viewport: { width, height: width < 700 ? 844 : 1000 }, reducedMotion: "reduce" });
    try {
      const response = await page.goto(`${qaBase}/`, { waitUntil: "networkidle" });
      const documentHtml = await response.text();
      assert.equal(documentHtml.match(/<div class="mq" lang="en"/g)?.length, 1, "The server renders one accessible slogan band");
      assert.doesNotMatch(documentHtml, /class="ribbon__toggle"/, "The slogan band needs no pause button");
      results.push(await verifyInitialRundumHero(page, {
        label: `chromium-${width}`,
        documentHtml,
        screenshot: (name) => page.screenshot({ path: `${output}/${name}` }),
      }));
      results.push(await verifyRundumIntentLoading(page, { label: `chromium-${width}`, base: qaBase }));
    } finally { await context.close(); }
  }
  // Test the real API limit, then give each unrelated browser scenario its own
  // stable client. Never reset the limiter or hide a 429 in browser diagnostics.
  const availability = `${qaBase}/api/availability?from=2040-01-01&to=2040-02-01`;
  const burstHeaders = qaClientHeaders("rate-limit-proof", "burst");
  for (let request = 1; request <= 8; request++) {
    const response = await fetch(availability, { headers: burstHeaders });
    assert.equal(response.status, 200, `Availability request ${request} stays within the production limit`);
    assert.equal((await response.json()).ok, true);
  }
  const ninth = await fetch(availability, { headers: burstHeaders });
  assert.equal(ninth.status, 429, "The same client is still limited after eight requests");
  assert.equal((await ninth.json()).error, "rate_limited");
  const independent = await fetch(availability, { headers: qaClientHeaders("rate-limit-proof", "independent") });
  assert.equal(independent.status, 200, "An independent client retains its own quota");
  results.push("Real availability limiter: eight allowed, ninth blocked, independent client unaffected");
  {
    const { context, page } = await openContext({ viewport: { width: 390, height: 844 } });
    for (const [path, service] of [
      ["/dellen-druecken", "Dellenentfernung"],
      ["/smart-repair", "Smart Repair"],
      ["/folierung", "Folierung"],
      ["/lackierarbeiten", "Lackierarbeiten"],
      ["/leistungen/scheinwerferaufbereitung", "Scheinwerferprüfung durch Meisterpartner"],
    ]) {
      await page.goto(qaBase + path, { waitUntil: "networkidle" });
      await dismissConsent(page);
      const link = page.locator('main a[href*="anliegen="][href$="#rundum-anfrage"]').first();
      if (path === "/folierung") await assertPrimaryContrast(link);
      await link.focus();
      await link.press("Enter");
      const form = page.getByRole("form", { name: "Rundum-Service anfragen" });
      await form.getByRole("checkbox", { name: service, exact: true }).waitFor();
      assert.deepEqual(await form.locator('input[name="services"]:checked').evaluateAll(
        (inputs) => inputs.map((input) => input.value)), [service], path);
      await page.waitForFunction(() => {
        const heading = document.getElementById("anfrage-heading");
        const header = document.querySelector("[data-site-header]");
        const top = heading.getBoundingClientRect().top;
        return heading === document.activeElement && top >= header.getBoundingClientRect().bottom - 1 &&
          top < innerHeight / 2;
      }, undefined, { timeout: 5000 }).catch(async (error) => {
        const position = await page.evaluate(() => ({
          focus: document.activeElement?.id,
          headingTop: document.getElementById("anfrage-heading")?.getBoundingClientRect().top,
          headerBottom: document.querySelector("[data-site-header]")?.getBoundingClientRect().bottom,
          scrollY,
        }));
        throw new Error(`${path}: partner inquiry landing ${JSON.stringify(position)}`, { cause: error });
      });
      await assertPrimaryContrast(form.getByRole("button", { name: "Weiter zu Kontakt & Anfrage" }));
      assert.ok(await overflow(page) <= 2, path);
    }
    await context.close();
    results.push("Five partner links open the shared form by keyboard with exactly the requested service");
  }
  // External Maps link on a fresh desktop load: check the real landing position
  // after native gallery layout, before any click or test scroll.
  {
    const { context, page } = await openContext({ viewport: { width: 1440, height: 900 } });
    const requestedFilms = [];
    page.on("request", (request) => {
      const path = new URL(request.url()).pathname;
      if (path.startsWith("/media/scroll-film/") && path.endsWith(".mp4")) requestedFilms.push(path);
    });
    await page.goto(qaBase + "/?utm_source=google&utm_medium=organic&utm_campaign=gbp-horb&utm_content=booking#buchung", { waitUntil: "networkidle" });
    assert.equal(await page.locator("main #buchung").count(), 1, "One booking section closes the homepage");
    await page.locator(".quick-whatsapp").waitFor();
    // The sideways gallery above the form sizes itself from CSS, so hydration must not move the anchor.
    await page.waitForFunction(() => {
      const gallery = document.querySelector("#ergebnisse .sh-track");
      const section = document.getElementById("buchung");
      const gap = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
      return gallery?.offsetHeight > 0 && gallery.offsetHeight <= innerHeight && Math.abs(section.getBoundingClientRect().top - gap) <= 3;
    }, undefined, { timeout: 5000 });
    assert.deepEqual(requestedFilms, [], "Direct booking arrivals skip the background film");
    await dismissConsent(page);
    await openClassic(page);
    assert.equal(await page.locator('#paket-formular input[name="paket"]:checked').inputValue(), "premium");
    await context.close();
    results.push("Direct desktop Maps arrival remains aligned below the header after gallery hydration");
  }
  {
    // Delay the real form through the existing guarded request handler.
    // The form is taller than its skeleton, so scroll anchoring could skip step 1.
    let delayed = false;
    const { context, page } = await openContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    }, async (path) => {
      if (!delayed && /^\/assets\/configurator-[^/]+\.js$/.test(path)) {
        delayed = true;
        await new Promise((resolve) => setTimeout(resolve, 900));
      }
    });
    try {
      await page.goto(qaBase + "/freudenstadt-lossburg?utm_source=google&utm_medium=organic&utm_campaign=gbp_horb&utm_content=post_lossburg");
      const pickup = page.locator("[data-hero-cta=pickup]");
      assert.equal(new URL(await pickup.getAttribute("href"), page.url()).pathname, "/abholservice/lossburg");
      assert.equal(flat(await pickup.textContent()), "Abholung vor Eröffnung anfragen");
      const reject = page.getByRole("button", { name: "Ablehnen", exact: true });
      if (await reject.isVisible()) await reject.click();
      const advance = page.locator("[data-mobile-cta=booking]");
      await advance.waitFor({ state: "visible" });
      await advance.click();
      await page.waitForURL(/\/freudenstadt-lossburg.*#buchung$/);
      await page.locator(".quick-pills").getByRole("button", { name: "Classic", exact: true }).click();
      await verifyQuickContacts(page, { pack: "Classic", city: "Loßburg" });
      assert.equal(delayed, false, "The form stays deferred until the request button is used");
      await openClassic(page);
      assert.ok(delayed, "The package form was loaded on demand");
      const firstStep = await page.locator("#paket-formular .booking-step-title").evaluate(async (heading) => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const box = heading.getBoundingClientRect();
        const header = document.querySelector("[data-site-header]").getBoundingClientRect();
        return { top: box.top, bottom: box.bottom, header: header.bottom, height: innerHeight };
      });
      assert.ok(firstStep.top >= firstStep.header - 1 && firstStep.bottom <= firstStep.height,
        `Step 1 remains visible after the delayed form replaces its skeleton: ${JSON.stringify(firstStep)}`);
      assert.equal(await page.locator('#paket-formular input[name="paket"]:checked').inputValue(), "basis");
      await page.getByRole("button", { name: "Weiter zu Extras & Abholung", exact: true }).click();
      assert.equal(await page.locator("#workshop").inputValue(), "lossburg");
      assert.equal(await page.locator("#city").inputValue(), "lossburg");
      assert.ok(await overflow(page) <= 2);
      results.push("Mobile Loßburg entry starts the advance request via the bottom bar with Loßburg selected");
    } finally { await context.close(); }
  }
  /* ---- Desktop: existing three-step form, prices, package/vehicle changes, pickup ---- */
  {
    const { context, page, assets } = await openContext({ viewport: { width: 1280, height: 900 } });
    await openBooking(page);
    await bookingLayout(page, { desktop: true, embedded: true });
    await verifyQuickBooking(page);
    const total = ".booking-price strong";
    const step = async (number) => {
      await page
        .locator(".booking-steps button")
        .nth(number - 1)
        .click();
      if (number === 2) {
        const extrasBox = page.locator("details.booking-extras");
        if (!(await extrasBox.evaluate((details) => details.open)))
          await extrasBox.locator("summary").click();
      }
    };
    await page.locator('input[name="klasse"][value="kompakt"]').check();
    await page.locator('input[name="paket"][value="premium"]').check();
    await step(2);
    await page.selectOption("#city", "horb-am-neckar");
    const ids = await page
      .locator('input[type=checkbox][id^="extra-"]')
      .evaluateAll((inputs) => inputs.map((input) => input.id));
    assert.deepEqual(
      ids.sort(),
      requestable.map((extra) => `extra-${extra.id}`).sort(),
      "Every bookable extra must be selectable with its production ID",
    );
    assert.equal(await page.locator("#extra-keramik-ultra").count(), 0, "Retired ceramic layers must not be offered");
    results.push("All 12 bookable extras render with their production IDs");

    await page.locator("#extra-felgen").check();
    await expectText(page, total, "499 €", "Kompakt · White-Gloss Signature + Felgen");
    await step(1);
    await page.locator('input[name="klasse"][value="suv"]').check();
    await expectText(page, total, "589 €", "SUV · White-Gloss Signature + Felgen");
    await captureBookingStep(page, "desktop-1280-auswahl.png", { includeSteps: true });

    await step(2);
    await page.locator("#extra-leder").check();
    await expectText(page, total, "739 €", "SUV · Politur + Felgen + Lederpflege");
    await step(1);
    await page.locator('input[name="paket"][value="keramik"]').check();
    await step(2);
    assert.equal(await page.locator("#extra-glas").isDisabled(), false, "Glass sealing is an extra with Ceramic");
    await expectText(page, total, "1.019 €", "SUV · White-Gloss Ceramic + Felgen + Lederpflege");
    await step(1);
    await page.locator('input[name="paket"][value="highend"]').check();
    await step(2);
    for (const id of ["felgen", "leder", "glas"]) {
      assert.ok(await page.locator(`#extra-${id}`).isChecked(), `${id} shown as included`);
      assert.ok(await page.locator(`#extra-${id}`).isDisabled(), `${id} not selectable twice`);
    }
    await expectText(page, total, "1.499 €", "SUV · Ceramic High End, everything included and never charged twice");
    await step(1);
    await page.locator('input[name="paket"][value="premium"]').check();
    await step(2);
    assert.equal(await page.locator("#extra-leder").isChecked(), false, "Included extra dropped");
    await page.locator("#extra-felgen").check();
    await expectText(page, total, "589 €", "Back to White-Gloss Signature without leftover extras");

    await step(1);
    await page.locator('input[name="klasse"][value="kompakt"]').check();
    await step(2);
    await page.selectOption("#city", "nagold");
    await expectText(page, total, "499 €", "Kompakt · Politur + Felgen · Abholung Nagold nach Entfernung");
    await expectText(page, ".booking-price", "zzgl. Abholung nach Absprache", "Nagold needs address");
    await page.selectOption("#city", "sindelfingen");
    await expectText(page, total, "499 €", "Sindelfingen needs address");
    await expectText(page, ".booking-price", "zzgl. Abholung nach Absprache", "Pickup on request");
    await step(1);
    await page.locator('input[name="paket"][value="keramik"]').check();
    await expectText(page, total, "719 €", "Ceramic price before distance-based pickup");
    await expectText(page, ".booking-price", "zzgl. Abholung nach Absprache", "Ceramic follows the same rule");

    assert.equal(assets.includes("/api/availability"), false, "Selecting packages and extras does not start a calendar read");
    const calendarResponse = await observeReadDuringAction(page, (response) =>
      new URL(response.url()).pathname === "/api/availability", () => step(3));
    await completeSuccessfulRead(calendarResponse, { expectedStatuses: [200] });
    await page.locator("#slot:enabled").waitFor({ state: "visible" });
    await page.locator("#name").waitFor({ state: "visible" });
    assert.ok(await page.locator('form.booking-flow button[type="submit"]').isVisible());
    await captureBookingStep(page, "desktop-1280-kontakt.png");
    await step(2);
    assert.equal(await page.locator("#extra-felgen").isChecked(), true, "Selection is kept");
    results.push("Contact step reachable and reversible without losing the selection");

    await page.goto(`${qaBase}/`, { waitUntil: "networkidle" });

    for (const selector of [".svc--wide", ".hpart__grid"]) {
      const list = page.locator("#leistungen " + selector);
      const toggle = list.locator("..").locator("summary");
      assert.equal(await list.isVisible(), false);
      await toggle.focus();
      await toggle.press("Enter");
      assert.ok(await list.isVisible());
      await page.keyboard.press("Tab");
      assert.ok(await list.locator("a").first().evaluate((a) => a === document.activeElement));
      await toggle.press("Space");
      assert.equal(await list.isVisible(), false);
    }

    const pickupToggle = page.locator("#abholung summary");
    const directory = page.locator("#abholung .cities");
    assert.equal(await directory.isVisible(), false, "The pickup directory starts collapsed");
    await pickupToggle.focus();
    await pickupToggle.press("Enter");
    const pickupLinks = page.getByRole("list", { name: "Abholorte und Preise", exact: true });
    for (const [slug, name, expected] of [
      ["sulz-am-neckar", "Sulz am Neckar", "kostenlos"],
      ["voehringen", "Vöhringen", "kostenlos"],
      ["schopfloch", "Schopfloch", "kostenlos"],
      ["alpirsbach", "Alpirsbach", "kostenlos"],
      ["baiersbronn", "Baiersbronn", "Preis nach Entfernung"],
      ["empfingen", "Empfingen", "kostenlos"],
      ["dornhan", "Dornhan", "Preis nach Entfernung"],
      ["sindelfingen", "Sindelfingen", "Preis nach Entfernung"],
    ]) {
      const chip = pickupLinks.locator(`a[href="/abholservice/${slug}"]`);
      assert.equal(await chip.count(), 1, `${name}: one pickup link`);
      const accessibleName = new RegExp(`^Fahrzeugaufbereitung ${RegExp.escape(name)}(?: .+)? ${RegExp.escape(expected)}$`);
      assert.equal(
        await chip.and(pickupLinks.getByRole("link", { name: accessibleName })).count(),
        1,
        `${name}: accessible pickup price is ${expected}`,
      );
      await chip.scrollIntoViewIfNeeded();
      const price = chip.locator(".city__p");
      assert.ok(await price.isVisible(), `${name}: pickup price is visible`);
      assert.equal(flat(await price.innerText()), expected, `${name}: visible pickup price`);
    }
    await pickupToggle.focus();
    await pickupToggle.press("Space");
    assert.equal(await directory.isVisible(), false, "The pickup directory closes by keyboard");
    results.push("Homepage pickup prices: free pickup and distance-based pricing agree visually and accessibly");
    // Dark Edition: eigene leichte Bewegung (dark-motion), kein GSAP-Chunk nötig.
    await checkMediaCollections(page, 1280);
    await context.close();
  }

  /* ---- Mobile: form without overflow, no desktop motion download ---- */
  {
    const { context, page, assets } = await openContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    await openBooking(page, "/?utm_source=google&utm_medium=organic&utm_campaign=gbp-horb&utm_content=booking");
    assert.equal(new URL(page.url()).hash, "#buchung");
    assert.equal(new URL(page.url()).searchParams.get("utm_campaign"), "gbp-horb");
    assert.equal(await page.locator('input[name="paket"]:checked').inputValue(), "premium");
    assert.equal(await page.locator('input[name="klasse"]:checked').inputValue(), "kompakt");
    assert.ok(await page.locator(".booking-steps button").nth(2).isEnabled());
    await page.getByRole("radio", { name: "Brauche Beratung", exact: true }).check();
    assert.equal(await page.locator('input[name="paket"]:checked').inputValue(), "offen");
    assert.ok(await page.locator(".booking-steps button").nth(2).isDisabled());
    await bookingLayout(page, { desktop: false, embedded: true });
    await captureBookingStep(page, "mobile-390-auswahl.png", { includeSteps: true });
    await page.locator('input[name="paket"][value="premium"]').check();
    await page.locator(".booking-steps button").nth(1).click();
    await checkStepOffset(page, 2);
    const extrasBox = page.locator("details.booking-extras");
    if (!(await extrasBox.evaluate((details) => details.open)))
      await extrasBox.locator("summary").click();
    await page.locator("#extra-ozon").check();
    await page.locator("#extra-leder").check();
    await expectText(page, ".booking-price strong", "579 €", "Mobile total");
    assert.ok((await overflow(page)) <= 2, "No horizontal overflow in the extras step");
    await placeBelowHeader(page, "form.booking-flow");
    await page.waitForFunction(
      () => document.querySelector("[data-wa-float]")?.getAttribute("aria-hidden") === "true",
      undefined,
      { timeout: 5000 },
    );
    results.push("WhatsApp button hides over the lazily loaded booking form");
    await captureBookingStep(page, "mobile-390-extras.png");
    await page.locator(".booking-steps button").nth(2).click();
    await checkStepOffset(page, 3);
    await page.locator("#name").waitFor({ state: "visible" });
    assert.ok((await overflow(page)) <= 2, "No horizontal overflow in the contact step");
    await captureBookingStep(page, "mobile-390-kontakt.png");
    assert.ok(
      !assets.some((path) => /\/assets\/(gsap|ScrollTrigger)-/.test(path)),
      "Phones never download the desktop motion chunk",
    );
    results.push("Phones: booking without overflow, no GSAP download");
    await context.close();
  }

  /* ---- Standalone calculator: its own desktop sidebar must remain intact. ---- */
  for (const width of [390, 1280]) {
    const { context, page } = await openContext({
      viewport: { width, height: width < 700 ? 844 : 900 },
      reducedMotion: "reduce",
    });
    try {
      await openBooking(page, "/preise");
      await bookingLayout(page, { desktop: width >= 960, embedded: false });
      await captureBookingStep(page, `standalone-preise-${width}.png`, { includeSteps: true });
      // A mounted price calculator must not consume the destination's choice.
      await page.locator('input[name="paket"][value="premium"]').check();
      await page.locator('#paket-keramik .pricing-actions a[href="/pakete/ceramic"]').click();
      await page.waitForURL(url => url.pathname === "/pakete/ceramic");
      await page.locator("main fieldset[data-ready]").waitFor();
      const extras = page.locator("main fieldset input[type=checkbox]");
      assert.equal(await extras.count(), 12);
      await page.locator("main fieldset label").filter({hasText:"Ozon"}).locator("input").check();
      await page.waitForFunction(() => [...document.querySelectorAll("main a[href]")].some(link =>
        new URL(link.href).searchParams.get("extras") === "ozon"));
      await page.locator('main a[href*="paket=ceramic"][href*="extras=ozon"]').last().click();
      await page.waitForURL((url) =>
        url.pathname === "/" && url.hash === "#buchung" && url.searchParams.get("paket") === "ceramic" && url.searchParams.get("extras") === "ozon");
      await page.waitForFunction(() =>
        document.querySelector('#paket-formular input[name="paket"][value="keramik"]')?.checked);
      assert.equal(await page.locator("#paket-formular #slot").count(), 0);
      await page.waitForFunction(() => document.activeElement?.id === "buchung-heading");
      results.push(`Price-card navigation @${width}: Ceramic replaces the older Signature selection`);
    } finally { await context.close(); }
  }

  /* ---- Gallery: curated selection, all photos, uncropped viewer, keyboard ---- */
  {
    const { context, page } = await openContext({ viewport: { width: 1280, height: 900 } });
    await page.goto(`${qaBase}/galerie`, { waitUntil: "networkidle" });
    await dismissConsent(page);
    assert.equal(await page.locator(".customer-photo-grid > li").count(), 6);
    const dialog = page.locator("dialog.customer-photo-dialog");
    const curatedTitles = await page.locator(".customer-photo-grid h3").allTextContents();
    await page.locator(".customer-photo-trigger").first().click();
    await dialog.waitFor({ state: "visible" });
    await expectText(page, "dialog.customer-photo-dialog .kicker", "Bild 1 von 6", "Curated start");
    await page.keyboard.press("ArrowRight");
    await expectText(page, "dialog.customer-photo-dialog h2", curatedTitles[1], "Curated next");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await page.locator(".customer-photo-all").click();
    assert.equal(await page.locator(".customer-photo-grid > li").count(), 25);
    const trigger = page.locator(".customer-photo-trigger").first();
    await trigger.click();
    await dialog.waitFor({ state: "visible" });
    assert.equal(
      await dialog
        .locator(".customer-photo-viewer > img")
        .evaluate((img) => getComputedStyle(img).objectFit),
      "contain",
    );
    await expectText(page, "dialog.customer-photo-dialog .kicker", "Bild 1 von 25", "Viewer start");
    await page.keyboard.press("ArrowRight");
    await expectText(page, "dialog.customer-photo-dialog .kicker", "Bild 2 von 25", "ArrowRight");
    await page.screenshot({ path: `${output}/desktop-1280-galerie-viewer.png` });
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await trigger.evaluate((element) => element === document.activeElement), true);
    results.push(
      "Gallery: 6 curated, all 25 photos, uncropped viewer, arrows, Escape, focus return",
    );
    assert.equal(
      (await page.locator("#kundenbeispiele video, #kundenbeispiele .wg-video-card").count()) > 0,
      true,
    );
    // A heading can occupy layout space while a reveal clips away every pixel.
    await page.goto(`${qaBase}/preise`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator("main .phero-photo").count(), 0);
    const catalog = page.locator("#paketkatalog");
    // Express uses the same grid further down the page.
    const vehicleGrid = page.locator(".pricing-vehicles").first();
    const [catalogBox, vehicleBox] = await Promise.all([
      catalog.boundingBox(),
      vehicleGrid.boundingBox(),
    ]);
    assert.ok(catalogBox && vehicleBox && Math.abs(catalogBox.width - vehicleBox.width) <= 1,
      "Vehicle prices use the same content width as the packages");
    const bookingButtons = await catalog.locator(".pricing-actions .btn-primary").evaluateAll(
      (buttons) => buttons.map((button) => button.getBoundingClientRect().top),
    );
    assert.equal(bookingButtons.length, 4);
    assert.ok(Math.max(...bookingButtons) - Math.min(...bookingButtons) <= 1,
      `Desktop package booking actions must line up. Top positions: ${bookingButtons.join(", ")}`);
    for (const title of await page.locator("#paketkatalog h2").all()) {
      await title.scrollIntoViewIfNeeded();
      await page.waitForFunction((heading) =>
        heading.getAttribute("data-wg-rise") !== "wait" &&
        getComputedStyle(heading).clipPath === "none" &&
        Number(getComputedStyle(heading).opacity) > 0,
        await title.elementHandle(),
        { timeout: 5000 },
      );
    }
    results.push("All package titles are readable when scrolled into view with motion enabled");
    await context.close();
  }

  /* ---- Responsive widths required for the release ---- */
  for (const width of [320, 375, 768, 1024, 1280, 1440, 1536]) {
    const { context, page } = await openContext({
      viewport: { width, height: width < 700 ? 844 : 900 },
      reducedMotion: "reduce",
    });
    // 320 and 375 px are crawled page by page in check-responsive.mjs.
    const paths = width < 700 ? ["/", "/galerie"] : ["/", "/galerie", "/preise", "/impressum"];
    for (const path of paths) {
      await page.goto(qaBase + path, { waitUntil: "networkidle" });
      await dismissConsent(page);
      if (width >= 700) {
        const height = await page.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < height; y += 700) {
          await page.evaluate((top) => window.scrollTo(0, top), y);
          const excess = await overflow(page);
          assert.ok(excess <= 2, `${path} @${width}, scroll ${y}: horizontal overflow ${excess}`);
        }
        await page.evaluate(() => window.scrollTo(0, 0));
      } else {
        assert.ok((await overflow(page)) <= 2, `${path} @${width}: horizontal overflow`);
      }
      if (path === "/" || path === "/galerie")
        await page.screenshot({
          path: `${output}/${path === "/" ? "home" : "galerie"}-${width}.png`,
        });
      if (path === "/") {
        await page.evaluate(() => document.fonts.ready);
        const pickup = await page.locator("#buchung .quick-pickup").evaluate((paragraph) => {
          const style = getComputedStyle(paragraph);
          return {
            lines: Math.round(paragraph.getBoundingClientRect().height / parseFloat(style.lineHeight)),
            font: parseFloat(style.fontSize),
            family: style.fontFamily, width: paragraph.clientWidth,
            overflow: paragraph.scrollWidth - paragraph.clientWidth,
          };
        });
        assert.ok(pickup.lines >= 2 && pickup.lines <= 3 && pickup.font >= 14 && pickup.overflow <= 1,
          `${width}px: complete pickup note in two or three lines at a readable size: ${JSON.stringify(pickup)}`);
        if ([320, 768, 1024, 1440].includes(width)) results.push(await verifyRundumUi(page, {
          label: `chromium-${width}`,
          screenshot: async (name, target, options) => options
            ? page.screenshot({ path: `${output}/${name}`, ...options })
            : target.screenshot({ path: `${output}/${name}` }),
        }));
        await checkMediaCollections(page, width);
        if (width === 1280) {
          await placeBelowHeader(page, "#preise");
          await page.screenshot({ path: `${output}/desktop-packages-reduced-motion.png` });
        }
      }
    }
    await openBooking(page);
    await bookingLayout(page, { desktop: width >= 960, embedded: true });
    await captureBookingStep(page, `buchung-${width}.png`, { includeSteps: true });
    results.push(`No horizontal overflow at ${width}px on ${paths.join(", ")}`);
    await context.close();
  }

  const impressum = await (await fetch(`${qaBase}/impressum`)).text();
  assert.match(impressum, /DE465024196/, "VAT ID stays in the imprint");
  assert.doesNotMatch(impressum, /42161-24623|Steuernummer/, "Private tax number stays removed");
  results.push("Imprint keeps the VAT ID and omits the private tax number");

  assertBrowserDiagnostics(diagnostics);
} finally {
  const evidence = diagnostics.map((item) => item.snapshot());
  await writeFile(
    `${output}/results.json`,
    JSON.stringify({
      passed: results.length,
      results,
      iconPreloadObservations,
      rundumArrivalObservations,
      errors: evidence.flatMap((item) => item.errors),
      blocked: evidence.flatMap((item) => item.blocked),
      ignored: evidence.flatMap((item) => item.ignored),
      warnings: evidence.flatMap((item) => item.warnings),
    }, null, 2),
  );
  await browser.close();
}
console.log(JSON.stringify({ passed: results.length, results }, null, 2));
