import assert from "node:assert/strict";
import { test } from "node:test";
import { PRICE_MODEL_V10 } from "./price-engine-v10.mjs";
import { BAUSTEINE, VOREINSTELLUNGEN } from "./konfigurator-bausteine.mjs";
import { STARTAUSWAHL } from "./konfigurator.model.ts";
import { bearbeiteKonfiguratorAnfrage, konfiguratorStand } from "./konfigurator.server.ts";
import type { GepruefteAnfrage } from "./konfigurator.model.ts";
import type { PanelHandoff } from "./panel-intake.ts";

const now = new Date("2026-12-21T12:00:00.000Z");
const anfrage = {
  kennung: "3f1c2b4a-5d6e-4f70-8a91-b2c3d4e5f607",
  website: "",
  auswahl: { ...STARTAUSWAHL, bausteine: [...VOREINSTELLUNGEN.signature], material: "stoff" as const, leasing: "nein" as const, aufbau: "suv" as const, fahrzeug: "mittelklasse", innen: "mittel" as const, aussen: "mittel" as const, lack: "mittel" as const },
  kontakt: { name: "Synthetische Anfrage", email: "test@example.invalid", telefon: "", nachricht: "", wunschtag: "", datenschutz: true },
};
const fassung = { source: "fassung" as const, revision: 4, publishedAt: "2026-12-22T08:00:00.000Z", priceModel: PRICE_MODEL_V10, karten: [] };

test("Stand: ohne Fassung gelten die eingebauten V10-Preise, eine veröffentlichte Fassung ersetzt sie", () => {
  const eingebaut = konfiguratorStand({}, { source: "eingebaut" }, false);
  assert.equal(eingebaut.priceModel, PRICE_MODEL_V10);
  assert.equal(eingebaut.bausteine, BAUSTEINE);
  assert.deepEqual([eingebaut.revision, eingebaut.inhalte, eingebaut.seite, eingebaut.faqSchema], [null, {}, { texte: {}, faq: [] }, null]);
  assert.deepEqual(eingebaut.schema.offers.map((o) => o.priceSpecification.price), ["169", "379", "899", "349"]);
  const neu = structuredClone(PRICE_MODEL_V10);
  neu.packages.classic.basePriceEur = 179;
  const veroeffentlicht = konfiguratorStand({}, { ...fassung, priceModel: neu }, false);
  assert.equal(veroeffentlicht.revision, 4);
  assert.equal(veroeffentlicht.priceModel.packages.classic.basePriceEur, 179);
  assert.equal(veroeffentlicht.schema.offers[0].priceSpecification.price, "179");
});

test("Beispiel-Inhalte gibt es nur im isolierten Prüfserver, nie auf dem Webseiten-Server", () => {
  const mit = (env: { KONFIGURATOR_PROBE?: string }, isolatedCi: boolean) =>
    Object.keys(konfiguratorStand(env, { source: "eingebaut" }, isolatedCi, { probe: true }).inhalte).length;
  assert.ok(mit({ KONFIGURATOR_PROBE: "1" }, true) > 0);
  assert.equal(mit({ KONFIGURATOR_PROBE: "1" }, false), 0, "Schalter versehentlich auf dem Webseiten-Server gesetzt");
  assert.equal(mit({ KONFIGURATOR_PROBE: "true" }, true), 0);
  assert.equal(mit({}, true), 0);
});

test("Geprüfte Anfrage geht an die Übergabe, Preis rechnet der Server, Stand wird ehrlich gemeldet", async () => {
  const gesehen: GepruefteAnfrage[] = [];
  const live = (handoff: PanelHandoff) => bearbeiteKonfiguratorAnfrage(anfrage, {
    model: PRICE_MODEL_V10, bausteine: BAUSTEINE, now, uebergabe: async (a) => { gesehen.push(a); return handoff; },
  });
  assert.deepEqual(await live({ panelSaved: true, reference: "WG-41", emailStatus: "accepted" }), {
    referenz: "WG-41", panelSaved: true, emailStatus: "accepted", preisText: "649 €",
  });
  assert.equal(gesehen[0].inquiry.total_cents, 64900);
  // Panel gerade nicht erreichbar: Die Anfrage ist gespeichert, die Übergabe steht noch aus.
  assert.deepEqual(await live({ panelSaved: false, reference: "WG-42" }), {
    referenz: "WG-42", panelSaved: false, emailStatus: undefined, preisText: "649 €",
  });
  // Ungültiges erreicht die Übergabe nie.
  await assert.rejects(
    bearbeiteKonfiguratorAnfrage({ ...anfrage, website: "spam" }, { model: PRICE_MODEL_V10, bausteine: BAUSTEINE, now, uebergabe: async () => assert.fail("darf nicht übergeben") }),
    /abgelehnt/,
  );
});
