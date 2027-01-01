import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { filterIndexableSitemap } from "./seo-policy.ts";
import { cmsSeoIntents, resolveSeoIntent, seoIntents } from "./seo-intents.ts";
import { cityAreaPages } from "../data/city-area-pages.ts";
import { cities, cityPickupPriceText } from "../data/site.ts";
import { cityJourneyText, citySeoCopy } from "./city-copy.ts";
import { TITLE_MAX, brandTitle } from "./brand-title.ts";
import { parseBookingSelection, serviceBookingSelection } from "./booking-selection.ts";
import { publicSeo } from "./seo-policy.ts";

test("each static indexable URL has one distinct primary intent", () => {
  const xml = filterIndexableSitemap(
    readFileSync(new URL("../data/sitemap-static.xml", import.meta.url), "utf8"),
  );
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  assert.deepEqual(Object.keys(seoIntents).sort(), paths.sort());
  const clusters = paths.map((path) => seoIntents[path].cluster);
  assert.equal(
    new Set(clusters).size,
    paths.length,
    "Two URLs must not own the same primary cluster",
  );
  for (const path of paths) assert.ok(seoIntents[path].purpose.trim(), path);
});

test("published CMS articles require a nonempty provisional or reviewed intent", () => {
  assert.equal(
    resolveSeoIntent("/unknown", { title: "Example", description: "Example" }),
    undefined,
  );
  assert.equal(resolveSeoIntent("/ratgeber/new-guide"), undefined);
  assert.equal(
    resolveSeoIntent("/ratgeber/new-guide", { title: " | White Gloss", description: "Test" }),
    undefined,
  );
  assert.equal(
    resolveSeoIntent("/ratgeber/new-guide", {
      title: "Winterpflege | White Gloss",
      description: "Tipps zur Pflege im Winter",
    })?.cluster,
    "winterpflege",
  );
  cmsSeoIntents["/ratgeber/test-override"] = {
    cluster: "test reviewed cluster",
    intent: "informational",
    purpose: "Synthetic test",
  };
  try {
    assert.equal(resolveSeoIntent("/ratgeber/test-override")?.cluster, "test reviewed cluster");
  } finally {
    delete cmsSeoIntents["/ratgeber/test-override"];
  }
});

test("each pickup city has an indexable vehicle-detailing keyword destination", () => {
  const snippets = cities.map(citySeoCopy);
  assert.equal(new Set(snippets.map((snippet) => snippet.title)).size, cities.length);
  assert.equal(new Set(snippets.map((snippet) => snippet.description)).size, cities.length);
  for (const city of cities) {
    const copy = citySeoCopy(city);
    const path = `/abholservice/${city.slug}`;
    assert.equal(publicSeo(path).status, "index");
    assert.match(copy.heading, /Fahrzeugaufbereitung/);
    assert.ok(copy.heading.includes(city.name));
    assert.ok(copy.description.includes(city.name));
    assert.match(copy.description, /Abholung|Hol- und Bringservice/);
    assert.equal(seoIntents[path].cluster, copy.cluster);
    // Von Lars am 16.12.2026 beauftragt: Ortsregel und genaue H1 der beiden neuen Seiten.
    assert.match(copy.description, /Fahrzeugaufbereitung/);
    assert.ok(copy.description.includes(cityPickupPriceText(city)), copy.description);
    assert.ok(copy.description.length <= 160, copy.description);
    assert.doesNotMatch(copy.description, /Werkstatt in Horb|\d+\s*km/);
    if (city.slug === "horb-am-neckar") {
      assert.equal(copy.title, "Fahrzeugaufbereitung Horb am Neckar ab 169 €");
      assert.notEqual(copy.cluster, seoIntents["/"].cluster);
      continue;
    }
    assert.ok(copy.title.startsWith(`Fahrzeugaufbereitung ${city.name} ab 169 €`), copy.title);
    assert.ok(brandTitle(copy.title).length <= TITLE_MAX, copy.title);
    // Kostenlos ist die Abholung nur ab Signature, neben „ab 169 €“ darf sie nicht stehen (Lars, 24.12.2026).
    assert.equal(copy.title, `Fahrzeugaufbereitung ${city.name} ab 169 €`);
    assert.doesNotMatch(copy.heading, /kostenlos|gratis|inklusive/i);
    if (/kostenlos/.test(copy.description)) assert.match(copy.description, /ab Signature kostenlos/);
    assert.equal(copy.cluster, `fahrzeugaufbereitung ${city.name.toLowerCase()}`);
    if (city.slug === "alpirsbach" || city.slug === "baiersbronn") {
      assert.equal(copy.heading, `Fahrzeugaufbereitung ${city.name} mit Abholung`);
    } else if (city.slug === "lossburg") {
      assert.equal(copy.heading, "Fahrzeugaufbereitung mit Abholung in Loßburg");
    } else if (cityAreaPages[city.slug]) {
      assert.equal(copy.heading, `Fahrzeugaufbereitung in ${city.name}`);
    }
    assert.equal(copy.linkLabel, cityAreaPages[city.slug]
      ? `Fahrzeugaufbereitung in ${city.name}`
      : `Fahrzeugaufbereitung ${city.name}`);
  }
});

test("six new pickup hubs are discoverable and preserve city and package in booking links", () => {
  const xml = filterIndexableSitemap(readFileSync(new URL("../data/sitemap-static.xml", import.meta.url), "utf8"));
  for (const slug of ["sulz-am-neckar", "empfingen", "voehringen", "dornhan", "dornstetten", "schopfloch"]) {
    const city = cities.find((item) => item.slug === slug);
    assert.ok(city, slug);
    assert.ok(xml.includes(`/abholservice/${slug}</loc>`));
    assert.ok(!xml.includes(`/leistungen/keramikversiegelung/${slug}</loc>`));
    assert.equal(cityJourneyText(city), `ca. ${city.km} km · ca. ${city.minutes} Min.`);
    assert.ok(city.pickupNote?.trim());
    assert.deepEqual(parseBookingSelection(serviceBookingSelection("keramikversiegelung", slug)), { paket: "keramik", ort: slug });
    assert.deepEqual(parseBookingSelection(serviceBookingSelection("lederreparatur", slug)), { leistung: "lederreparatur", ort: slug });
  }
});

test("Nordschwarzwald landing pages keep the chosen city in package and service inquiries", () => {
  for (const slug of ["lossburg", "freudenstadt", "alpirsbach", "baiersbronn"]) {
    assert.deepEqual(serviceBookingSelection("fahrzeugaufbereitung", slug), { ort: slug });
    assert.deepEqual(serviceBookingSelection("keramikversiegelung", slug), { paket: "keramik", ort: slug });
    assert.deepEqual(serviceBookingSelection("lederreparatur", slug), { leistung: "lederreparatur", ort: slug });
  }
});
