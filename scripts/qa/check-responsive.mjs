// Browser execution is restricted to the existing isolated Linux GitHub CI job.
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
assertIsolatedGithubCi();
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { qaBase } from "./ports.mjs";
import { qaClientHeaders } from "./client-identity.mjs";
import { cutOffContent } from "./cut-off.mjs";
import { cities, cityPickupFee, services } from "../../src/data/site.ts";
import { CTA_NAME, verifyAnfrageweg, verifyMobileContact, verifyQuickContacts } from "./rundum-ui.mjs";

const responsiveStarted = Date.now();
// The reduced headless shell sometimes puts the renderer to sleep while scrolling the
// start page (0 % CPU, no script running). The complete Chromium, the engine customers
// use, did not hang in 251 runs of the same page. Checks and deadline stay the same.
const browser = await chromium.launch({ headless: true, channel: "chromium" });
const results = [];
const failures = [];
let progress = { stage: "starting", completed: 0, updatedAt: new Date().toISOString() };
let contextSequence = 0;
async function scrollAndRender(page, top) {
  await page.evaluate((position) => window.scrollTo(0, position), top);
  // The runner clock also works when headless Chromium suspends frame/timer
  // promises. The subsequent geometry reads still force the actual layout.
  await new Promise((done) => setTimeout(done, 32));
}
async function openPage(viewport, reducedMotion = "reduce") {
  const context = await browser.newContext({ reducedMotion, viewport, extraHTTPHeaders: qaClientHeaders("responsive", `context-${contextSequence++}`) });
  try {
    // No third-party analytics and no genuine submissions/uploads during QA.
    await context.route("**/*", async (route) => {
      const request = route.request();
      if (new URL(request.url()).origin !== qaBase || !["GET", "HEAD"].includes(request.method()))
        return route.abort();
      return route.continue();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15_000);
    page.setDefaultNavigationTimeout(15_000);
    page.on("pageerror", (error) => failures.push(`${page.url()}: ${error.message}`));
    await page.bringToFront();
    return { context, page };
  } catch (error) {
    await context.close();
    throw error;
  }
}
/** Kopfzeilen-Knopf: Er erscheint erst, wenn kein anderer Konfigurator-Knopf im Bild steht. Bis dahin echt weiterscrollen. */
async function scrollUntilHeaderCta(page) {
  const cta = page.locator("[data-site-header] [data-header-cta]");
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 300) {
    await scrollAndRender(page, y);
    await new Promise((done) => setTimeout(done, 60));
    if (await cta.isVisible()) return cta;
  }
  throw new Error("The header CTA never appears while scrolling");
}
/** Jeder Weg in den Konfigurator, mit Maus und Tastatur, und wieder zurück. */
async function verifyConfiguratorEntries(page, width, reducedMotion) {
  const mobileBottomBar = width <= 639;
  const sources = mobileBottomBar
    ? [["mobile-bar", "[data-mobile-cta=booking]"], ["mobile-menu", "#wgt-menu .mn__go a[href='/konfigurator']"]]
    : [["hero", "[data-hero-cta=booking]"], ["header", "[data-site-header] [data-header-cta]"]];
  for (const [source, selector] of sources) for (const activation of ["mouse", "Enter"]) {
    progress = { stage: "configurator-entry", path: "/", width, reducedMotion, source, activation, completed: results.length, updatedAt: new Date().toISOString() };
    if (source === "header") await scrollUntilHeaderCta(page);
    if (source === "mobile-menu") await page.locator("[data-mobile-menu-toggle]").click();
    const link = page.locator(selector);
    await link.waitFor({ state: "visible", timeout: 5_000 });
    if (activation === "mouse") await link.click();
    else { await link.focus(); await link.press("Enter"); }
    await page.waitForURL((url) => url.pathname === "/konfigurator" && !url.hash);
    await page.locator('[data-frage="auto"]').waitFor({ state: "visible" });
    await page.waitForFunction(() => scrollY <= 2);
    assert.equal(await page.locator("dialog[open]").count(), 0, `${width}px ${source}: the menu closes on the way`);
    assert.equal(await page.locator("[data-header-cta]").isVisible(), false, `${width}px ${source}: no link to the open page itself`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 2, `${width}px ${source}: configurator overflows by ${overflow}px.`);
    if (source === sources[0][0] && activation === "mouse" && reducedMotion === "reduce" && [390, 1440].includes(width))
      await page.screenshot({ path: `.qa-output/review-booking-target-${width}.png`, fullPage: false });
    await page.goto(qaBase + "/", { waitUntil: "networkidle" });
  }
  return { configuratorEntries: sources.length * 2 };
}
const paths = [
  ...new Set([
    "/",
    "/freudenstadt-lossburg",
    "/preise",
    "/leistungen",
    "/luxusfahrzeuge",
    "/express",
    "/leistungen/keramikversiegelung",
    "/leistungen/keramikversiegelung/nagold",
    "/abholservice",
    "/abholservice/nagold",
    "/abholservice/sindelfingen",
    "/ratgeber/keramikversiegelung-langzeitschutz",
    "/kontakt",
    "/fahrzeug-zustand",
    "/folierung",
    "/lackierarbeiten",
    "/dellen-druecken",
    "/smart-repair",
    "/folierung-smart-repair",
    ...cities.map((city) => `/abholservice/${city.slug}`),
    ...services
      .filter((service) => !service.pendingApproval)
      .map((service) => `/leistungen/${service.slug}`),
  ]),
];
/** Alle Prüfungen einer Seite in einer Breite. */
async function checkPath(context, page, path, width) {
  // Each page/width is an independent crawl case, not one customer making
  // hundreds of booking-calendar requests in a minute.
  await context.setExtraHTTPHeaders(qaClientHeaders("responsive", `${width}:${path}`));
  progress = { stage: "navigation", path, width, completed: results.length, updatedAt: new Date().toISOString() };
  await page.goto(qaBase + path, { waitUntil: "networkidle" });
  // content-visibility:auto defers layout below the fold. Exercise the real
  // scroll path before judging overflow; do not disable production styles.
  for (
    let y = 0;
    y < (await page.evaluate(() => document.documentElement.scrollHeight));
    y += 650
  ) {
    progress = { stage: "scroll", path, width, top: y, completed: results.length, updatedAt: new Date().toISOString() };
    await scrollAndRender(page, y);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    if (overflow > 2) {
      failures.push(`${path} @${width}, scroll ${y}: horizontal overflow ${overflow}`);
      break;
    }
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  const state = await page.evaluate(() => {
    const viewport = document.documentElement.clientWidth;
    const scroll = document.documentElement.scrollWidth;
    // Detailed failure diagnostics must not force layout of every
    // content-visibility descendant after each successful crawl. The
    // real scroll path above still checks overflow at every 650px step.
    const horizontalOffenders = scroll > viewport + 2 ? [...document.querySelectorAll("main *")]
      .filter((e) => {
        const box = e.getBoundingClientRect();
        return (
          box.width > 0 &&
          (box.right > viewport + 2 || box.left < -2) &&
          getComputedStyle(e).position !== "absolute"
        );
      })
      .slice(0, 8)
      .map((e) => ({ tag: e.tagName, class: e.className })) : [];
    return {
      viewport,
      scroll,
      h1: [...document.querySelectorAll("h1")].map((e) => e.textContent),
      duplicateMinutePeriod: /\bMin\.\./.test(document.querySelector("main")?.textContent ?? ""),
      horizontalOffenders,
    };
  });
  results.push({ path, width, ...state });
  if (["/", "/leistungen", "/luxusfahrzeuge", "/abholservice/nagold", "/leistungen/keramikversiegelung/nagold"].includes(path)) {
    await page.screenshot({
      path: `.qa-output/mobile-${width}-${path.replace(/\W+/g, "-") || "home"}.png`,
      fullPage: false,
    });
  }
  if (state.h1.length !== 1) failures.push(`${path} @${width}: one H1 required`);
  if (path.startsWith("/abholservice/") && state.duplicateMinutePeriod)
    failures.push(`${path} @${width}: journey text has a duplicate sentence-ending period`);
  if (state.scroll > state.viewport + 2)
    failures.push(`${path} @${width}: horizontal overflow ${JSON.stringify(state)}`);
  // `main` clips overflow, so scrollWidth alone misses content that ends outside the phone screen.
  for (const item of await cutOffContent(page)) failures.push(`${path} @${width}: cut off on the right, ${item}`);
  if (path === "/") {
    const directory = page.locator("#abholung details:has(.sh-cities)");
    await directory.scrollIntoViewIfNeeded();
    await directory.evaluate((el) => { el.open = true; });
    const cityLinks = page.locator(".sh-cities a, .ft__city a");
    // Verzeichnis: alle Orte. Fußzeile: die 18 kostenlosen Orte und der Weg zur Übersicht.
    assert.equal(await cityLinks.count(), cities.length + cities.filter((city) => cityPickupFee(city) === 0).length + 1);
    const clipped = await cityLinks.evaluateAll(async (links) => {
      await document.fonts.ready;
      return links.flatMap((link) => {
        // .cities li uses display:contents, so its zero-sized DOMRect
        // is not a layout boundary. The link sits in the UL grid.
        const item = link.parentElement;
        const container = getComputedStyle(item).display === "contents" ? link.closest("ul") : item;
        const box = link.getBoundingClientRect();
        const bounds = container.getBoundingClientRect();
        const overflow = Math.max(...[link, ...link.children].map((el) => el.scrollWidth - el.clientWidth));
        return box.width < 1 || box.left < Math.max(0, bounds.left) - 1 ||
          box.right > Math.min(bounds.right, innerWidth) + 1 || overflow > 1
          ? [{ label: link.textContent, left: box.left, right: box.right, limit: bounds.right, overflow }] : [];
      });
    });
    assert.deepEqual(clipped, [], `Pickup and footer labels must fit at ${width}px`);
    await directory.evaluate((el) => { el.open = false; });
  }
  if (path === "/preise" && width === 320) {
    const bannerLink = page.locator(".lossburg-banner .tlink");
    const banner = page.locator(".lossburg-banner");
    const [linkBox, bannerBox] = await Promise.all([bannerLink.boundingBox(), banner.boundingBox()]);
    assert.ok(linkBox && bannerBox && linkBox.x + linkBox.width <= bannerBox.x + bannerBox.width + 1,
      "The Loßburg link must fit inside its banner on narrow screens.");
  }
}
/** Eine Seite dauert wenige Sekunden. So lange ohne Ende heißt: Der Prüf-Browser steht. */
const STALL_MS = 45_000;
async function withinStallLimit(work) {
  let timer;
  const stalled = new Promise((done) => { timer = setTimeout(done, STALL_MS, true); });
  try {
    return await Promise.race([work.then(() => false), stalled]);
  } finally {
    clearTimeout(timer);
  }
}
const closeQuietly = (context) => Promise.race([
  context.close().catch(() => {}),
  new Promise((done) => setTimeout(done, 5_000)),
]);
try {
  // Drei unabhängige Durchgänge, jeder mit eigenem Browserkontext. Nacheinander lagen sie mit
  // 366 bis über 420 Sekunden an der Zeitgrenze. Gleiche Seiten, gleiche Prüfungen, gleiche Grenze.
  // Der Prüf-Chromium bleibt auf dem GitHub-Runner gelegentlich beim Scrollen stehen, an wechselnden
  // Seiten (siehe auch check-konfigurator.mjs). Dann läuft diese eine Seite einmal komplett in einem
  // frischen Kontext, mit allen Prüfungen. Ein zweiter Stillstand derselben Seite ist ein Fehler.
  await Promise.all([320, 375, 390].map(async (width) => {
    let session = await openPage({ width, height: 844 });
    try {
      for (const path of paths) {
        for (let attempt = 1; ; attempt++) {
          const work = checkPath(session.context, session.page, path, width);
          // Der verlassene Versuch scheitert beim Schließen seines Kontexts.
          work.catch(() => {});
          if (!(await withinStallLimit(work))) break;
          const note = `${path} @${width}: test browser stalled (attempt ${attempt})`;
          console.warn(`RESPONSIVE_STALL: ${note}`);
          const earlier = results.findIndex((entry) => entry.path === path && entry.width === width);
          if (earlier >= 0) results.splice(earlier, 1);
          await closeQuietly(session.context);
          if (attempt === 2) throw new Error(note);
          session = await openPage({ width, height: 844 });
        }
      }
    } finally {
      await closeQuietly(session.context);
    }
  }));
  console.log("RESPONSIVE_CRAWL_DONE:" + JSON.stringify({ cases: results.length, elapsedMs: Date.now() - responsiveStarted }));
  // This independent first visit keeps the crawl cases and their consent state
  // unchanged, while exercising the real dismiss/reopen controls on a city hub.
  {
    const { context, page } = await openPage({ width: 390, height: 844 });
    try {
      progress = { stage: "city-consent-overlay", path: "/abholservice/nagold", width: 390, completed: results.length, updatedAt: new Date().toISOString() };
      await page.goto(qaBase + "/abholservice/nagold", { waitUntil: "networkidle" });
      const consent = page.getByRole("dialog", { name: "Cookie-Einstellungen", exact: true });
      const cityCta = page.locator("[data-city-whatsapp]");
      const bar = page.locator(".mobile-contact");
      const checkConsentClearance = async () => {
        const [bannerBounds, barBounds] = await Promise.all([consent.boundingBox(), bar.boundingBox()]);
        assert.ok(bannerBounds && barBounds && bannerBounds.y + bannerBounds.height <= barBounds.y + 1,
          "The city page keeps the consent controls above the mobile navigation.");
      };
      await consent.waitFor({ state: "visible" });
      await page.locator('body[data-consent-banner="open"]').waitFor({ state: "attached" });
      assert.equal(await cityCta.count(), 1);
      assert.equal(await page.locator(".city-wa-bar").count(), 0, "One bottom bar, including on city pages.");
      assert.notEqual(await cityCta.evaluate((link) => getComputedStyle(link).position), "fixed");
      const destination = new URL(await cityCta.getAttribute("href"));
      assert.equal(destination.searchParams.get("phone"), "4915233540284");
      assert.ok(destination.searchParams.get("text").includes("Nagold"));
      assert.equal(await page.evaluate(() => localStorage.getItem("wg-consent")), null, "Use a genuine first visit.");
      await checkConsentClearance();
      await scrollAndRender(page, 0);
      const heading = await page.locator("main h1").boundingBox();
      const banner = await consent.boundingBox();
      assert.ok(heading && banner && heading.y + heading.height <= banner.y,
        `Nagold's full heading remains above consent: ${JSON.stringify({ heading, banner })}`);
      await page.screenshot({ path: ".qa-output/mobile-390--abholservice-nagold.png", fullPage: false });

      await consent.getByRole("button", { name: "Ablehnen", exact: true }).click();
      await consent.waitFor({ state: "hidden" });
      await cityCta.waitFor({ state: "visible" });
      await verifyMobileContact(page, "city-nagold", destination.href);
      assert.equal(await page.evaluate(() => localStorage.getItem("wg-consent")), "rejected");

      // The footer button is rendered by CookieSettingsButton with this name.
      await page.getByRole("button", { name: "Cookie-Einstellungen", exact: true }).click();
      await consent.waitFor({ state: "visible" });
      await checkConsentClearance();
      assert.equal(await page.evaluate(() => localStorage.getItem("wg-consent")), "rejected",
        "Reopening settings must not change the stored decision.");
      results.push({ path: "/abholservice/nagold", width: 390, firstVisit: true, cityContactPreserved: true, consentClearanceBeforeAndAfter: true });
    } finally {
      await context.close();
    }
  }
  // Check both sides of the mobile and desktop navigation breakpoints.
  const headerCases = [320, 390, 412, 639, 640, 768, 900, 959, 960, 1024, 1100, 1101, 1440]
    .map((width) => ({ width, reducedMotion: "reduce" }));
  headerCases.push(...[390, 1440].map((width) => ({ width, reducedMotion: "no-preference" })));
  for (const { width, reducedMotion } of headerCases) {
    const caseStarted = Date.now();
    console.log("RESPONSIVE_CASE_START:" + JSON.stringify({ width, reducedMotion, elapsedMs: caseStarted - responsiveStarted }));
    const { context, page } = await openPage({ width, height: width <= 390 ? 844 : 1000 }, reducedMotion);
    try {
      progress = { stage: "header-navigation", path: "/", width, completed: results.length, updatedAt: new Date().toISOString() };
      await page.goto(qaBase + "/", { waitUntil: "networkidle" });
      const consent = page.getByRole("dialog", { name: "Cookie-Einstellungen", exact: true });
      if (await consent.isVisible()) {
        await consent.getByRole("button", { name: "Ablehnen", exact: true }).click();
        await consent.waitFor({ state: "hidden" });
      }
      const mobileBottomBar = width <= 639;
      const header = page.locator("[data-site-header]");
      const booking = header.locator("[data-header-cta]");
      assert.equal(await booking.count(), 1, `${width}px: retain the header CTA in DOM.`);
      assert.equal(await booking.isVisible(), false, `${width}px: hero and header never show the same action at once.`);
      assert.equal(await page.locator(".mobile-contact").isVisible(), mobileBottomBar);
      assert.equal(await booking.getAttribute("href"), "/konfigurator");
      assert.equal(await booking.getAttribute("aria-label"), CTA_NAME, `${width}px: the primary header CTA keeps its exact name.`);
      // Dark Edition (25.11.2026): the desktop links follow the template breakpoint
      // (>1100px) and lead to the pickup page; the phone menu offers the same page.
      const pickupLink = header.locator('.hdr__links a[href="/abholservice"]');
      assert.equal(await pickupLink.count(), 1);
      assert.equal((await pickupLink.textContent()).trim(), "Abholservice");
      assert.equal(await pickupLink.isVisible(), width > 1100,
        `${width}px: pickup navigation follows the desktop breakpoint.`);
      if (width > 1100) {
        const navBounds = await pickupLink.boundingBox();
        assert.ok(navBounds && navBounds.height >= 44,
          `${width}px: the pickup navigation touch target must remain accessible.`);
      }
      const heroBooking = page.locator("[data-hero-cta=booking]");
      assert.equal(await heroBooking.getAttribute("href"), "/konfigurator");
      assert.equal(await page.locator('[data-hero-actions] a[href="#ablauf"]').count(), 1,
        `${width}px: the secondary hero action links to the combined pickup process.`);
      assert.equal(await page.locator("[data-hero-actions] a[href]").count(), 2,
        `${width}px: keep two hero actions in DOM.`);
      assert.equal(await heroBooking.isVisible(), !mobileBottomBar,
        `${width}px: hero CTA visible only when the mobile bottom bar is inactive.`);
      if (!mobileBottomBar) {
        assert.equal(await page.locator(".reel").getByRole("link", { name: CTA_NAME, exact: true }).count(), 1,
          `${width}px: the hero booking link has its visible accessible name.`);
        const heroBounds = await heroBooking.boundingBox();
        assert.ok(heroBounds && heroBounds.height >= 44 && heroBounds.width >= 44 && heroBounds.x >= 0 && heroBounds.x + heroBounds.width <= width,
          `${width}px: the hero CTA must retain its visible touch target.`);
      }
      const headerToggle = header.locator("[data-menu-toggle]");
      const mobileToggle = page.locator(".mobile-contact [data-mobile-menu-toggle]");
      if (mobileBottomBar) {
        assert.equal(await headerToggle.isVisible(), false, `${width}px: mobile header hides menu opener while bottom bar is visible.`);
        assert.equal(await mobileToggle.isVisible(), true, `${width}px: mobile bottom bar shows menu opener.`);
        const barControls = await page.locator(".mobile-contact > *").evaluateAll((elements) => elements
          .map((element) => ({ name: element.getAttribute("aria-label") || element.textContent.trim(),
            overflow: element.scrollWidth - element.clientWidth, ...element.getBoundingClientRect().toJSON() })));
        assert.equal(barControls.length, 3, `${width}px: bottom bar contains exactly three actions.`);
        const bar = page.locator(".mobile-contact");
        assert.deepEqual(await bar.locator(":scope > *").allTextContents(), ["Menü", "Preis berechnen", "Kontakt"]);
        assert.ok(barControls[0].left < barControls[1].left && barControls[1].left < barControls[2].left);
        assert.equal(await bar.getByRole("link", { name: CTA_NAME, exact: true }).getAttribute("href"), "/konfigurator");
        assert.equal(await page.locator("[data-wa-float]").isVisible(), false);
        await mobileToggle.focus();
        await page.keyboard.press("Tab");
        assert.ok(await bar.locator("[data-mobile-cta=booking]").evaluate((link) => link === document.activeElement));
        await page.keyboard.press("Tab");
        assert.ok(await bar.getByRole("button", { name: "Kontakt" }).evaluate((button) => button === document.activeElement));
        await verifyMobileContact(page, `${width}-${reducedMotion}`, await verifyQuickContacts(page));
        for (const [index, control] of barControls.entries()) {
          assert.ok(control.overflow <= 0 && Math.abs(control.top - barControls[0].top) < 1,
            `${width}px: bottom bar labels fit on one row: ${JSON.stringify(control)}`);
          assert.ok(control.width >= 44 && control.height >= 44 && control.left >= 0 && control.right <= width + 1,
            `${width}px: bottom bar control stays usable inside viewport: ${JSON.stringify(control)}`);
          for (const other of barControls.slice(index + 1)) {
            assert.ok(control.right <= other.left + 1 || other.right <= control.left + 1,
              `${width}px: bottom bar controls overlap: ${JSON.stringify({ control, other })}`);
          }
        }
      }
      const toggle = mobileBottomBar
        ? page.locator(".mobile-contact").getByRole("button", { name: "Menü öffnen", exact: true })
        : header.getByRole("button", { name: "Menü öffnen", exact: true });
      if (!mobileBottomBar) {
        // Erst mit sichtbarem Knopf messen: Dann ist die Kopfzeile am vollsten.
        const bounds = await (await scrollUntilHeaderCta(page)).boundingBox();
        assert.ok(bounds && bounds.height >= 44 && bounds.width >= 44 && bounds.x >= 0 && bounds.x + bounds.width <= width,
          `${width}px: the booking link must retain its visible touch target.`);
      }
      const logoBounds = await header.locator("[data-site-logo]").boundingBox();
      // Sandbox Edition (Inhaberauftrag 14.12.2026): Wortmarke links, wie im freigegebenen Sandbox-Nachbau.
      assert.ok(logoBounds && logoBounds.x >= 0 && logoBounds.x <= Math.max(80, width * 0.08) && logoBounds.x + logoBounds.width <= width / 2,
        `${width}px: the White-Gloss wordmark sits at the left edge.`);
      const controls = await header.locator("[data-site-logo], [data-menu-toggle], [data-header-cta], .hdr__links a").evaluateAll((elements) => elements
        .map((element) => ({ name: element.getAttribute("aria-label") || element.textContent.trim(), ...element.getBoundingClientRect().toJSON() }))
        .filter((box) => box.width > 0 && box.height > 0));
      const headerBounds = await header.boundingBox();
      const disjoint = (a, b) => a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1;
      for (const [index, control] of controls.entries()) {
        assert.ok(headerBounds && control.left >= 0 && control.right <= width && control.top >= headerBounds.y - 1 && control.bottom <= headerBounds.y + headerBounds.height + 1,
          `${width}px: header control stays inside the viewport/header: ${JSON.stringify(control)}`);
        for (const other of controls.slice(index + 1)) {
          assert.ok(disjoint(control, other), `${width}px: header controls overlap: ${JSON.stringify({ control, other })}`);
        }
      }
      assert.equal(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches), reducedMotion === "reduce");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth <= 2),
        `${width}px: the header and hero must not introduce horizontal overflow.`);
      await toggle.focus();
      await toggle.press("Enter");
      const menu = page.getByRole("dialog", { name: "Hauptnavigation", exact: true });
      await menu.waitFor({ state: "visible" });
      // Oben Preis, Termin und Kontakt, dann Pakete und die Gruppen Pflege, Partnerbetriebe, Service, Mehr (Lars, 24.12.2026).
      assert.equal(await menu.locator(".mn__g a").first().getAttribute("href"), "/pakete/classic");
      assert.equal(await menu.locator(".mn__go a").first().getAttribute("href"), "/konfigurator");
      const targets = await menu.locator(".mn a").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
      assert.equal(new Set(targets).size, targets.length, `${width}px: every menu target appears once.`);
      assert.equal(await menu.getByRole("link", { name: "Startseite Horb", exact: true }).getAttribute("href"), "/");
      assert.equal(await menu.getByRole("link", { name: "Alle Preise", exact: true }).getAttribute("href"), "/preise");
      assert.equal(await menu.getByRole("link", { name: "Hol- und Bringservice ab Signature", exact: true }).getAttribute("href"), "/abholservice");
      assert.equal(await menu.locator('a[href^="/konfigurator"]').count(), 1, "The menu offers a single booking action.");
      assert.equal(await menu.locator('a[href*="#buchung"]').count(), 0, "No menu entry leads to the former booking form.");
      // CSS can expose the portal before React's showModal/focus effect runs.
      // Await the required native-modal/focus result; never inject focus here.
      await page.waitForFunction(() => {
        const dialog = document.getElementById("wgt-menu");
        return dialog instanceof HTMLDialogElement && dialog.open && dialog.matches(":modal")
          && dialog.contains(document.activeElement);
      }, undefined, { timeout: 2000 });
      assert.equal(await menu.evaluate((element) => element.contains(document.activeElement)), true,
        `${width}px: keyboard focus enters the open menu.`);
      await page.keyboard.press("Escape");
      await menu.waitFor({ state: "hidden" });
      assert.equal(await toggle.evaluate((element) => element === document.activeElement), true,
        `${width}px: closing the menu restores focus to its trigger.`);
      if (reducedMotion === "reduce") await header.screenshot({ path: `.qa-output/review-header-${width}.png` });
      // On the four additional breakpoint edges, record the navigation
      // geometry. Every way into the configurator runs at all representative widths.
      const activation = [639, 640, 1100, 1101].includes(width)
        ? { navigationOnly: true }
        : await verifyConfiguratorEntries(page, width, reducedMotion);
      results.push({ path: "/", width, reducedMotion, primaryHeaderBookingLinks: mobileBottomBar ? 0 : 1, desktopPickupVisible: width > 1100, menuKeyboardFocusReturned: true, ...activation });
      console.log("RESPONSIVE_CASE_DONE:" + JSON.stringify({ width, reducedMotion, elapsedMs: Date.now() - responsiveStarted, durationMs: Date.now() - caseStarted }));
    } finally {
      await context.close();
    }
  }
  // Review the changed request path at phone and desktop sizes. These images
  // are produced by the existing isolated Linux CI job, never a local server.
  for (const { width, path } of [390, 1440].flatMap((width) => ["/", "/freudenstadt-lossburg"].map((path) => ({ width, path })))) {
    const routeLabel = path === "/" ? "home" : "lossburg";
    const regional = path !== "/";
    console.log("RESPONSIVE_REVIEW_START:" + JSON.stringify({ width, path, elapsedMs: Date.now() - responsiveStarted }));
    const { context, page } = await openPage({ width, height: width === 390 ? 844 : 1000 });
    try {
      progress = { stage: "review-navigation", path, width, completed: results.length, updatedAt: new Date().toISOString() };
      await page.goto(qaBase + path, { waitUntil: "networkidle" });
      const consent = page.getByRole("dialog", { name: "Cookie-Einstellungen", exact: true });
      if (await consent.isVisible()) {
        await consent.getByRole("button", { name: "Ablehnen", exact: true }).click();
        await consent.waitFor({ state: "hidden" });
      }
      const order = await page.evaluate((isRegional) => {
        // Owner request 28.11.2026: Loßburg is a full landing page like Horb.
        // Red homepage (owner request 30.12.2026): packages right after the hero film,
        // then pickup steps, results and locations. Loßburg adds its opening section.
        const selectors = isRegional
          ? [".reel", "#pakete", "#ablauf", "#ergebnisse", "#standorte", "#eroeffnung", "#buchung"]
          : [".reel", "#pakete", "#ablauf", "#ergebnisse", "#standorte", "#buchung"];
        const sections = selectors.map((selector) => document.querySelector(selector));
        return {
          sectionsPresent: sections.every(Boolean),
          locationChoice: Boolean(document.querySelector('#standorte nav[aria-label="Standort wählen"]')),
          editorialOrder: sections.every((section, index) => Boolean(section) && (index === 0 || Boolean(
            sections[index - 1]?.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING,
          ))),
          bookingCount: document.querySelectorAll("#buchung").length,
          processSteps: document.querySelectorAll("#ablauf ol.steps > li").length,
          regionalPickupCards: document.querySelectorAll("#eroeffnung article.loc").length,
          openingBadge: Boolean(document.querySelector(".reel [data-opening-badge]")),
          resultSectionPresent: Boolean(document.querySelector("#ergebnisse")),
          bookingAliases: ["termin", "service", "rundum-service", "rundum-anfrage"].map((id) => ({
            id,
            count: document.querySelectorAll(`#${id}`).length,
            insideBooking: Boolean(document.getElementById(id)?.closest("#buchung")),
          })),
        };
      }, regional);
      assert.equal(order.sectionsPresent, true, "Keep the chosen page's hero, services, pickup information and booking.");
      assert.equal(order.locationChoice, true, "Offer both locations in the locations chapter.");
      assert.equal(order.editorialOrder, true, "Both home variants follow the red homepage order and close with the request card.");
      assert.equal(order.bookingCount, 1, "Keep one request flow and stable incoming anchor links.");
      assert.equal(order.processSteps, 4, "Both locations show the four common steps.");
      assert.equal(order.regionalPickupCards, regional ? 3 : 0, "Show the pre-booking card and both regional pickup options only on the Loßburg page.");
      assert.equal(order.openingBadge, regional, "Announce the Loßburg opening in the hero only on the Loßburg page.");
      assert.equal(order.resultSectionPresent, true, "Both locations show the results gallery.");
      assert.ok(order.bookingAliases.every((alias) => alias.count === 1 && alias.insideBooking),
        "Every supported incoming request anchor resolves once inside the combined booking section.");
      const locationChoice = page.getByRole("navigation", { name: "Standort wählen", exact: true });
      assert.equal(await locationChoice.locator(`a[aria-current="page"][href="${path}"]`).count(), 1,
        "Mark the current location and keep both location choices available.");
      assert.equal(await locationChoice.locator("a[href]").count(), 2);
      const mobileBottomBar = width <= 639;
      if (!mobileBottomBar) {
        const pickupAction = page.locator("[data-hero-cta=pickup]");
        if (regional) {
          assert.equal(await pickupAction.getAttribute("href"), "/abholservice/lossburg",
            "Loßburg offers pickup before opening as a separate path from advance booking.");
          await pickupAction.click();
          await page.waitForURL(new URL("/abholservice/lossburg", qaBase).href);
          await page.getByRole("heading", { level: 1, name: /Loßburg/ }).waitFor({ state: "visible" });
          await page.goto(qaBase + path, { waitUntil: "networkidle" });
        } else {
          assert.equal(await pickupAction.getAttribute("href"), "#ablauf");
          await pickupAction.click();
          assert.equal(new URL(page.url()).pathname, path, "The Horb pickup information stays on the homepage.");
          assert.equal(new URL(page.url()).hash, "#ablauf");
          await page.waitForFunction(() => {
            const section = document.getElementById("ablauf")?.getBoundingClientRect();
            const header = document.querySelector("[data-site-header]")?.getBoundingClientRect();
            return section && header && section.top >= header.bottom - 1 && section.top < innerHeight;
          }, undefined, { timeout: 5000 });
        }
      }
      const contact = await verifyQuickContacts(page, { city: regional ? "Loßburg" : undefined });
      if (mobileBottomBar && regional) await verifyMobileContact(page, "regional", contact);
      const requestLink = page.locator(mobileBottomBar ? "[data-mobile-cta=booking]" : "[data-hero-cta=booking]");
      assert.equal(await requestLink.getAttribute("href"), regional ? "/konfigurator?standort=lossburg" : "/konfigurator");
      const way = await verifyAnfrageweg(page, {
        label: `review-${routeLabel}-${width}`,
        regional,
        screenshot: (_, target) => target.screenshot({ path: `.qa-output/review-request-${path === "/" ? "" : "lossburg-"}${width}.png` }),
      });
      if (regional) {
        await page.locator("#eroeffnung").screenshot({ path: `.qa-output/review-regional-pickup-${width}.png` });
      } else {
        await page.locator("#ergebnisse").scrollIntoViewIfNeeded();
        // A single, stable button keeps focus for keyboard play and pause.
        const toggle = page.locator("#ergebnisse .showcase__toggle");
        const player = page.locator("#ergebnisse video");
        await toggle.focus();
        await toggle.press("Enter");
        await page.getByRole("button", { name: "Kundenfilm pausieren", exact: true }).waitFor();
        assert.equal(await player.evaluate((v) => v.paused), false);
        assert.equal(await toggle.getAttribute("aria-label"), "Kundenfilm pausieren");
        assert.ok(await toggle.evaluate((element) => element === document.activeElement));
        await toggle.press("Space");
        await page.getByRole("button", { name: "Kundenfilm abspielen", exact: true }).waitFor();
        assert.ok(await player.evaluate((v) => v.paused));
        assert.ok(await toggle.evaluate((element) => element === document.activeElement));
        await page.locator("#ergebnisse").screenshot({ path: `.qa-output/review-results-${width}.png` });
      }
      for (let y = 0; y < await page.evaluate(() => document.documentElement.scrollHeight); y += 650) {
        progress = { stage: "review-scroll", path, width, top: y, completed: results.length, updatedAt: new Date().toISOString() };
        await scrollAndRender(page, y);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `.qa-output/review-${routeLabel}-${width}.png`, fullPage: true });
      results.push({ path, width, review: true, way, ...order, videoKeyboardFocusRetained: !regional });
    } finally {
      await context.close();
    }
  }
  // Compare the reference pages. Retain evidence in
  // the existing isolated artifact. Increase the root text size independently
  // of the CSS viewport, which also exercises the rem-based header breakpoints.
  {
    const { context, page } = await openPage({ width: 1440, height: 930 });
    const referenceSizes = new Map();
    const sectionReferenceSizes = new Map();
    try {
      for (const path of ["/", "/leistungen", "/luxusfahrzeuge", "/preise", "/agb", "/datenschutz", "/galerie"]) {
        await page.setViewportSize({ width: 1440, height: 930 });
        await page.goto(qaBase + path, { waitUntil: "networkidle" });
        const reject = page.getByRole("button", { name: "Ablehnen", exact: true });
        if (await reject.isVisible()) await reject.click();
        await page.locator(".consent-banner").waitFor({ state: "hidden" });
        for (const width of [1440, 390, 320]) {
          await page.setViewportSize({ width, height: width === 1440 ? 930 : 844 });
          for (const scale of [1, 2]) {
            await page.evaluate((factor) => {
              document.documentElement.style.fontSize = (factor * 100) + "%";
              window.scrollTo({ top: 0, behavior: "instant" });
            }, scale);
            // Even the reduced-motion transitions can span several layout
            // frames as the root, rem values and container queries update.
            // Font loading alone doesn't tell us which scale is on screen.
            await page.waitForFunction((factor) => {
              const root = getComputedStyle(document.documentElement);
              return root.fontSize === 16 * factor + "px" && document.fonts.status === "loaded" &&
                !document.getAnimations().some((a) => a instanceof CSSTransition && a.playState === "running");
            }, scale);
            const size = await page.evaluate(async (factor) => {
              await document.fonts.ready;
              const h1 = document.querySelector("main h1");
              const title = h1.getBoundingClientRect();
              // A word can end in a single orphan letter without overflowing
              // the page. Check actual line boxes, including headings with
              // empty inline markers between parts of a German compound.
              const brokenWords = [];
              const targets = [
                ".tabs button", ".customer-photo-filters button",
                ".gallery-crumbs a", ".gallery-crumbs [aria-current]",
              ];
              if (factor === 1) targets.push("main h1", ".prow__d", ".prow__act a");
              for (const el of document.querySelectorAll(targets.join(","))) {
                const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
                const nodes = [];
                while (walker.nextNode()) nodes.push(walker.currentNode);
                // At 200% a German compound can wrap at an explicit soft
                // hyphen. Each individual part still has to fit on its line.
                const segments = factor > 1 ? nodes.map((node) => [node]) : [nodes];
                for (const segment of segments) {
                  const points = [];
                  for (const node of segment) {
                    for (let i = 0; i < node.length; i++) points.push([node, i]);
                  }
                  const text = segment.map((node) => node.data).join("");
                  for (const match of text.matchAll(/\p{L}{4,}[.?]?/gu)) {
                    const word = document.createRange();
                    word.setStart(...points[match.index]);
                    const [last, offset] = points[match.index + match[0].length - 1];
                    word.setEnd(last, offset + 1);
                    const boxes = [...word.getClientRects()].filter((r) => r.width > .5);
                    if (boxes.length && Math.abs(boxes[0].top - boxes.at(-1).top) > 3)
                      brokenWords.push(match[0]);
                  }
                }
              }
              return {
                title: title.toJSON(), brokenWords, root: getComputedStyle(document.documentElement).fontSize,
                font: getComputedStyle(h1).fontSize,
                sectionFonts: [...document.querySelectorAll(
                  ".sh-end__title, .pricing-section-title, .sb-sec__h > h2, .sp-end__title",
                )].map((heading) => getComputedStyle(heading).fontSize),
                packageActions: innerWidth === 1440 && factor === 1
                  ? [...document.querySelectorAll(".sh-pkg .prow__act .btn")]
                    .map((button) => button.getBoundingClientRect().top)
                  : [],
                overflow: document.documentElement.scrollWidth - innerWidth,
                clippedPackages: [...document.querySelectorAll(".prow__act .btn")].filter(
                  (button) => button.scrollWidth > button.clientWidth + 1 || button.scrollHeight > button.clientHeight + 1,
                ).map((button) => button.textContent.trim()),
              };
            }, scale);
            const reference = { path, width, scale, ...size };
            const dimensions = width + "-" + scale;
            // Vorlage Lars (31.12.2026): Am PC steht der Startseitentitel in der schmalen Spalte neben den Autos und ist
            // deshalb kleiner. Alle anderen Seiten bleiben untereinander gleich, am Handy auch mit der Startseite.
            const filmTitle = path === "/" && width === 1440;
            if (!filmTitle && !referenceSizes.has(dimensions)) referenceSizes.set(dimensions, size.font);
            if (path === "/") {
              sectionReferenceSizes.set(dimensions, size.sectionFonts[0]);
            }
            if (size.root !== 16 * scale + "px" || (!filmTitle && size.font !== referenceSizes.get(dimensions)) || size.brokenWords.length)
              failures.push("Heading scale or split word: " + JSON.stringify(reference));
            const sectionSize = sectionReferenceSizes.get(dimensions);
            if (!sectionSize || size.sectionFonts.some((font) => font !== sectionSize))
              failures.push("Inconsistent section heading size: " + JSON.stringify(reference));
            if (size.packageActions.length &&
                Math.max(...size.packageActions) - Math.min(...size.packageActions) > 1)
              failures.push("Package actions must line up on desktop: " + JSON.stringify(reference));
            results.push(reference);
            await page.screenshot({ path: `.qa-output/reference-${path.slice(1) || "home"}-${width}-${scale}x.jpg` });
            if (size.title.width < 1 || size.title.left < -2 || size.title.right > width + 2 || size.overflow > 2 || size.clippedPackages.length)
              failures.push("Reference page reflow: " + JSON.stringify(reference));
          }
        }
      }
    } finally {
      await context.close();
    }
  }
  const noJavaScriptContext = await browser.newContext({
    javaScriptEnabled: false,
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  try {
    await noJavaScriptContext.route("**/*", async (route) => {
      const request = route.request();
      if (new URL(request.url()).origin !== qaBase || !["GET", "HEAD"].includes(request.method()))
        return route.abort();
      return route.continue();
    });
    const noJavaScriptPage = await noJavaScriptContext.newPage();
    await noJavaScriptPage.goto(qaBase + "/", { waitUntil: "networkidle" });
    const staticNav = noJavaScriptPage.getByRole("navigation", { name: "Schnellnavigation" });
    assert.deepEqual(await staticNav.getByRole("link").allTextContents(), ["Menü", "Preis berechnen", "Kontakt"]);
    assert.equal(await noJavaScriptPage.locator(".consent-banner").isVisible(), false);
    await staticNav.getByText("Menü", { exact: true }).click();
    await noJavaScriptPage.locator("#seitenmenue").waitFor();
    assert.equal(new URL(noJavaScriptPage.url()).hash, "#seitenmenue");
    assert.equal(await staticNav.getByText("Kontakt", { exact: true }).getAttribute("href"), "/kontakt");
    await staticNav.getByText("Preis berechnen", { exact: true }).click();
    await noJavaScriptPage.waitForURL((url) => url.pathname === "/konfigurator");
    assert.equal(await noJavaScriptPage.locator("main h1").isVisible(), true);
    await noJavaScriptPage.goto(qaBase + "/", { waitUntil: "networkidle" });
    const booking = noJavaScriptPage.locator("#buchung");
    await booking.scrollIntoViewIfNeeded();
    const phoneFallback = booking.locator('.sh-weg__direkt a[href="tel:+4915233540284"]');
    assert.equal(await phoneFallback.isVisible(), true, "Show the telephone request fallback without JavaScript.");
    await booking.screenshot({ path: ".qa-output/review-request-no-javascript.png" });
    // Test a wide viewport without Reduced Motion as well: neither mobile CSS
    // nor accessibility overrides should be necessary to read server HTML.
    await noJavaScriptPage.emulateMedia({ reducedMotion: "no-preference" });
    await noJavaScriptPage.setViewportSize({ width: 1440, height: 900 });
    for (const selector of ["#preise-h", "#ablauf-h", "#ablauf-h + p", "#leistungen-h"]) {
      const block = noJavaScriptPage.locator(selector);
      await block.scrollIntoViewIfNeeded();
      assert.equal(await block.isVisible(), true);
      assert.equal(await block.evaluate((el) => {
        for (let node = el; node; node = node.parentElement) {
          const style = getComputedStyle(node);
          if (Number(style.opacity) === 0 || style.clipPath !== "none") return false;
        }
        return Boolean(el.textContent.trim());
      }), true, `${selector}: a missing script cannot mask text or its parent`);
    }
    results.push({
      path: "/",
      width: 390,
      javaScriptEnabled: false,
      phoneFallbackVisible: true,
    });
  } finally {
    await noJavaScriptContext.close();
  }
} catch (error) {
  failures.push(error.message);
  throw error;
} finally {
  await writeFile(".qa-output/responsive-progress.json", JSON.stringify(progress, null, 2));
  await writeFile(".qa-output/responsive-results.json", JSON.stringify(results, null, 2));
  await writeFile(".qa-output/responsive-failures.json", JSON.stringify(failures, null, 2));
  await browser.close();
}
assert.equal(failures.length, 0, failures.join("\n"));
console.log(`${results.length} responsive checks passed; no form or upload submitted.`);
