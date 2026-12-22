import assert from "node:assert/strict";
import { test } from "node:test";
import { PRICE_MODEL_V10 } from "./price-engine-v10.mjs";
import { STARTAUSWAHL } from "./konfigurator.model.ts";
import {
  PANEL_INTAKE_ENDPOINT,
  bearbeiteKonfiguratorAnfrage,
  konfiguratorModus,
  konfiguratorStand,
} from "./konfigurator.server.ts";

const token = "synthetic-hub-secret-with-at-least-32-characters";
const now = new Date("2026-12-21T12:00:00.000Z");
const anfrage = {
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
    modus: "vorschau", model: PRICE_MODEL_V10, token, now, send: async () => { sent = true; return Response.json({}); },
  });
  assert.equal(sent, false);
  assert.deepEqual(r, { status: "vorschau", preisText: "649 €", dauerText: "ca. 7–8 Std." });
});

test("Aus: keine Anfrage möglich", async () => {
  await assert.rejects(bearbeiteKonfiguratorAnfrage(anfrage, { modus: "aus", model: null, token, now }), /nicht freigegeben/);
});

test("Live: Testanfrage an das Panel, Server rechnet den Preis neu", async () => {
  const calls: { url: string; body: { inquiry: Record<string, unknown> }; auth: string }[] = [];
  const r = await bearbeiteKonfiguratorAnfrage(anfrage, {
    modus: "live", model: PRICE_MODEL_V10, token, now,
    send: async (url, init) => {
      calls.push({ url, body: JSON.parse(String(init.body)), auth: new Headers(init.headers).get("authorization") ?? "" });
      // Das Panel legt Testanfragen als synthetischen Auftrag mit TEST-Nummer an (Panel-Test K1).
      return Response.json({ saved: true, test: true, reference: "TEST-1a2b3c4d", emailStatus: "not_configured" });
    },
  });
  assert.equal(r.status, "gesendet");
  assert.equal(r.status === "gesendet" && r.referenz, "TEST-1a2b3c4d");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, PANEL_INTAKE_ENDPOINT);
  assert.equal(calls[0].auth, `Bearer ${token}`);
  const i = calls[0].body.inquiry;
  assert.equal(i.test, true);
  assert.equal(i.request_kind, "konfigurator");
  assert.equal(i.total_cents, 64900);
  assert.ok(Number.isSafeInteger(i.id) && Number(i.id) > 1e12);
  await assert.rejects(
    bearbeiteKonfiguratorAnfrage(anfrage, { modus: "live", model: PRICE_MODEL_V10, token, now, send: async () => new Response("x", { status: 500 }) }),
    /nicht übergeben/,
  );
  await assert.rejects(bearbeiteKonfiguratorAnfrage(anfrage, { modus: "live", model: PRICE_MODEL_V10, token: "", now }), /nicht eingerichtet/);
  await assert.rejects(
    bearbeiteKonfiguratorAnfrage(anfrage, { modus: "live", model: PRICE_MODEL_V10, token, now, send: async () => Response.json({ saved: true, reference: "<script>" }) }),
    /nicht übergeben/,
  );
});
