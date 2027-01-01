// Read-only browser check of the published site (GitHub runner only).
// Starts no server. Only same-origin GET/HEAD requests are allowed, the consent
// banner is declined, and no form, upload or message is ever submitted.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { bedienung } from "./qa/konfigurator-ablauf.mjs";
import { verifyMobileContact, verifyQuickContacts } from "./qa/rundum-ui.mjs";
import { assertBrowserDiagnostics, createBrowserDiagnostics } from "./browser-diagnostics.mjs";

const base = "https://white-gloss.de";
const output = ".live-check";
await mkdir(output, { recursive: true });
const report = { base, checkedAt: new Date().toISOString(), status: "running", pages: [], booking: [], errors: [] };
const diagnostics = [];

let browser;

async function openContext(viewport, mobile = false) {
  const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, serviceWorkers: "block" });
  const diagnostic = createBrowserDiagnostics({ origin: base, label: `${viewport.width}x${viewport.height}` });
  diagnostics.push(diagnostic);
  const assets = [];
  await context.route("**/*", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (!diagnostic.allowRequest(request)) return route.abort();
    assets.push(url.pathname);
    return route.continue();
  });
  const page = await context.newPage();
  diagnostic.attach(page);
  // Chromium bricht den Kundenfilm nach den Metadaten ab. Nur zulässig, wenn die Metadaten nachweislich ankamen.
  await diagnostic.observeShowcaseMetadata(page);
  return { context, page, assets };
}

async function visit(page, path) {
  const response = await page.goto(base + path, { waitUntil: "networkidle", timeout: 45_000 });
  const reject = page.getByRole("button", { name: "Ablehnen" });
  if (await reject.isVisible().catch(() => false)) await reject.click();
  return response;
}

try {
  browser = await chromium.launch({ headless: true });
  const viewports = [
    { name: "mobil-375", viewport: { width: 375, height: 812 }, mobile: true },
    { name: "mobil-390", viewport: { width: 390, height: 844 }, mobile: true },
    { name: "tablet-768", viewport: { width: 768, height: 1024 }, mobile: false },
    { name: "desktop-1280", viewport: { width: 1280, height: 900 }, mobile: false },
    { name: "desktop-1536", viewport: { width: 1536, height: 960 }, mobile: false },
  ];
  for (const { name, viewport, mobile } of viewports) {
    const { context, page } = await openContext(viewport, mobile);
    for (const path of [
      "/",
      "/galerie",
      "/leistungen",
      "/preise",
      "/impressum",
      "/folierung",
      "/lackierarbeiten",
      "/dellen-druecken",
      "/smart-repair",
      "/luxusfahrzeuge",
      "/abholservice/dornhan",
      "/ratgeber/autofolie-pflegen",
    ]) {
      const response = await visit(page, path);
      const state = await page.evaluate(() => ({
        h1: [...document.querySelectorAll("h1")].map((h) => h.textContent?.trim()),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }));
      report.pages.push({ viewport: name, path, status: response?.status(), ...state });
      assert.equal(response?.status(), 200, `${path} @${name}`);
      assert.equal(state.h1.length, 1, `${path} @${name}: one H1`);
      assert.ok(state.overflow <= 2, `${path} @${name}: horizontal overflow ${state.overflow}`);
      const slug = path === "/" ? "start" : path.slice(1).replaceAll("/", "-");
      await page.screenshot({ path: `${output}/${name}-${slug}.png` });
    }
    await visit(page, "/");
    for (const id of ["pakete", "ergebnisse", "bewertungen"]) {
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${output}/${name}-start-${id}.png` });
    }
    await context.close();
  }

  const imprint = await (await fetch(`${base}/impressum`)).text();
  assert.match(imprint, /DE465024196/, "VAT ID in the imprint");
  assert.doesNotMatch(imprint, /42161-24623/, "Private tax number stays removed");
  const home = await (await fetch(`${base}/`)).text();
  report.release = {
    stylesheets: [...home.matchAll(/href="(\/assets\/[^"]+\.css)"/g)].map((m) => m[1]),
    luxuryLayout: /home-directory/.test(home) && /atelier-packages/.test(home),
  };

  for (const { name, viewport, mobile } of [
    { name: "desktop-1280", viewport: { width: 1280, height: 900 }, mobile: false },
    { name: "mobil-390", viewport: { width: 390, height: 844 }, mobile: true },
  ]) {
    const { context, page, assets } = await openContext(viewport, mobile);
    await visit(page, "/#buchung");
    const contact = await verifyQuickContacts(page);
    if (mobile) {
      const bar = page.getByRole("navigation", { name: "Schnellnavigation", exact: true });
      assert.deepEqual(await bar.locator(":scope > *").allTextContents(), ["Menü", "Preis berechnen", "Kontakt"]);
      assert.equal(await bar.getByRole("link").getAttribute("href"), "/konfigurator");
      await verifyMobileContact(page, name, contact,
        (filename) => page.screenshot({ path: `${output}/${filename}` }));
      await bar.getByRole("button", { name: "Menü öffnen" }).click();
      const menu = page.getByRole("dialog", { name: "Hauptnavigation" });
      await menu.waitFor({ state: "visible" });
      assert.equal(await menu.locator(".mn__g a").first().getAttribute("href"), "/pakete/classic");
      await page.keyboard.press("Escape");
      await menu.waitFor({ state: "hidden" });
    }
    assert.equal(await page.locator("#buchung form, .booking-flow").count(), 0, "The homepage carries no booking form");
    const buchung = {};
    // Konfigurator bis zur Übersicht, ohne Kontaktdaten und ohne Versand. Der Tageszähler wird dabei blockiert.
    for (const [klasse, auto, erwartet] of [
      ["kompakt", { marke: "VW", modell: "Golf", baujahr: "2019" }, ["169 €", "379 €", "599 €", "1.199 €"]],
      ["suv", { marke: "BMW", modell: "X5", baujahr: "2021" }, ["209 €", "469 €", "749 €", "1.499 €"]],
      ["van", { marke: "VW", modell: "Touran", baujahr: "2020" }, ["249 €", "549 €", "869 €", "1.739 €"]],
    ]) {
      await visit(page, "/konfigurator?paket=signature");
      const { begutachten, weiter, kartenpreise, preis } = bedienung(page);
      await begutachten(auto);
      assert.deepEqual(await kartenpreise(), erwartet, `${klasse}: Preise auf den Karten`);
      assert.equal(await preis(), erwartet[1], `${klasse}: Preisbox`);
      if (klasse === "kompakt") await page.screenshot({ path: `${output}/${name}-konfigurator-pakete.png` });
      await weiter("uebersicht");
      assert.equal(await page.locator("[data-preis-gesamt]").getAttribute("data-preis-gesamt"), erwartet[1], `${klasse}: Übersicht`);
      assert.equal(await page.locator(".kf-step :is([data-paket-karte], [data-aufbau], select)").count(), 0, "Übersicht ohne erneute Paket- oder Klassenfrage");
      if (klasse === "kompakt") await page.screenshot({ path: `${output}/${name}-konfigurator-uebersicht.png`, fullPage: true });
      buchung[klasse] = erwartet[1];
    }
    report.booking.push({ viewport: name, ...buchung, gsapLoaded: assets.some((path) => /\/assets\/gsap-/.test(path)) });
    await context.close();
  }
  assertBrowserDiagnostics(diagnostics);
  report.status = "passed";
} catch (error) {
  report.status = "failed";
  report.failure = error.message;
  throw error;
} finally {
  const evidence = diagnostics.map((item) => item.snapshot());
  report.errors = evidence.flatMap((item) => item.errors);
  report.blocked = evidence.flatMap((item) => item.blocked);
  report.ignored = evidence.flatMap((item) => item.ignored);
  report.warnings = evidence.flatMap((item) => item.warnings);
  await writeFile(`${output}/report.json`, JSON.stringify(report, null, 2));
  await browser?.close();
}
console.log(
  JSON.stringify(
    { release: report.release, booking: report.booking, errors: report.errors },
    null,
    2,
  ),
);

