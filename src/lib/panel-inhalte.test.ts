import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { afterEach, test } from "node:test";
import { KEINE_INHALTE, mitPanelFragen, neuePanelFragen, panelInhalte, panelSeiten, setPanelInhalte } from "../data/panel-inhalte.ts";
import { homeCopy } from "../data/home-copy.ts";
import { servicePageCopy } from "../data/service-page-copy.ts";
import { cities, cityPickupFee, express, faqs, freePickupLocations, freePickupWord, packages, PARTNER_SEITE, partnerleistungen, services } from "../data/site.ts";
import { closedDays, holidayNotice, openingHours, workshopCopy } from "../data/workshop-hours.ts";
import { FASSUNG_PROTOCOL, FASSUNG_PROTOCOL_V3, fassungSitemap, verifyFassung, type FassungState, type PriceModel } from "./fassung.server.ts";
import { feiertag } from "./feiertage.mjs";
import { ABHOL_ORTE, istWunschtagErlaubt, type Angebot } from "./konfigurator.model.ts";
import { offerFiles } from "./offer-files.ts";
import { businessProfile } from "./page-schema.ts";
import { panelFrageId, panelInhalteAus } from "./panel-inhalte.server.ts";
import { ANGEBOT_V10 } from "./konfigurator-angebot.mjs";
import { PRICE_MODEL_V10 } from "./price-engine-v10.mjs";

// Vertrag v3: Was der Betreiber im Panel ändert, gilt auf der Webseite. Alles andere bleibt Zeichen für Zeichen eingebaut.
const fassung = (inhalte: Record<string, unknown>) =>
  ({ source: "fassung", revision: 7, publishedAt: "2027-02-01T10:00:00.000Z", priceModel: PRICE_MODEL_V10, karten: [], inhalte }) as unknown as FassungState;
const uebernehmen = (inhalte: Record<string, unknown>) => setPanelInhalte(panelInhalteAus(fassung(inhalte)));
const seo = (path: string) => ({
  path, title: "Neuer Titel ab {preis:ceramic}", description: "Neue Beschreibung für Google, lang genug für die Prüfung der Webseite.",
});
const tag = (day: string, opens: string | null = "09:00", closes: string | null = "17:00") => ({ day, label: day, closed: !opens, opens, closes, note: null });
const woche = (...rest: ReturnType<typeof tag>[]) =>
  ["mo", "di", "mi", "do", "fr"].map((day) => rest.find((r) => r.day === day) ?? tag(day)).concat(tag("sa", null, null), tag("so", null, null));

afterEach(() => setPanelInhalte(KEINE_INHALTE));

test("ohne Änderung im Panel bleibt jeder Text eingebaut", () => {
  const vorher = JSON.stringify([services, cities, faqs, servicePageCopy, workshopCopy, homeCopy, offerFiles()]);
  assert.equal(panelInhalteAus({ source: "eingebaut" }), KEINE_INHALTE);
  assert.equal(panelInhalteAus(fassung({ leistungen: [{ id: "lackkorrektur", geaendert: false, label: "X", summary: "Zehn Zeichen", body: "X" }] })), KEINE_INHALTE);
  assert.equal(uebernehmen({}), false);
  assert.equal(JSON.stringify([services, cities, faqs, servicePageCopy, workshopCopy, homeCopy, offerFiles()]), vorher);
  assert.equal(workshopCopy.regular, "Mo–Fr: 09:00–17:00 Uhr · Sa & So: Geschlossen");
  assert.equal(workshopCopy.compact, "Mo–Fr 09:00–17:00\u00a0Uhr\u00a0· Sa & So geschlossen\u00a0· Termine & Abholungen nur nach Absprache innerhalb der Öffnungszeiten");
  assert.equal(workshopCopy.lang, "Montag bis Freitag von 09:00 bis 17:00 Uhr");
});

test("Leistung, Ort, Seite und Google-Angaben kommen geändert an, Preise aus derselben Fassung", () => {
  const vorher = JSON.stringify([services, cities, homeCopy]);
  uebernehmen({
    leistungen: [{ id: "lederpflege", geaendert: true, label: "Lederpflege", summary: "Neue Einleitung ab {preis:ceramic}.", body: "Erster Absatz.\n\nZweiter Absatz.", seo: seo("/leistungen/lederpflege") }],
    ortsseiten: [{ id: "freudenstadt", geaendert: true, intro: "Neue Ortseinleitung.", body: "Neuer Ortstext.", seo: seo("/abholservice/freudenstadt") }],
    seiten: [{ id: "startseite", geaendert: true, title: "Neue Überschrift", body: "Neue Einleitung der Startseite.", seo: seo("/") }],
  });
  const leder = services.find((s) => s.slug === "lederpflege")!;
  assert.deepEqual(leder.body, ["Erster Absatz.", "Zweiter Absatz."]);
  assert.equal(leder.intro, "Neue Einleitung ab 599 €.");
  assert.equal(servicePageCopy.lederpflege?.intro, "Neue Einleitung ab 599 €.");
  assert.equal(cities.find((c) => c.slug === "freudenstadt")!.blurb, "Neue Ortseinleitung.");
  assert.equal(homeCopy.heading, "Neue Überschrift");
  assert.equal(panelInhalte().seo["/"].title, "Neuer Titel ab 599 €");
  assert.deepEqual(panelSeiten().sort(), ["/", "/abholservice/freudenstadt", "/leistungen/lederpflege"]);
  const xml = "<url><loc>https://white-gloss.de/leistungen/lederpflege</loc><lastmod>2026-12-01</lastmod></url><url><loc>https://white-gloss.de/faq</loc><lastmod>2026-12-01</lastmod></url>";
  assert.equal(
    fassungSitemap(xml, fassung({}), "https://white-gloss.de", panelSeiten()),
    xml.replace("lederpflege</loc><lastmod>2026-12-01", "lederpflege</loc><lastmod>2027-02-01"),
  );
  setPanelInhalte(KEINE_INHALTE);
  assert.equal(JSON.stringify([services, cities, homeCopy]), vorher);
});

test("Fragen: geänderte ersetzen die eingebaute, neue erscheinen auf ihrer Seite", () => {
  const eingebaut = faqs[0].q;
  uebernehmen({
    faq: [
      { id: panelFrageId(eingebaut), geaendert: true, frage: "Neu gefragt?", antwort: "Neue Antwort ab {preis:classic}.", seiten: ["/faq"] },
      { id: "eigene-frage", geaendert: true, frage: "Ganz neue Frage?", antwort: "Ganz neue Antwort.", seiten: ["/faq"] },
    ],
  });
  assert.equal(faqs[0].q, "Neu gefragt?");
  assert.equal(faqs[0].a, "Neue Antwort ab 169 €.");
  assert.deepEqual(neuePanelFragen("/faq"), [{ q: "Ganz neue Frage?", a: "Ganz neue Antwort." }]);
  assert.deepEqual(neuePanelFragen("/preise"), []);
  assert.equal(mitPanelFragen([{ q: "Andere Frage?", a: "Bleibt." }])[0].a, "Bleibt.");
});

test("Öffnungszeiten gelten in Texten, Schema, llms.txt und bei der Terminwahl", () => {
  uebernehmen({
    oeffnungszeiten: {
      geaendert: true,
      week: woche(tag("mi", null, null), tag("fr", "09:00", "15:00")),
      specialDays: [{ date: "2027-03-15", label: "Betriebsferien", closed: true, opens: null, closes: null, note: "Per WhatsApp erreichbar." }],
    },
  });
  assert.equal(workshopCopy.regular, "Mo, Di & Do: 09:00–17:00 Uhr · Fr: 09:00–15:00 Uhr · Mi, Sa & So: Geschlossen");
  assert.equal(workshopCopy.lang, "Montag, Dienstag und Donnerstag von 09:00 bis 17:00 Uhr sowie Freitag von 09:00 bis 15:00 Uhr");
  assert.deepEqual(openingHours.map((h) => h.dayOfWeek), [["Monday", "Tuesday", "Thursday"], ["Friday"]]);
  assert.equal(businessProfile().openingHoursSpecification.length, 2);
  assert.deepEqual(closedDays, ["2027-03-15"]);
  assert.ok(offerFiles()[0].includes(workshopCopy.regular));
  assert.equal(holidayNotice(new Date("2027-03-01T10:00:00Z")), "15.03.2027 geschlossen. Per WhatsApp erreichbar.");
  assert.equal(holidayNotice(new Date("2027-04-01T10:00:00Z")), null);
  const heute = new Date("2027-03-01T10:00:00Z");
  assert.equal(istWunschtagErlaubt("2027-03-15", heute), false);
  assert.equal(istWunschtagErlaubt("2027-03-10", heute), false); // Mittwoch
  assert.equal(istWunschtagErlaubt("2027-03-11", heute), true);
  setPanelInhalte(KEINE_INHALTE);
  assert.equal(feiertag("2027-03-10"), null);
  assert.equal(istWunschtagErlaubt("2027-03-10", heute), true);
});

test("Abholorte gelten auf allen Seiten und im Konfigurator", () => {
  uebernehmen({ abholorte: { geaendert: true, orte: [{ id: "freudenstadt", label: "Freudenstadt" }, { id: "nagold", label: "Nagold" }, { id: "gibt-es-nicht", label: "?" }] } });
  assert.equal(freePickupLocations, "Freudenstadt und Nagold");
  assert.equal(freePickupWord, "zwei");
  assert.equal(cityPickupFee({ slug: "nagold" }), 0);
  assert.equal(cityPickupFee({ slug: "lossburg" }), null);
  assert.deepEqual(ABHOL_ORTE.map((o) => o.slug).sort(), ["freudenstadt", "nagold"]);
});

test("ein unpassender Eintrag fällt einzeln weg, der Rest gilt", () => {
  const inhalte = panelInhalteAus(fassung({
    leistungen: [
      { id: "gibt-es-nicht", geaendert: true, label: "Neu", summary: "Lang genug hier.", body: "Text" },
      { id: "lederpflege", geaendert: true, label: "Lederpflege", summary: "Kostet {preis:unbekannt} heute.", body: "Text" },
    ],
    faq: [{ id: "a", geaendert: true, frage: "Kein Fragezeichen", antwort: "x" }, null, "kaputt"],
    seiten: [{ geaendert: true, title: "Böse", body: "Text", seo: { path: "//fremd.example" } }],
    ortsseiten: [{ id: "nagold", geaendert: true, intro: "Neue Einleitung.", body: "Neuer Text.", seo: { path: "/abholservice/nagold", title: "x", description: "y" } }],
    oeffnungszeiten: { geaendert: true, week: [tag("mo", "17:00", "09:00")], specialDays: [] },
  }));
  assert.deepEqual(inhalte, { ...KEINE_INHALTE, orte: { nagold: { blurb: "Neue Einleitung.", pickupNote: "Neuer Text." } } });
});

test("Leser nimmt v3 nur mit Inhalten und v2 nur ohne", () => {
  const secret = "synthetic-hub-secret-with-at-least-32-characters";
  const pruefe = (protocol: string, extra: Record<string, unknown>) => {
    const raw = JSON.stringify({
      protocol, issuedAt: "2027-02-01T10:00:00.000Z", gate: { open: true },
      live: { revision: 1, payloadHash: "a".repeat(64), publishedAt: "2027-02-01T10:00:00.000Z", priceModel: PRICE_MODEL_V10, karten: [], texte: [], faq: [], ...extra },
    });
    return verifyFassung(raw, createHmac("sha256", secret).update(raw).digest("hex"), secret);
  };
  assert.deepEqual(pruefe(FASSUNG_PROTOCOL_V3, { inhalte: { faq: [] } }).live?.inhalte, { faq: [] });
  assert.equal(pruefe(FASSUNG_PROTOCOL, {}).live?.inhalte, undefined);
  assert.throws(() => pruefe(FASSUNG_PROTOCOL_V3, {}));
  assert.throws(() => pruefe(FASSUNG_PROTOCOL, { inhalte: {} }));
});

test("Angebot: ohne Änderung im Panel bleiben alle eingebauten Pakettexte, geänderte Pakete wirken einzeln", () => {
  const mit = (change: (angebot: Angebot) => void) => {
    const angebot = structuredClone(ANGEBOT_V10) as Angebot;
    change(angebot);
    return panelInhalteAus({ source: "fassung", revision: 1, publishedAt: "2026-12-24T07:00:00.000Z", priceModel: PRICE_MODEL_V10 as PriceModel, karten: [], texte: [], faq: [], inhalte: {}, angebot });
  };
  assert.equal(mit(() => {}), KEINE_INHALTE);
  // /preise zeigt dieselben Partnerleistungen wie der Konfigurator, auch nach einer Änderung im Panel.
  assert.deepEqual(partnerleistungen, ANGEBOT_V10.partner);
  for (const p of partnerleistungen) assert.ok(PARTNER_SEITE[p.id], p.id);
  setPanelInhalte(mit((a) => (a.partner = [{ id: "hagel", label: "Hagel", text: "", preisEur: 90 }])));
  assert.deepEqual(partnerleistungen, [{ id: "hagel", label: "Hagel", text: "", preisEur: 90 }]);
  setPanelInhalte(KEINE_INHALTE);

  const vorher = JSON.stringify(packages);
  setPanelInhalte(mit((a) => (a.express[0].preise.kompakt = 29)));
  assert.equal(express[0].preise.kompakt, 29);
  assert.equal(JSON.stringify(packages), vorher, "ein Express-Preis ändert kein Paket");

  const classic = packages.find((p) => p.id === "basis")!.items;
  setPanelInhalte(mit((a) => (a.pakete.find((p) => p.id === "signature")!.enthalten = ["Neu gepflegt"])));
  assert.deepEqual(packages.find((p) => p.id === "premium")!.items, ["Neu gepflegt"]);
  assert.deepEqual(packages.find((p) => p.id === "basis")!.items, classic);

  setPanelInhalte(mit((a) => (a.pakete.find((p) => p.id === "ceramic")!.standzeit = "Standzeit bis zu 2 Jahre")));
  assert.equal(packages.find((p) => p.id === "keramik")!.items.at(-1), "Standzeit bis zu 2 Jahre");
  setPanelInhalte(KEINE_INHALTE);
  assert.equal(JSON.stringify(packages), vorher);
});
