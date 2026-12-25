import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { cities, services } from "../data/site.ts";
import { markenAuswahl, modelleAuswahl } from "./fahrzeuge.ts";
import { leseKonfiguratorSuche, leseWunsch, vorauswahl } from "./konfigurator-wunsch.ts";

test("Vorauswahl: nur bekannte Werte, alte Paketnamen und frühere Rundum-Links zählen weiter", () => {
  assert.deepEqual(leseWunsch({ paket: "signature", ort: "Nagold", leistung: "keramikversiegelung", ziel: "leasing", standort: "lossburg" }),
    { paket: "signature", ort: "nagold", leistung: "keramikversiegelung", ziel: "leasing", standort: "lossburg" });
  assert.equal(leseWunsch({ paket: "keramik" }).paket, "ceramic");
  for (const [anliegen, partner] of [["folierung", "folierung"], ["lackierarbeiten", "lackierung"], ["dellen-druecken", "dellen"], ["scheinwerferpruefung", "scheinwerfer"], ["smart-repair", "smart-repair"]])
    assert.deepEqual(leseWunsch({ anliegen }), { partner }, anliegen);
  assert.deepEqual(leseWunsch({ paket: "gold", ort: "berlin", leistung: "x", partner: "constructor", ziel: 7, standort: "horb", anliegen: "toString", email: "a@b.de" }), {});
});

test("Adresse behält Kampagnen-Kennungen und verwirft alles andere", () => {
  assert.deepEqual(leseKonfiguratorSuche({ utm_source: "google", gclid: "abc", name: "Lars", telefon: "1", paket: "classic" }), { utm_source: "google", gclid: "abc", paket: "classic" });
});

test("Jede Leistung und jeder Ort kommt im Konfigurator an", () => {
  for (const service of services) {
    const v = vorauswahl({ leistung: service.slug });
    if (service.slug === "fahrzeugaufbereitung") continue;
    assert.ok(v.merkliste.length > 0, `${service.slug}: der Kunde sieht, was vorgemerkt ist`);
    assert.ok(v.paket || v.ziel || v.partner.length || Object.keys(v.extras).length || v.notiz, service.slug);
  }
  for (const city of cities) {
    const v = vorauswahl({ ort: city.slug });
    assert.ok(v.abholung === city.slug || v.notiz.includes(city.name), city.slug);
  }
  assert.deepEqual([vorauswahl({ paket: "high-end" }).paket, vorauswahl({ standort: "lossburg" }).annahme, vorauswahl({}).merkliste], ["high_end", "lossburg", []]);
});

test("Autoauswahl: häufige Marken zuerst, Suche findet Marke, Alias und Modell", () => {
  assert.ok(markenAuswahl("").length > 30);
  assert.ok(markenAuswahl("merc").some((m) => /Mercedes/.test(m)));
  assert.ok(modelleAuswahl("VW", "gol").includes("Golf"));
  assert.deepEqual(markenAuswahl("zzzz"), []);
  assert.deepEqual(modelleAuswahl("Unbekannt", "x"), []);
});

/** Lars, 25.12.2026: Die alte Maske „Jetzt Termin anfragen“ mit Paket- und Klassenwahl ist weg und darf nicht zurückkommen. */
test("Keine zweite Buchungsmaske: kein altes Formular und kein Knopf auf die früheren Sprungziele", () => {
  const files = ["src/routes", "src/components"].flatMap((dir) => readdirSync(dir, { recursive: true }).map((name) => join(dir, String(name))).filter((name) => /\.tsx?$/.test(name) && !name.includes(".test.")));
  assert.ok(files.length > 50);
  for (const file of files) {
    const source = readFileSync(file, "utf8");
    assert.doesNotMatch(source, /createPublicBooking|createPublicRundumInquiry|className="booking-flow|quick-card/, file);
    // /fahrzeug-zustand springt auf seine eigene Foto-Anfrage, der Filmkopf ist nirgends mehr eingebunden.
    if (!/fahrzeug-zustand|scroll-film-hero/.test(file)) assert.doesNotMatch(source, /href=[^\n]*#(?:buchung|rundum-anfrage|paket-formular)|hash[=:]\s*\{?"(?:buchung|rundum-anfrage)"/, file);
    if (!/konfigurator-flow|routes\/admin|routes\/_|components\/admin/.test(file))
      assert.doesNotMatch(source, /<(?:input|select)[^>]*name="(?:paket|klasse|vehicleClass)"/, file);
  }
});
