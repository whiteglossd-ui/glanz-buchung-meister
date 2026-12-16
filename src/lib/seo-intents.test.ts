import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { filterIndexableSitemap } from "./seo-policy.ts";
import { cmsSeoIntents, resolveSeoIntent, seoIntents } from "./seo-intents.ts";
import { cityAreaPages } from "../data/city-area-pages.ts";
import { cities } from "../data/site.ts";
import { cityJourneyText, citySeoCopy } from "./city-copy.ts";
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
    // Von Lars am 16.12.2026 beauftragt: eigene Titel-, H1- und Meta-Regeln für diese sieben Ortsseiten.
    if (cityAreaPages[city.slug]) {
      assert.equal(
        copy.title,
        `Fahrzeugaufbereitung ${city.name} | Autoaufbereitung & Keramikversiegelung – White-Gloss Detailing`,
      );
      assert.equal(copy.heading, `Fahrzeugaufbereitung in ${city.name}`);
      assert.equal(copy.linkLabel, `Fahrzeugaufbereitung in ${city.name}`);
      assert.equal(copy.cluster, `fahrzeugaufbereitung ${city.name.toLowerCase()}`);
      assert.match(copy.description, /Hol- und Bringservice/);
      assert.match(copy.description, /ab 149 €/);
      assert.match(copy.description, /4,9 Sterne/);
      assert.ok(copy.description.length <= 160, copy.description);
      continue;
    }
    assert.match(copy.title, /Abholung/);
    assert.match(copy.description, /Werkstatt in Horb/);
    if (city.slug !== "horb-am-neckar") {
      assert.ok(copy.title.startsWith(`Fahrzeugaufbereitung ${city.name}`));
      assert.equal(copy.linkLabel, `Fahrzeugaufbereitung ${city.name}`);
      assert.equal(copy.cluster, `fahrzeugaufbereitung ${city.name.toLowerCase()}`);
    }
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

test("both Nordschwarzwald landing pages keep the chosen city in package and service inquiries", () => {
  for (const slug of ["lossburg", "freudenstadt"]) {
    assert.deepEqual(serviceBookingSelection("fahrzeugaufbereitung", slug), { ort: slug });
    assert.deepEqual(serviceBookingSelection("keramikversiegelung", slug), { paket: "keramik", ort: slug });
    assert.deepEqual(serviceBookingSelection("lederreparatur", slug), { leistung: "lederreparatur", ort: slug });
  }
});
