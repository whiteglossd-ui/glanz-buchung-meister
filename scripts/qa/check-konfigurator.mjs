// Preis-Konfigurator: kompletter Ablauf im isolierten Prüfserver mit den heutigen Preisen der Webseite.
// Sendet je Breite eine Testanfrage in die Testdatenbank (Panel-Eingang nachgestellt, nichts verlässt den Lauf)
// und legt Bilder für 390 und 1366 px ab: den Knopf auf der Startseite und jeden Schritt des Rechners.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { prices } from "../../src/data/prices.ts";
import { feiertag } from "../../src/lib/feiertage.mjs";
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
import { qaClientHeaders } from "./client-identity.mjs";
import { cutOffContent } from "./cut-off.mjs";
import { controlBase, qaBase } from "./ports.mjs";

assertIsolatedGithubCi();
assert.equal(process.env.FRONTEND_BASE_URL, qaBase);

const output = ".qa-output/konfigurator";
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const problems = [];
const results = [];

// Werktag in 14 bis 20 Tagen, damit das Datum nie auf ein Wochenende fällt und immer in der Zukunft liegt.
function weekday(offset) {
  const d = new Date(Date.now() + offset * 86_400_000);
  // Auch Feiertage und geschlossene Tage überspringen, wie im Konfigurator.
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6 || feiertag(d.toISOString().slice(0, 10))) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
function saturday() {
  const d = new Date(Date.now() + 14 * 86_400_000);
  while (d.getUTCDay() !== 6) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

async function nachweis() {
  const response = await fetch(controlBase + "/evidence", { signal: AbortSignal.timeout(5_000) });
  assert.equal(response.status, 200);
  return response.json();
}

async function flow(width, height) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    serviceWorkers: "block",
    reducedMotion: "reduce",
    extraHTTPHeaders: qaClientHeaders("responsive", `konfigurator-${width}`),
  });
  // Nur der isolierte Prüfserver ist erreichbar; nichts verlässt diesen Lauf.
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === qaBase ? route.continue() : route.abort(),
  );
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && /hydration|Minified React error/i.test(message.text())) errors.push(message.text());
  });
  const shot = async (name) => {
    // Bild für Bild durch den Rechner, so wie ein Kunde ihn sieht. Ganzseitige Bilder ließen feste Leisten und Texte aus.
    const [top, bottom] = await page.locator(".kf").evaluate((node) => {
      const box = node.getBoundingClientRect();
      return [box.top + scrollY - 90, box.bottom + scrollY];
    });
    const schritt = height - 260;
    for (let i = 0; i === 0 || top + i * schritt + 200 < bottom; i += 1) {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), top + i * schritt);
      await page.waitForTimeout(150);
      await page.screenshot({ path: `${output}/${width}-${name}-${i + 1}.png` });
    }
  };
  // Preis, Adressen und Knöpfe müssen auf jeder Breite ganz im Bild stehen, auch auf kleinen Handys und Tablets.
  const passt = async (label) => {
    const vorher = problems.length;
    for (const breite of width < 640 ? [320, 360, width] : [768, 1024, width]) {
      await page.setViewportSize({ width: breite, height });
      for (const item of await cutOffContent(page, ".kf")) problems.push(`${breite}px ${label}: ${item}`);
    }
    if (problems.length === vorher) results.push(`${width}px ${label}: alles im Bild, auch bei ${width < 640 ? "320 und 360" : "768 und 1024"} px`);
  };
  const attribut = async (name) => (await page.locator(`[${name}]`).getAttribute(name).catch(() => null))?.replaceAll("\u00a0", " ");
  const price = () => attribut("data-laufender-preis");
  const expectPrice = async (label, expected) => {
    try {
      await page.waitForFunction(
        (value) => document.querySelector("[data-laufender-preis]")?.getAttribute("data-laufender-preis")?.replaceAll("\u00a0", " ") === value,
        expected,
        { timeout: 5_000 },
      );
      results.push(`${width}px ${label}: ${expected}`);
    } catch {
      problems.push(`${width}px ${label}: erwartet ${expected}, angezeigt ${await price()}`);
    }
  };
  const pick = (name, value) => page.locator(`label:has(input[name="${name}"][value="${value}"])`).first().click();
  const step = (key) => page.waitForSelector(`[data-konfigurator-schritt="${key}"]`, { timeout: 5_000 });
  const next = async (key) => {
    await page.locator("[data-weiter]").click();
    await step(key);
  };
  const zustand = (zeile, wert) => page.locator(`[data-zustand="${zeile}/${wert}"]`).click();
  async function luxus(on) {
    const now = (await page.locator("[data-luxus]").getAttribute("aria-checked")) === "true";
    if (now !== on) await page.locator("[data-luxus]").click();
  }
  async function configure({ aufbau = "kompakt", lux = false, innen = "leicht", sitze = "leicht", aussen = "leicht", lack = "leicht", tierhaare = "keine", dachhimmel = "keine", paket }) {
    await page.locator(".kf-steps__btn").first().click();
    await step("zustand");
    await page.locator(`[data-aufbau="${aufbau}"]`).click();
    await luxus(lux);
    for (const [zeile, wert] of Object.entries({ innen, sitze, tierhaare, geruch: "keine", dachhimmel, aussen, lack })) await zustand(zeile, wert);
    await next("leistungen");
    await pick("paket", paket);
  }

  // Seite frisch laden (ohne Paketwahl) und Hydration abwarten: Erst wenn React den Klick übernimmt, steht aria-pressed auf true.
  async function open() {
    const response = await page.goto(`${qaBase}/konfigurator`, { waitUntil: "networkidle" });
    assert.equal(response?.status(), 200);
    await bereit();
  }
  async function bereit() {
    await step("zustand");
    for (let tries = 0; ; tries += 1) {
      await page.locator('[data-aufbau="kleinwagen"]').click();
      if ((await page.locator('[data-aufbau="kleinwagen"]').getAttribute("aria-pressed")) === "true") break;
      if (tries > 40) throw new Error(`${width}px Seite reagiert nicht (Hydration)`);
      await page.waitForTimeout(250);
    }
  }
  // Der Knopf auf der Startseite ist der einzige Weg zum Rechner; er führt wirklich dorthin.
  await page.goto(qaBase + "/", { waitUntil: "networkidle" });
  // Cookie-Hinweis ablehnen, damit er auf den Bildern nichts verdeckt.
  await page.getByRole("button", { name: "Ablehnen", exact: true }).click();
  const knopf = page.locator('a[href="/konfigurator"]');
  assert.equal(await knopf.count(), 1, "Genau ein Knopf zum Rechner auf der Startseite");
  assert.equal((await knopf.innerText()).trim(), "Preis berechnen");
  await knopf.evaluate((node) => node.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForTimeout(500);
  for (const item of await cutOffContent(page, "#preise")) problems.push(`${width}px Startseite: ${item}`);
  await page.screenshot({ path: `${output}/${width}-0-knopf.png` });
  await knopf.click();
  await page.waitForURL(qaBase + "/konfigurator");
  await bereit();
  results.push(`${width}px Knopf „Preis berechnen“ führt zum Rechner`);
  await open();
  assert.equal(await page.locator("h1").count(), 1);
  const kopf = await page.evaluate(() => ({
    robots: document.querySelector('meta[name="robots"]')?.getAttribute("content") ?? "",
    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
  }));
  assert.match(kopf.robots, /^noindex/, "Der Rechner läuft erst neben der bestehenden Seite und bleibt aus der Google-Suche");
  assert.equal(kopf.canonical, "https://white-gloss.de/konfigurator");
  await page.locator('[data-aufbau="kompakt"]').click();
  await expectPrice("Start (Einstieg)", `ab ${prices.basis} €`);
  const tabs = await page.locator(".kf-steps__btn").allTextContents();
  if (tabs.join("|") !== "1Zustand|2Leistungen|3Übersicht") problems.push(`${width}px Schrittleiste: ${tabs.join("|")}`);
  else results.push(`${width}px Schrittleiste Zustand · Leistungen · Übersicht`);

  // Heutige Preise der Webseite, geprüft über die Oberfläche.
  await configure({ paket: "classic" });
  await expectPrice("Classic Kompakt", `ab ${prices.basis} €`);
  await configure({ paket: "signature" });
  await expectPrice("Signature Kompakt", `ab ${prices.premium} €`);
  await configure({ paket: "ceramic" });
  await expectPrice("Ceramic Kompakt", `ab ${prices.keramik} €`);
  await configure({ paket: "leasing" });
  await expectPrice("Leasing Kompakt", `ab ${prices.premium} €`);
  await configure({ aufbau: "suv", paket: "classic" });
  await expectPrice("Classic SUV", "ab 186,25 €");
  await configure({ innen: "mittel", paket: "classic" });
  await expectPrice("Classic + Innenraum mittel (Aufpreis offen)", `ab ${prices.basis} €`);
  if (!/Innenraum: Mittel\s*nach Prüfung/.test((await page.locator(".kf-sum__lines").textContent()) ?? "")) problems.push(`${width}px Offener Aufpreis fehlt in der Aufstellung`);
  await configure({ tierhaare: "ja", paket: "classic" });
  await expectPrice("Classic + Tierhaare", `ab ${prices.basis + prices.tierhaar} €`);
  await configure({ dachhimmel: "ja", paket: "classic" });
  await pick("extra-alcantara", "alcantara");
  await expectPrice("Alcantara + Dachhimmel", `Höchstbetrag ${prices.basis + prices.alcantara + prices.dachhimmel} €`);
  await pick("extra-alcantara", "alcantara");
  await configure({ innen: "stark", paket: "classic" });
  await expectPrice("Classic + Innenraum stark", `Richtwert ab ${prices.basis} €`);
  for (const [label, auswahl] of [
    ["Transporter + Ceramic + stark", { aufbau: "van", innen: "stark", paket: "ceramic" }],
    ["Luxus", { lux: true, paket: "classic" }],
    ["Oldtimer", { aufbau: "oldtimer", paket: "signature" }],
  ]) {
    await configure(auswahl);
    await expectPrice(label, "Preis nach Prüfung");
    const zeit = await page.locator(".kf-sum__time").textContent();
    if (zeit?.trim() !== "Dauer nach Prüfung") problems.push(`${width}px ${label} zeigt eine Dauer: ${zeit}`);
  }

  // Bilderstrecke: kompletter Ablauf eines typischen Kunden, je Schritt ein Bild. Frisch geladen: noch kein Paket gewählt,
  // der laufende Preis zeigt den Einstieg mit Classic.
  await open();
  await page.locator('[data-aufbau="kompakt"]').click();
  await zustand("innen", "mittel");
  await zustand("sitze", "leicht");
  await zustand("tierhaare", "ja");
  await zustand("aussen", "leicht");
  await zustand("lack", "mittel");
  await page.fill('input[maxlength="60"] >> nth=0', "Testmarke");
  await page.fill('input[maxlength="60"] >> nth=1', "Modell");
  await expectPrice("Bilderstrecke Zustand (Einstieg mit Tierhaaren)", "ab 248 €");
  await passt("Zustand");
  await shot("1-zustand");
  await next("leistungen");
  await pick("paket", "signature");
  await expectPrice("Bilderstrecke Signature + Tierhaare", "ab 448 €");
  await passt("Leistungen");
  await shot("2-leistungen");
  await next("uebersicht");
  const total = await attribut("data-preis-gesamt");
  if (total !== "ab 448 €") problems.push(`${width}px Übersicht Gesamtpreis ${total} statt ab 448 €`);
  const annahme = await page.locator('input[name="annahme"]').count();
  if (annahme !== 2) problems.push(`${width}px Selbst bringen: ${annahme} Annahmeorte statt 2`);
  await passt("Übersicht mit Selbst bringen");
  await shot("3-uebersicht");
  await page.locator('[data-uebergabe="abholung"]').click();
  const places = await page.locator('.kf-place input[name="abholung"]').count();
  if (places !== 10) problems.push(`${width}px Abholung: ${places} Optionen statt 10 (9 kostenlos, anderer Ort)`);
  const free = await page.locator(".kf-place__price", { hasText: "kostenlos" }).count();
  if (free !== 9) problems.push(`${width}px Abholung: ${free} kostenlose Orte statt 9`);
  else results.push(`${width}px Hol- und Bringservice: 9 kostenlose Orte`);
  await page.locator('[data-option="andere"]').click();
  await page.locator('input[name="abholort"]').waitFor({ timeout: 5_000 }).catch(() => problems.push(`${width}px Anderer Ort: Feld für den Abholort fehlt`));
  await page.locator('[data-option="freudenstadt"]').click();
  await passt("Übersicht mit Abholung");
  await shot("4-uebergabe");
  await page.fill('input[autocomplete="name"]', "Synthetische Prüfanfrage");
  const email = `konfigurator-${width}@example.invalid`;
  await page.fill('input[autocomplete="email"]', email);
  await page.fill('input[type="date"]', saturday());
  await page.locator(".kf-consent input").check();
  await page.locator("[data-senden]").click();
  const weekendError = await page.locator(".kf-error").textContent({ timeout: 5_000 }).catch(() => "");
  if (!/Montag bis Freitag/.test(weekendError ?? "")) problems.push(`${width}px Wochenende nicht abgelehnt: ${weekendError}`);
  else results.push(`${width}px Wochenendtermin abgelehnt`);
  const feiertagsTag = [...Array(360).keys()].map((offset) => new Date(Date.now() + (offset + 2) * 86_400_000)).find((d) => ![0, 6].includes(d.getUTCDay()) && feiertag(d.toISOString().slice(0, 10)));
  await page.fill('input[type="date"]', feiertagsTag.toISOString().slice(0, 10));
  await page.locator("[data-senden]").click();
  if (!/Feiertagen/.test((await page.locator(".kf-error").textContent({ timeout: 5_000 }).catch(() => "")) ?? "")) problems.push(`${width}px Feiertag nicht abgelehnt`);
  else results.push(`${width}px Feiertag als Wunschtermin abgelehnt`);
  await page.fill('input[type="date"]', weekday(14));
  if (width < 640) {
    // Handy: Die Preisleiste (Dock) darf nicht unter der Webseiten-Leiste (Menü · Termin · Kontakt) liegen.
    await page.evaluate(() => {
      const step = document.querySelector(".kf-step");
      if (step) window.scrollTo(0, step.getBoundingClientRect().top + window.scrollY - 80);
    });
    const overlap = await page.evaluate(() => {
      const sum = document.querySelector(".kf-sum")?.getBoundingClientRect();
      const bar = document.querySelector(".mobile-contact")?.getBoundingClientRect();
      if (!sum || !bar || bar.height === 0) return null;
      return sum.bottom - bar.top;
    });
    if (overlap === null) problems.push(`${width}px Preisleiste oder Handy-Leiste fehlt`);
    else if (overlap > 1) problems.push(`${width}px Preisleiste liegt ${Math.round(overlap)} px unter der Handy-Leiste`);
    else results.push(`${width}px Preisleiste frei über der Handy-Leiste`);
  }
  await shot("5-kontakt");
  const vorher = await nachweis();
  await page.locator("[data-senden]").click();
  await page.waitForSelector('[data-konfigurator-ergebnis^="WG-"]', { timeout: 10_000 }).catch(() => {
    problems.push(`${width}px Bestätigung mit Vorgangsnummer fehlt`);
  });
  // Genau eine Buchung und eine Übergabe an das Panel, Preis vom Server gerechnet, kein Zugriff nach außen.
  const nachher = await nachweis();
  const buchungen = nachher.tables.bookings.filter((row) => row.email === email);
  const eingaenge = nachher.panelIntakes.filter((item) => item.inquiry.email === email);
  const nummer = await page.locator("[data-konfigurator-ergebnis]").getAttribute("data-konfigurator-ergebnis").catch(() => null);
  const eingang = eingaenge[0]?.inquiry;
  if (buchungen.length !== 1 || eingaenge.length !== 1 || eingaenge[0].reference !== nummer || eingang.request_kind !== "konfigurator" ||
    Number(eingang.total_cents) !== 44_800 || Number(buchungen[0].total_cents) !== 44_800)
    problems.push(`${width}px Übergabe: ${buchungen.length} Buchungen, ${eingaenge.length} Eingänge, Nummer ${nummer}, ${eingang?.request_kind}, ${eingang?.total_cents} Cent`);
  else results.push(`${width}px Anfrage gespeichert und an das Panel übergeben (Nummer ${nummer}, 448 €)`);
  if (nachher.blocked.length !== vorher.blocked.length) problems.push(`${width}px Unerwarteter Zugriff nach außen: ${nachher.blocked.slice(vorher.blocked.length).join(", ")}`);
  const endPrice = await attribut("data-preis-ende");
  if (endPrice !== "ab 448 €") problems.push(`${width}px Endpreis ${endPrice} statt ab 448 €`);
  await passt("Bestätigung");
  await shot("6-ergebnis");

  if (errors.length) problems.push(`${width}px Fehler im Browser: ${errors.join(" | ").slice(0, 300)}`);
  await context.close();
}

try {
  await flow(390, 844);
  await flow(1366, 900);
} finally {
  await browser.close();
}
await writeFile(`${output}/ergebnis.txt`, [...results, ...problems.map((p) => "FEHLER " + p)].join("\n") + "\n");
for (const line of results) console.log("OK " + line);
if (problems.length) {
  for (const line of problems) console.error("FEHLER " + line);
  process.exit(1);
}
console.log(`KONFIGURATOR ${results.length} Prüfungen bestanden, Bilder in ${output}`);
