import assert from "node:assert/strict";
import { observePageReads } from "./read-completion.mjs";

export const iconPreloadObservations = [];
/** Der eine Hauptweg der Webseite (Lars, 25.12.2026): überall gleicher Name, überall in den Konfigurator. */
export const CTA_NAME = "Preis & Termin anfragen";

export function verifyOriginalIconHead(documentHtml, label) {
  assert.equal(typeof documentHtml, "string", `${label}: the original navigation response is required`);
  const head = /<head(?:\s[^>]*)?>([\s\S]*?)<\/head>/i.exec(documentHtml);
  assert.ok(head, `${label}: original response contains an actual head`);
  // Ignore commented/script strings: hydration data containing a link is not a
  // parser-visible head hint. Preserve positions for the recorded evidence.
  const markup = head[1].replace(/<script\b[\s\S]*?<\/script\s*>|<!--[\s\S]*?-->/gi, (value) => " ".repeat(value.length));
  const hints = [...markup.matchAll(/<link\b[^>]*>/gi)].filter((match) => /\brel=["']preload["']/i.test(match[0])
    && /\bhref=["']\/favicon-192\.png["']/i.test(match[0]));
  assert.equal(hints.length, 1, `${label}: exactly one actual icon preload occurs in the original head`);
  for (const attribute of [/\bas=["']image["']/i, /\btype=["']image\/png["']/i, /\bfetchpriority=["']high["']/i])
    assert.match(hints[0][0], attribute, `${label}: original icon hint preserves type and the reviewed high priority`);
  const body = documentHtml.search(/<body(?:\s|>)/i), bootstrap = documentHtml.indexOf("(function(d,w,e,p)");
  const headEnd = head.index + head[0].length;
  assert.ok(body >= headEnd && bootstrap > body, `${label}: the actual head precedes the body and deferred module bootstrap`);
  return { iconHeadOffset: head.index + head[0].indexOf(head[1]) + hints[0].index, headEnd, bodyOffset: body, bootstrapOffset: bootstrap };
}

// Read-only controls and layout checks. The CI runner supplies the browser;
// these actions never submit a request, upload a file or open WhatsApp.
/** WhatsApp und Telefon sind Nebenwege: gleiche Nummer, gleicher Text im Knopf und im Kontakt-Menü. */
export async function verifyQuickContacts(page, { city } = {}) {
  const contact = new URL(await page.locator("[data-wa-float]").getAttribute("href"));
  assert.equal(contact.origin + contact.pathname, "https://api.whatsapp.com/send");
  assert.equal(contact.searchParams.get("phone"), "4915233540284");
  assert.equal(await page.locator('#mobile-contact-options a[target="_blank"]').getAttribute("href"), contact.href,
    "The contact menu and the floating button open the same chat.");
  if (city) assert.ok(contact.searchParams.get("text").includes(city), `WhatsApp names ${city}`);
  return contact.href;
}

export async function verifyMobileContact(page, label, expectedWhatsapp, screenshot) {
  const bar = page.getByRole("navigation", { name: "Schnellnavigation", exact: true });
  const button = bar.getByRole("button", { name: "Kontakt", exact: true });
  const contact = page.getByRole("dialog", { name: "White-Gloss Detailing", exact: true });
  const verifyReturnFocus = async () => {
    await button.evaluate(async (trigger) => {
      // The native close event and focus restoration run after the dialog disappears.
      for (let frame = 0; frame < 60 && document.activeElement !== trigger; frame++) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
      if (document.activeElement !== trigger) {
        const active = document.activeElement;
        throw new Error(`Kontakt: Fokus nach Schließen auf ${active?.tagName} #${active?.id} .${active?.className}`);
      }
    });
  };
  await button.press("Enter");
  await contact.waitFor({ state: "visible" });
  assert.ok(await contact.evaluate((element) => element.matches(":modal") && element.contains(document.activeElement)),
    `${label}: native contact dialog takes focus`);
  assert.equal(await contact.getByText("Lars Hägele", { exact: true }).isVisible(), true);
  assert.equal(await contact.getByText("0152 33540284", { exact: true }).isVisible(), true);
  const links = contact.getByRole("link");
  assert.equal(await links.count(), 2);
  assert.equal(await contact.getByRole("link", { name: /^Anrufen/ }).getAttribute("href"), "tel:+4915233540284");
  const whatsapp = contact.getByRole("link", { name: /^WhatsApp/ });
  assert.equal(await whatsapp.getAttribute("href"), expectedWhatsapp, `${label}: preserve the current WhatsApp message`);
  assert.equal(await whatsapp.getAttribute("target"), "_blank");
  const controls = await contact.locator("a, button").evaluateAll((buttons) => buttons.map((node) =>
    node.getBoundingClientRect().toJSON()));
  assert.ok(controls.every(({ width, height }) => width >= 44 && height >= 44), `${label}: contact touch targets`);
  if (screenshot) await screenshot(`contact-${label}.png`);
  await page.keyboard.press("Escape");
  await contact.waitFor({ state: "hidden" });
  await verifyReturnFocus();
  await button.click();
  await contact.getByRole("button", { name: "Kontakt schließen", exact: true }).click();
  await contact.waitFor({ state: "hidden" });
  await verifyReturnFocus();
}

export async function verifyInitialRundumHero(page, { label, screenshot, documentHtml }) {
  const mobileBottomBar = await page.evaluate(() => matchMedia("(max-width: 639px)").matches);
  const link = page.locator("[data-hero-cta=booking]");
  const secondary = page.locator("[data-hero-cta=pickup]");
  const mobileBooking = page.locator("[data-mobile-cta=booking]");
  assert.equal(await page.locator("[data-hero-actions] a").count(), 2, `${label}: the hero keeps its two DOM actions for desktop`);
  assert.equal(await page.locator(".scroll-film-rundum").count(), 0, `${label}: the hero keeps one primary and one secondary action`);
  if (!mobileBottomBar) await link.waitFor({ state: "visible" });
  else await page.locator(".reel h1").waitFor({ state: "visible" });
  await page.evaluate(() => document.fonts.ready);
  const originalHead = verifyOriginalIconHead(documentHtml, label);
  const icon = await page.evaluate(() => {
    const hint = document.querySelector('link[rel="preload"][href="/favicon-192.png"]');
    const resources = performance.getEntriesByType("resource");
    const entry = resources.find((item) => new URL(item.name).pathname === "/favicon-192.png" && item.initiatorType === "link");
    const main = resources.find((item) => /^\/assets\/index-[^/]+\.js$/.test(new URL(item.name).pathname));
    const navigation = performance.getEntriesByType("navigation")[0];
    return { hint: hint && { as: hint.getAttribute("as"), type: hint.getAttribute("type"), priority: hint.getAttribute("fetchpriority") },
      icon: entry && { path: new URL(entry.name).pathname, initiatorType: entry.initiatorType, start: entry.startTime, end: entry.responseEnd, encodedBytes: entry.encodedBodySize, transfer: entry.transferSize },
      main: main && { start: main.startTime, end: main.responseEnd },
      basis: main ? "main-module-response-end" : "original-ssr-head-before-body-bootstrap",
      ...(main ? { earlyDeadline: main.responseEnd } : {}),
      navigationDcl: navigation?.domContentLoadedEventStart };
  });
  assert.deepEqual(icon.hint, { as: "image", type: "image/png", priority: "high" }, `${label}: the existing icon is preloaded at the reviewed high priority`);
  assert.ok(icon.icon && icon.icon.encodedBytes === 12514, `${label}: actual link preload fetches the reviewed owner-logo icon size: ${JSON.stringify(icon)}`);
  if (page.context().browser().browserType().name() === "chromium")
    assert.ok(icon.main, `${label}: Chromium must expose its native main-module timing`);
  if (icon.main) assert.ok(Number.isFinite(icon.earlyDeadline) && icon.earlyDeadline > 0 && icon.icon.start <= icon.earlyDeadline,
    `${label}: actual icon preload starts before the native main-module response finishes: ${JSON.stringify(icon)}`);
  iconPreloadObservations.push({ label, ...icon, originalHead });
  assert.equal(await page.locator("#buchung form, .booking-flow, .quick-card").count(), 0,
    `${label}: the homepage carries no booking form of its own`);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  const target = new URL(await (mobileBottomBar ? mobileBooking : link).getAttribute("href"), page.url());
  assert.equal(target.pathname + target.search + target.hash, "/konfigurator");
  const serviceTarget = new URL(await secondary.getAttribute("href"), page.url());
  assert.equal(serviceTarget.pathname, "/");
  assert.equal(serviceTarget.hash, "#ablauf");
  assert.equal((await secondary.textContent()).trim(), "Hol- & Bringservice entdecken");
  // Sandbox hero (owner request 15.12.2026): the promise lives in the hero lead and the booking section.
  assert.equal(await page.locator("[data-hero-trust]").count(), 0, "The hero carries no extra trust strip");
  assert.match(await page.locator(".reel h1 ~ .hero__lead").first().textContent(), /Wir pflegen Lack, Leder und Innenraum/);
  const measure = (action) => action.evaluate((element) => {
    const rect = element.getBoundingClientRect(), header = document.querySelector("[data-site-header]")?.getBoundingClientRect(), consent = document.querySelector(".consent-banner")?.getBoundingClientRect();
    const atCenter = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, height: rect.height, layoutHeight: element.offsetHeight,
      headerBottom: Math.max(0, header?.bottom ?? 0), availableBottom: consent && consent.height > 0 ? consent.top : innerHeight,
      consentBottom: consent?.bottom ?? 0, width: innerWidth, heightOfViewport: innerHeight, unobscured: element.contains(atCenter), scrollY };
  });
  const verify = async (state) => {
    // Kopfzeile und Startbereich zeigen nie gleichzeitig denselben Knopf.
    assert.equal(await page.locator("[data-site-header] [data-header-cta]").isVisible(), false, `${label} ${state}: no duplicate header booking link`);
    if (mobileBottomBar) {
      assert.equal(await link.isVisible(), false, `${label} ${state}: mobile hero hides duplicate booking button`);
      await mobileBooking.waitFor({ state: "visible" });
      const geometry = await measure(mobileBooking);
      assert.ok(geometry.scrollY <= 1 && geometry.top >= Math.max(geometry.headerBottom, geometry.consentBottom) - 1
        && geometry.bottom <= geometry.heightOfViewport + 1 && geometry.left >= 0 && geometry.right <= geometry.width
        && geometry.layoutHeight >= 44 && geometry.height >= 44 - 0.01 && geometry.unobscured,
        `${label} ${state}: bottom booking link visible and clear of consent: ${JSON.stringify(geometry)}`);
      await screenshot(`${label}-rundum-initial-${state}.png`);
      return;
    }
    const geometry = await measure(link), secondaryGeometry = await measure(secondary);
    // WebKit can return 43.999969px for a transformed 44px target. Keep the
    // layout minimum exact and allow only this subpixel bounding-box rounding.
    assert.ok(geometry.scrollY <= 1 && geometry.top >= geometry.headerBottom && geometry.bottom <= geometry.availableBottom + 1
      && geometry.left >= 0 && geometry.right <= geometry.width && geometry.layoutHeight >= 44 && geometry.height >= 44 - 0.01 && geometry.unobscured,
      `${label} ${state}: initial Rundum CTA visible, usable and clear of header/consent: ${JSON.stringify(geometry)}`);
    assert.ok(secondaryGeometry.top >= secondaryGeometry.headerBottom && secondaryGeometry.bottom <= secondaryGeometry.availableBottom + 1
      && secondaryGeometry.left >= 0 && secondaryGeometry.right <= secondaryGeometry.width
      && secondaryGeometry.layoutHeight >= 44 && secondaryGeometry.unobscured,
      `${label} ${state}: secondary service CTA is equally reachable: ${JSON.stringify(secondaryGeometry)}`);
    assert.ok(Math.abs(geometry.layoutHeight - secondaryGeometry.layoutHeight) <= 1,
      `${label} ${state}: both hero actions have the same height`);
    await screenshot(`${label}-rundum-initial-${state}.png`);
  };
  await verify("first-visit");
  const reject = page.getByRole("button", { name: "Ablehnen", exact: true });
  if (await reject.isVisible().catch(() => false)) {
    await reject.click();
    await page.locator(".consent-banner").waitFor({ state: "hidden" });
  }
  await verify("consent-dismissed");
  if (mobileBottomBar) {
    await verifyMobileContact(page, label, await verifyQuickContacts(page), screenshot);
  }
  return `${label}: initial hero offers one primary booking action, clear of header and cookie bar`;
}

/**
 * Anfrageweg der Startseiten: der Hauptknopf öffnet den Konfigurator, „Zurück“ führt zurück, und alte Sprungziele
 * (#buchung, #rundum-anfrage) landen weiter im Abschluss-Abschnitt. Dort steht genau ein Hauptknopf, kein Formular.
 */
export async function verifyAnfrageweg(page, { label, screenshot, regional = false }) {
  const reads = observePageReads(page, page.url());
  const home = regional ? "/freudenstadt-lossburg" : "/";
  const ziel = regional ? "/konfigurator?standort=lossburg" : "/konfigurator";
  const section = page.locator("#buchung"), intro = section.locator("[data-booking-promise]"), weg = section.locator("[data-booking-form]");
  const mobileBottomBar = await page.evaluate(() => matchMedia("(max-width: 639px)").matches);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  const start = page.locator(mobileBottomBar ? "[data-mobile-cta=booking]" : "[data-hero-cta=booking]");
  await start.waitFor({ state: "visible" });
  await reads.quiet(`${label}: before opening the configurator`);
  await start.click();
  await page.waitForURL((url) => url.pathname + url.search === ziel);
  await page.locator('[data-frage="auto"]').waitFor({ state: "visible" });
  await page.waitForFunction(() => scrollY <= 2);
  assert.equal(await page.locator("h1").count(), 1);
  assert.equal(await page.locator("[data-site-header] [data-header-cta]").isVisible(), false, `${label}: no link to the open page itself`);
  await reads.quiet(`${label}: configurator open`);
  // Über das Logo zurück auf die Startseite, ohne Neuladen: Auch dann steht der Knopf nicht zusätzlich in der Kopfzeile (Lars, 25.12.2026).
  await page.locator("[data-site-header] .hdr__logo").click();
  await page.waitForURL((url) => url.pathname === "/");
  await start.waitFor({ state: "visible" });
  await reads.quiet(`${label}: start page opened by the logo`);
  assert.equal(await page.locator("[data-site-header] [data-header-cta]").isVisible(), false, `${label}: no duplicate header booking link after the logo`);
  await page.goBack({ waitUntil: "load" });
  await page.waitForURL((url) => url.pathname === "/konfigurator");
  await reads.quiet(`${label}: configurator open again`);
  await page.goBack({ waitUntil: "load" });
  await page.waitForURL((url) => url.pathname === home);
  for (const id of ["rundum-anfrage", "buchung"]) {
    await reads.quiet(`${label}: before the old link #${id}`);
    await page.goto(new URL(`${home}#${id}`, page.url()).href, { waitUntil: "load" });
    await reads.quiet(`${label}: old link #${id} open`);
    await page.waitForFunction(() => {
      const box = document.getElementById("buchung-heading")?.getBoundingClientRect();
      const header = document.querySelector("[data-site-header]")?.getBoundingClientRect();
      return box && header && box.top >= header.bottom - 1 && box.bottom <= innerHeight;
    }, undefined, { timeout: 5000 }).catch(async (error) => {
      const state = await page.evaluate(() => ({ scrollY, heading: document.getElementById("buchung-heading")?.getBoundingClientRect().toJSON(),
        header: document.querySelector("[data-site-header]")?.getBoundingClientRect().toJSON(), innerHeight }));
      throw new Error(`${label}: #${id} must show the closing section below the header: ${JSON.stringify(state)}`, { cause: error });
    });
  }
  assert.match(await intro.textContent(), /Pflege und Reparatur aus einer Hand/);
  assert.match(await intro.textContent(), /Du kennst Leistungen und Preis, bevor du zusagst\./);
  const position = await page.evaluate(() => {
    const section = document.querySelector("#buchung");
    const promise = section.querySelector("[data-booking-promise]").getBoundingClientRect(), form = section.querySelector("[data-booking-form]").getBoundingClientRect();
    return { afterPackages: !!(section.compareDocumentPosition(document.querySelector("#pakete")) & Node.DOCUMENT_POSITION_PRECEDING),
      afterProcess: !!(section.compareDocumentPosition(document.querySelector("#ablauf")) & Node.DOCUMENT_POSITION_PRECEDING),
      apart: promise.right <= form.left + 1 || promise.bottom <= form.top + 1 || form.bottom <= promise.top + 1,
      promise: promise.toJSON(), form: form.toJSON() };
  });
  assert.ok(position.afterPackages && position.afterProcess && position.apart,
    `${label}: the request section closes the page and its two parts never overlap: ${JSON.stringify(position)}`);
  assert.equal(await weg.locator("ol > li").count(), 3, `${label}: three steps explain the way to the price`);
  const cta = section.locator('a[href^="/konfigurator"]');
  assert.equal(await cta.count(), 1, `${label}: exactly one main action`);
  assert.equal(await cta.getAttribute("href"), ziel);
  assert.equal(await section.locator("form, input, select, textarea").count(), 0, `${label}: no second booking form`);
  const direct = weg.locator(".sh-weg__direkt a");
  assert.deepEqual(await direct.evaluateAll((links) => links.map((link) => link.protocol)), ["tel:", "https:"]);
  const box = await cta.boundingBox();
  assert.ok(box && box.height >= 44 && box.width >= 44, `${label}: the main action keeps its touch target`);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
  assert.equal(await page.locator('main input[type="file"]').count(), 0, `${label}: no public customer upload`);
  await screenshot(`${label}-anfrage.png`, section);
  await cta.focus();
  await cta.press("Enter");
  await page.waitForURL((url) => url.pathname + url.search === ziel);
  await page.locator('[data-frage="auto"]').waitFor({ state: "visible" });
  await reads.quiet(`${label}: configurator opened by keyboard`);
  await page.goto(new URL(home, page.url()).href, { waitUntil: "load" });
  await reads.quiet(`${label}: back on the start page`);
  return `${label}: hero and closing action open the configurator, old anchors still arrive, one main action, no second form`;
}
