import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import * as prices from "../src/data/prices.ts";
import * as media from "../src/data/media-src.ts";
import * as site from "../src/data/site.ts";
import * as profile from "../src/data/google-profile.ts";
import * as homeLocation from "../src/data/home-location.ts";
import * as panelInhalte from "../src/data/panel-inhalte.ts";
import * as brandTitle from "../src/lib/brand-title.ts";
import * as policy from "../src/lib/seo-policy.ts";
import * as pageSchema from "../src/lib/page-schema.ts";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const source = readFileSync(new URL("../src/lib/seo.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
});
const dependencies = {
  "../data/prices.ts": prices,
  "@/data/media-src": media,
  "@/data/site": site,
  "@/data/google-profile": profile,
  "@/data/home-location": homeLocation,
  "@/lib/brand-title": brandTitle,
  "@/data/panel-inhalte": panelInhalte,
  "@/lib/seo-policy": policy,
  "@/lib/page-schema": pageSchema,
};
const exports = {};
new Function("require", "exports", compiled.outputText)((specifier) => {
  assert.ok(specifier in dependencies, `Unexpected production dependency: ${specifier}`);
  return dependencies[specifier];
}, exports);

function imageMetadata(image) {
  const head = exports.pageHead({
    title: "Geprüfte Bildmetadaten",
    description: "Serverlose Regression",
    path: "/ueber-uns",
    ...(image ? { image } : {}),
  });
  return {
    image: head.meta.find((tag) => tag.property === "og:image")?.content,
    type: head.meta.find((tag) => tag.property === "og:image:type")?.content,
  };
}

test("pageHead describes extensionless public Studio images as the WebP returned by the media route", () => {
  const image = "/api/studio-media/12345678-1234-4123-8123-123456789abc";
  assert.deepEqual(imageMetadata(image), {
    image: `${site.site.origin}${image}`,
    type: "image/webp",
  });
});

test("pageHead preserves ordinary JPEG, WebP and default image metadata", () => {
  for (const [image, expectedImage, type] of [
    ["/media/atelier.jpg", "/media/atelier.jpg", "image/jpeg"],
    ["/media/atelier-800.webp", "/media/atelier-800.webp", "image/webp"],
    [undefined, media.originalLogoHref ? "/media/brand/logo-og.png" : "/media/hero.jpg", media.originalLogoHref ? "image/png" : "image/jpeg"],
    ["/api/studio-media-upload", "/api/studio-media-upload", "image/jpeg"],
    ["/media/other-extensionless-image", "/media/other-extensionless-image", "image/jpeg"],
  ]) {
    assert.deepEqual(imageMetadata(image), {
      image: `${site.site.origin}${expectedImage}`,
      type,
    });
  }
});

test("Jede Startseite beschreibt genau die lokale Werkstatt ohne eigene Google-Sterne im Schema", () => {
  for (const [location, path, title] of [
    ["horb", "/", "Fahrzeugaufbereitung Horb am Neckar & Loßburg | White-Gloss"],
    ["lossburg", "/freudenstadt-lossburg", homeLocation.lossburgHome.title],
  ]) {
    const graph = exports.localBusinessJsonLd(location)["@graph"];
    const pages = graph.filter((item) => item["@type"] === "WebPage");
    assert.equal(pages.length, 1);
    const url = `${site.site.origin}${path}`;
    assert.equal(pages[0]["@id"], `${url}#webpage`);
    assert.equal(pages[0].url, url);
    assert.equal(pages[0].name, title);
    assert.equal(pages[0].publisher["@id"], `${site.site.origin}/#betrieb`);
    const workshops = graph.filter((item) => item["@type"] === "AutomotiveBusiness");
    assert.equal(workshops.length, 1);
    const [workshop] = workshops;
    assert.equal(workshop["@id"], `${url}#betrieb`);
    assert.equal(pages[0].mainEntity["@id"], workshop["@id"]);
    assert.equal(workshop.address.addressLocality, location === "lossburg" ? "Loßburg" : "Horb am Neckar");
    const rated = graph.filter((item) => item.aggregateRating);
    assert.equal(rated.length, 0);
    const publisher = graph.find(item => item["@id"] === pageSchema.businessId);
    assert.equal(publisher.name, profile.googleProfile.name);
    assert.equal(pages[0].description.includes("Neueröffnung"), location === "lossburg");
    const branch = location === "lossburg" ? workshop : publisher.department;
    assert.equal(branch["@id"], site.site.origin + homeLocation.lossburgHome.path + "#betrieb");
    assert.equal(branch.address.streetAddress, "Hauptstraße 45");
    assert.equal(branch.address.postalCode, "72290");
    assert.equal(branch.address.addressLocality, "Loßburg");
    assert.equal(branch.openingHoursSpecification[0].validFrom, "2027-01-01");
    assert.deepEqual(branch.additionalProperty, {
      "@type": "PropertyValue", name: "openingDate", value: "2027-01-01",
    });
    assert.equal(branch.aggregateRating, undefined);
    if (location === "lossburg") {
      assert.equal(publisher["@type"], "Organization");
      assert.equal(publisher.department["@id"], workshop["@id"]);
      assert.equal(workshop.branchOf["@id"], publisher["@id"]);
      assert.equal(workshop.aggregateRating, undefined);
      assert.equal(workshop.geo, undefined);
      assert.equal(graph.find((item) => item["@type"] === "Service").provider["@id"], workshop["@id"]);
      assert.doesNotMatch(JSON.stringify(graph), /Arnistal 27|Fahrzeugaufbereitung in Horb am Neckar:/);
      assert.deepEqual(workshop.openingHoursSpecification, [{
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "09:00",
        closes: "17:00",
        validFrom: "2027-01-01",
      }]);
      assert.deepEqual(workshop.specialOpeningHoursSpecification, [{
        "@type": "OpeningHoursSpecification", validFrom: "2027-01-01", validThrough: "2027-01-01",
        opens: "00:00", closes: "00:00",
      }]);
    } else {
      assert.equal(publisher, workshop);
      assert.equal(workshop.address.streetAddress, "Arnistal 27");
      assert.deepEqual(workshop.hasOfferCatalog, pageSchema.packagesOfferCatalog());
    }
  }
});

test("Loßburg verknüpft die vier sichtbaren Standortfragen samt Antworten mit der Seite", () => {
  const graph = exports.localBusinessJsonLd("lossburg")["@graph"];
  const faqs = graph.filter((item) => item["@type"] === "FAQPage");
  assert.equal(faqs.length, 1);
  const [faq] = faqs;
  const url = site.site.origin + homeLocation.lossburgHome.path;
  assert.equal(faq.isPartOf["@id"], `${url}#webpage`);
  assert.equal(faq.url, `${url}#lossburg-fragen`);
  assert.equal(faq.mainEntity.length, 4);
  assert.deepEqual(faq.mainEntity, homeLocation.lossburgFaqs.map(({ question, answer }) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text: answer },
  })));
});
