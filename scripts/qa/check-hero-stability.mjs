// Runs only against the owned synthetic server in the existing Linux CI job.
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
assertIsolatedGithubCi();
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { qaBase, controlBase } from "./ports.mjs";
import { qaClientHeaders } from "./client-identity.mjs";
import { createBrowserDiagnostics } from "../browser-diagnostics.mjs";
import { createHeroPhaseTracker, heroEvidenceUrl, redactHeroEvidence } from "./hero-diagnostics.mjs";

const runId = process.env.QA_RUN_ID;
assert.ok(runId, "The parent QA runner must supply its run identity.");
const identityResponse = await fetch(`${controlBase}/identity`, {
  redirect: "error",
  signal: AbortSignal.timeout(5000),
});
assert.equal(identityResponse.status, 200);
assert.equal(identityResponse.headers.get("x-qa-run-id"), runId, "Refuse another QA server.");
assert.deepEqual(await identityResponse.json(), {
  isolated: true,
  database: "in-memory-pglite",
  externalFetch: "blocked",
});

const { chromium } = await import("playwright");
const output = ".qa-output/hero-stability";
await mkdir(output, { recursive: true });
const report = { runId, base: qaBase, results: [], failures: [], blockedRequests: [], pageErrors: [] };
const browser = await chromium.launch({ headless: true });
const viewports = [
  { name: "mobile", width: 390, height: 844 },
  { name: "narrow-mobile", width: 320, height: 740 },
  { name: "landscape", width: 844, height: 390 },
  { name: "desktop", width: 1440, height: 900 },
  { name: "compact-desktop", width: 1280, height: 720 },
];

function cls(shifts) {
  let maximum = 0;
  let sum = 0;
  let first = 0;
  let previous = 0;
  for (const shift of shifts.filter((entry) => !entry.hadRecentInput)) {
    if (!sum || shift.startTime - previous > 1000 || shift.startTime - first > 5000) {
      sum = 0;
      first = shift.startTime;
    }
    sum += shift.value;
    previous = shift.startTime;
    maximum = Math.max(maximum, sum);
  }
  return maximum;
}

// eslint-disable-next-line no-unused-vars
function overlap(a, b) {
  if (!a || !b) return null;
  const width = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const height = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  return { width, height, area: width * height };
}

// The homepage introduction follows the document on the first scroll.
// First film frames: a little past the point where the still hero hands over to the drive.
function filmStart() {
  const reel = document.querySelector(".reel");
  const hero = reel.querySelector(".reel__ch--0");
  window.scrollTo({ top: reel.offsetTop + hero.offsetHeight * 0.5 + 160, behavior: "instant" });
}

// Check the poster, heading, both actions and native menu lock on each viewport.
async function geometry(page) {
  return page.evaluate(() => {
    const rect = (element) => element?.getBoundingClientRect().toJSON() ?? null;
    const header = document.querySelector("[data-site-header]");
    const banner = document.querySelector(".consent-banner");
    const bannerVisible = banner && getComputedStyle(banner).display !== "none" && banner.getBoundingClientRect().height > 0;
    const reel = document.querySelector(".reel");
    const media = document.querySelector(".reel__media");
    const poster = document.querySelector(".reel__poster");
    const heroFrame = document.querySelector(".reel .sh-hero__media img") || document.querySelector(".reel__poster");
    const actions = [...document.querySelectorAll("[data-hero-actions] a[href]")];
    const mobileBooking = document.querySelector('.mobile-contact a[data-mobile-cta="booking"]');
    const mobileBarVisible = mobileBooking && getComputedStyle(mobileBooking.closest(".mobile-contact")).display !== "none" && mobileBooking.getBoundingClientRect().height > 0;
    const mobileBookingRect = mobileBarVisible ? rect(mobileBooking) : null;
    let storedConsent = null;
    try { storedConsent = localStorage.getItem("wg-consent"); } catch { storedConsent = "unavailable"; }
    return {
      scrollY, viewport: { width: innerWidth, height: innerHeight },
      mobileBottomBar: innerWidth <= 639,
      storedConsent,
      header: rect(header),
      banner: bannerVisible ? rect(banner) : null,
      headingText: document.querySelector(".reel h1")?.textContent?.replace(/\s+/g, " ").trim() ?? "",
      headingRect: rect(document.querySelector(".reel h1")),
      rating: rect(document.querySelector(".hero__rating")),
      headingCount: document.querySelectorAll("h1").length,
      actionCount: actions.length,
      actionTargets: actions.map((link) => new URL(link.href).pathname + new URL(link.href).hash).sort(),
      actions: actions.map((link) => ({ ...rect(link), inert: Boolean(link.closest("[inert]")) || link.inert,
        visible: getComputedStyle(link.closest("[data-hero-actions]")).display !== "none" && rect(link).height > 0,
        unobscured: link.contains(document.elementFromPoint(rect(link).left + rect(link).width / 2, rect(link).top + rect(link).height / 2)) })),
      mobileBooking: mobileBookingRect ? {
        ...mobileBookingRect,
        unobscured: mobileBooking.contains(document.elementFromPoint(mobileBookingRect.left + mobileBookingRect.width / 2, mobileBookingRect.top + mobileBookingRect.height / 2)),
      } : null,
      poster: poster ? {
        complete: poster.complete, width: poster.naturalWidth,
        depth: new DOMMatrixReadOnly(getComputedStyle(poster).transform === "none"
          ? undefined : getComputedStyle(poster).transform).m42,
        coversReel: (() => {
          const stage = document.querySelector(".reel__stage") || media;
          return rect(poster).top <= rect(stage).top + 1 && rect(poster).bottom >= rect(stage).bottom - 1;
        })(),
        mediaTop: rect(media).top,
        preloaded: [...document.querySelectorAll('link[rel="preload"][as="image"]')].some(
          (link) => (!link.media || matchMedia(link.media).matches) && link.href === poster.currentSrc,
        ),
      } : null,
      // Sandbox hero (owner request 15.12.2026): a still image covers the film poster
      // at the top. That still is the displayed first frame and must be preloaded.
      heroFrame: heroFrame ? {
        complete: heroFrame.complete, width: heroFrame.naturalWidth,
        preloaded: [...document.querySelectorAll('link[rel="preload"][as="image"]')].some(
          (link) => (!link.media || matchMedia(link.media).matches) && link.href === heroFrame.currentSrc,
        ),
      } : null,
      reelTop: reel?.getBoundingClientRect().top ?? 0,
      reelHeight: reel?.getBoundingClientRect().height ?? 0,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
}

function actionsReachable(snapshot, label) {
  const headerBottom = Math.max(0, snapshot.header?.bottom ?? 0);
  const limit = snapshot.banner ? snapshot.banner.top : snapshot.viewport.height;
  if (snapshot.scrollY <= 1) {
    const r = snapshot.rating;
    assert.ok(r && r.top >= headerBottom - 1 && r.bottom <= limit + 1 && r.height >= 44 - 0.01 &&
      r.left >= 0 && r.right <= snapshot.viewport.width + 1,
    `${label}: rating visible between header and consent: ${JSON.stringify({ r, headerBottom, limit })}`);
  }
  if (snapshot.mobileBottomBar) {
    assert.ok(snapshot.actions.every((action) => !action.visible),
      `${label}: mobile hero hides duplicate pill buttons in favor of the bottom bar`);
    const m = snapshot.mobileBooking;
    assert.ok(m && m.top >= Math.max(headerBottom, snapshot.banner?.bottom ?? 0) - 1
      && m.bottom <= snapshot.viewport.height + 1 && m.left >= 0 && m.right <= snapshot.viewport.width + 1
      && m.height >= 44 - 0.01 && m.width >= 44 - 0.01 && m.unobscured,
    `${label}: mobile booking action stays available below consent: ${JSON.stringify(m)}`);
    return;
  }
  for (const action of snapshot.actions) {
    assert.ok(action.top >= headerBottom - 1 && action.bottom <= limit + 1 && action.left >= 0
      && action.right <= snapshot.viewport.width + 1 && action.height >= 44 - 0.01 && !action.inert && action.unobscured,
    `${label}: hero action must be visible below the header and above the consent dialog: ${JSON.stringify({ action, headerBottom, limit })}`);
  }
}

// Exercise the real observer, including a return trip to the same heading.
// Observe native Web Animations without replacing the browser's implementation.
async function verifyUnfold(page, reduced) {
  const result = await page.evaluate(async () => {
    const title = document.querySelector("#preise-h");
    const states = () => [...document.querySelectorAll("main details")].map((el) => el.open);
    const initial = states();
    // Der Titel hat eigene Zeilenumbrüche im Markup. Nach dem Auftritt steht genau dieses Markup wieder da.
    const markup = title.innerHTML;
    const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const starts = new Set();
    const sample = async (count) => {
      for (let i = 0; i < count; i++) {
        await nextFrame();
        // Der Titel fährt Wort für Wort hoch, die Animationen liegen auf den Wörtern.
        for (const animation of title.getAnimations({ subtree: true })) {
          if (animation.id === "wg-unfold") starts.add(animation);
        }
      }
    };
    const position = title.getBoundingClientRect().top + scrollY - innerHeight * 0.78;
    window.scrollTo({ top: position, behavior: "instant" });
    await sample(8);
    await Promise.all([...starts].map((animation) => animation.finished));
    const first = starts.size;
    window.scrollTo({ top: 0, behavior: "instant" });
    await sample(4);
    window.scrollTo({ top: position, behavior: "instant" });
    await sample(8);
    const style = getComputedStyle(title);
    const stable = title.innerHTML === markup && style.clipPath === "none" && style.opacity === "1" && style.transform === "none";
    const depth = getComputedStyle(document.querySelector(".reel__poster")).transform;
    window.scrollTo({ top: 0, behavior: "instant" });
    return { first, count: starts.size, stable, initial, final: states(), depth };
  });
  assert.ok(reduced ? result.first === 0 : result.first > 0, "First viewport entry respects motion preferences");
  assert.equal(result.count, result.first, "Re-entering the viewport never replays text motion");
  assert.ok(result.stable, "The returned heading stays completely visible without a mask");
  assert.deepEqual(result.final, result.initial, "Scroll never opens or closes disclosure panels");
  if (reduced) assert.equal(result.depth, "none");
  return result;
}

// Model a cached HTML document whose external route CSS is no longer available.
// Keep this separate from the normal checks so they still reject every failed request.
async function checkMissingStylesheet(path, name) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    serviceWorkers: "block",
    extraHTTPHeaders: qaClientHeaders("hero-stability", name),
  });
  const errors = [];
  let documents = 0;
  let blocked = 0;
  try {
    page.on("pageerror", (error) => errors.push(redactHeroEvidence(error.message)));
    await page.route("**/*", (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== qaBase || !["GET", "HEAD"].includes(request.method())) return route.abort();
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documents += 1;
      if (/^\/assets\/home-page-[\w-]+\.css$/.test(url.pathname)) {
        blocked += 1;
        return route.abort("failed");
      }
      return route.continue();
    });
    await page.addInitScript(() => {
      window.addEventListener("vite:preloadError", (event) => {
        queueMicrotask(() => {
          if (event.defaultPrevented && event.payload?.message.startsWith("Unable to preload CSS for ")) {
            window.recoveredStylesheet = true;
          }
        });
      });
    });
    const response = await page.goto(qaBase + path, { waitUntil: "domcontentloaded" });
    assert.equal(response.status(), 200);
    await page.waitForFunction(() => window.recoveredStylesheet && document.querySelector(".wgt-root.is-ready"), null, { timeout: 15000 });
    assert.ok(blocked > 0 && blocked <= 3);
    assert.equal(documents, 1, "CSS failures must not reload the document");
    assert.deepEqual(errors, []);
    assert.equal(await page.locator("main h1").count(), 1);
    assert.equal(await page.locator("main #buchung").count(), 1);
    assert.equal(await page.locator('meta[name=robots][content*="noindex"]').count(), 0);
    assert.ok(await page.locator("style[data-tsr-inline-css]").evaluateAll((styles) =>
      styles.some((style) => style.textContent.includes(".wgt .reel{"))));
    assert.doesNotMatch(await page.locator("body").innerText(), /Unable to preload|Etwas ist schiefgelaufen|Seite vorübergehend nicht verfügbar/);
    await page.screenshot({ path: `${output}/${name}.png` });
  } finally {
    await page.close();
  }
}

try {
  await checkMissingStylesheet("/", "css-failure-horb");
  await checkMissingStylesheet("/freudenstadt-lossburg", "css-failure-lossburg");
  for (const viewport of viewports) {
    const result = { viewport, blockedRequests: [], pageErrors: [] };
    const phase = createHeroPhaseTracker(result);
    const browserDiagnostics = createBrowserDiagnostics({ origin: qaBase, label: `hero-${viewport.name}` });
    report.results.push(result);
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      reducedMotion: "no-preference",
      locale: "de-DE",
      ...(["mobile", "desktop"].includes(viewport.name) ? {
        recordVideo: { dir: output + "/motion-" + viewport.name, size: { width: viewport.width, height: viewport.height } },
      } : {}),
      extraHTTPHeaders: { "x-forwarded-host": "white-gloss.de", ...qaClientHeaders("hero-stability", viewport.name) },
    });
    try {
      await context.route("**/*", (route) => {
        const request = route.request();
        browserDiagnostics.allowRequest(request);
        if (new URL(request.url()).origin !== qaBase || !["GET", "HEAD"].includes(request.method())) {
          result.blockedRequests.push(`${request.method()} ${heroEvidenceUrl(request.url())}`);
          return route.abort();
        }
        return route.continue();
      });
      await context.addInitScript(() => {
        const shifts = [];
        const supported = PerformanceObserver.supportedEntryTypes.includes("layout-shift");
        const record = (entries) => {
          for (const entry of entries) shifts.push({ startTime: entry.startTime, value: entry.value, hadRecentInput: entry.hadRecentInput,
            sources: (entry.sources || []).map((source) => ({ node: source.node?.nodeName ?? null,
              className: typeof source.node?.className === "string" ? source.node.className.slice(0, 80) : null,
              previousRect: source.previousRect.toJSON(), currentRect: source.currentRect.toJSON() })) });
        };
        const observer = supported ? new PerformanceObserver((list) => record(list.getEntries())) : null;
        observer?.observe({ type: "layout-shift", buffered: true });
        window.__heroStability = { supported, finish() { if (observer) { record(observer.takeRecords()); observer.disconnect(); } return shifts; } };
      });
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      browserDiagnostics.attach(page);
      await browserDiagnostics.observeShowcaseMetadata(page);
      page.on("pageerror", (error) => result.pageErrors.push(redactHeroEvidence(error.message)));
      await phase.run("navigation", () => page.goto(`${qaBase}/`, { waitUntil: "networkidle", timeout: 30000 }));
      const consent = page.getByRole("dialog", { name: "Cookie-Einstellungen", exact: true });
      await phase.run("consent-visible", () => consent.waitFor({ state: "visible" }));
      await page.waitForTimeout(1200);
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      result.initial = await phase.run("first-visit-geometry", () => geometry(page));
      result.observerSupported = await page.evaluate(() => window.__heroStability.supported);
      result.layoutShifts = await page.evaluate(() => window.__heroStability.finish());
      result.cls = cls(result.layoutShifts);
      await page.screenshot({ path: `${output}/${viewport.name}-first-visit.png` });

      assert.equal(result.initial.storedConsent, null, "First-visit measurement must have no saved decision.");
      assert.equal(result.observerSupported, true, "Layout-shift observation must be supported.");
      assert.ok(result.initial.banner && result.initial.banner.height > 0, "The consent dialog must be visible on the first visit.");
      assert.ok(result.cls <= 0.1, `${viewport.name}: hero CLS ${result.cls} must stay within 0.1: ${JSON.stringify(
        [...result.layoutShifts].sort((a, b) => b.value - a.value).slice(0, 3))}`);
      assert.equal(result.initial.headingCount, 1, "The homepage has exactly one H1.");
      assert.ok(result.initial.headingText.length > 10, "The hero H1 carries the homepage title.");
      if (viewport.width <= 767 && viewport.height > 560) {
        const { headingRect, header, banner } = result.initial;
        assert.ok(headingRect.top >= header.bottom - 1 && headingRect.bottom <= banner.top,
          `${viewport.name}: first-visit heading must fit between the header and consent notice`);
        // Sandbox hero (owner request 15.12.2026): the location choice moved to #standorte.
        assert.equal(await page.locator(".reel .hero__loc").count(), 0, "The hero carries no second location menu");
      }
      assert.equal(result.initial.actionCount, 2, "The hero has exactly two primary actions.");
      assert.deepEqual(result.initial.actionTargets, ["/#ablauf", "/konfigurator"], "Hero actions lead to pickup process and configurator.");
      assert.ok(result.initial.poster?.complete && result.initial.poster.width > 0, "The first hero frame is decoded.");
      assert.ok(result.initial.heroFrame?.complete && result.initial.heroFrame.width > 0, "The hero still is decoded.");
      assert.ok(result.initial.heroFrame.preloaded, "Preload the displayed hero frame rather than an unused poster.");
      assert.ok(result.initial.overflow <= 0, "The hero must not introduce horizontal overflow.");
      actionsReachable(result.initial, `${viewport.name} first visit`);

      await phase.run("reject-consent", async () => {
        await consent.getByRole("button", { name: "Ablehnen", exact: true }).click();
        await consent.waitFor({ state: "hidden" });
      });
      result.afterRejection = await geometry(page);
      assert.equal(result.afterRejection.storedConsent, "rejected", "Rejecting must preserve the real consent decision.");
      actionsReachable(result.afterRejection, `${viewport.name} after rejection`);

      await phase.run("native-scroll", async () => {
        const open = page.getByRole("button", { name: "Menü öffnen", exact: true });
        const menu = page.locator("#wgt-menu");
        for (const nativeClose of [false, true]) {
          await open.click();
          await menu.waitFor({ state: "visible" });
          if (nativeClose) await menu.evaluate((dialog) => dialog.close());
          else await page.keyboard.press("Escape");
          await menu.waitFor({ state: "hidden" });
          await page.waitForFunction(() =>
            document.querySelector("[data-menu-toggle]")?.ariaExpanded === "false" &&
            document.querySelector("[data-mobile-menu-toggle]")?.ariaExpanded === "false" &&
            getComputedStyle(document.documentElement).overflowY === "auto" &&
            getComputedStyle(document.body).overflowY === "visible" &&
            document.scrollingElement === document.documentElement);
        }
        const film = page.locator(".reel video.reel__video");
        assert.equal(await film.count(), 0, "Only the poster loads before scrolling");
        await page.mouse.move(viewport.width / 2, viewport.height / 2);
        await page.mouse.wheel(0, 260);
        await page.waitForFunction(() => scrollY > 50);
        result.midway = await geometry(page);
        assert.ok(Math.abs(result.midway.headingRect.y - result.afterRejection.headingRect.y + result.midway.scrollY) <= 2,
          "The introduction must move with the very first wheel gesture");
        assert.equal(result.midway.reelHeight, result.afterRejection.reelHeight, "No extra scroll distance");
        await page.waitForFunction(() => {
          // Ruby stage (30.12.2026): the first wheel gesture moves the film frame, not the poster bitmap.
          const transform = getComputedStyle(document.querySelector(".reel__stage")).transform;
          if (transform === "none") return false;
          const matrix = new DOMMatrixReadOnly(transform);
          return Math.abs(matrix.m41) + Math.abs(matrix.m42) + Math.abs(matrix.a - 1) > 0.01;
        });
        result.midway = await geometry(page);
        const limit = viewport.width <= 820 || viewport.height <= 560 ? 20 : 36;
        assert.ok(result.midway.poster.coversReel && result.afterRejection.poster.coversReel);
        assert.ok(Math.abs(result.midway.poster.depth - result.afterRejection.poster.depth) <= limit);
        assert.equal(await page.locator(".reel__chapter h2").count(), 2);
        if (viewport.height <= 560) {
          assert.equal(await film.count(), 0, "Short landscape windows keep the poster");
        } else {
          assert.ok(Math.abs(result.midway.poster.mediaTop) <= 1, "Only the background stays in view");
          // Sandbox hero (owner request 15.12.2026): the still hero covers the film; the drive
          // starts once half of the hero has left the screen. Scroll just past that point.
          await page.evaluate(filmStart);
          await page.waitForFunction(() => {
            const v = document.querySelector(".reel video.reel__video.is-live");
            return v?.readyState >= 2 && v.currentTime > 0;
          });
          result.exterior = await film.evaluate((v) => ({
            frames: Math.round(v.duration * 24), width: v.videoWidth, paused: v.paused, muted: v.muted, inline: v.playsInline,
          }));
          // Ruby-Fahrt (30.12.2026): 145 Bilder bei 24 Bildern/s.
          assert.deepEqual(result.exterior, {
            frames: 145, width: viewport.width < 768 ? 720 : 1600, paused: true, muted: true, inline: true,
          });
          await page.locator(".reel__chapter--inside").evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
          await page.waitForFunction(() => {
            const v = document.querySelector(".reel video.reel__video.is-live");
            return v?.paused && v.currentTime > v.duration * 0.75 && !v.seeking;
          });
          await page.screenshot({ path: `${output}/${viewport.name}-cockpit.png` });
          // Beim Zurückscrollen bleibt das erreichte Bild stehen (Lars, 23.12.2026).
          const reached = await film.evaluate((v) => v.currentTime);
          await page.evaluate(filmStart);
          await page.waitForTimeout(600);
          const back = await film.evaluate((v) => ({ time: v.currentTime, live: v.classList.contains("is-live"), paused: v.paused }));
          assert.ok(back.live && back.paused && back.time >= reached, `The film must not run backwards: ${reached} -> ${back.time}`);
          await page.evaluate(() => window.scrollTo({ top: 260, behavior: "instant" }));
        }
        await page.screenshot({ path: `${output}/${viewport.name}-depth.png` });
        await page.mouse.wheel(0, -600);
        await page.waitForFunction(() => scrollY === 0);
        await page.waitForFunction(() => !document.querySelector(".reel video.reel__video.is-live"));
        result.restored = await geometry(page);
        actionsReachable(result.restored, `${viewport.name} restored`);
      });
      if (viewport.name === "desktop" || viewport.name === "mobile") {
        result.unfold = await phase.run("unfold", () => verifyUnfold(page, false));
      }
      await phase.run("reduced-motion", async () => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.locator(".reel video.reel__video").waitFor({ state: "detached" });
        // Separately verify a reduced-motion landing in the same consent state.
        // A reload is not a landing: Chromium can restore the preceding scroll.
        const landing = await context.newPage();
        browserDiagnostics.attach(landing);
        await browserDiagnostics.observeShowcaseMetadata(landing);
        landing.on("pageerror", (error) => result.pageErrors.push(redactHeroEvidence(error.message)));
        await landing.emulateMedia({ reducedMotion: "reduce" });
        await landing.goto(`${qaBase}/`, { waitUntil: "networkidle" });
        await landing.evaluate(() => document.fonts.ready.then(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))));
        result.reduced = await geometry(landing);
        assert.equal(result.reduced.scrollY, 0, "A fresh reduced-motion landing starts at the top.");
        assert.equal(result.reduced.storedConsent, "rejected");
        actionsReachable(result.reduced, `${viewport.name} reduced motion`);
        assert.equal(await landing.locator('video:not(.sh-hero__film[aria-hidden="true"])').count(), 1, "Only the inline film remains on the page.");
        await landing.screenshot({ path: `${output}/${viewport.name}-reduced.png` });
        assert.equal(result.reduced.poster.depth, 0);
        if (viewport.name === "desktop" || viewport.name === "mobile") {
          result.reducedUnfold = await verifyUnfold(landing, true);
        }
      });
      if (result.pageErrors.length) report.failures.push(`${viewport.name}: ${result.pageErrors.join("; ")}`);
    } catch (error) {
      result.error = redactHeroEvidence(error.message);
      result.errorDetails = redactHeroEvidence({ name: error.name, message: error.message, stack: error.stack });
      report.failures.push(`${viewport.name} [${result.phase ?? "setup"}]: ${result.error}`);
      const page = context.pages().at(-1);
      if (page) {
        result.failureGeometry = await geometry(page).catch((snapshotError) => ({ error: redactHeroEvidence(snapshotError.message) }));
        await page.screenshot({ path: `${output}/${viewport.name}-failure.png` }).catch(() => {});
      }
      console.error("HERO_FAILURE:" + JSON.stringify(redactHeroEvidence({ viewport, phase: result.phase, error: result.errorDetails, phases: result.phases, geometry: result.failureGeometry, browser: browserDiagnostics.snapshot() })));
    } finally {
      result.browserDiagnostics = redactHeroEvidence(browserDiagnostics.snapshot());
      report.blockedRequests.push(...result.blockedRequests);
      report.pageErrors.push(...result.pageErrors);
      await context.close();
    }
  }
} finally {
  await writeFile(`${output}/results.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
assert.equal(report.failures.length, 0, report.failures.join("\n"));
console.log(`${viewports.length} hero checks passed: layout stability, reachable actions with and without consent dialog, native menu unlock and scroll, reduced motion and short screens; nothing submitted.`);
