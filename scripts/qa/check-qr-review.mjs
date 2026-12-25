// Public documents from this run only. The crawler never submits a form.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
import { contactCard } from "../../src/data/contact-card.ts";
import { qaClientHeaders } from "./client-identity.mjs";
import { qaBase } from "./ports.mjs";

assertIsolatedGithubCi();
assert.ok(process.env.QA_RUN_ID);
assert.equal(process.env.FRONTEND_BASE_URL, qaBase);

const canonicalOrigin = new URL(contactCard.website).origin;
const cardPath = "/visitenkarte.html";
const gallery = ["/", "/preise", "/leistungen", "/pakete/classic", "/pakete/signature", "/pakete/ceramic", "/pakete/high-end", cardPath];
const output = ".qa-output/qr-review";
await mkdir(output, { recursive: true });

const headers = qaClientHeaders("responsive", "qr-review");
const browser = await chromium.launch();
const problems = [];

async function isolatedContext(settings) {
  const context = await browser.newContext({
    serviceWorkers: "block",
    reducedMotion: "reduce",
    extraHTTPHeaders: headers,
    ...settings,
  });
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === qaBase && route.request().method() === "GET"
      ? route.continue()
      : route.abort(),
  );
  return context;
}

// A hero screenshot alone does not show the actions under the package cards.
async function capturePackageCards(page, path, width, slug) {
  const home = path === "/";
  const cards = page.locator(home ? ".sh-pk__grid > article" : "#paketkatalog > li");
  const actions = home ? ".prow__act" : ".pricing-actions";
  assert.equal(await cards.count(), 4, path + " package cards");
  // The desktop grid fits on one screen. At 390px each card is its own row.
  const groups = width === 390 ? [[0], [1], [2], [3]] : [[0, 1, 2, 3]];
  const packages = ["classic", "signature", "ceramic", "high-end"];
  for (const indices of groups) {
    const first = cards.nth(indices[0]);
    await first.evaluate(card => card.scrollIntoView({ block: "center", behavior: "instant" }));
    const visibleActions = [];
    for (const index of indices) {
      const card = cards.nth(index);
      const photo = card.locator("img");
      if (await photo.count()) await photo.evaluate(img => img.decode());
      const cta = card.locator(actions + ' a[href^="/pakete/' + packages[index] + '"]');
      await cta.waitFor();
      visibleActions.push(cta);
    }
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    for (const cta of visibleActions) {
      assert.ok(await cta.evaluate(anchor => {
        const rect = anchor.getBoundingClientRect();
        return rect.top >= 0 && rect.bottom <= innerHeight &&
          anchor.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
      }), path + " package detail action visible in screenshot");
    }
    const group = width === 390 ? "-" + packages[indices[0]] : "";
    const filename = slug + "-karten" + group + "-" + width + ".png";
    await page.screenshot({ path: output + "/" + filename, animations: "disabled" });
    console.log("SCREEN", width, path, filename);
  }
}

async function screenshots() {
  for (const width of [390, 1366]) {
    const context = await isolatedContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
    try {
      const page = await context.newPage();
      for (const path of gallery) {
        const response = await page.goto(qaBase + path, { waitUntil: "load" });
        assert.equal(response.status(), 200, path);
        const decline = page.getByRole("button", { name: "Ablehnen", exact: true });
        if (await decline.isVisible()) await decline.click();
        await page.evaluate(() => document.fonts.ready);
        const slug = path.slice(1).replace("/", "-").replace(".html", "") || "start";
        await page.screenshot({
          path: output + "/" + slug + "-" + width + ".png",
          animations: "disabled",
          fullPage: path === cardPath,
        });
        console.log("SCREEN", width, path);
        if (path === "/" || path === "/preise") await capturePackageCards(page, path, width, slug);
      }
    } finally { await context.close(); }
  }
}

// The HTML is readable before the scripts arrive. Starting them must not throw
// a visitor on a slow connection back to the top of the page.
async function verifyScrollSurvivesStart() {
  for (const path of ["/", "/preise", "/konfigurator", "/pakete/classic"]) {
    const context = await isolatedContext({ viewport: { width: 390, height: 844 } });
    try {
      let release;
      const scrolled = new Promise(resolve => { release = resolve; });
      const page = await context.newPage();
      await page.route(/\.js(\?|$)/, async route => {
        await scrolled;
        await route.fallback();
      });
      await page.goto(qaBase + path, { waitUntil: "commit" });
      await page.locator("main h1").first().waitFor();
      await page.waitForFunction(() => {
        if (scrollY < 600) scrollTo(0, 700);
        return scrollY >= 600;
      });
      const before = await page.evaluate(() => scrollY);
      release();
      // The consent banner only renders once the page has started.
      await page.getByRole("button", { name: "Ablehnen", exact: true }).waitFor();
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(1500);
      const after = await page.evaluate(() => scrollY);
      assert.ok(Math.abs(after - before) <= 100, path + " scroll position after start: " + before + " -> " + after);
      console.log("SCROLL", path, before, "->", after);
      if (path !== "/preise") continue;
      // Only the first render keeps the position. Changing pages still starts at the top.
      await page.getByRole("button", { name: "Ablehnen", exact: true }).click();
      await page.locator('#paketkatalog a[href="/pakete/classic"]').first().click();
      await page.waitForURL("**/pakete/classic");
      await page.waitForFunction(() => scrollY === 0);
    } finally { await context.close(); }
  }
}

async function verifyCardWithoutJavaScript() {
  const context = await isolatedContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    const response = await page.goto(qaBase + cardPath);
    assert.equal(response.status(), 200);
    assert.equal(response.url(), qaBase + cardPath);
    assert.equal(await page.locator("form").count(), 0);
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), contactCard.cardUrl);
    const robots = await page.locator('meta[name="robots"]').getAttribute("content");
    assert.deepEqual(robots.toLowerCase().split(",").map(token => token.trim()).sort(), ["follow","noindex"]);
    const actions = page.locator('nav[aria-label="Kontaktmöglichkeiten"] a');
    const hrefs = await actions.evaluateAll(nodes => nodes.map(a => a.getAttribute("href")));
    const destinations = hrefs.map(href => new URL(href, contactCard.cardUrl).href);
    assert.deepEqual(destinations, [
      canonicalOrigin + "/visitenkarte.vcf", "tel:" + contactCard.phone, contactCard.whatsapp,
      canonicalOrigin + "/konfigurator", canonicalOrigin + "/preise",
    ]);
    const links = await page.locator("a[href]").evaluateAll(nodes => nodes.map(a => ({
      href: a.getAttribute("href"),
      hidden: !!a.closest("[hidden]"),
      height: a.getBoundingClientRect().height,
      width: a.getBoundingClientRect().width,
      label: a.textContent.trim(),
    })));
    for (const target of [contactCard.instagram, "mailto:" + contactCard.email, "https://g.page/r/CXJQjwF-uLNWEAE/review"])
      assert.ok(links.some(link => link.href === target), "Missing QR target " + target);
    for (const a of links) {
      const target = new URL(a.href, contactCard.cardUrl);
      if (a.hidden) continue;
      if (target.origin === canonicalOrigin && target.pathname === cardPath && target.hash) continue; // skip link
      assert.ok(a.width >= 44 && a.height >= 44, "QR touch target: " + JSON.stringify(a));
    }
    const card = await fetch(qaBase + "/visitenkarte.vcf", { headers });
    assert.equal(card.status, 200);
    assert.match(card.headers.get("content-disposition") ?? "", /attachment/i);
    assert.match(await card.text(), /BEGIN:VCARD[\s\S]+END:VCARD/);
    await writeFile(output + "/card-links.json", JSON.stringify(links, null, 2));
    console.log("QR", "without JavaScript", links.length, "links, vCard 200, canonical/noindex, touch targets >=44px");
  } finally { await context.close(); }
}

async function verifyCardConsent() {
  for (const accept of [false, true]) {
    const context = await isolatedContext({ viewport: { width: 390, height: 844 } });
    try {
      const external = [];
      context.on("request", request => {
        const url = new URL(request.url());
        if (url.origin !== qaBase) external.push(url.hostname + url.pathname);
      });
      const page = await context.newPage();
      await page.goto(qaBase + cardPath, { waitUntil: "networkidle" });
      const banner = page.getByRole("dialog", { name: "Cookie-Einstellungen" });
      assert.ok(await banner.isVisible());
      assert.deepEqual(external, []);
      await banner.getByRole("button", { name: accept ? "Akzeptieren" : "Ablehnen", exact: true }).click();
      await banner.waitFor({ state: "hidden" });
      await page.waitForLoadState("networkidle");
      const expected = accept ? ["www.googletagmanager.com/gtag/js"] : [];
      assert.deepEqual(external, expected);
      assert.equal(await page.locator('script[src^="https://www.googletagmanager.com/gtag/js"]').count(), expected.length);
      console.log("QR CONSENT", accept ? "accepted" : "rejected", "initial external=0", "blocked loader attempts=" + external.length);
    } finally { await context.close(); }
  }
}

async function checkLinks() {
  const res = await fetch(qaBase + "/sitemap.xml", { headers });
  assert.equal(res.status, 200);
  const documents = [...(await res.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(m => {
    const url = new URL(m[1]);
    assert.equal(url.origin, canonicalOrigin);
    return url.pathname;
  });
  assert.equal(new Set(documents).size, 76);
  assert.ok(documents.includes("/konfigurator"));
  assert.ok(!documents.includes(cardPath));
  documents.push(cardPath);
  const cache = new Map(), references = new Map();
  const context = await isolatedContext({});
  try {
    const parser = await context.newPage(); // inert DOMParser, no script evaluation in supplied HTML
    async function readDocument(path, collectLinks) {
      const res = await fetch(qaBase + path, { headers, redirect: "manual", signal: AbortSignal.timeout(15000) });
      const entry = { status: res.status, ids: [], hrefs: [], headings: 0 };
      if (res.ok && res.headers.get("content-type")?.includes("text/html")) {
        const html = await res.text();
        Object.assign(entry, await parser.evaluate(({ html, collectLinks }) => {
          const doc = new DOMParser().parseFromString(html, "text/html");
          return {
            ids: [...doc.querySelectorAll("[id],a[name]")].map(el => el.id || el.getAttribute("name")),
            hrefs: collectLinks ? [...doc.querySelectorAll("a[href]")].map(a => a.getAttribute("href")) : [],
            headings: doc.querySelectorAll("h1").length,
          };
        }, { html, collectLinks }));
      } else {
        await res.body?.cancel();
      }
      cache.set(path, entry);
      return entry;
    }
    // Four workers keep public SSR load within the existing SEO crawler's budget.
    async function each(items, callback) {
      const iterator = items.values();
      await Promise.all(Array.from({ length: 4 }, async () => {
        for (const item of iterator) await callback(item);
      }));
    }
    await each(documents, async path => {
      const doc = await readDocument(path, true);
      assert.equal(doc.status, 200, path);
      assert.equal(doc.headings, 1, path);
      for (const href of doc.hrefs) {
        const url = new URL(href, canonicalOrigin + path);
        if (url.origin !== canonicalOrigin) continue;
        if (!references.has(url.href)) references.set(url.href, new Set());
        references.get(url.href).add(path);
      }
    });
    const targets = new Set([...references.keys()].map(href => {
      const url = new URL(href);
      return url.pathname + url.search;
    }));
    await each([...targets].filter(path => !cache.has(path)), path => readDocument(path, false));
    const details = [];
    for (const [href, sources] of references) {
      const url = new URL(href);
      const target = cache.get(url.pathname + url.search);
      const fragment = decodeURIComponent(url.hash.slice(1));
      const valid = target.status === 200 && (!fragment || target.ids.includes(fragment));
      const row = { href, sources: [...sources].sort(), status: target.status, valid };
      details.push(row);
      if (!valid) problems.push(row);
    }
    await writeFile(output + "/internal-links.json", JSON.stringify(details, null, 2));
    console.log("LINKS", documents.length - 1, "sitemap documents + QR,", targets.size, "paths including queries,", details.length, "destinations including fragments,", problems.length, "broken");
  } finally { await context.close(); }
}

try {
  await screenshots();
  await verifyScrollSurvivesStart();
  await verifyCardWithoutJavaScript();
  await verifyCardConsent();
  await checkLinks();
  assert.equal(problems.length, 0, JSON.stringify(problems.slice(0, 3)));
} finally {
  await browser.close();
}
