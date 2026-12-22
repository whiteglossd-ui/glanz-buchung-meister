// Preise aus dem Panel: Prüfung am isolierten Prüfserver, das Panel ist nachgestellt.
// 1. Heutige Preise veröffentlicht: Jede Seite bleibt Zeichen für Zeichen gleich.
// 2. Testpreise veröffentlicht: Webseite, Rechner und KI-Textdateien zeigen sie, kein alter Preis bleibt stehen.
// Läuft als letzte Prüfung, weil danach die Testpreise gelten. Bilder für 390 und 1366 px, vorher und nachher.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { builtInPrices } from "../../src/data/prices.ts";
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
import { qaClientHeaders } from "./client-identity.mjs";
import { controlBase, qaBase } from "./ports.mjs";

assertIsolatedGithubCi();
assert.equal(process.env.FRONTEND_BASE_URL, qaBase);

const output = ".qa-output/panel-preise";
await mkdir(output, { recursive: true });
const headers = qaClientHeaders("responsive", "panel-preise");
const SEITEN = [
  "/", "/preise", "/konfigurator", "/leistungen", "/leistungen/fahrzeugaufbereitung", "/leistungen/leasingrueckgabe",
  "/leistungen/keramikversiegelung", "/leistungen/innenreinigung", "/pakete/classic", "/pakete/signature", "/pakete/ceramic",
  "/freudenstadt-lossburg", "/faq", "/ratgeber", "/kontakt", "/abholservice/horb-am-neckar", "/llms.txt", "/llms-full.txt",
];
// Beträge, die es heute auf keiner Seite gibt.
const TESTPREISE = { ...builtInPrices, basis: 163, premium: 367, keramik: 917, ozon: 107, leder: 157 };
const ALT = /(?<![\d.,])(?:149|349|899)(?:,00)?(?:\s|&nbsp;)?€/;
const problems = [], results = [];

async function seite(path) {
  const response = await fetch(qaBase + path, { headers, signal: AbortSignal.timeout(20_000) });
  assert.equal(response.status, 200, path);
  // Nonce und Zeitangaben sind bei jedem Abruf neu und gehören nicht zum Inhalt.
  return (await response.text())
    .replace(/nonce="[^"]*"/g, "").replace(/nonce-[\w+/=]+/g, "").replace(/\b1[6-9]\d{11}\b/g, "ZEIT");
}
const alle = async () => Object.fromEntries(await Promise.all(SEITEN.map(async (path) => [path, await seite(path)])));
async function veroeffentlichen(revision, preise) {
  const response = await fetch(controlBase + "/control", {
    method: "POST",
    body: JSON.stringify({ webseiteLive: { revision, publishedAt: "2026-12-22T21:00:00.000Z", preise } }),
    signal: AbortSignal.timeout(5_000),
  });
  assert.equal(response.status, 200);
  // Die Webseite fragt jede Minute und meldet danach die gezeigte Fassung zurück.
  for (const ende = Date.now() + 80_000; ; await new Promise((resolve) => setTimeout(resolve, 1_000))) {
    const evidence = await (await fetch(controlBase + "/evidence", { signal: AbortSignal.timeout(5_000) })).json();
    if (evidence.webseiteRevision === revision) return;
    if (Date.now() > ende) throw new Error(`Webseite hat Fassung ${revision} nicht übernommen (gemeldet: ${evidence.webseiteRevision})`);
  }
}

const browser = await chromium.launch();
async function bilder(stand) {
  for (const [width, height] of [[390, 844], [1366, 900]]) {
    const context = await browser.newContext({
      viewport: { width, height }, deviceScaleFactor: 2, serviceWorkers: "block", reducedMotion: "reduce", extraHTTPHeaders: headers,
    });
    await context.route("**/*", (route) => new URL(route.request().url()).origin === qaBase ? route.continue() : route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error" && /hydration|Minified React error|Content Security Policy/i.test(message.text())) errors.push(message.text());
    });
    await page.goto(qaBase + "/preise", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Ablehnen", exact: true }).click();
    const paket = page.locator("main").getByText(/White-Gloss Classic/).first();
    await paket.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${output}/${width}-preise-${stand}.png` });
    if (stand === "neu") {
      const texte = async (wo) => {
        const text = await page.locator("body").innerText();
        const alt = text.match(new RegExp(`.{0,40}${ALT.source}`));
        if (alt) problems.push(`${width}px ${wo}: alter Preis im Browser: ${alt[0]}`);
        else results.push(`${width}px ${wo}: im Browser nur neue Preise`);
      };
      await texte("/preise");
      // Klick innerhalb der Seite: Der Browser baut die nächste Seite selbst und muss dieselben Preise kennen.
      await page.goto(qaBase + "/", { waitUntil: "networkidle" });
      await page.locator('a[href="/konfigurator"]').first().click();
      await page.waitForURL(qaBase + "/konfigurator");
      await page.waitForSelector('[data-konfigurator-schritt="zustand"]');
      await page.locator('[data-aufbau="kompakt"]').click();
      await page.locator("[data-weiter]").click();
      await page.waitForSelector('[data-konfigurator-schritt="leistungen"]');
      await page.locator('label:has(input[name="paket"][value="classic"])').first().click();
      const preis = (await page.locator("[data-laufender-preis]").getAttribute("data-laufender-preis"))?.replaceAll("\u00a0", " ");
      if (preis !== "ab 163 €") problems.push(`${width}px Rechner zeigt ${preis} statt ab 163 €`);
      else results.push(`${width}px Rechner rechnet mit 163 €`);
      await texte("/konfigurator");
      await page.screenshot({ path: `${output}/${width}-rechner-${stand}.png` });
    }
    if (errors.length) problems.push(`${width}px ${stand}: Fehler im Browser: ${errors.join(" | ").slice(0, 400)}`);
    await context.close();
  }
}

try {
  const heute = await alle();
  const nochmal = await alle();
  // Seiten, die schon von sich aus bei jedem Abruf anders sind, würden den Vergleich verfälschen.
  for (const path of SEITEN) if (heute[path] !== nochmal[path]) problems.push(`${path}: Antwort schwankt ohne Änderung, Vergleich nicht möglich`);
  await bilder("heute");

  await veroeffentlichen(1, builtInPrices);
  const gleich = await alle();
  for (const path of SEITEN) {
    if (gleich[path] === heute[path]) results.push(`${path}: mit den heutigen Panel-Preisen unverändert`);
    else problems.push(`${path}: hat sich trotz gleicher Preise geändert`);
  }

  await veroeffentlichen(2, TESTPREISE);
  const neu = await alle();
  for (const path of SEITEN) {
    const alt = neu[path].match(new RegExp(`.{0,60}${ALT.source}`));
    if (alt) problems.push(`${path}: alter Preis: ${alt[0]}`);
    else results.push(`${path}: kein alter Paketpreis`);
  }
  for (const path of ["/", "/preise", "/llms.txt"]) if (!/163(?:\s|&nbsp;)?€/.test(neu[path])) problems.push(`${path}: neuer Preis 163 € fehlt`);
  await bilder("neu");
} catch (error) {
  problems.push(error instanceof Error ? error.message : String(error));
} finally {
  await browser.close();
}
await writeFile(`${output}/ergebnis.txt`, [...results, ...problems.map((p) => "FEHLER " + p)].join("\n") + "\n");
for (const line of results) console.log("OK " + line);
if (problems.length) {
  for (const line of problems) console.error("FEHLER " + line);
  process.exit(1);
}
console.log(`PANEL-PREISE ${results.length} Prüfungen bestanden, Bilder in ${output}`);
