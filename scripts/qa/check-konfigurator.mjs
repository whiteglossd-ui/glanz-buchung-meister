// Konfigurator (Aufbau nach Lars' Vorlage): kompletter Ablauf im isolierten Prüfserver mit dem Live-Stand der Seite.
// Prüft die Kontrollbeispiele in der echten Oberfläche, sendet je Breite eine Testanfrage in die Testdatenbank
// (Panel-Eingang nachgestellt, nichts verlässt den Lauf) und legt je Schritt ein Bild für 390 und 1366 px ab.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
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
    deviceScaleFactor: 1,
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
  const pick = (name, value) => page.locator(`label:has(input[name="${name}"][value="${value}"])`).first().click();
  const step = (key) => page.waitForSelector(`[data-konfigurator-schritt="${key}"]`, { timeout: 5_000 });
  const next = async (key) => {
    await page.locator("[data-weiter]").click();
    await step(key);
  };
  const pflicht = async () => {
    for (const zeile of ["innen", "aussen", "lack", "felgen"]) await zustand(zeile, "leicht");
  };
  const zustand = (zeile, wert) => page.locator(`[data-zustand="${zeile}/${wert}"]`).click();
  async function luxus(on) {
    const now = (await page.locator("[data-luxus]").getAttribute("aria-checked")) === "true";
    if (now !== on) await page.locator("[data-luxus]").click();
  }
  // Ablauf wie Vorlage: Schritt 1 Zustand (Aufbau, Luxus, Bereiche), Schritt 2 Leistungen (Paket).
  async function configure({ aufbau = "kompakt", lux = false, innen = "leicht", sitze = "leicht", aussen = "leicht", lack = "leicht", felgen = "leicht", tierhaare = "keine", paket }) {
    await page.locator(".kf-steps__btn").first().click();
    await step("zustand");
    await page.locator(`[data-aufbau="${aufbau}"]`).click();
    await luxus(lux);
    await zustand("innen", innen);
    await zustand("sitze", sitze);
    await zustand("tierhaare", tierhaare);
    await zustand("geruch", "keine");
    await zustand("dachhimmel", "keine");
    await zustand("aussen", aussen);
    await zustand("lack", lack);
    await zustand("felgen", felgen);
    await next("leistungen");
    await pick("paket", paket);
  }

  // Seite frisch laden (ohne Paketwahl) und Hydration abwarten: Erst wenn React den Klick übernimmt, steht aria-pressed auf true.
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
  await expectPrice("Start (Einstieg)", "ab 169 €");
  const tabs = await page.locator(".kf-steps__btn").allTextContents();
  if (tabs.join("|") !== "1Zustand|2Leistungen|3Übersicht") problems.push(`${width}px Schrittleiste: ${tabs.join("|")}`);
  else results.push(`${width}px Schrittleiste Zustand · Leistungen · Übersicht`);

  // Pflichtangaben: Ohne eigene Einschätzung geht es nicht weiter, die Seite nennt die offenen Bereiche.
  await page.locator("[data-weiter]").click();
  const offen = await page.locator(".kf-error").innerText({ timeout: 5_000 }).catch(() => "");
  if (!/Innenraum, Außenwäsche, Lack, Felgen/.test(offen) || !(await page.locator('[data-konfigurator-schritt="zustand"]').count()))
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
  const gewaehlt = await page.locator('[data-zustand="innen/mittel"]').getAttribute("aria-pressed");
  if ((await bilder.count()) !== 3 || !geladen || kennzeichen !== 3 || gewaehlt !== "true")
    problems.push(`${width}px Beispielbilder: ${await bilder.count()} Bilder, geladen ${geladen}, ${kennzeichen} Hinweise, Stufe gewählt ${gewaehlt}`);
  else results.push(`${width}px Beispielbilder: drei Bilder mit Hinweis „KI-Beispiel“, Tipp wählt die Stufe`);
  await page.locator('[data-bilder="innen"]').click();

  // Kontrollbeispiele Lars, exakt über die Oberfläche.
  await configure({ paket: "classic" });
  await expectPrice("Classic Kompakt leicht", "169 €");
  await configure({ innen: "mittel", paket: "classic" });
  await expectPrice("Classic + Innen mittel", "229 €");
  await configure({ sitze: "mittel", paket: "classic" });
  await expectPrice("Classic + Sitzflecken (zählt wie Innen mittel)", "229 €");
  await configure({ aussen: "mittel", paket: "classic" });
  await expectPrice("Classic + Außen mittel", "199 €");
  await configure({ aussen: "mittel", felgen: "mittel", paket: "classic" });
  await expectPrice("Classic + Außen und Felgen mittel (zählt einmal)", "199 €");
  await configure({ lack: "unsicher", paket: "signature" });
  await expectPrice("Signature + Lack unsicher", "Richtwert 379 €");
  await configure({ aufbau: "suv", innen: "mittel", aussen: "mittel", lack: "mittel", paket: "signature" });
  await expectPrice("SUV Signature mittel", "649 €");
  await configure({ paket: "ceramic" });
  await expectPrice("Ceramic Kompakt leicht", "899 €");
  await configure({ innen: "mittel", aussen: "mittel", paket: "leasing" });
  await expectPrice("Leasing kompakt mittel", "ab 439 €");
  await configure({ aufbau: "van", innen: "stark", paket: "ceramic" });
  await expectPrice("Transporter + Ceramic + stark", "Preis nach Prüfung");
  // Gegenprüfung Grok, Runde 2 (22.12.2026): Extra auf „stark“, Lack stark ohne Politur.
  await configure({ aufbau: "van", tierhaare: "stark", paket: "ceramic" });
  await expectPrice("Transporter + Ceramic + Tierhaare stark", "Preis nach Prüfung");
  await configure({ lack: "stark", paket: "classic" });
  await expectPrice("Classic + Lack stark", "Richtwert 169 €");
  await configure({ lux: true, paket: "classic" });
  await expectPrice("Luxus", "Preis nach Prüfung");
  await configure({ aufbau: "oldtimer", paket: "signature" });
  await expectPrice("Oldtimer", "Preis nach Prüfung");
  await configure({ innen: "stark", paket: "classic" });
  const guide = await price();
  if (!/^Richtwert \d+ €$/.test(guide ?? "")) problems.push(`${width}px Stark ohne Richtwert: ${guide}`);
  else results.push(`${width}px Stark als Richtwert: ${guide}`);

  // Empfehlung bei Überhang: Classic mit Lederpflege und Alcantara (419 €) kostet mehr als Signature (379 €).
  await configure({ paket: "classic" });
  if (await page.locator("[data-empfehlung]").count()) problems.push(`${width}px Empfehlung ohne Überhang`);
  await pick("extra-lederpflege", "lederpflege");
  await pick("extra-alcantara", "alcantara");
  const rat = await page.locator('[data-empfehlung="signature"]').innerText({ timeout: 5_000 }).catch(() => "");
  if (!/379 €/.test(rat) || !/Nicht dabei: .*Lederpflege/.test(rat)) problems.push(`${width}px Empfehlung Signature fehlt: ${rat}`);
  else results.push(`${width}px Empfehlung Signature bei teurerer Einzelwahl`);
  await passt("Leistungen mit Empfehlung");
  await shot("2b-empfehlung");
  await page.locator("[data-empfehlung-waehlen]").click();
  if (!(await page.locator('input[name="paket"][value="signature"]').isChecked())) problems.push(`${width}px Wechsel zu Signature klappt nicht`);

  // Bilderstrecke: kompletter Ablauf eines typischen Kunden, je Schritt ein Bild. Frisch geladen: noch kein Paket gewählt,
  // der Laufpreis zeigt den Einstieg mit „ab“ (Classic). Ohne Neuladen bliebe das Paket der Kontrollbeispiele gewählt.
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
  await page.fill('input[maxlength="60"] >> nth=0', "Testmarke");
  await page.fill('input[maxlength="60"] >> nth=1', "Modell");
  await expectPrice("Bilderstrecke Zustand (Einstieg mit Tierhaaren)", "ab 259 €");
  await passt("Zustand");
  await shot("1-zustand");
  await next("leistungen");
  await pick("paket", "signature");
  await expectPrice("Bilderstrecke Signature + Tierhaare wenige", "549 €");
  await page.locator('input[name="partner"][value="dellen"]').check();
  await expectPrice("Partnerleistung ändert den Preis nicht", "549 €");
  await passt("Leistungen");
  await shot("2-leistungen");
  await next("uebersicht");
  const total = await page.locator("[data-preis-gesamt]").getAttribute("data-preis-gesamt");
  if (total !== "549 €") problems.push(`${width}px Übersicht Gesamtpreis ${total} statt 549 €`);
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
  if ((await page.locator('[data-partner-zeile="dellen"]').innerText().catch(() => "")).includes("auf Anfrage")) results.push(`${width}px Partnerleistung steht als „auf Anfrage“ in der Übersicht`);
  else problems.push(`${width}px Partnerleistung fehlt in der Übersicht`);
  await passt("Übersicht");
  await shot("3-uebersicht");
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
    Number(eingang.total_cents) !== 54_900 || Number(buchungen[0].total_cents) !== 54_900)
    problems.push(`${width}px Übergabe: ${buchungen.length} Buchungen, ${eingaenge.length} Eingänge, Nummer ${nummer}, ${eingang?.request_kind}, ${eingang?.total_cents} Cent`);
  else results.push(`${width}px Anfrage gespeichert und an das Panel übergeben (Nummer ${nummer}, 549 €)`);
  if (nachher.blocked.length !== vorher.blocked.length) problems.push(`${width}px Unerwarteter Zugriff nach außen: ${nachher.blocked.slice(vorher.blocked.length).join(", ")}`);
  const endPrice = await page.locator("[data-preis-ende]").getAttribute("data-preis-ende").catch(() => null);
  if (endPrice !== "549 €") problems.push(`${width}px Endpreis ${endPrice} statt 549 €`);
  await passt("Bestätigung");
  await shot("6-ergebnis");

  // Keine Centpreise, nur ganze Euro mit 9er-Endung oder „nach Prüfung“.
  const body = await page.locator("main").innerText();
  if (/\d,\d{2}\s?€/.test(body)) problems.push(`${width}px Centbetrag gefunden`);
  // Zeit steht beim Preis (Entscheidung Lars, 23.12.2026), auch in der Bestätigung.
  const endZeit = await page.locator("[data-zeit-ende]").getAttribute("data-zeit-ende").catch(() => null);
  if (endZeit !== "ca. 7–8 Std.") problems.push(`${width}px Zeit in der Bestätigung: ${endZeit}`);
  if (!zeitTexte.some((text) => /Zeit: ca\. 7–8 Std\.|Voraussichtliche Zeit\s*ca\. 7–8 Std\./.test(text))) problems.push(`${width}px Zeit fehlt neben dem Preis`);

  // Etappe 7: Erklärungen und Fotos aus der Panel-Fassung.
  // Ohne Fassung: eigene Fotos der Webseite auf den Paketen, nichts aus der Fassung.
  const fassungElemente = () =>
    page.locator('[data-fassung-text], [data-fassung-faq], img[src^="/api/fassung-bild/"]').count();
  await open("/konfigurator");
  await page.locator('[data-aufbau="kompakt"]').click();
  const ohneZustand = await fassungElemente();
  await pflicht();
  await next("leistungen");
  await pick("paket", "signature");
  const ohneLeistungen = await fassungElemente();
  if ((await page.locator('input[name="paket"] ~ .kf-card__media img[src^="/media/"]').count()) !== 4) problems.push(`${width}px Paketkarten ohne eigene Fotos`);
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
  await shot("7-fassung-zustand");
  await pflicht();
  await next("leistungen");
  await pick("paket", "signature");
  await expectPrice("Mit Fassung-Inhalten Signature Kompakt leicht (Preis unverändert)", "379 €");
  if (!(await alleBilderGeladen())) problems.push(`${width}px Fassung-Fotos in Leistungen laden nicht`);
  const signatureText = await text('[data-option="signature"] .kf-card__text');
  if (!(await zeigt('[data-option="signature"] .kf-card__media img[src^="/api/fassung-bild/"]')) || !signatureText.startsWith("Beispieltext aus der Panel-Fassung"))
    problems.push(`${width}px Signature ohne Fassung-Foto oder -Text: ${signatureText.slice(0, 60)}`);
  if ((await zeigt('[data-option="classic"] img[src^="/api/fassung-bild/"]')) || !(await text('[data-option="classic"] .kf-card__text')).startsWith("Handwäsche"))
    problems.push(`${width}px Classic ohne Fassung-Inhalt nicht eins zu eins`);
  if (!(await zeigt('[data-option="lederpflege"] .kf-card__media img')) || (await text('[data-option="lederpflege"] .kf-card__text')) !== "Reinigung und Pflege von Lederflächen.")
    problems.push(`${width}px Lederpflege: Foto fehlt oder eingebauter Text ersetzt`);
  else results.push(`${width}px Mit Fassung: Paket und Leistung mit Foto, fehlender Text bleibt eingebaut`);
  await shot("8-fassung-leistungen");
  await page.locator("[data-fassung-faq]").scrollIntoViewIfNeeded();
  await page.locator("[data-fassung-faq] summary").first().click();
  if (!(await text("[data-fassung-faq] .kf-faq__item p")).startsWith("Beispielantwort aus der Panel-Fassung")) problems.push(`${width}px FAQ-Antwort öffnet nicht`);
  await shot("9-fassung-faq");
  const src = await page.locator('[data-option="signature"] .kf-card__media img').getAttribute("src");
  const bild = await page.request.get(`${qaBase}${src}`);
  const fehlt = await page.request.get(`${qaBase}/api/fassung-bild/${"0".repeat(64)}`);
  if (bild.status() !== 200 || bild.headers()["content-type"] !== "image/png" || bild.headers()["x-content-type-options"] !== "nosniff" || fehlt.status() !== 404)
    problems.push(`${width}px Bild-Route: ${bild.status()} ${bild.headers()["content-type"]} / unbekannt ${fehlt.status()}`);
  else results.push(`${width}px Bild-Route: geprüftes Foto 200 image/png, unbekannt 404`);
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
