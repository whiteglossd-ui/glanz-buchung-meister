// Konfigurator (Aufbau nach Lars' Vorlage): kompletter Ablauf im isolierten Prüfserver mit dem Live-Stand der Seite.
// Prüft die Kontrollbeispiele in der echten Oberfläche, sendet je Breite eine Testanfrage in die Testdatenbank
// (Panel-Eingang nachgestellt, nichts verlässt den Lauf) und legt je Schritt ein Bild für 390 und 1366 px ab.
import assert from "node:assert/strict";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { feiertag } from "../../src/lib/feiertage.mjs";
import { BAUSTEINE } from "../../src/lib/konfigurator-bausteine.mjs";
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
import { qaClientHeaders } from "./client-identity.mjs";
import { cutOffContent } from "./cut-off.mjs";
import { controlBase, qaBase } from "./ports.mjs";

assertIsolatedGithubCi();
assert.equal(process.env.FRONTEND_BASE_URL, qaBase);

const output = ".qa-output/konfigurator";
await mkdir(output, { recursive: true });
let browser = await chromium.launch();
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

async function flow(width, height, versuch = 1) {
  const errors = [];
  let context;
  let page;
  /** Eigener Kontext und damit eigener Seitenprozess. */
  const neueSeite = async () => {
    await context?.close();
    context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
      serviceWorkers: "block",
      reducedMotion: "reduce",
      extraHTTPHeaders: qaClientHeaders("responsive", `konfigurator-${width}`),
    });
    // Nur der isolierte Prüfserver ist erreichbar; nichts verlässt diesen Lauf.
    await context.route("**/*", (route) =>
      new URL(route.request().url()).origin === qaBase ? route.continue() : route.abort(),
    );
    page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error" && /hydration|Minified React error/i.test(message.text())) errors.push(message.text());
    });
  };
  await neueSeite();
  const zeitTexte = [];
  const shot = async (name) => {
    zeitTexte.push(await page.locator(".kf").innerText());
    await page.screenshot({ path: `${output}/${width}-${name}.png`, fullPage: true });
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
  const price = () => page.locator("[data-laufender-preis]").getAttribute("data-laufender-preis");
  const expectPrice = async (label, expected) => {
    try {
      await page.waitForFunction(
        (value) => document.querySelector("[data-laufender-preis]")?.getAttribute("data-laufender-preis") === value,
        expected,
        { timeout: 5_000 },
      );
      results.push(`${width}px ${label}: ${expected}`);
    } catch {
      problems.push(`${width}px ${label}: erwartet ${expected}, angezeigt ${await price()}`);
    }
  };
  /** Baustein an- oder abwählen. */
  const pick = async (id) => {
    await page.locator(`[data-baustein="${id}"]`).evaluate((karte) => { const bereich = karte.closest("details.kf-bereich"); if (bereich) bereich.open = true; });
    await page.locator(`label:has(input[name="baustein"][value="${id}"])`).click();
  };
  const ziel = (key) => page.locator(`[data-ziel="${key}"]`).click();
  const gewaehlt = (id) => page.locator(`[data-baustein="${id}"]`).getAttribute("data-checked");
  const step = (key) => page.waitForSelector(`[data-konfigurator-schritt="${key}"]`, { timeout: 5_000 });
  const next = async (key) => {
    await page.locator("[data-weiter]").click();
    await step(key);
  };
  const pflicht = async () => {
    for (const zeile of ["innen", "sitze", "aussen", "lack", "felgen"]) await zustand(zeile, "leicht");
    await zustand("material", "stoff");
    await zustand("leasing", "nein");
  };
  const zustand = (zeile, wert) => page.locator(`[data-zustand="${zeile}/${wert}"]`).click();
  async function luxus(on) {
    const now = (await page.locator("[data-luxus]").getAttribute("aria-checked")) === "true";
    if (now !== on) await page.locator("[data-luxus]").click();
  }
  // Ablauf wie ein Gutachter: Schritt 1 Auto und Zustand, Schritt 2 Ziel und Bausteine.
  async function configure({ aufbau = "kompakt", lux = false, material = "stoff", tierhaare = "keine", geruch = "keine", dachhimmel = "keine", ziel: wunsch = "alltag", dazu = [], ohne = [], ...stufen }) {
    await page.locator(".kf-steps__btn").first().click();
    await step("zustand");
    await page.locator(`[data-aufbau="${aufbau}"]`).click();
    await luxus(lux);
    for (const zeile of ["innen", "sitze", "aussen", "felgen", "lack"]) await zustand(zeile, stufen[zeile] ?? "leicht");
    for (const [zeile, wert] of Object.entries({ material, tierhaare, geruch, dachhimmel, leasing: "nein" })) await zustand(zeile, wert);
    await next("leistungen");
    await ziel(wunsch);
    for (const id of [...dazu, ...ohne]) await pick(id);
  }

  // Seite frisch laden und Hydration abwarten: Erst wenn React den Klick übernimmt, steht aria-pressed auf true.
  async function open(path = "/konfigurator") {
    const response = await page.goto(`${qaBase}${path}`, { waitUntil: "networkidle" });
    assert.equal(response?.status(), 200);
    await step("zustand");
    for (let tries = 0; ; tries += 1) {
      await page.locator('[data-aufbau="kleinwagen"]').click();
      if ((await page.locator('[data-aufbau="kleinwagen"]').getAttribute("aria-pressed")) === "true") break;
      if (tries > 40) throw new Error(`${width}px Seite reagiert nicht (Hydration)`);
      await page.waitForTimeout(250);
    }
  }
  await open();
  assert.equal(await page.locator("h1").count(), 1);
  const kopf = await page.evaluate(() => ({
    robots: document.querySelector('meta[name="robots"]')?.getAttribute("content") ?? "",
    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
  }));
  assert.doesNotMatch(kopf.robots, /noindex/, "Der Konfigurator ist live und soll gefunden werden");
  assert.equal(kopf.canonical, "https://white-gloss.de/konfigurator");
  await page.locator('[data-aufbau="kompakt"]').click();
  await expectPrice("Start (Einstieg)", "ab 129 €");
  const tabs = await page.locator(".kf-steps__btn").allTextContents();
  if (tabs.join("|") !== "1Zustand|2Leistungen|3Übersicht") problems.push(`${width}px Schrittleiste: ${tabs.join("|")}`);
  else results.push(`${width}px Schrittleiste Zustand · Leistungen · Übersicht`);

  // Pflichtangaben: Ohne eigene Einschätzung geht es nicht weiter, die Seite nennt die offenen Bereiche.
  await page.locator("[data-weiter]").click();
  const offen = await page.locator(".kf-error").innerText({ timeout: 5_000 }).catch(() => "");
  if (!/Innenraum, Sitzbezug, Sitze, Außen, Felgen, Lack, Leasingrückgabe/.test(offen) || !(await page.locator('[data-konfigurator-schritt="zustand"]').count()))
    problems.push(`${width}px Offene Angaben nicht genannt: ${offen}`);
  else results.push(`${width}px Offene Angaben werden vor den Leistungen genannt`);
  // Beispielbilder: aufklappen, jedes Bild geladen und gekennzeichnet, ein Tipp aufs Bild wählt die Stufe.
  await page.locator('[data-bilder="innen"]').click();
  const bilder = page.locator('[data-zeile="innen"] .kf-bild');
  const geladen = await page
    .waitForFunction(() => [...document.querySelectorAll('[data-zeile="innen"] .kf-bild img')].every((img) => img.complete && img.naturalWidth > 0), null, { timeout: 10_000 })
    .then(() => true, () => false);
  const kennzeichen = await page.locator('[data-zeile="innen"] .kf-bild__ki').count();
  await passt("Beispielbilder");
  await shot("0-beispielbilder");
  await bilder.nth(1).click();
  const stufe = await page.locator('[data-zustand="innen/mittel"]').getAttribute("aria-pressed");
  if ((await bilder.count()) !== 3 || !geladen || kennzeichen !== 3 || stufe !== "true")
    problems.push(`${width}px Beispielbilder: ${await bilder.count()} Bilder, geladen ${geladen}, ${kennzeichen} Hinweise, Stufe gewählt ${stufe}`);
  else results.push(`${width}px Beispielbilder: drei Bilder mit Hinweis „KI-Beispiel“, Tipp wählt die Stufe`);
  await page.locator('[data-bilder="innen"]').click();

  // Die Preisreihe läuft in einer frischen Seite: Alle Stillstände des Prüf-Browsers lagen kurz nach der Bildmessung
  // mit wechselnder Breite und Vollseitenbild, in derselben Seite.
  await neueSeite();
  await open();
  await page.locator('[data-aufbau="kompakt"]').click();
  await pflicht();

  // Kontrollbeispiele, exakt über die Oberfläche. Rechnung von Hand steht im Abschlussbericht und in konfigurator.test.ts.
  for (const [label, eingabe, soll] of [
    ["Guter Zustand", {}, "169 €"],
    ["Innen mittel", { innen: "mittel" }, "229 €"],
    ["Sitzflecken: Stufe mittel zählt einmal, dazu Intensivreinigung", { innen: "mittel", sitze: "mittel" }, "289 €"],
    ["Außen und Felgen mittel zählen einmal, Stufe intensiv", { aussen: "mittel", felgen: "mittel" }, "249 €"],
    ["Alles stark mit Tierhaaren und Geruch", { innen: "stark", aussen: "stark", tierhaare: "stark", geruch: "stark" }, "Richtwert 639 €"],
    ["Nur innen, stark", { innen: "stark", ohne: ["aussenwaesche"] }, "Richtwert 229 €"],
    ["SUV, Faktor 1,25", { aufbau: "suv", innen: "mittel" }, "279 €"],
    ["Wie neu", { ziel: "wie_neu" }, "369 €"],
    ["Wie neu, Lack unsicher", { ziel: "wie_neu", lack: "unsicher" }, "Richtwert 369 €"],
    ["Wie neu, Lack stark: 2-Gang-Korrektur", { ziel: "wie_neu", lack: "stark" }, "Richtwert 639 €"],
    ["SUV wie neu, alles mittel", { aufbau: "suv", ziel: "wie_neu", innen: "mittel", aussen: "mittel", lack: "mittel" }, "639 €"],
    ["Mehr Lackglanz", { ziel: "lackglanz" }, "309 €"],
    ["Lack schützen", { ziel: "schutz" }, "199 €"],
    ["Verkauf vorbereiten", { ziel: "verkauf" }, "279 €"],
    ["Leasingrückgabe mittel", { ziel: "leasing", innen: "mittel", aussen: "mittel" }, "ab 439 €"],
    ["Keramik 3 bis 4 Jahre", { dazu: ["keramik"] }, "ab 899 €"],
    ["Keramik 3 bis 4 Jahre, SUV", { aufbau: "suv", dazu: ["keramik"] }, "ab 1.119 €"],
    ["Keramik 3 bis 4 Jahre, Transporter", { aufbau: "van", dazu: ["keramik"] }, "ab 1.389 €"],
    ["Keramik nach Politur: Politur nicht doppelt, Intensiv +60", { ziel: "wie_neu", dazu: ["keramik"] }, "ab 959 €"],
    ["Keramik, Lack mittel", { lack: "mittel", dazu: ["keramik"] }, "ab 979 €"],
    ["Keramik, Lack stark: 3 Stufen", { lack: "stark", dazu: ["keramik"] }, "Richtwert 1.049 €"],
    ["Keramik bis zu 1 Jahr, SUV", { aufbau: "suv", dazu: ["keramik_1"] }, "ab 809 €"],
    ["Keramik braucht die Innenreinigung", { dazu: ["keramik_1"], ohne: ["innenreinigung"] }, "89 €"],
    ["Keramik bis zu 1 Jahr, Innenreinigung inklusive", { dazu: ["keramik_1"] }, "ab 649 €"],
    ["Keramik bis zu 1 Jahr, Transporter", { aufbau: "van", dazu: ["keramik_1"] }, "ab 1.009 €"],
    ["Keramik bis zu 1 Jahr mit Intensiv", { dazu: ["keramik_1", "innen_intensiv"] }, "ab 709 €"],
    ["Keramik 3 bis 4 Jahre mit Leder-Pflege", { material: "leder", dazu: ["keramik", "lederpflege"] }, "ab 1.049 €"],
    ["Keramik 3 bis 4 Jahre mit Kunststoffpflege", { dazu: ["keramik", "kunststoffpflege"] }, "ab 939 €"],
    ["Dachhimmel Standard inklusive", { dachhimmel: "leicht" }, "169 €"],
    ["Dachhimmel mit Flecken", { dachhimmel: "flecken" }, "209 €"],
    ["Alcantara und Dachhimmel, gleiche Fläche einmal", { material: "alcantara", dachhimmel: "flecken", dazu: ["alcantara"] }, "ab 269 €"],
    ["Leder-Reinigung ist inklusive", { material: "leder" }, "169 €"],
    ["Leder-Pflege separat", { material: "leder", dazu: ["lederpflege"] }, "ab 319 €"],
    ["Leder-Farbauffrischung separat", { material: "leder", dazu: ["lederfarbe"] }, "ab 269 €"],
    ["Reparatur steht nicht in der Summe", { dazu: ["lederreparatur"] }, "169 €"],
    ["Transporter mit Keramik, innen stark", { aufbau: "van", innen: "stark", dazu: ["keramik"] }, "Preis nach Prüfung"],
    ["Transporter mit Keramik, Tierhaare extrem", { aufbau: "van", tierhaare: "stark", dazu: ["keramik"] }, "Preis nach Prüfung"],
    ["Luxusfahrzeug", { lux: true }, "Preis nach Prüfung"],
    ["Oldtimer", { aufbau: "oldtimer", ziel: "wie_neu" }, "Preis nach Prüfung"],
  ]) {
    await configure(eingabe);
    await expectPrice(label, soll);
  }

  // Einzelpreise und Namen nach Lars (24.12.2026), direkt von den Karten gelesen.
  const kartenpreise = async (soll) => {
    const ist = {};
    for (const id of Object.keys(soll)) ist[id] = await page.locator(`[data-baustein="${id}"] [data-preis]`).getAttribute("data-preis");
    if (JSON.stringify(ist) !== JSON.stringify(soll)) problems.push(`${width}px Kartenpreise: ${JSON.stringify(ist)} statt ${JSON.stringify(soll)}`);
    else results.push(`${width}px Kartenpreise: ${Object.entries(ist).map(([id, preis]) => `${id} ${preis}`).join(", ")}`);
  };
  await configure({ material: "leder", tierhaare: "leicht", geruch: "deutlich" });
  await kartenpreise({ innenreinigung: "89 €", innen_intensiv: "60 €", tierhaare: "30 €", geruch: "50 €", lederpflege: "ab 149 €", lederfarbe: "ab 99 €",
    aussenwaesche: "39 €", aussen_intensiv: "89 €", politur_einstufig: "129 €", keramik_1: "ab 649 €", keramik: "ab 899 €" });
  const namen = await page.locator('[data-baustein^="keramik"]').allInnerTexts();
  if (!/^Keramik bis zu 1 Jahr/.test(namen[0]?.trim() ?? "") || !/^Keramik 3–4 Jahre/.test(namen[1]?.trim() ?? "") || !namen.every((text) => /2-Stufen-Politur/.test(text) && !/Schicht/i.test(text)))
    problems.push(`${width}px Keramik-Namen: ${namen.map((text) => text.slice(0, 80)).join(" | ")}`);
  else results.push(`${width}px Keramik bis zu 1 Jahr und Keramik 3–4 Jahre, beide mit 2-Stufen-Politur`);
  await configure({ aufbau: "suv" });
  await kartenpreise({ keramik_1: "ab 809 €", keramik: "ab 1.119 €" });
  await configure({ tierhaare: "mittel", geruch: "stark" });
  await kartenpreise({ tierhaare: "60 €", geruch: "Richtwert 99 €" });
  // Die Aufschlüsselung erklärt die 9er-Endung, statt einen Posten „Rundung +1 €“ zu zeigen.
  await configure({});
  const zeilen = (await page.locator("#kf-preis-zeilen").textContent()) ?? "";
  if (/Rundung|128 €/.test(zeilen) || !/Einzelbeträge zusammen\s*167 €\s*Auf die nächste 9 gerundet\s*169 €/.test(zeilen)) problems.push(`${width}px Aufschlüsselung: ${zeilen}`);
  else results.push(`${width}px Aufschlüsselung: 167 € zusammen, auf die nächste 9 gerundet 169 €`);

  // Ratgeber: Empfehlungen aus Zustand und Ziel, jede mit Grund, vorgewählt und abwählbar.
  await configure({ material: "leder", sitze: "mittel", lack: "mittel", ziel: "wie_neu" });
  const rat = await page.locator("[data-empfehlungen] [data-rat]").allInnerTexts();
  const leder = await page.locator('[data-baustein="lederpflege"] [data-rat]').innerText({ timeout: 5_000 }).catch(() => "");
  if (rat.length < 6 || !rat.every((text) => /^Empfohlen, weil .+\.$/.test(text)) || !/Leder/.test(leder)) problems.push(`${width}px Ratgeber: ${rat.join(" | ")}`);
  else results.push(`${width}px Ratgeber: ${rat.length} Empfehlungen, jede mit Grund`);
  await pick("lederpflege");
  if (await gewaehlt("lederpflege")) problems.push(`${width}px Empfehlung lässt sich nicht abwählen`);
  // Außen-Stufe und Politur: Die Politur bringt „intensiv“ mit, zurück auf die normale Wäsche nimmt beide weg.
  await pick("aussenwaesche");
  if ((await gewaehlt("aussen_intensiv")) || (await gewaehlt("politur_einstufig"))) problems.push(`${width}px Normale Wäsche lässt Politur oder Intensiv stehen`);
  await pick("politur_einstufig");
  if (!(await gewaehlt("aussen_intensiv")) || (await gewaehlt("aussenwaesche"))) problems.push(`${width}px Politur bringt Außen intensiv nicht mit`);
  else results.push(`${width}px Politur setzt Außen intensiv voraus, nur eine Außen-Stufe gewählt`);
  await pick("motorraum");
  if (!(await gewaehlt("motorraum"))) problems.push(`${width}px Baustein lässt sich nicht dazunehmen`);
  else results.push(`${width}px Empfehlung abgewählt, anderen Baustein dazugenommen`);
  await page.locator('[data-baustein="motorraum"] summary').click();
  await passt("Ratgeber");
  await shot("2b-ratgeber");
  if (width < 640) {
    await page.locator(".kf-sum__mehr").click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${output}/${width}-2c-aufschluesselung.png` });
    await page.locator(".kf-sum__mehr").click();
  }
  // Bei Stoffsitzen gibt es keine Lederarbeiten, die Seite sagt, warum.
  await configure({});
  const andere = await page.locator("[data-andere-sitze]").allInnerTexts();
  if ((await page.locator('[data-baustein^="leder"]:not([data-baustein="lederreparatur"])').count()) || !/^Nur bei Ledersitzen wählbar: .*Leder-Pflege.*Leder-Farbauffrischung/.test(andere.join(" ")))
    problems.push(`${width}px Lederarbeiten bei Stoffsitzen: ${andere.join(" | ")}`);
  else results.push(`${width}px ${andere.join(" ")}`);
  // Keramik enthält Reinigung und Politur: Karten zeigen „inklusive“.
  await pick("keramik_1");
  for (const id of ["innenreinigung", "aussen_intensiv", "politur_mehrstufig"])
    if ((await page.locator(`[data-baustein="${id}"] [data-preis]`).getAttribute("data-preis")) !== "inklusive") problems.push(`${width}px ${id} bei Keramik nicht inklusive`);
  await shot("2d-keramik");
  // Luxus: Rückruf statt Festpreis, keine Beträge, Telefonnummer ist Pflicht.
  await configure({ lux: true });
  await next("uebersicht");
  await page.fill('input[autocomplete="name"]', "Synthetische Prüfanfrage");
  await page.fill('input[autocomplete="email"]', "luxus@example.invalid");
  await page.locator(".kf-consent input").check();
  const knopf = await page.locator("[data-senden]").innerText();
  await page.locator("[data-senden]").click();
  const rueckruf = await page.locator(".kf-error").innerText({ timeout: 5_000 }).catch(() => "");
  const betraege = (await page.locator(".kf-bill").innerText()).match(/\d €/g);
  if (knopf !== "Rückruf anfordern" || !/zurückrufen/.test(rueckruf) || betraege) problems.push(`${width}px Luxus: Knopf ${knopf}, Hinweis ${rueckruf}, Beträge ${betraege}`);
  else results.push(`${width}px Luxus: Rückruf statt Festpreis, Telefonnummer Pflicht, keine Beträge`);
  await passt("Rückruf");
  await shot("4-rueckruf");

  // Bilderstrecke: kompletter Ablauf eines typischen Kunden, je Schritt ein Bild, frisch geladen.
  await open();
  await page.locator(".kf-steps__btn").first().click();
  await step("zustand");
  await page.locator('[data-aufbau="kompakt"]').click();
  await luxus(false);
  await zustand("innen", "mittel");
  await zustand("sitze", "leicht");
  await zustand("tierhaare", "leicht");
  await zustand("aussen", "leicht");
  await zustand("lack", "mittel");
  await zustand("felgen", "leicht");
  await expectPrice("Zustand mit offenen Angaben (Einstieg)", "ab 219 €");
  await zustand("material", "stoff");
  await zustand("leasing", "nein");
  await page.fill('input[maxlength="60"] >> nth=0', "Testmarke");
  await page.fill('input[maxlength="60"] >> nth=1', "Modell");
  await expectPrice("Bilderstrecke Zustand mit Tierhaaren", "219 €");
  await passt("Zustand");
  await shot("1-zustand");
  await next("leistungen");
  await ziel("wie_neu");
  await expectPrice("Bilderstrecke wie neu mit Tierhaaren", "529 €");
  await page.locator('input[name="partner"][value="dellen"]').check();
  await expectPrice("Partnerleistung ändert den Preis nicht", "529 €");
  await passt("Leistungen");
  await shot("2-leistungen");
  await next("uebersicht");
  const total = await page.locator("[data-preis-gesamt]").getAttribute("data-preis-gesamt");
  if (total !== "529 €") problems.push(`${width}px Übersicht Gesamtpreis ${total} statt 529 €`);
  // Übergabe steht in der Übersicht (Planung Lars), Kontakt am Ende.
  const annahme = await page.locator('input[name="annahme"]').count();
  if (annahme !== 2) problems.push(`${width}px Selbst bringen: ${annahme} Annahmeorte statt 2`);
  await passt("Übersicht mit Selbst bringen");
  await page.locator('[data-uebergabe="abholung"]').click();
  const places = await page.locator('.kf-place input[name="abholung"]').count();
  if (places !== 10) problems.push(`${width}px Abholung: ${places} Optionen statt 10 (9 kostenlos, anderer Ort)`);
  const free = await page.locator(".kf-place__price", { hasText: "kostenlos" }).count();
  if (free !== 9) problems.push(`${width}px Abholung: ${free} kostenlose Orte statt 9`);
  else results.push(`${width}px Hol- und Bringservice: 9 kostenlose Orte`);
  await page.locator('[data-option="freudenstadt"]').click();
    const uebergabe = await page.locator("[data-uebergabe-zeile]").innerText();
  if (!/Freudenstadt/.test(uebergabe) || !/kostenlos/.test(uebergabe)) problems.push(`${width}px Übersicht ohne Übergabe: ${uebergabe}`);
  if ((await page.locator('.kf-bill [data-zeile-preis="dellen"]').innerText().catch(() => "")).includes("auf Anfrage")) results.push(`${width}px Partnerleistung steht als „auf Anfrage“ in der Übersicht`);
  else problems.push(`${width}px Partnerleistung fehlt in der Übersicht`);
  await passt("Übersicht");
  await shot("3-uebersicht");
  await page.fill('input[autocomplete="name"]', "Synthetische Prüfanfrage");
  const email = `konfigurator-${width}-${versuch}@example.invalid`;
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
    Number(eingang.total_cents) !== 52_900 || Number(buchungen[0].total_cents) !== 52_900)
    problems.push(`${width}px Übergabe: ${buchungen.length} Buchungen, ${eingaenge.length} Eingänge, Nummer ${nummer}, ${eingang?.request_kind}, ${eingang?.total_cents} Cent`);
  else results.push(`${width}px Anfrage gespeichert und an das Panel übergeben (Nummer ${nummer}, 529 €)`);
  if (nachher.blocked.length !== vorher.blocked.length) problems.push(`${width}px Unerwarteter Zugriff nach außen: ${nachher.blocked.slice(vorher.blocked.length).join(", ")}`);
  const endPrice = await page.locator("[data-preis-ende]").getAttribute("data-preis-ende").catch(() => null);
  if (endPrice !== "529 €") problems.push(`${width}px Endpreis ${endPrice} statt 529 €`);
  await passt("Bestätigung");
  await shot("6-ergebnis");

  // Keine Centpreise, nur ganze Euro mit 9er-Endung oder „nach Prüfung“.
  const body = await page.locator("main").innerText();
  if (/\d,\d{2}\s?€/.test(body)) problems.push(`${width}px Centbetrag gefunden`);
  // Keine Arbeitszeiten und keine Pakete im ganzen Ablauf (Entscheidung Lars, 23.12.2026).
  for (const text of zeitTexte) {
    const zeit = text.match(/.{0,30}(?:\d\s*(?:Std|h\b|Stunden|Minuten)|Arbeitszeit|Voraussichtliche Zeit|Dauer\b).{0,20}/i);
    if (zeit) problems.push(`${width}px Zeitangabe gefunden: ${zeit[0]}`);
    const paket = text.match(/.{0,30}(?:\bPaket|Classic|Signature|Ceramic).{0,20}/);
    if (paket) problems.push(`${width}px Paket im Konfigurator: ${paket[0]}`);
  }
  results.push(`${width}px ${zeitTexte.length} Ansichten auf Zeiten und Pakete geprüft`);

  // Etappe 7: Erklärungen und Fotos aus der Panel-Fassung.
  // Ohne Fassung: eigene Fotos der Webseite auf den Paketen, nichts aus der Fassung.
  const fassungElemente = () =>
    page.locator('[data-fassung-text], [data-fassung-faq], img[src^="/api/fassung-bild/"]').count();
  await open("/konfigurator");
  await page.locator('[data-aufbau="kompakt"]').click();
  const ohneZustand = await fassungElemente();
  await pflicht();
  await next("leistungen");
  const ohneLeistungen = await fassungElemente();
  if ((await page.locator('[data-baustein] img[src^="/media/customer-photos/"]').count()) < 5) problems.push(`${width}px Bausteine ohne eigene Fotos`);
  if (ohneZustand || ohneLeistungen) problems.push(`${width}px Ohne Fassung: ${ohneZustand + ohneLeistungen} Fassung-Elemente gefunden`);
  else results.push(`${width}px Ohne Fassung nur eingebaute Texte und Bilder`);
  // Mit Probe-Inhalten (nur Prüfserver): so sieht eine veröffentlichte Fassung mit Texten und Fotos aus.
  await open("/konfigurator?probe=fassung");
  await page.locator('[data-aufbau="kompakt"]').click();
  const alleBilderGeladen = async () => {
    await page.evaluate(() => document.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = "eager"; }));
    return page
      .waitForFunction(() => [...document.querySelectorAll('img[src^="/api/fassung-bild/"]')].every((img) => img.complete && img.naturalWidth > 0), null, { timeout: 10_000 })
      .then(() => true, () => false);
  };
  const text = (selector) => page.locator(selector).first().innerText().catch(() => "");
  const zeigt = (selector) => page.locator(selector).count();
  if (!(await alleBilderGeladen())) problems.push(`${width}px Fassung-Fotos im Zustand laden nicht`);
  if (!(await zeigt('[data-zeile="innen"] .kf-cond__name--foto img[src^="/api/fassung-bild/"]'))) problems.push(`${width}px Innenraum ohne Fassung-Foto`);
  if (!(await text('[data-zeile="innen"] [data-fassung-text]')).startsWith("Beispieltext aus der Panel-Fassung")) problems.push(`${width}px Innenraum ohne Fassung-Text`);
  if (!(await zeigt('[data-zeile="tierhaare"] .kf-cond__name--foto img[src^="/api/fassung-bild/"]')) || (await zeigt('[data-zeile="tierhaare"] [data-fassung-text]')))
    problems.push(`${width}px Tierhaare: Foto fehlt oder Text ohne Fassung-Text`);
  if (await zeigt('[data-zeile="sitze"] img[src^="/api/fassung-bild/"]')) problems.push(`${width}px Sitzflecken mit Fassung-Foto (hat keinen Eintrag)`);
  else results.push(`${width}px Mit Fassung: Zustand mit Foto und Erklärung (Innenraum, Tierhaare)`);
  // Etappe 7T: Seitentexte, Abschnitts-Tipp und FAQ aus der Fassung; FAQPage-Markup nur bei echter (live) Fassung.
  const hero = await text(".hero__lead");
  const tipp = await text(".kf-abschnitt .kf-cond__hint");
  const faqZahl = await zeigt("[data-fassung-faq] .kf-faq__item");
  const faqMarkup = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) => nodes.some((node) => node.textContent?.includes("FAQPage")));
  if (!hero.startsWith("Beispieltext aus der Panel-Fassung") || !tipp.startsWith("Tipp: Beispieltext") || faqZahl !== 1 || faqMarkup)
    problems.push(`${width}px Fassung-Texte/FAQ: Einleitung „${hero.slice(0, 40)}“, Tipp „${tipp.slice(0, 40)}“, FAQ ${faqZahl}, FAQPage-Markup ${faqMarkup}`);
  else results.push(`${width}px Mit Fassung: Einleitung, Abschnitts-Tipp und FAQ aus der Fassung, kein FAQPage-Markup für Beispiele`);
  if (!(await text('[data-zeile="lack"] .kf-cond__hint')).startsWith("Beispieltext aus der Panel-Fassung")) problems.push(`${width}px Frage zum Lack ohne Fassung-Text`);
  await shot("7-fassung-zustand");
  await pflicht();
  await next("leistungen");
  await ziel("wie_neu");
  await expectPrice("Mit Fassung-Inhalten wie neu (Preis unverändert)", "369 €");
  if (!(await alleBilderGeladen())) problems.push(`${width}px Fassung-Fotos in Leistungen laden nicht`);
  // Nicht empfohlene Bausteine liegen in zugeklappten Bereichen. Öffnen, sonst liefert innerText nichts.
  for (const bereich of await page.locator("details.kf-bereich > summary").all())
    if (!(await bereich.evaluate((summary) => summary.parentElement.open))) await bereich.click();
  const motorraum = await text('[data-baustein="motorraum"] .kf-card__text');
  if (!(await zeigt('[data-baustein="motorraum"] img[src^="/api/fassung-bild/"]')) || !motorraum.startsWith("Beispieltext aus der Panel-Fassung"))
    problems.push(`${width}px Motorraum ohne Fassung-Foto oder -Text: ${motorraum.slice(0, 60)}`);
  if (!(await zeigt('[data-baustein="kunststoffpflege"] img[src^="/api/fassung-bild/"]')) || (await text('[data-baustein="kunststoffpflege"] .kf-card__text')) !== BAUSTEINE.find((b) => b.id === "kunststoffpflege").text)
    problems.push(`${width}px Kunststoffpflege: Foto fehlt oder eingebauter Text ersetzt`);
  if (!(await text('[data-ziel="alltag"]')).includes("Beispieltext aus der Panel-Fassung")) problems.push(`${width}px Ziel ohne Fassung-Text`);
  else results.push(`${width}px Mit Fassung: Bausteine und Ziel mit Text und Foto, fehlender Text bleibt eingebaut`);
  await shot("8-fassung-leistungen");
  await page.locator("[data-fassung-faq]").scrollIntoViewIfNeeded();
  await page.locator("[data-fassung-faq] summary").first().click();
  if (!(await text("[data-fassung-faq] .kf-faq__item p")).startsWith("Beispielantwort aus der Panel-Fassung")) problems.push(`${width}px FAQ-Antwort öffnet nicht`);
  await shot("9-fassung-faq");
  const src = await page.locator('[data-baustein="motorraum"] img').getAttribute("src");
  const bild = await page.request.get(`${qaBase}${src}`);
  const fehlt = await page.request.get(`${qaBase}/api/fassung-bild/${"0".repeat(64)}`);
  if (bild.status() !== 200 || bild.headers()["content-type"] !== "image/png" || bild.headers()["x-content-type-options"] !== "nosniff" || fehlt.status() !== 404)
    problems.push(`${width}px Bild-Route: ${bild.status()} ${bild.headers()["content-type"]} / unbekannt ${fehlt.status()}`);
  else results.push(`${width}px Bild-Route: geprüftes Foto 200 image/png, unbekannt 404`);
  if (errors.length) problems.push(`${width}px Fehler im Browser: ${errors.join(" | ").slice(0, 300)}`);
  await context.close();
}

/** Rechenzeit aller Chromium-Prozesse in Hundertstelsekunden, null außerhalb von Linux. */
async function rechenzeit() {
  let summe = null;
  for (const pid of await readdir("/proc").catch(() => [])) {
    if (!/^\d+$/.test(pid) || !(await readFile(`/proc/${pid}/cmdline`, "utf8").catch(() => "")).includes("--type=renderer")) continue;
    const felder = (await readFile(`/proc/${pid}/stat`, "utf8").catch(() => "")).split(") ")[1]?.split(" ");
    if (felder) summe = (summe ?? 0) + Number(felder[11]) + Number(felder[12]);
  }
  return summe;
}

// Bricht ein Ablauf ab, bleiben die bisherigen Ergebnisse, ein Bild und der Zustand der Seite als Nachweis erhalten.
// Rückgabe true nur, wenn der Prüf-Browser selbst steht: weder Skript noch Bildtakt antworten und der Renderer
// rechnet dabei nicht. Eine Endlosschleife der Seite verbraucht Rechenzeit und gilt damit immer als Fehler.
async function sichern(error) {
  problems.push(`Abbruch nach „${results.at(-1) ?? "Start"}“: ${String(error?.message ?? error).split("\n")[0]}`);
  let steht = false;
  for (const page of browser.contexts().flatMap((context) => context.pages())) {
    const grenze = (arbeit) => Promise.race([arbeit, new Promise((fertig) => setTimeout(fertig, 5_000, "keine Antwort"))]).catch((e) => e.message);
    const vorher = await rechenzeit();
    const skript = await grenze(page.evaluate(() => [location.pathname, document.visibilityState, scrollY, document.getAnimations().length].join(" | ")));
    const bildtakt = await grenze(page.evaluate(() => new Promise((fertig) => requestAnimationFrame(() => fertig("läuft")))));
    const nachher = await rechenzeit();
    const verbraucht = vorher === null || nachher === null ? null : nachher - vorher;
    problems.push(`Seite beim Abbruch: Skript ${skript}, Bildtakt ${bildtakt}, Rechenzeit ${verbraucht === null ? "unbekannt" : `${verbraucht / 100} s in 10 s`}`);
    steht ||= skript === "keine Antwort" && bildtakt === "keine Antwort" && verbraucht !== null && verbraucht < 100;
    await grenze(page.screenshot({ path: `${output}/abbruch.png` }));
  }
  return steht;
}

// Der Prüf-Chromium 151 blieb auf dem GitHub-Runner in mehreren Läufen ganz stehen, an wechselnden Stellen und ohne
// Rechenlast (Ursache im Browser nicht bewiesen, siehe PR-Text). Dann wird die Breite
// einmal komplett in einem frischen Browser wiederholt, mit allen Prüfungen. Ein zweiter Stillstand ist ein Fehler.
for (const [width, height] of [[390, 844], [1366, 900]]) {
  const stand = [results.length, problems.length];
  try {
    await flow(width, height);
  } catch (error) {
    if (!(await sichern(error)) || problems.length !== stand[1] + 2) break;
    for (const line of problems.splice(stand[1])) console.warn(`WIEDERHOLUNG ${width}px, Prüf-Browser stand still: ${line}`);
    results.length = stand[0];
    await Promise.race([browser.close(), new Promise((fertig) => setTimeout(fertig, 5_000))]);
    browser = await chromium.launch();
    try {
      await flow(width, height, 2);
    } catch (zweiter) {
      await sichern(zweiter);
      break;
    }
  }
}
await Promise.race([browser.close(), new Promise((fertig) => setTimeout(fertig, 5_000))]);
await writeFile(`${output}/ergebnis.txt`, [...results, ...problems.map((p) => "FEHLER " + p)].join("\n") + "\n");
for (const line of results) console.log("OK " + line);
if (problems.length) {
  for (const line of problems) console.error("FEHLER " + line);
  process.exit(1);
}
console.log(`KONFIGURATOR ${results.length} Prüfungen bestanden, Bilder in ${output}`);
// Ein stehengebliebener Browser darf das Ende der bestandenen Prüfung nicht aufhalten.
process.exit(0);
