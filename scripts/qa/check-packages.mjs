import { cities } from "../../src/data/site.ts";
import { verifyPackageLinks } from "./package-card-links.mjs";
import { packageFocus } from "./package-focus.mjs";
import { bedienung } from "./konfigurator-ablauf.mjs";
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { qaBase } from "./ports.mjs";
import { qaClientHeaders } from "./client-identity.mjs";
assertIsolatedGithubCi();
assert.ok(process.env.QA_RUN_ID);
assert.equal(process.env.FRONTEND_BASE_URL, qaBase);
const out = ".qa-output/packages";
await mkdir(out, { recursive: true });
const packages = {
  classic: ["basis", 169],
  signature: ["premium", 379],
  ceramic: ["keramik", 599],
  "high-end": ["highend", 1199],
};
const rates = {
  felgen: 199,
  ozon: 50,
  motor: 69,
  leder: 99,
  alcantara: 100,
  dachhimmel: 69,
  glas: 60,
  cabrio: 180,
  tierhaar: 60,
  kunststoff: 40,
  "leder-repair": 149,
  "stoff-loch": 69,
};
/** Namen im Konfigurator, Reihenfolge wie `packages`. */
const paketKey = { classic: "classic", signature: "signature", ceramic: "ceramic", "high-end": "high_end" };
// Was im Paket schon enthalten ist, darf nie extra kosten (Matrix von Lars, 24.12.2026).
const enthalten = {
  basis: [],
  premium: ["kunststoff"],
  keramik: ["kunststoff", "motor"],
  highend: Object.keys(rates).filter((key) => !["cabrio", "leder-repair", "stoff-loch"].includes(key)),
};
const errors = [],
  results = [];
const browser = await chromium.launch();
try {
  for (const width of [1366, 390]) {
    const height = width === 390 ? 844 : 900;
    const context = await browser.newContext({
      viewport: { width, height },
      serviceWorkers: "block",
      reducedMotion: width === 390 ? "reduce" : "no-preference",
      extraHTTPHeaders: qaClientHeaders("booking-ui", "packages-" + width),
    });
    await context.route("**/*", (route) =>
      new URL(route.request().url()).origin === qaBase && route.request().method() === "GET"
        ? route.continue()
        : route.abort(),
    );
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const capture = (name) =>
      page.screenshot({ path: out + "/" + width + "-" + name + ".png", animations: "disabled" });
    async function visit(path) {
      await page.goto(qaBase + path, { waitUntil: "networkidle", timeout: 12000 });
      const decline = page.getByRole("button", { name: "Ablehnen", exact: true });
      if (await decline.isVisible()) await decline.click();
    }
    async function clearTarget(loc) {
      await loc.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
      await loc.click({ trial: true });
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2),
        "overflow",
      );
    }
    async function check(name, fn) {
      try {
        const data = await fn();
        results.push({ width, name, data });
        console.log(width, name, JSON.stringify(data));
      } catch (e) {
        errors.push([width, name, e.message.split("\n").slice(0, 9).join(" ")]);
        console.error(...errors.at(-1));
        await capture("failure-" + errors.length).catch(() => {});
      }
    }
    const serviceSources = ["/leistungen", ...Object.keys(packages).map(slug => "/pakete/" + slug)];
    if (width === 1366) {
      for (const path of ["/", "/preise", "/freudenstadt-lossburg", ...cities.map(city => "/abholservice/" + city.slug), ...serviceSources]) {
        await check("SSR package links " + path, async () => {
          const response = await context.request.get(qaBase + path, { headers: { Accept: "text/html" }, maxRedirects: 0 });
          assert.equal(response.status(), 200, path);
          return verifyPackageLinks(page, path, await response.text());
        });
      }
    }
    const checkCurrentLinks = (path) => check("browser package links " + path, () => verifyPackageLinks(page, path));
    for (const path of ["/freudenstadt-lossburg", "/abholservice/freudenstadt"]) {
      await visit(path);
      await checkCurrentLinks(path);
    }
    for (const [path, selector] of [
      ["/", ".sh-pkg .prow__act"],
      ["/preise", ".pricing-actions"],
      ["/abholservice/nagold", "main"],
      ["/leistungen", "main"],
      ["/faq", "main"],
    ]) {
      for (const slug of Object.keys(packages))
        await check(path + " " + slug, async () => {
          await visit(path);
          if (slug === "classic" && path !== "/faq") await checkCurrentLinks(path);
          let links = page.locator(selector + ' a[href^="/pakete/' + slug + '"]');
          if (path.includes("abholservice")) links = links.filter({ hasText: "Paketdetails" });
          const link = links.first();
          await clearTarget(link);
          if (path === "/") {
            const card = page
              .locator(".sh-pkg")
              .filter({ has: page.locator('a[href^="/pakete/' + slug + '"]') })
              .first();
            assert.equal(await card.locator(".num").innerText(), packages[slug][1].toLocaleString("de-DE"));
            assert.ok((await card.locator("li").count()) >= 3);
            await capture(slug + "-card");
          }
          await link.click();
          await page.waitForURL((u) => u.pathname === "/pakete/" + slug, {
            waitUntil: "domcontentloaded",
          });
          return page.url().slice(qaBase.length);
        });
    }
    // Paketseite: feste Preise zum Nachlesen, ein Hauptknopf, kein eigenes Formular. Gerechnet und angefragt wird nur im Konfigurator.
    for (const [slug, [id, base]] of Object.entries(packages))
      await check("package page " + slug, async () => {
        await visit("/pakete/" + slug + "?utm_source=abnahme&ort=freudenstadt");
        await checkCurrentLinks("/pakete/" + slug);
        await capture(slug);
        if (width === 390) {
          const rect = await page.locator("nav.mobile-contact:visible").first().boundingBox();
          assert.ok(
            rect && Math.abs(rect.y + rect.height - height) < 3,
            "bottom nav " + JSON.stringify(rect),
          );
          assert.equal(
            await page
              .locator(
                "[data-site-header] .hdr__links:visible,[data-site-header] .hdr__menu:visible,[data-header-cta]:visible",
              )
              .count(),
            0,
          );
        }
        assert.ok((await page.locator(".mq__t").count()) <= 1);
        assert.equal(await page.locator("main form, main input, main select").count(), 0, "keine zweite Buchung auf der Paketseite");
        await clearTarget(page.locator("main .phero a[href^='tel:']").first());
        const liste = page.locator('section[aria-labelledby="zusatz-heading"] li');
        assert.equal(await liste.count(), 12, "zwölf Zusatzleistungen");
        const texte = (await liste.allInnerTexts()).map((text) => text.replace(/\s+/g, " "));
        assert.equal(texte.filter((text) => /Im Paket enthalten/.test(text)).length, enthalten[id].length);
        for (const key of enthalten[id]) assert.equal(await page.locator(`main [data-included="${key}"]`).count(), 1, key);
        for (const text of texte) {
          if (/Im Paket enthalten/.test(text)) assert.doesNotMatch(text, /€/, text);
          else assert.match(text, /\d+ €/, text);
        }
        // Jeder Aufpreis der Liste steht so im Preismodell, jeweils genau einmal je Leistung.
        const betraege = (await liste.locator(".tabular-nums").allInnerTexts()).map((text) => Number(text.replace(/\D/g, ""))).sort((x, y) => x - y);
        assert.deepEqual(betraege, Object.keys(rates).filter((key) => !enthalten[id].includes(key)).map((key) => rates[key]).sort((x, y) => x - y));
        const cta = page.locator("main .phero a[href^='/konfigurator']");
        assert.equal(await cta.count(), 1);
        await clearTarget(cta);
        await cta.press("Enter");
        await page.waitForURL((u) => u.pathname === "/konfigurator");
        const url = new URL(page.url());
        assert.deepEqual(["paket", "ort", "utm_source"].map((key) => url.searchParams.get(key)), [slug, "freudenstadt", "abnahme"]);
        await page.locator("[data-vorgemerkt]").waitFor();
        await capture(slug + "-selection");
        // Das vorgemerkte Paket bleibt gewählt. Karte, Preisbox und Übersicht zeigen den Preis der Paketseite.
        const { begutachten, weiter, preis, kartenpreise, paketJetzt } = bedienung(page);
        const expected = base.toLocaleString("de-DE") + " €";
        await begutachten({ marke: "VW", modell: "Golf", baujahr: "2019" });
        assert.equal(await paketJetzt(), paketKey[slug]);
        assert.equal(await preis(), expected);
        assert.equal((await kartenpreise())[Object.values(paketKey).indexOf(paketKey[slug])], expected);
        await weiter("uebersicht");
        const total = page.locator("[data-preis-gesamt]");
        const amount = await total.getAttribute("data-preis-gesamt");
        assert.equal(amount, expected);
        await total.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
        await capture(slug + "-total");
        return [url.search, id, amount];
      });
    await packageFocus(page,"chromium",width);
    await context.close();
  }
} finally {
  await browser.close();
  await writeFile(out + "/results.json", JSON.stringify({ results, errors }, null, 2));
}
assert.deepEqual(errors, []);
