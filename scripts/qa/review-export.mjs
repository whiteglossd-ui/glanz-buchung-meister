import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
import { qaBase, controlBase } from "./ports.mjs";
import { cp, mkdir, readFile, writeFile, readdir } from "node:fs/promises";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createInterface } from "node:readline";
import { bedienung } from "./konfigurator-ablauf.mjs";
import { filterIndexableSitemap } from "../../src/lib/seo-policy.ts";
assertIsolatedGithubCi();
export async function exportReview(runId) {
  const base = ".review-package",
    root = base + "/site";
  const init = await fetch(controlBase + "/preview-about", {
    method: "POST",
    headers: { "x-qa-run-id": runId },
  });
  assert.equal(init.status, 200);
  // A cold PGlite migration can trigger the optional CMS reader's cooldown.
  // Verify a positive control before testing the rejected home fields.
  for (let attempt = 0; ; attempt++) {
    const about = await fetch(qaBase + "/ueber-uns");
    if (about.ok && (await about.text()).includes("Vorschautext")) break;
    assert.ok(attempt < 16, "CMS preview document unavailable");
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  await mkdir(root + "/pages", { recursive: true });
  for (const name of await readdir(".output/public")) {
    if (
      ["assets", "fonts", "media", "videos"].includes(name) ||
      /^[\w.-]+\.(?:png|ico|svg|jpg|webmanifest|vcf)$/.test(name)
    )
      await cp(".output/public/" + name, root + "/" + name, {
        recursive: true,
        filter: (f) => !/\.(?:br|gz|zst|map)$/.test(f),
      });
  }
  await cp("scripts/qa/review-launcher.txt", base + "/Start.mjs");
  await cp("scripts/qa/review-readme.txt", base + "/ANLEITUNG.txt");
  const lock = await readFile("scripts/qa/review-lock.js", "utf8");
  const xml = filterIndexableSitemap(await readFile("src/data/sitemap-static.xml", "utf8"));
  const paths = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (m) => new URL(m[1]).pathname);
  const routes = {};
  assert.equal(new Set(paths).size, 75);
  assert.ok(paths.includes("/konfigurator"));
  for (const path of [
    ...paths,
    "/ueber-uns",
    ...["classic", "signature", "ceramic", "high-end"].map((k) => "/konfigurator?paket=" + k),
  ]) {
    const res = await fetch(qaBase + path, { headers: { "x-forwarded-host": "white-gloss.de" } });
    assert.equal(res.status, 200, path);
    const html = await res.text();
    assert.equal(html.match(/<h1\b/g)?.length, 1, path);
    if (path === "/") {
      assert.ok(!html.includes("FALSCH-QA"));
      for (const token of ["Alpirsbach", "/pakete/classic", "22 Google-Bewertungen"])
        assert.ok(html.includes(token), token);
      console.log("CMS protected: synthetic conflicting home removed");
    }
    if (path === "/ueber-uns") assert.ok(html.includes("Vorschautext"));
    if (path === "/konfigurator") assert.ok(html.includes("data-konfigurator-schritt"), "Konfigurator fehlt");
    const filename = Object.keys(routes).length + ".html";
    routes[path] = filename;
    await writeFile(
      root + "/pages/" + filename,
      html.replace(
        "<head>",
        () => '<head><meta name="robots" content="noindex,nofollow"><script>' + lock + "</script>",
      ),
    );
  }
  await writeFile(root + "/routes.json", JSON.stringify(routes));
  const child = spawn(process.execPath, [base + "/Start.mjs"], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  const browser = await chromium.launch();
  try {
    const first = await createInterface({ input: child.stdout })[Symbol.asyncIterator]().next();
    assert.ok(first.value?.startsWith("http://127.0.0.1:"));
    const origin = new URL(first.value).origin;
    assert.equal((await fetch(origin)).status, 403);
    const access = await fetch(first.value, { redirect: "manual" });
    const cookie = access.headers.get("set-cookie").split(";")[0];
    for (const path of [...paths, "/ueber-uns"]) {
      const res = await fetch(origin + path, { headers: { cookie } });
      assert.equal(res.status, 200, path);
      assert.match(res.headers.get("x-robots-tag"), /noindex/);
      assert.equal((await res.text()).match(/<h1\b/g)?.length, 1, path);
    }
    assert.equal((await fetch(origin + "/", { method: "POST", headers: { cookie } })).status, 405);
    console.log("REVIEW 75/75 HTTP 200, H1=1, /ueber-uns 200, private 403, writes 405");
    for (const width of [390, 1366]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        reducedMotion: "reduce",
        serviceWorkers: "block",
      });
      await context.route("**/*", (route) =>
        new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
      );
      const page = await context.newPage();
      page.setDefaultTimeout(7500);
      page.on("pageerror", (err) => console.log("Review error", err.message.slice(0, 160)));
      await page.goto(first.value, { waitUntil: "networkidle" });
      if (new URL(page.url()).pathname !== "/") throw Error("Review session failed");
      const writes = [];
      page.on("request", (req) => {
        // Die anonyme Tagessumme ist kein Versand, der Vorschau-Server lehnt sie ohnehin ab.
        if (!["GET", "HEAD"].includes(req.method()) && !/"konfigurator_(?:start|uebersicht)"/.test(req.postData() ?? "")) writes.push(req.method());
      });
      for (const [slug, preis] of [["classic", "169 €"], ["signature", "379 €"], ["ceramic", "599 €"], ["high-end", "1.199 €"]]) {
        await page.goto(origin + "/pakete/" + slug, { waitUntil: "networkidle" });
        await page.locator('main .phero a[href^="/konfigurator"]').click();
        await page.waitForURL((u) => u.pathname === "/konfigurator" && u.searchParams.get("paket") === slug);
        await page.locator("[data-vorgemerkt]").waitFor();
        const ablauf = bedienung(page);
        await ablauf.begutachten({ marke: "VW", modell: "Golf", baujahr: "2019" });
        assert.equal(await ablauf.preis(), preis, slug);
        await ablauf.weiter("uebersicht");
        assert.equal(await page.locator("[data-preis-gesamt]").getAttribute("data-preis-gesamt"), preis, slug);
        console.log("REVIEW", width, slug, preis, "OK");
      }
      await page.locator("[data-senden]").press("Enter");
      await page.locator(".kf-form [data-simulation]").waitFor();
      await page.waitForLoadState("networkidle");
      assert.deepEqual(writes, []);
      console.log("REVIEW", width, "simulation confirmed, writes=0");
      await context.close();
    }
  } finally {
    child.kill();
    await browser.close();
  }
}
