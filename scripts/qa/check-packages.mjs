import { cities } from "../../src/data/site.ts";
import { verifyPackageLinks } from "./package-card-links.mjs";
import { packageFocus } from "./package-focus.mjs";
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
  felgen: 120,
  ozon: 50,
  motor: 100,
  leder: 150,
  alcantara: 100,
  dachhimmel: 80,
  glas: 60,
  cabrio: 180,
  tierhaar: 60,
  kunststoff: 40,
  "leder-repair": 140,
  "stoff-loch": 120,
};
// Was im Paket schon enthalten ist, darf nie extra kosten (Matrix von Lars, 24.12.2026).
const enthalten = {
  basis: [],
  premium: ["kunststoff"],
  keramik: [],
  highend: Object.keys(rates).filter((key) => !["cabrio", "leder-repair", "stoff-loch"].includes(key)),
};
/** Alcantara und Dachhimmel sind ein Arbeitsgang: Nur wenn beide extra kosten, zählt allein der höhere Betrag. */
const doppelt = (id) => !enthalten[id].includes("alcantara") && !enthalten[id].includes("dachhimmel");
// Nächste Endziffer 9, Gleichstand nach oben (hier nur volle Euro).
const nine = (euro) => Math.floor((euro - 4) / 10) * 10 + 9;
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
    for (const [slug, [id, base]] of Object.entries(packages))
      await check("calculator " + slug, async () => {
        await visit("/pakete/" + slug + "?utm_source=abnahme");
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
        await clearTarget(page.locator("main .phero a[href^='tel:']").first());
        await page.locator("main fieldset[data-ready]").waitFor();
        const inputs = page.locator("main fieldset input[type=checkbox]");
        assert.equal(await page.locator("main fieldset input:disabled").count(), 0, "keine gesperrten Kästchen");
        assert.equal(await inputs.count() + await page.locator("main fieldset [data-included]").count(), 12);
        const chosen = [];
        for (const key of Object.keys(rates)) {
          if (enthalten[id].includes(key)) {
            assert.match(await page.locator(`main fieldset [data-included="${key}"]`).innerText(), /Im Paket enthalten/, key);
            continue;
          }
          const input = page.locator(`main fieldset input[value="${key}"]`);
          const before = await page.locator(".package-total strong").innerText();
          await clearTarget(input);
          await input.press("Space");
          chosen.push(key);
          assert.ok(await input.isChecked(), key);
          // Alcantara und Dachhimmel zählen nur einmal, sonst steigt die Summe mit jedem Haken.
          if (!(key === "dachhimmel" && doppelt(id))) assert.notEqual(await page.locator(".package-total strong").innerText(), before, key);
        }
        if (doppelt(id)) assert.ok(await page.locator("main [role=status]").filter({hasText:"denselben Arbeitsgang"}).first().isVisible());
        if (width === 390) {
          await inputs.last().evaluate(el => el.scrollIntoView({block: "center", behavior: "instant"}));
          const sum = await page.locator(".package-total").boundingBox();
          const nav = await page.locator("nav.mobile-contact:visible").boundingBox();
          assert.ok(sum && nav && sum.y >= 0 && sum.y + sum.height < nav.y && sum.x >= 0 && sum.x + sum.width <= width,
            JSON.stringify({sum,nav}));
        }
        const cta = page.locator('main a[href*="paket=' + slug + '"]').last();
        await clearTarget(cta);
        await cta.press("Enter");
        await page.waitForURL((u) => u.hash === "#buchung");
        const url = new URL(page.url());
        assert.equal(url.searchParams.get("paket"), slug);
        assert.equal(url.searchParams.get("utm_source"),"abnahme");
        assert.deepEqual(url.searchParams.get("extras").split(",").sort(), [...chosen].sort());
        await page.waitForFunction(
          () => document.querySelector("#paket-formular form[data-hydrated] input[name=paket]:checked") !== null,
        );
        const selected = page.locator("#paket-formular input[name=paket]:checked").first();
        assert.equal(await selected.inputValue(), id);
        await clearTarget(selected);
        await capture(slug + "-selection");
        await page.getByRole("button", { name: "Weiter zu Extras & Abholung" }).press("Enter");
        const box = page.locator("details.booking-extras");
        if (!(await box.evaluate((el) => el.open))) await box.locator("summary").press("Enter");
        for (const key of Object.keys(rates)) {
          const field = page.locator("#extra-" + key);
          assert.ok(await field.isChecked(), key);
          assert.equal(await field.isDisabled(), !chosen.includes(key), key);
        }
        if (doppelt(id)) assert.ok(await page.locator("form [role=status]").filter({hasText:"denselben Arbeitsgang"}).first().isVisible());
        await page.getByRole("button", { name: "Weiter zu Kontakt & Anfrage" }).press("Enter");
        const total = page
          .locator("dt")
          .filter({ hasText: "Gesamtpreis (voraussichtlich)" })
          .locator("xpath=following-sibling::dd[1]")
          .first();
        const amount = await total.innerText();
        // Preissystem V10: von Alcantara und Dachhimmel zählt nur der höhere Betrag, volle Euro mit Endziffer 9.
        const expected = nine(base + chosen.reduce((sum, key) => sum + rates[key], 0) - (doppelt(id) ? rates.dachhimmel : 0));
        assert.equal(Number(amount.replace(/\D/g, "")), expected, amount);
        await total.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
        await capture(slug + "-total");
        return [url.search + url.hash, id, chosen.length, amount];
      });
    for (const [slug, keys, expected, expectedSuv] of [
      // Kompaktklasse, dann SUV / Limousine: (Paket × 1,25) + Extras, gerundet auf die nächste 9.
      ["classic", ["tierhaar"], 229, 269],
      ["signature", ["ozon"], 429, 519],
      ["ceramic", ["alcantara", "dachhimmel"], 699, 849],
      ["high-end", ["cabrio"], 1379, 1679],
    ]) {
      await check("package handoff " + slug, async () => {
        await visit("/pakete/" + slug);
        await page.locator("main fieldset[data-ready]").waitFor();
        for (const key of keys) {
          await page.locator(`main fieldset input[value="${key}"]`).press("Space");
        }
        await page.locator('main a[href*="paket=' + slug + '"]').last().press("Enter");
        const form = page.locator("#paket-formular form[data-hydrated]");
        await form.waitFor();
        const matches = async (value) => {
          const formatted = new Intl.NumberFormat("de-DE").format(value);
          await page.waitForFunction((formatted) => {
            const card = document.querySelector(".quick-total strong");
            const formPrice = document.querySelector("#paket-formular .booking-price strong");
            const read = el => el?.firstChild?.textContent?.replace(/\s/g," ");
            return [card, formPrice].every((el) => read(el) === "ab " + formatted + " €");
          }, formatted);
        };
        await matches(expected);
        if (slug === "ceramic") assert.ok(await page.locator(".quick-card > div > [role=status]").filter({hasText:"denselben Arbeitsgang"}).isVisible());
        await page.locator(".quick-pills--vehicle button").nth(1).press("Enter");
        await matches(expectedSuv);
        return {kompakt: expected, suv: expectedSuv};
      });
    }
    await packageFocus(page,"chromium",width);
    await context.close();
  }
} finally {
  await browser.close();
  await writeFile(out + "/results.json", JSON.stringify({ results, errors }, null, 2));
}
assert.deepEqual(errors, []);
