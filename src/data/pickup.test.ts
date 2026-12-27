import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
  cities,
  extras,
  packages,
  cityPickupFee,
  pickupKeramikNote,
  cityPickupPriceText,
  pickupTierSummary,
  quoteTotal,
} from "./site.ts";

const srcRoot = fileURLToPath(new URL("..", import.meta.url));

function walk(dir: string, acc: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, acc);
    else if (/\.(ts|tsx|js|mjs|cjs)$/.test(extname(name))) acc.push(full);
  }
  return acc;
}

describe("pickup pricing source of truth", () => {
  const free = new Set([
    "alpirsbach", "bad-rippoldsau-schapbach", "baiersbronn", "dornstetten",
    "empfingen", "eutingen-im-gaeu", "freudenstadt", "glatten", "groembach",
    "horb-am-neckar", "lossburg", "pfalzgrafenweiler", "schopfloch", "seewald",
    "waldachtal", "woernersberg", "sulz-am-neckar", "voehringen",
  ]);

  it("quotes only the 18 approved free towns, and only from Signature on, even without a measured route", () => {
    assert.equal(free.size, 18);
    assert.equal(cities.filter((city) => free.has(city.slug)).length, free.size);
    for (const city of cities) {
      for (const { id: packageId, price } of packages) {
        // Classic wird gebracht, den Hol- und Bringservice gibt es ab Signature (Lars, 24.12.2026, 02:11 Uhr).
        const expected = free.has(city.slug) && packageId !== "basis" ? 0 : null;
        const label = `${city.slug} ${packageId}`;
        assert.equal(cityPickupFee(city, packageId), expected, label);
        assert.equal(cityPickupPriceText(city, packageId), packageId === "basis" ? "ab Signature" : expected === 0 ? "kostenlos" : "Preis nach Entfernung", label);
        const quote = quoteTotal({ packageId, classId: "kompakt", extraIds: [], citySlug: city.slug });
        assert.equal(quote.pickup, expected, label);
        assert.equal(quote.pickupOnRequest, expected === null, label);
        assert.equal(quote.total, price, label);
      }
    }
  });

  it("derives the public summary from the same free towns and explains address pricing", () => {
    const summary = pickupTierSummary();
    for (const city of cities) assert.equal(summary.includes(city.name), free.has(city.slug), city.slug);
    assert.match(summary, /Kostenlos in .*Preis nach Entfernung.*morgens in Horb am Neckar.*Adresse vor der Zusage/);
    assert.match(pickupKeramikNote(), /Hol- und Bringservice.*ab White-Gloss Signature/);
    assert.doesNotMatch(summary + pickupKeramikNote(), /km|€|Festpreis|Pauschale/i);
  });

  it("keeps city blurbs free of hardcoded euro amounts", () => {
    for (const city of cities) {
      assert.equal(
        /\d+\s*€|\d+\s*Euro/.test(city.blurb),
        false,
        `${city.name}: Preis gehört in die zentrale Ortsregel, nicht in den Blurb`,
      );
    }
  });

  it("treats unknown city slugs as on request, not free", () => {
    const quote = quoteTotal({
      packageId: "basis",
      classId: "kompakt",
      extraIds: [],
      citySlug: "not-a-city",
    });
    assert.equal(quote.pickup, null);
    assert.equal(quote.pickupOnRequest, true);
  });

  it("distinguishes no pickup from a pickup awaiting an individual quote", () => {
    const selection = { packageId: "keramik" as const, classId: "suv" as const, extraIds: ["felgen"] };
    const none = quoteTotal(selection);
    const pricedLater = quoteTotal({ ...selection, citySlug: "dornhan" });
    const free = quoteTotal({ ...selection, citySlug: "baiersbronn" });
    assert.equal(none.pickup, 0);
    assert.equal(none.pickupOnRequest, false);
    assert.equal(pricedLater.pickup, null);
    assert.equal(pricedLater.pickupOnRequest, true);
    assert.equal(free.pickup, 0);
    assert.equal(free.pickupOnRequest, false);
    // 749 + 120 (Extra ohne Klassenaufschlag) = 869 €.
    assert.equal(pricedLater.total, 869);
    assert.equal(pricedLater.total, none.total);
    assert.equal(free.total, none.total);
  });

  it("does not leave a second hardcoded pickup staffel in source", () => {
    const files = walk(srcRoot).filter((file) => !file.endsWith(".test.ts"));
    const banned = [
      /bis (?:10|60) km (?:ist )?(?:kostenlos|inklusive|enthalten)/i,
      /bis 20 km 50 Euro/i,
      /bis 50 km 70 Euro/i,
      /bis 20 km 50 €/,
      /bis 50 km 70 €/,
      /bis 10 km 20/,
      /10 km.{0,24}20,?0{0,2}\s*€/,
      /20,00\s*€.{0,24}10 km/,
    ];
    const hits: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      for (const pattern of banned) {
        if (pattern.test(text)) hits.push(`${file}: ${pattern}`);
      }
    }
    assert.deepEqual(hits, []);
  });

  it("offers no fixed pickup price, neither the former 30 € nor any other, and none for Classic or Express", () => {
    // Bis 16.12.2026 standen 30 € für Sulz, Vöhringen und Schopfloch in den Texten. Das darf nicht zurückkommen (Lars, 25.12.2026).
    const pickup = /abhol|hol-\s?(?:und|\/|&)\s?bring|pickup/i, amount = /(?<![\d.,])[1-9]\d*(?:,\d{2})?\s*(?:€|Euro)/;
    const hits: string[] = [];
    for (const file of walk(srcRoot).filter((name) => !/\.test\.ts$/.test(name)))
      for (const line of readFileSync(file, "utf8").split("\n").filter((text) => !/^\s*(?:\/\/|\*|\/\*)/.test(text)))
        for (const sentence of line.split(/(?<=[.!?])\s/)) if (pickup.test(sentence) && amount.test(sentence)) hits.push(`${file}: ${sentence.trim().slice(0, 160)}`);
    assert.deepEqual(hits, []);
  });

  it("does not advertise obsolete extra prices", () => {
    const ozon = extras.find((item) => item.id === "ozon");
    const leder = extras.find((item) => item.id === "leder");
    assert.equal(ozon?.price, 50);
    assert.equal(leder?.price, 150);
    const files = walk(srcRoot).filter((file) => !file.endsWith(".test.ts"));
    const stale = [
      /59 Euro/i,
      /Ozonbehandlung für 59/,
      /Lederpflege Deluxe kostet zusätzlich 119/,
      /Keramik 5 Jahre/,
      /5-Jahres-Beschichtung extra/,
    ];
    const hits: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      for (const pattern of stale) {
        if (pattern.test(text)) hits.push(`${file}: ${pattern}`);
      }
    }
    assert.deepEqual(hits, []);
  });
});

it("does not price retired ceramic layers in a new estimate", () => {
  const selection = { packageId: "basis" as const, classId: "kompakt" as const, extraIds: ["keramik-ultra"] };
  assert.equal(quoteTotal(selection).total, quoteTotal({ ...selection, extraIds: [] }).total);
  assert.equal(extras.find((e) => e.id === "keramik-ultra")?.requestable, false);
});
