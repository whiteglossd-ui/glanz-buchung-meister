import assert from "node:assert/strict";
import { test } from "node:test";
import { PRICE_MODEL_V10 } from "./price-engine-v10.mjs";
import { STARTAUSWAHL } from "./konfigurator.model.ts";
import {
  bearbeiteKonfiguratorAnfrage,
  konfiguratorModus,
  konfiguratorStand,
} from "./konfigurator.server.ts";
import type { GepruefteAnfrage } from "./konfigurator.model.ts";
import type { PanelHandoff } from "./panel-intake.ts";

const now = new Date("2026-12-21T12:00:00.000Z");
const anfrage = {
  kennung: "3f1c2b4a-5d6e-4f70-8a91-b2c3d4e5f607",
  website: "",
  auswahl: { ...STARTAUSWAHL, paket: "signature" as const, aufbau: "suv" as const, fahrzeug: "mittelklasse", innen: "mittel" as const, aussen: "mittel" as const, lack: "mittel" as const },
  kontakt: { name: "Synthetische Anfrage", email: "test@example.invalid", telefon: "", nachricht: "", wunschtag: "", datenschutz: true },
};
const fassung = { source: "fassung" as const, revision: 4, publishedAt: "2026-12-22T08:00:00.000Z", priceModel: PRICE_MODEL_V10, karten: [] };

test("Modus: Gate zu = aus; nur der Prüfserver zeigt die Vorschau; live erst mit Fassung", () => {
  assert.equal(konfiguratorModus({}, { source: "eingebaut" }, true), "aus");
  assert.equal(konfiguratorModus({ KONFIGURATOR_VORSCHAU: "true" }, { source: "eingebaut" }, true), "aus");
  assert.equal(konfiguratorModus({ KONFIGURATOR_VORSCHAU: "1" }, { source: "eingebaut" }, true), "vorschau");
  // Schalter versehentlich auf dem Webseiten-Server gesetzt: keine Vorschau, V10 bleibt verborgen.
  assert.equal(konfiguratorModus({ KONFIGURATOR_VORSCHAU: "1" }, { source: "eingebaut" }, false), "aus");
  assert.equal(konfiguratorModus({}, fassung, false), "live");
  assert.deepEqual(konfiguratorStand({}, { source: "eingebaut" }, true), { modus: "aus", priceModel: null, revision: null, inhalte: {}, schema: null, seite: { texte: {}, faq: [] }, faqSchema: null });
  assert.equal(konfiguratorStand({}, fassung, false).revision, 4);
});

test("Vorschau sendet nichts und nennt den Preis aus der Engine", async () => {
  let sent = false;
  const r = await bearbeiteKonfiguratorAnfrage(anfrage, {
    modus: "vorschau", model: PRICE_MODEL_V10, now, uebergabe: async () => { sent = true; return { panelSaved: true, reference: "WG-1" }; },
  });
  assert.equal(sent, false);
  assert.deepEqual(r, { status: "vorschau", preisText: "649 €", dauerText: "ca. 7–8 Std." });
});

test("Aus: keine Anfrage möglich", async () => {
  await assert.rejects(
    bearbeiteKonfiguratorAnfrage(anfrage, { modus: "aus", model: null, now, uebergabe: async () => assert.fail("darf nicht übergeben") }),
    /nicht freigegeben/,
  );
});

test("Live: geprüfte Anfrage geht an die Übergabe, Preis rechnet der Server, Stand wird ehrlich gemeldet", async () => {
  const gesehen: GepruefteAnfrage[] = [];
  const live = (handoff: PanelHandoff) => bearbeiteKonfiguratorAnfrage(anfrage, {
    modus: "live", model: PRICE_MODEL_V10, now, uebergabe: async (a) => { gesehen.push(a); return handoff; },
  });
  assert.deepEqual(await live({ panelSaved: true, reference: "WG-41", emailStatus: "accepted" }), {
    status: "gesendet", referenz: "WG-41", panelSaved: true, emailStatus: "accepted", preisText: "649 €", dauerText: "ca. 7–8 Std.",
  });
  assert.equal(gesehen[0].inquiry.total_cents, 64900);
  // Panel gerade nicht erreichbar: Die Anfrage ist gespeichert, die Übergabe steht noch aus.
  assert.deepEqual(await live({ panelSaved: false, reference: "WG-42" }), {
    status: "gesendet", referenz: "WG-42", panelSaved: false, emailStatus: undefined, preisText: "649 €", dauerText: "ca. 7–8 Std.",
  });
  // Ungültiges erreicht die Übergabe nie.
  await assert.rejects(
    bearbeiteKonfiguratorAnfrage({ ...anfrage, website: "spam" }, { modus: "live", model: PRICE_MODEL_V10, now, uebergabe: async () => assert.fail("darf nicht übergeben") }),
    /abgelehnt/,
  );
});
