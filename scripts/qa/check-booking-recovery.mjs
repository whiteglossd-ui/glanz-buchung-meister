import {checkContacts,checkReceipt} from "./track-proof.mjs";
// Real form recovery, confined to the existing isolated Linux GitHub runner.
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
assertIsolatedGithubCi();
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import { qaBase, controlBase } from "./ports.mjs";
import { qaClientHeaders } from "./client-identity.mjs";
import { prepareBrowserFixture } from "./browser-fixture.mjs";
import { bedienung } from "./konfigurator-ablauf.mjs";

const output = ".qa-output/booking-recovery";
await mkdir(output, { recursive: true });
const identity = await fetch(controlBase + "/identity", { signal: AbortSignal.timeout(5000) });
assert.equal(identity.headers.get("x-qa-run-id"), process.env.QA_RUN_ID);
assert.ok(process.env.QA_RUN_ID);
assert.deepEqual(await identity.json(), { isolated: true, database: "in-memory-pglite", externalFetch: "blocked" });
await prepareBrowserFixture({ scenario: "booking-recovery" });
const ids = {};
for (const file of await readdir(".output/server/_ssr")) {
  if (!/^(?:konfigurator|website-ki)\.functions-/.test(file)) continue;
  const source = await readFile(".output/server/_ssr/" + file, "utf8");
  for (const match of source.matchAll(/id: "([a-f0-9]+)",\s*name: "(\w+)"/g)) ids[match[2]] = match[1];
}
assert.ok(ids.sendeKonfiguratorAnfrage && ids.zaehleBesuch);
const createPath = "/_serverFn/" + ids.sendeKonfiguratorAnfrage;
/** Anonymer Tageszähler ohne Kundendaten. */
const countPath = "/_serverFn/" + ids.zaehleBesuch;
const REQUEST_KEY = "white-gloss.konfigurator-request.v1";
const results = [];
async function evidence() {
  const response = await fetch(controlBase + "/evidence", { signal: AbortSignal.timeout(5000) });
  assert.equal(response.status, 200);
  const state = await response.json();
  assert.equal(state.blocked.length, 0);
  return state;
}
async function settled(email) {
  for (const deadline = Date.now() + 10000; Date.now() < deadline;) {
    const state = await evidence();
    const booking = state.tables.bookings.find((row) => row.email === email);
    const queue = booking ? state.tables.outbound_queue.filter((row) => String(row.booking_id) === String(booking.id)) : [];
    if (booking && queue.every((row) => !["queued", "processing"].includes(row.status))) return state;
    await delay(100);
  }
  throw Error("Synthetic request did not settle");
}
const browser = await chromium.launch({ headless: true });
async function scenario({ name, loseResponse }) {
  const email = `recovery-${randomUUID()}@example.invalid`;
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    serviceWorkers: "block", extraHTTPHeaders: qaClientHeaders("booking-ui", `recovery:${name}`) });
  const requests = { create: 0, photos: 0 }, errors = [], externalReads = new Set();
  const network = [];
  let responseLost = false;
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("crash", () => errors.push("page crash"));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const location = message.location().url;
    if (/^Failed to load resource\b/.test(message.text()) &&
      (externalReads.has(location) || (loseResponse && location === qaBase + createPath))) return;
    errors.push(message.text());
  });
  await context.route("**/*", async (route) => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin !== qaBase) {
      if (/google|doubleclick/.test(url.hostname)) {
        network.push(url.hostname+url.pathname);
        if (url.hostname==="www.googletagmanager.com" && url.pathname==="/gtag/js")
          return route.fulfill({ contentType:"application/javascript",body:"/* isolated loader, no network */" });
      }
      if (["GET", "HEAD"].includes(request.method())) externalReads.add(request.url());
      else errors.push("Unexpected external write");
      return route.abort();
    }
    if (["GET", "HEAD"].includes(request.method())) return route.continue();
    if (request.method() === "POST" && url.pathname === countPath) return route.continue();
    if (request.method() !== "POST" || url.pathname !== createPath) {
      requests.photos++;
      errors.push("Unexpected public write " + url.pathname);
      return route.abort();
    }
    requests.create++;
    if (loseResponse && !responseLost) {
      // Commit through the actual built RPC, then simulate a lost response.
      const response = await route.fetch();
      assert.equal(response.status(), 200);
      responseLost = true;
      return route.abort("connectionreset");
    }
    return route.continue();
  });
  const { begutachten, weiter, preis } = bedienung(page);
  const fill = async () => {
    await page.goto(qaBase + "/konfigurator?paket=signature", { waitUntil: "networkidle" });
    assert.deepEqual(network,[]);
    console.log("TRACK", name, "before decision or on rejected reload", "GA4=Ads=0");
    const reject = page.getByRole("button", { name: loseResponse ? "Ablehnen" : "Akzeptieren", exact: true });
    const loader = loseResponse ? null : page.waitForResponse(r=>r.url().startsWith("https://www.googletagmanager.com/gtag/js?"));
    if (await reject.isVisible().catch(() => false)) await reject.click();
    if (loader) await loader;
    if (!loseResponse) await page.waitForFunction(()=>window.dataLayer?.length>=4);
    await page.waitForLoadState("networkidle");
    await checkContacts(page,!loseResponse,network);
    // Die Seite antwortet erst nach der Hydration. Die Pflichtmeldung zeigt, dass React übernommen hat.
    for (let tries = 0; !(await page.locator(".kf-error").count()); tries += 1) {
      assert.ok(tries < 40, "The configurator must hydrate");
      await page.locator("[data-weiter]").click();
      await delay(250);
    }
    assert.match(await page.locator("[data-vorgemerkt]").innerText(), /Signature/);
    await begutachten({ marke: "VW", modell: "Golf", baujahr: "2019" });
    assert.equal(await page.locator(".kf-paket").getAttribute("data-paket"), "signature", "The package chosen on the website stays selected");
    assert.equal(await preis(), "379 €");
    await weiter("uebersicht");
    assert.equal(await page.locator('main input[type="file"]').count(), 0);
    await page.fill('input[autocomplete="name"]', "Synthetic recovery customer");
    await page.fill('input[autocomplete="email"]', email);
    await page.fill('input[type="date"]', "");
    await page.locator('.kf-consent input[name="datenschutz"]').check();
  };
  const submitTwice = () => page.locator("[data-senden]").evaluate((button) => { button.click(); button.click(); });
  try {
    const before = await evidence();
    await fill();
    await checkReceipt(page,false);
    await submitTwice();
    if (loseResponse) {
      await page.locator(".kf-error").waitFor({ state: "visible" });
      assert.match(await page.locator(".kf-error").innerText(), /noch nicht bestätigt/);
      assert.equal(requests.create, 1, "Synchronous submit lock rejects the doubleclick");
      const requestId = await page.evaluate((key) => sessionStorage.getItem(key), REQUEST_KEY);
      assert.ok(requestId, "The request ID remains after an unconfirmed response");
      await page.reload({ waitUntil: "networkidle" });
      assert.equal(await page.evaluate((key) => sessionStorage.getItem(key), REQUEST_KEY), requestId);
      await fill();
      await submitTwice();
    }
    await page.locator('[data-konfigurator-ergebnis^="WG-"]').waitFor({ state: "visible" });
    // Google liest die Adresszeile mit: Dort darf keine Vorgangsnummer stehen.
    assert.doesNotMatch(page.url(), /WG-/, "The address bar must not contain the booking reference");
    assert.equal(await page.locator('input[type="file"]').count(), 0, "The public confirmation contains no upload");
    const state = await settled(email), rows = state.tables.bookings.filter((row) => row.email === email);
    assert.equal(rows.length, 1);
    await checkReceipt(page,!loseResponse);
    assert.equal(network.length,loseResponse?0:1);
    console.log("TRACK",name,"intercepted",JSON.stringify(network),"externalSent=0","saved=1","generate_lead=conversion="+Number(!loseResponse));
    const row = rows[0];
    assert.equal(row.request_kind, "konfigurator");
    assert.equal(Number(row.total_cents), 37_900);
    assert.equal(state.tables.inbox_messages.filter((item) => String(item.booking_id) === String(row.id)).length, 1);
    assert.equal(state.panelIntakes.filter((item) => item.inquiry.email === email).length, 1, "Website retries reuse one panel handoff");
    assert.equal(state.tables.outbound_queue.filter((item) => item.to_addr === email).length, 0, "Only the panel owns the combined customer receipt");
    assert.equal(requests.create, loseResponse ? 2 : 1);
    assert.equal(requests.photos, 0);
    assert.equal(state.uploads.length, before.uploads.length);
    assert.equal(state.tables.booking_photos.length, before.tables.booking_photos.length);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
    assert.deepEqual(errors, []);
    await page.screenshot({ path: `${output}/${name}-thanks-390.png`, fullPage: true });
    results.push({ scenario: name, passed: true, createRequests: requests.create, panelIntakes: 1, publicUploads: 0,
      evidenceScope: "Actual website RPC and synthetic panel sink; real panel auth/email are covered by panel integration tests" });
  } finally { await context.close(); }
}
try {
  await scenario({ name: "doubleclick-no-photos", loseResponse: false });
  await scenario({ name: "lost-response-reload-replay", loseResponse: true });
} finally {
  await browser.close();
  await writeFile(`${output}/results.json`, JSON.stringify({ results }, null, 2));
}
console.log(JSON.stringify({ passed: results.length, results }, null, 2));
