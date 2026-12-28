// Bedienung des Konfigurators für die Prüfskripte: erst das Auto, dann eine Frage nach der anderen, danach das Paket.
// Nur Klicks und Ablesen, kein Server und kein Versand.

/** Preise aller vier Pakete in der Reihenfolge Classic, Signature, Ceramic, Ceramic High End. */
export const PAKETE = ["classic", "signature", "ceramic", "high_end"];
export const FRAGEN = ["auto", "aufbau", "innen", "sitze", "besonderes", "aussen", "lack", "ziel"];

export function bedienung(page) {
  const klick = (selector) => page.locator(selector).click();
  const frage = (key) => page.waitForSelector(`[data-frage="${key}"]`, { timeout: 5_000 });
  const schritt = (key) => page.waitForSelector(`[data-konfigurator-schritt="${key}"]`, { timeout: 5_000 });
  const antwort = (zeile, wert) => klick(`[data-zustand="${zeile}/${wert}"]`);
  const weiter = async (ziel) => {
    await klick("[data-weiter]");
    if (ziel) await (FRAGEN.includes(ziel) ? frage(ziel) : schritt(ziel));
  };
  /** `ausfuehrung`: Antwort bei mehrdeutigen Modellen, sonst das Grundmodell. `null` lässt die Frage offen. */
  const auto = async ({ marke = "Testmarke", modell = "Modell", baujahr = "2020", ausfuehrung } = {}) => {
    await page.fill('[name="marke"]', marke);
    await page.fill('[name="modell"]', modell);
    await page.fill('[name="baujahr"]', baujahr);
    // Vorschlagsliste schließen wie mit „Fertig“ auf der Tastatur, sonst liegt sie über „Weiter“.
    await page.locator('[name="baujahr"]').press("Escape");
    // Die Frage nach der Ausführung erscheint erst nach dem nächsten Rendern: zwei Bilder abwarten statt eine feste Zeit.
    await page.evaluate(() => new Promise((fertig) => requestAnimationFrame(() => requestAnimationFrame(fertig))));
    if (ausfuehrung !== null && (await page.locator("[data-ausfuehrung]").count())) await (ausfuehrung ? page.locator(`[data-ausfuehrung="${ausfuehrung}"]`) : page.locator("[data-ausfuehrung]").first()).click();
  };
  const aufbau = async (key, luxus = false) => {
    await klick(`[data-aufbau="${key}"]`);
    if ((await page.locator("[data-luxus]").count()) && (await page.locator("[data-luxus]").getAttribute("aria-checked")) !== String(luxus)) await klick("[data-luxus]");
  };
  /** Besonderheit: „Nein“ oder „Ja“ und dann die Stufe. */
  const besonderes = async (zeile, wert) => {
    if (!wert) return antwort(zeile, "keine");
    await klick(`[data-ja="${zeile}"]`);
    await antwort(zeile, wert);
  };
  /** Von der ersten Frage bis zur Paketwahl. */
  const begutachten = async (e = {}) => {
    await page.locator(".kf-steps__btn").first().click();
    await frage("auto");
    await auto(e);
    await weiter();
    // Die Fahrzeugart wird nur gefragt, wenn das Auto nicht in der Liste steht. „Testmarke Modell“ kennt der Konfigurator nicht.
    await page.waitForSelector('[data-frage="aufbau"], [data-frage="innen"]', { timeout: 5_000 }).catch(async (error) => {
      // Ohne diese Angaben ist im CI-Protokoll nicht zu sehen, woran „Weiter“ hing.
      const stand = await page.evaluate(() => ({
        frage: document.querySelector("[data-frage]")?.getAttribute("data-frage") ?? null,
        fehler: document.querySelector(".kf-error")?.textContent ?? null,
        ausfuehrungen: document.querySelectorAll("[data-ausfuehrung]").length,
        felder: [...document.querySelectorAll('[name="marke"], [name="modell"], [name="baujahr"]')].map((f) => f.value),
      }));
      throw new Error(`${error.message}\nStand: ${JSON.stringify(stand)}`);
    });
    if (await page.locator('[data-frage="aufbau"]').count()) {
      await aufbau(e.aufbau ?? "kompakt", e.luxus);
      await weiter("innen");
    }
    await antwort("innen", e.innen ?? "leicht");
    await weiter("sitze");
    await antwort("material", e.material ?? "stoff");
    await antwort("sitze", e.sitze ?? "leicht");
    await weiter("besonderes");
    for (const zeile of ["tierhaare", "geruch", "dachhimmel"]) await besonderes(zeile, e[zeile]);
    await weiter("aussen");
    await antwort("aussen", e.aussen ?? "leicht");
    await weiter("lack");
    await antwort("lack", e.lack ?? "leicht");
    await weiter("ziel");
    await klick(`[data-ziel="${e.ziel ?? "alltag"}"]`);
    await weiter("leistungen");
  };
  const paketJetzt = () => page.locator(".kf-paket").getAttribute("data-paket");
  const paket = async (key) => {
    if ((await paketJetzt()) !== key) await klick(`[data-paket-wahl="${key}"]`);
    await page.waitForSelector(`.kf-paket[data-paket="${key}"]`, { timeout: 5_000 });
  };
  const lies = (selector, attribut) => page.locator(selector).first().getAttribute(attribut);
  const preis = () => lies("[data-laufender-preis]", "data-laufender-preis");
  /** Kartenpreise aller Pakete, das gewählte steht groß oben. */
  const kartenpreise = () => page.evaluate((pakete) => pakete.map((key) =>
    document.querySelector(`.kf-paket[data-paket="${key}"] [data-preis], [data-paket-karte="${key}"] [data-preis]`)?.getAttribute("data-preis") ?? null), PAKETE);
  const expresspreise = () => page.locator("[data-express-karte] [data-preis]").evaluateAll((liste) => liste.map((e) => e.getAttribute("data-preis")));
  /** Beträge der Aufschlüsselung in der Preisbox. */
  const posten = () => page.locator("#kf-preis-zeilen [data-zeile-preis]").evaluateAll((liste) => liste.map((e) => [e.getAttribute("data-zeile-preis"), e.querySelector("[data-betrag]").getAttribute("data-betrag")]));
  /** Was ohne Aufpreis dabei ist, aus der Preisbox. */
  const dabei = () => page.locator("#kf-preis-zeilen [data-dabei]").evaluateAll((liste) => liste.map((e) => [e.getAttribute("data-dabei"), e.querySelector("[data-betrag]").getAttribute("data-betrag")]));
  /** Zusatz an- oder abwählen; der Bereich „Sonderleistungen“ wird dafür geöffnet. */
  const zusatz = async (key) => {
    await page.locator(`[data-zusatz="${key}"]`).evaluate((karte) => { const bereich = karte.closest("details.kf-bereich"); if (bereich) bereich.open = true; });
    await klick(`[data-zusatz="${key}"] label`);
  };
  const oeffne = (bereich) => page.locator(`details[data-bereich="${bereich}"]`).evaluate((details) => { details.open = true; });
  return { klick, frage, schritt, antwort, weiter, auto, aufbau, besonderes, begutachten, paket, paketJetzt, preis, kartenpreise, expresspreise, posten, dabei, zusatz, oeffne };
}

/** Kontrollfälle nach der Preis-Matrix von Lars (24.12.2026): Angaben, Preise je Paket, Express (Außen, Innen, komplett). */
const PRUEFUNG = "Preis nach Begutachtung";
export const KONTROLLPREISE = [
  ["Kompakt, normaler Zustand", {}, ["169 €", "379 €", "599 €", "1.199 €"], ["39 €", "49 €", "79 €"]],
  ["SUV-Limousine, normaler Zustand", { aufbau: "suv" }, ["209 €", "469 €", "749 €", "1.499 €"], ["49 €", "59 €", "99 €"]],
  ["Van-Transporter, normaler Zustand", { aufbau: "van" }, ["259 €", "589 €", "929 €", "1.859 €"], ["59 €", "69 €", "119 €"]],
  ["Innen mittel", { innen: "mittel" }, ["229 €", "379 €", "659 €", "1.199 €"], []],
  ["Innen und Sitze mittel zählen einmal", { innen: "mittel", sitze: "mittel" }, ["229 €", "379 €", "659 €", "1.199 €"], []],
  ["Wenig Tierhaare und leichter Grauschleier kosten nichts", { tierhaare: "leicht", dachhimmel: "leicht" }, ["169 €", "379 €", "599 €", "1.199 €"], []],
  ["Viele Tierhaare", { tierhaare: "mittel" }, ["229 €", "439 €", "659 €", "1.199 €"], []],
  ["Tierhaare, Geruch und Dachhimmel", { tierhaare: "mittel", geruch: "deutlich", dachhimmel: "flecken" }, ["359 €", "569 €", "789 €", "1.199 €"], []],
  ["Kompakt, alles stark", { innen: "stark", sitze: "stark", aussen: "stark", lack: "stark", tierhaare: "stark", geruch: "stark", dachhimmel: "stark" },
    ["Richtwert 579 €", "Richtwert 749 €", "Richtwert 999 €", "Richtwert 1.199 €"], []],
  ["SUV-Limousine, alles mittel", { aufbau: "suv", innen: "mittel", aussen: "mittel", lack: "mittel" }, ["299 €", "469 €", "809 €", "1.499 €"], []],
  ["Van-Transporter, alles mittel: Festpreis", { aufbau: "van", innen: "mittel", aussen: "mittel", lack: "mittel" }, ["349 €", "589 €", "989 €", "1.859 €"], []],
  ["Van-Transporter, innen stark: Ceramic nach Begutachtung", { aufbau: "van", innen: "stark" }, ["Richtwert 399 €", "Richtwert 649 €", PRUEFUNG, PRUEFUNG], []],
  ["Lack unsicher: Richtwert, wo der Lack zählt", { lack: "unsicher" }, ["169 €", "Richtwert 379 €", "Richtwert 599 €", "Richtwert 1.199 €"], ["39 €", "49 €", "79 €"]],
  ["VW Golf 2019: Größe erkannt", { marke: "VW", modell: "Golf", baujahr: "2019" }, ["169 €", "379 €", "599 €", "1.199 €"], ["39 €", "49 €", "79 €"]],
  ["VW Tiguan 2021: Größe erkannt", { marke: "Volkswagen", modell: "tiguan", baujahr: "2021" }, ["209 €", "469 €", "749 €", "1.499 €"], ["49 €", "59 €", "99 €"]],
  ["VW Touran: Van ohne Rückfrage", { marke: "VW", modell: "Touran", baujahr: "2019" }, ["259 €", "589 €", "929 €", "1.859 €"], ["59 €", "69 €", "119 €"]],
  ["VW Caddy: Van ohne Rückfrage", { marke: "VW", modell: "Caddy Maxi", baujahr: "2020" }, ["259 €", "589 €", "929 €", "1.859 €"], ["59 €", "69 €", "119 €"]],
  ["VW Golf GTI: normaler Preis", { marke: "VW", modell: "Golf GTI", baujahr: "2022" }, ["169 €", "379 €", "599 €", "1.199 €"], ["39 €", "49 €", "79 €"]],
  ["Mazda MX-5: Kompakt", { marke: "Mazda", modell: "MX-5", baujahr: "2021" }, ["169 €", "379 €", "599 €", "1.199 €"], ["39 €", "49 €", "79 €"]],
  ["Porsche Macan: normaler Preis unter der Grenze", { marke: "Porsche", modell: "Macan", baujahr: "2020" }, ["209 €", "469 €", "749 €", "1.499 €"], ["49 €", "59 €", "99 €"]],
  ["VW Sharan: Van ohne Rückfrage", { marke: "VW", modell: "Sharan", baujahr: "2019" }, ["259 €", "589 €", "929 €", "1.859 €"], ["59 €", "69 €", "119 €"]],
  ["Audi TT: normaler Preis", { marke: "Audi", modell: "TT", baujahr: "2018" }, ["209 €", "469 €", "749 €", "1.499 €"], ["49 €", "59 €", "99 €"]],
  ["BMW Z4: normaler Preis", { marke: "BMW", modell: "Z4", baujahr: "2020" }, ["209 €", "469 €", "749 €", "1.499 €"], ["49 €", "59 €", "99 €"]],
  ["Porsche 911 nur nach Begutachtung", { marke: "Porsche", modell: "911", baujahr: "2020" }, [PRUEFUNG, PRUEFUNG, PRUEFUNG, PRUEFUNG], []],
  ["Oldtimer ohne Festpreis", { baujahr: "1980" }, [PRUEFUNG, PRUEFUNG, PRUEFUNG, PRUEFUNG], []],
  ["Luxusfahrzeug ohne Festpreis", { luxus: true }, [PRUEFUNG, PRUEFUNG, PRUEFUNG, PRUEFUNG], []],
];
