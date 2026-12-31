// Preise und Fotos aus dem Panel: Prüfung am isolierten Prüfserver, das Panel ist nachgestellt.
// 1. Heutige Preise veröffentlicht: Jede Seite bleibt Zeichen für Zeichen gleich.
// 2. Testpreise veröffentlicht: Webseite, Rechner und KI-Textdateien zeigen sie, kein alter Preis bleibt stehen.
// 3. Fotos ausgetauscht: gleiche Adressen, gleiche Maße, gleiche Position und Größe auf der Seite.
// 4. Texte, Google-Angaben, Fragen, Öffnungszeiten, Abholorte, Zusätze und Express des Konfigurators geändert: Server und Browser zeigen dasselbe.
// Läuft als letzte Prüfung, weil danach die Testpreise gelten. Bilder für 390 und 1366 px, vorher und nachher.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import sharp from "sharp";
import { fahrzeugliste } from "../../src/lib/fahrzeugliste.mjs";
import { ANGEBOT_V10 } from "../../src/lib/konfigurator-angebot.mjs";
import { PRICE_MODEL_V10 } from "../../src/lib/price-engine-v10.mjs";
import { PANEL_STAND } from "../../src/data/panel-stand.generated.ts";
import { faqs } from "../../src/data/site.ts";
import { panelFrageId } from "../../src/lib/panel-inhalte.server.ts";
import plaetze from "../../src/data/foto-plaetze.generated.json" with { type: "json" };
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
import { qaClientHeaders } from "./client-identity.mjs";
import { bedienung } from "./konfigurator-ablauf.mjs";
import { controlBase, qaBase } from "./ports.mjs";

assertIsolatedGithubCi();
assert.equal(process.env.FRONTEND_BASE_URL, qaBase);

const output = ".qa-output/panel-preise";
await mkdir(output, { recursive: true });
const headers = qaClientHeaders("responsive", "panel-preise");
const SEITEN = [
  "/", "/preise", "/konfigurator", "/leistungen", "/leistungen/fahrzeugaufbereitung", "/leistungen/leasingrueckgabe",
  "/leistungen/keramikversiegelung", "/leistungen/innenraumreinigung", "/pakete/classic", "/pakete/signature", "/pakete/ceramic", "/pakete/high-end",
  "/freudenstadt-lossburg", "/faq", "/ratgeber", "/kontakt", "/abholservice/horb-am-neckar", "/llms.txt", "/llms-full.txt",
];
// Beträge, die es heute auf keiner Seite gibt.
const TESTMODELL = structuredClone(PRICE_MODEL_V10);
for (const [key, preis] of Object.entries({ classic: 159, signature: 399, ceramic: 629, high_end: 1229 }))
  TESTMODELL.packages[key].basePriceEur = preis;
TESTMODELL.extras.geruch.stages.deutlich = 60;
TESTMODELL.extras.lederpflege.priceEur = 160;
const NEUE_KARTENPREISE = ["159 €", "399 €", "629 €", "1.229 €"];
// Einzelpreise aus dem zweiten Kanal: Lederreparatur.
const EINZELPREISE = { naht: 163 };
const ALT = /(?<![\d.,])(?:169|379|599|1\.199|349|899)(?:,00)?(?:\s|&nbsp;)?€/;
const problems = [], results = [];

async function seite(path) {
  const response = await fetch(qaBase + path, { headers, signal: AbortSignal.timeout(20_000) });
  assert.equal(response.status, 200, path);
  // Nonce und Zeitangaben sind bei jedem Abruf neu und gehören nicht zum Inhalt.
  return (await response.text())
    .replace(/nonce="[^"]*"/g, "").replace(/(property="csp-nonce" content=")[^"]*/g, "$1").replace(/nonce-[\w+/=]+/g, "").replace(/\b1[6-9]\d{11}\b/g, "ZEIT");
}
/** Der Konfigurator trägt zusätzlich die Freigabe-Nummer in seinen Daten. Dort zählt, was auf der Seite steht. */
const sichtbar = (path, html) => (path === "/konfigurator" ? html.replace(/<script\b[\s\S]*?<\/script>/g, "") : html)
  .replace(/Freigabe \d+, \d{4}-\d{2}-\d{2}/g, "Freigabe")
  .replace(/Stand \d{2}\.\d{2}\.\d{4}/g, "Stand");
const alle = async () => Object.fromEntries(await Promise.all(SEITEN.map(async (path) => [path, await seite(path)])));
const PANEL = PANEL_STAND;
async function veroeffentlichen(revision, priceModel, preise = {}, fotos = {}, webseiteFotos = {}, inhalte = {}, angebot = ANGEBOT_V10, texte = [], karten = [], faq = []) {
  const response = await fetch(controlBase + "/control", {
    method: "POST",
    body: JSON.stringify({
      webseiteFotos,
      webseiteLive: { revision, publishedAt: "2026-12-22T21:00:00.000Z", preise, fotos },
      preisFassung: { revision, payloadHash: "a".repeat(64), publishedAt: "2026-12-22T21:00:00.000Z", priceModel, karten, texte, faq, inhalte, angebot },
    }),
    signal: AbortSignal.timeout(5_000),
  });
  assert.equal(response.status, 200);
  // Die Webseite fragt jede Minute und meldet danach die gezeigte Fassung zurück.
  for (const ende = Date.now() + 140_000; ; await new Promise((resolve) => setTimeout(resolve, 1_000))) {
    const evidence = await (await fetch(controlBase + "/evidence", { signal: AbortSignal.timeout(5_000) })).json();
    if (evidence.webseiteRevision === revision && evidence.preisRevision === revision) {
      await new Promise((resolve) => setTimeout(resolve, 1_000));
      return;
    }
    if (Date.now() > ende) throw new Error(`Webseite hat Fassung ${revision} nicht übernommen (gemeldet: ${evidence.webseiteRevision}, Preise ${evidence.preisRevision})`);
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
      await page.locator('main a[href="/konfigurator"]:visible').first().click();
      await page.waitForURL(qaBase + "/konfigurator");
      await page.waitForSelector('[data-konfigurator-schritt="zustand"]');
      const ablauf = bedienung(page);
      await ablauf.begutachten();
      const karten = (await ablauf.kartenpreise()).map((preis) => preis?.replaceAll("\u00a0", " "));
      if (JSON.stringify(karten) !== JSON.stringify(NEUE_KARTENPREISE)) problems.push(`${width}px Konfigurator zeigt ${karten.join(", ")} statt ${NEUE_KARTENPREISE.join(", ")}`);
      else results.push(`${width}px Konfigurator rechnet mit ${karten.join(", ")}`);
      await texte("/konfigurator");
      await page.screenshot({ path: `${output}/${width}-rechner-${stand}.png` });
    }
    if (errors.length) problems.push(`${width}px ${stand}: Fehler im Browser: ${errors.join(" | ").slice(0, 400)}`);
    await context.close();
  }
}

// Startbilder (Text darauf), Eigene Arbeiten und ein Leistungsbild.
const FOTOS = ["start-handy", "start-computer", "arbeit-02", "lack"];
async function lage(stand) {
  const result = {};
  for (const [width, height] of [[390, 844], [1366, 900]]) {
    const context = await browser.newContext({
      viewport: { width, height }, deviceScaleFactor: 2, serviceWorkers: "block", reducedMotion: "reduce", extraHTTPHeaders: headers,
    });
    await context.route("**/*", (route) => new URL(route.request().url()).origin === qaBase ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto(qaBase + "/", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Ablehnen", exact: true }).click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${output}/${width}-startseite-${stand}.png` });
    result[width] = await page.evaluate(() => ({
      hoehe: document.documentElement.scrollHeight,
      bilder: [...document.querySelectorAll('img[src^="/media/"]')].map((img) => {
        const box = img.getBoundingClientRect();
        return [img.getAttribute("src"), Math.round(box.left), Math.round(box.top + scrollY), Math.round(box.width), Math.round(box.height)];
      }),
    }));
    result[`texte${width}`] = await page.locator('img[src^="/media/dark/customer-selection/own-02"]').evaluateAll((items) => items.map((img) => img.alt).filter(Boolean));
    await context.close();
  }
  return result;
}
async function fotosPruefen() {
  const vorher = await lage("fotos-heute");
  const foto = new Uint8Array(await sharp(Buffer.from(
    `<svg width="2000" height="1400"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#e8c66a"/><stop offset="1" stop-color="#2f6f8f"/></linearGradient></defs><rect width="2000" height="1400" fill="url(#g)"/><circle cx="1000" cy="700" r="380" fill="none" stroke="#fff" stroke-width="40"/><text x="1000" y="760" font-size="170" font-family="sans-serif" text-anchor="middle" fill="#fff">TESTFOTO</text></svg>`,
  )).jpeg({ quality: 88 }).toBuffer());
  const sha256 = createHash("sha256").update(foto).digest("hex");
  await veroeffentlichen(3, TESTMODELL, EINZELPREISE,
    Object.fromEntries(FOTOS.map((key) => [key, { sha256, fokus: [50, 50], alt: "Testfoto aus dem Panel" }])),
    { [sha256]: Buffer.from(foto).toString("base64") });
  for (const key of FOTOS) {
    for (const [path, [width, height]] of Object.entries(plaetze[key].dateien)) {
      const response = await fetch(qaBase + path, { headers, signal: AbortSignal.timeout(20_000) });
      const info = await sharp(Buffer.from(await response.arrayBuffer())).metadata();
      if (response.status !== 200 || info.width !== width || info.height !== height) problems.push(`${path}: ${response.status}, ${info.width}×${info.height} statt ${width}×${height}`);
      else if (response.headers.get("cache-control") !== "public, max-age=300, must-revalidate") problems.push(`${path}: eingebautes Foto statt des neuen`);
    }
    results.push(`${key}: neues Foto unter allen Adressen, Maße gleich`);
  }
  const nachher = await lage("fotos-neu");
  for (const width of [390, 1366]) {
    if (JSON.stringify(nachher[width]) === JSON.stringify(vorher[width])) results.push(`${width}px Startseite: Aufbau mit neuen Fotos gleich (${nachher[width].bilder.length} Bilder)`);
    else problems.push(`${width}px Startseite: Aufbau hat sich mit neuen Fotos verändert`);
    if (nachher[`texte${width}`].some((text) => text !== "Testfoto aus dem Panel")) problems.push(`${width}px: alte Bildbeschreibung: ${nachher[`texte${width}`]}`);
  }
}

// Vertrag v3: geänderte Texte, Google-Angaben, Fragen, Öffnungszeiten und Abholorte aus dem Panel.
const seo = (path) => ({ path, title: "Prüftitel ab {preis:ceramic}", description: "Prüfbeschreibung aus dem Panel, lang genug für die Webseite und für Google." });
const zeit = (day, opens = "09:00", closes = "17:00") => ({ day, label: day, closed: !opens, opens, closes, phoneReachable: true, note: null });
// Konfigurator: Preis und Text eines Zusatzes, ein Express-Preis und eine Frage, im Panel geändert (Fassung v5).
const FRAGE = "Prüftext: Wie sieht dein Innenraum aus?", MOTORRAUM = "Prüftext: Motorraum reinigen.";
const INHALTE = {
  oeffnungszeiten: { geaendert: true, week: [zeit("mo"), zeit("di"), zeit("mi", "09:00", "16:00"), zeit("do"), zeit("fr"), zeit("sa", null, null), zeit("so", null, null)], specialDays: [] },
  abholorte: { geaendert: true, orte: [{ id: "freudenstadt", label: "Freudenstadt" }, { id: "nagold", label: "Nagold" }] },
  leistungen: [{ id: "lederpflege", geaendert: true, label: "Lederpflege", summary: "Prüfeinleitung Leder.", body: "Prüfabsatz eins.\n\nPrüfabsatz zwei.", seo: seo("/leistungen/lederpflege") }],
  ortsseiten: [{ id: "nagold", geaendert: true, intro: "Prüfeinleitung Nagold.", body: "Prüftext Nagold.", seo: seo("/abholservice/nagold") }],
  seiten: [{ id: "faq", geaendert: true, title: "Prüfüberschrift Fragen", body: "Prüfeinleitung Fragen.", seo: seo("/faq") }],
  faq: [
    { id: panelFrageId(faqs[0].q), geaendert: true, frage: "Geänderte Prüffrage?", antwort: "Geänderte Prüfantwort.", seiten: ["/faq"] },
    { id: "neu-1", geaendert: true, frage: "Neue Prüffrage?", antwort: "Neue Prüfantwort.", seiten: ["/faq"] },
    { id: "neu-2", geaendert: false, frage: "Nie zeigen?", antwort: "Unveränderter Eintrag darf nie erscheinen.", seiten: ["/faq"] },
  ],
  bausteine: [], dauer: {},
};
const ERWARTET = {
  "/faq": ["Prüftitel ab 629 €", "Prüfüberschrift Fragen", "Prüfeinleitung Fragen.", "Geänderte Prüfantwort.", "Neue Prüfantwort.", "16:00"],
  "/leistungen/lederpflege": ["Prüftitel ab 629 €", "Prüfeinleitung Leder.", "Prüfabsatz eins.", "Prüfabsatz zwei."],
  "/abholservice/nagold": ["Prüftitel ab 629 €", "Prüfeinleitung Nagold.", "In Nagold ist der Hol- und Bringservice ab dem Paket Signature kostenlos"],
  "/kontakt": ["Mi: 09:00–16:00 Uhr"],
  "/preise": ["Freudenstadt und Nagold"],
  "/llms.txt": ["Mi: 09:00–16:00 Uhr"],
};
async function inhaltePruefen() {
  const modell = structuredClone(TESTMODELL), angebot = structuredClone(ANGEBOT_V10);
  modell.extras.motorraum.priceEur = 130;
  angebot.extras.find((extra) => extra.id === "motorraum").text = MOTORRAUM;
  angebot.express[0].preise.kompakt = 29;
  // Fahrzeugliste aus dem Panel (Vertrag v7): ein eigenes Modell, das es in der eingebauten Liste nicht gibt, und eine höhere Preisgrenze.
  angebot.begutachtung.abEur = 200_000;
  angebot.fahrzeuge = [...fahrzeugliste(), { id: "pruefmarke-kastenwagen", marke: "Prüfmarke", modell: "Kastenwagen", aufbau: "van", von: 2015, bis: null, namen: [], verdeck: false, oben: false, wertEur: null }];
  await veroeffentlichen(4, modell, EINZELPREISE, {}, {}, INHALTE, angebot, [{ key: "frage:innen", text: FRAGE }]);
  const klar = (text) => text.replace(/&amp;/g, "&").replace(/<!-- -->|\u00ad/g, "").replace(/&nbsp;|\u00a0/g, " ");
  for (const [path, texte] of Object.entries(ERWARTET)) {
    const html = klar(await seite(path));
    const fehlt = texte.filter((text) => !html.includes(text));
    if (fehlt.length) problems.push(`${path}: Panel-Text fehlt: ${fehlt.join(" | ")}`);
    else results.push(`${path}: Texte aus dem Panel übernommen`);
    if (html.includes("Unveränderter Eintrag darf nie erscheinen")) problems.push(`${path}: unveränderter Eintrag sichtbar`);
  }
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", reducedMotion: "reduce", extraHTTPHeaders: headers });
  await context.route("**/*", (route) => new URL(route.request().url()).origin === qaBase ? route.continue() : route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && /hydration|Minified React error|Content Security Policy/i.test(message.text())) errors.push(message.text());
  });
  for (const path of ["/faq", "/leistungen/lederpflege", "/abholservice/nagold"]) {
    await page.goto(qaBase + path, { waitUntil: "networkidle" });
    // Nach dem Start im Browser muss derselbe Text stehen bleiben.
    const text = klar(await page.locator("main").evaluate((main) => main.textContent ?? ""));
    const fehlt = ERWARTET[path].filter((erwartet) => !erwartet.startsWith("Prüftitel") && erwartet !== "16:00" && !text.includes(erwartet));
    if (fehlt.length || errors.length) problems.push(`${path} im Browser: ${[...fehlt, ...errors].join(" | ").slice(0, 400)}`);
    else results.push(`${path}: im Browser derselbe Panel-Text`);
  }
  // Konfigurator: Frage, Zusatz und Express-Preis aus dem Panel.
  await page.goto(qaBase + "/konfigurator", { waitUntil: "networkidle" });
  const ablauf = bedienung(page);
  await ablauf.begutachten();
  // Der Bereich „Sonderleistungen“ ist zugeklappt. Erst öffnen, sonst liefert innerText nichts.
  await ablauf.oeffne("sonder");
  const karte = klar(await page.locator('[data-zusatz="motorraum"]').innerText());
  const [express] = await ablauf.expresspreise();
  await page.locator(".kf-steps__btn").first().click();
  await ablauf.frage("auto");
  await ablauf.weiter("aufbau");
  await ablauf.weiter("innen");
  const frage = await page.locator('[data-zeile="innen"] .kf-cond__frage').innerText();
  if (frage.trim() !== FRAGE || !karte.includes(MOTORRAUM) || !karte.includes("ab 130 €") || express?.replaceAll("\u00a0", " ") !== "29 €" || errors.length) problems.push(`/konfigurator: Frage „${frage}“, Karte „${karte.slice(0, 120)}“, Express ${express} ${errors.join(" | ").slice(0, 200)}`);
  else results.push("/konfigurator: Frage, Zusatz mit Text und Preis und Express-Preis aus dem Panel übernommen");
  await page.locator(".kf-steps__btn").first().click();
  await ablauf.frage("auto");
  await ablauf.auto({ marke: "Prüfmarke", modell: "Kastenwagen", baujahr: "2019" });
  const erkannt = await page.locator("[data-erkannt]").getAttribute("data-erkannt", { timeout: 5_000 }).catch(() => null);
  if (erkannt !== "van") problems.push(`/konfigurator: Eigenes Fahrzeug aus dem Panel fehlt (${erkannt})`);
  else results.push("/konfigurator: eigenes Fahrzeug aus dem Panel übernommen");
  await ablauf.auto({ marke: "BMW", modell: "M5", baujahr: "2020" });
  const unterGrenze = await page.locator("[data-erkannt]").getAttribute("data-erkannt", { timeout: 5_000 }).catch(() => null);
  if (!unterGrenze) problems.push("/konfigurator: Preisgrenze für die Begutachtung aus dem Panel wirkt nicht");
  else results.push("/konfigurator: Preisgrenze für die Begutachtung aus dem Panel übernommen");
  await context.close();
}

try {
  const heute = await alle();
  const nochmal = await alle();
  // Seiten, die schon von sich aus bei jedem Abruf anders sind, würden den Vergleich verfälschen.
  for (const path of SEITEN) if (heute[path] !== nochmal[path]) problems.push(`${path}: Antwort schwankt ohne Änderung, Vergleich nicht möglich`);
  await bilder("heute");

  // The isolated site starts on the embedded panel stand, not the built-in V10 table.
  await veroeffentlichen(1, PANEL.priceModel, {}, {}, {}, {}, PANEL.angebot, PANEL.texte, PANEL.karten, PANEL.faq);
  const gleich = await alle();
  for (const path of SEITEN) {
    if (sichtbar(path, gleich[path]) === sichtbar(path, heute[path])) results.push(`${path}: mit den heutigen Panel-Preisen unverändert`);
    else problems.push(`${path}: hat sich trotz gleicher Preise geändert`);
  }

  await veroeffentlichen(2, TESTMODELL, EINZELPREISE);
  const neu = await alle();
  for (const path of SEITEN) {
    const alt = neu[path].match(new RegExp(`.{0,60}${ALT.source}`));
    if (alt) problems.push(`${path}: alter Preis: ${alt[0]}`);
    else results.push(`${path}: kein alter Paketpreis`);
  }
  for (const path of ["/", "/preise", "/llms.txt"]) if (!/159(?:\s|&nbsp;)?€/.test(neu[path])) problems.push(`${path}: neuer Preis 159 € fehlt`);
  await bilder("neu");
  await fotosPruefen();
  await inhaltePruefen();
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
