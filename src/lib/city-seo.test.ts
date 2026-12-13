import assert from "node:assert/strict";
import { describe, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryHistory, createRootRoute, createRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import { CityLanding } from "@/components/city-landing";
import { cities, detailingFaqs, faqs, site } from "@/data/site";
import { googleProfile } from "@/data/google-profile";
import { localBusinessJsonLd, pageHead } from "./seo.ts";
import { citySeoCopy } from "./city-copy.ts";
import { cityJsonLd, serviceCityHeading, serviceCityTitle, whatsappForCity } from "./city-seo.ts";

describe("city landing SEO", () => {
  const regularHours = {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    opens: "09:00",
    closes: "17:00",
  };

  it("führt das Horber Betriebsprofil mit den bestätigten Werkstattzeiten und Kontaktdaten", () => {
    const graph = localBusinessJsonLd("horb")["@graph"];
    const businesses = graph.filter((item) => "openingHoursSpecification" in item);
    assert.equal(businesses.length, 1);
    const business = businesses[0];
    assert.ok("geo" in business && business.geo);
    assert.equal(business["@id"], `${site.origin}/#betrieb`);
    assert.deepEqual(business.openingHoursSpecification, [regularHours]);
    assert.equal(business.name, googleProfile.name);
    assert.equal(business.telephone, "+49 152 33540284");
    assert.equal(business.url, "https://white-gloss.de/");
    assert.equal(business.founder.name, "Lars Hägele");
    assert.equal(business.founder.jobTitle, "Inhaber");
    assert.equal(business.priceRange, "€€");
    assert.match(business.description, /ab 149 € inkl\. MwSt\./);
    assert.equal(business.paymentAccepted, "EC-Karte, Debitkarte, Kreditkarte (Visa, Mastercard, American Express), NFC-Zahlung");
    assert.deepEqual(business.sameAs, [googleProfile.url, site.instagram]);
    assert.equal(business.areaServed.length, 20);
    assert.deepEqual(business.areaServed.map(({ name }) => name).sort(), [
      "Horb am Neckar", "Empfingen", "Schopfloch", "Vöhringen", "Sulz am Neckar", "Dornhan",
      "Dornstetten", "Nagold", "Freudenstadt", "Loßburg", "Oberndorf am Neckar", "Rottenburg am Neckar",
      "Herrenberg", "Tübingen", "Balingen", "Rottweil", "Böblingen", "Sindelfingen", "Calw", "Reutlingen",
    ].sort());
    assert.equal(business.email, "info@white-gloss.de");
    assert.equal(business.address?.streetAddress, "Arnistal 27");
    assert.equal(business.address?.postalCode, "72160");
    assert.equal(business.address?.addressLocality, "Horb am Neckar");
  });

  it("beschreibt die regulären Zeiten in Loßburg ab 1. Januar ohne Feiertags- oder Terminzusage", () => {
    vi.useFakeTimers();
    try {
      for (const utc of ["2026-12-31T22:59:59Z", "2026-12-31T23:00:00Z", "2027-01-02T12:00:00Z"]) {
        vi.setSystemTime(new Date(utc));
        const graph = localBusinessJsonLd("lossburg")["@graph"];
        const branch = graph.find((item) => item["@id"] === `${site.origin}/freudenstadt-lossburg#betrieb`);
        assert.ok(branch && "branchOf" in branch && branch.branchOf);
        assert.equal(branch["@type"], "AutomotiveBusiness");
        assert.equal(branch.telephone, "+49 152 33540284");
        assert.equal(branch.email, "info@white-gloss.de");
        assert.equal(branch.address.streetAddress, "Hauptstraße 45");
        assert.equal(branch.address.postalCode, "72290");
        assert.equal(branch.address.addressLocality, "Loßburg");
        assert.equal(branch.branchOf["@id"], `${site.origin}/#betrieb`);
        assert.match(branch.description, /Fahrzeugaufbereitung in Loßburg ab 1\. Januar 2027/);
        assert.match(branch.description, /Büro bleibt in Horb am Neckar/);
        assert.match(branch.description, /nach bestätigtem Termin.*Tiefgarage unter dem Kasino/);
        assert.doesNotMatch(branch.description, /jetzt geöffnet|ab sofort/i);
        assert.ok(!("geo" in branch));
        assert.deepEqual(branch.openingHoursSpecification, [{ ...regularHours, validFrom: "2027-01-01" }]);
        assert.equal(graph.filter((item) => "openingHoursSpecification" in item).length, 1);
        assert.ok(graph.every((item) => !("specialOpeningHoursSpecification" in item)));
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it("trennt in den FAQ Werkstattzeiten und individuell vereinbarte Ausnahmen", () => {
    const answers = faqs.filter(({ group }) => group === "Werkstatt & Termine").map(({ a }) => a);
    assert.ok(answers.some((a) => /Samstag und Sonntag.*geschlossen.*nur nach Terminvereinbarung/.test(a)));
    assert.ok(answers.some((a) => /Abholungen über unseren Hol- und Bringservice.*nach vorheriger Absprache.*außerhalb.*Wochenende/.test(a)));
  });

  it("offers personal advice over WhatsApp without asking for public photos", () => {
    const url = new URL(whatsappForCity("Nagold"));
    const configured = new URL(site.whatsappHref);
    assert.equal(url.origin, configured.origin);
    assert.equal(url.pathname, configured.pathname);
    assert.equal(url.searchParams.get("phone"), configured.searchParams.get("phone"));
    assert.equal(url.searchParams.get("text"), "Hallo White-Gloss Detailing, ich interessiere mich für eine Fahrzeugaufbereitung in Nagold und wünsche eine persönliche Beratung zu meinem Anliegen und dem voraussichtlichen Aufwand.");
    assert.doesNotMatch(url.searchParams.get("text")!, /foto|hochlad|upload/i);
  });
  const horb = cities.find((city) => city.slug === "horb-am-neckar");
  const nagold = cities.find((city) => city.slug === "nagold");

  it("keeps the Horb service-city title distinct from the homepage", () => {
    assert.ok(horb);
    assert.equal(
      serviceCityTitle("Fahrzeugaufbereitung", horb),
      "Fahrzeugaufbereitung mit Abholung in Horb | White-Gloss Detailing",
    );
    assert.equal(
      serviceCityTitle("Innenraumreinigung", nagold!),
      "Innenraumreinigung Nagold | White-Gloss Detailing",
    );
    assert.equal(
      serviceCityHeading("Fahrzeugaufbereitung", horb),
      "Fahrzeugaufbereitung mit Abholung in Horb am Neckar",
    );
    assert.equal(serviceCityHeading("Innenraumreinigung", nagold!), "Innenraumreinigung für Fahrzeuge aus Nagold");
  });

  it("describes the city page as a service from the real Horb business", () => {
    assert.ok(nagold);
    const schema = cityJsonLd(nagold);
    const service = schema["@graph"][0];

    assert.equal(service["@type"], "Service");
    assert.equal(service["@id"], `${site.origin}/abholservice/nagold#service`);
    assert.equal(service.provider["@id"], `${site.origin}/#betrieb`);
    assert.equal(service.provider.address.addressLocality, site.city);
    assert.deepEqual(service.areaServed, { "@type": "City", name: "Nagold" });
  });

  it("nennt den Abholort ohne die Doppelung Fahrzeugaufbereitung für Fahrzeuge", () => {
    for (const city of cities.filter((entry) => entry.km !== 0)) {
      const heading = serviceCityHeading("Fahrzeugaufbereitung", city);
      assert.equal(heading, `Fahrzeugaufbereitung mit Abholung aus ${city.name}`);
      assert.notEqual(heading, citySeoCopy(city).heading);
    }
  });

  it("zeigt in allen Abholorten die Zeitabsprache und erhält die lokalen Einstiege", async () => {
    for (const city of cities) {
      const { slug } = city;
      const path = `/abholservice/${slug}`;
      const root = createRootRoute();
      const route = createRoute({
        getParentRoute: () => root,
        path: "/abholservice/$city",
        component: () => createElement(CityLanding, { city }),
      });
      const router = createRouter({
        routeTree: root.addChildren([route]),
        history: createMemoryHistory({ initialEntries: [path] }),
      });
      await router.load();
      const html = renderToStaticMarkup(createElement(RouterProvider, { router }));
      assert.match(html, /Abholung und Rückgabe.*nach vorheriger Absprache.*außerhalb der Werkstattzeiten und am Wochenende/i, slug);
      assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1);
      assert.equal((html.match(/data-city-whatsapp/g) ?? []).length, 1, slug);
      assert.ok(html.includes(whatsappForCity(city.name).replaceAll("&", "&amp;")), slug);
      assert.doesNotMatch(html, /city-wa-bar|<details[^>]* open[ =>]/, slug);
      const head = pageHead({ ...citySeoCopy(city), path });
      assert.deepEqual(head.links.filter((link) => link.rel === "canonical").map((link) => link.href),
        [site.origin + path], slug);
      if (slug === "freudenstadt") {
        assert.equal(detailingFaqs.length, 4);
        const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
          .map(([, json]) => JSON.parse(json)).filter((schema) => schema["@type"] === "FAQPage");
        assert.equal(schemas.length, 1);
        for (const [i, { q, a }] of detailingFaqs.entries()) {
          assert.equal(schemas[0].mainEntity[i].name, q);
          assert.equal(schemas[0].mainEntity[i].acceptedAnswer.text, a);
          assert.ok(html.includes(`<summary>${q}`) && html.includes(`>${a}</p>`));
          assert.ok(faqs.some((faq) => faq.q === q && faq.a === a));
        }
      }
      if (slug !== "lossburg" && slug !== "freudenstadt") continue;
      assert.match(html, /Lars Hägele/);
      assert.match(html, /Loßburg/);
      assert.match(html, /1\. Januar 2027/);
      assert.ok(html.includes(`href="/?ort=${slug}#buchung"`));
      assert.ok(html.includes(`href="/?paket=keramik&amp;ort=${slug}#buchung"`));
      assert.ok(html.includes(`href="/abholservice/${slug === "lossburg" ? "freudenstadt" : "lossburg"}"`));
    }
  });

  it("keeps every city canonical and service area attached to the operating Horb workshop", () => {
    assert.ok(cities.some((city) => city.slug === "lossburg"));
    for (const city of cities) {
      const schema = cityJsonLd(city)["@graph"][0];
      assert.equal(schema.url, `${site.origin}/abholservice/${city.slug}`, city.slug);
      assert.equal(schema.provider["@id"], `${site.origin}/#betrieb`, city.slug);
      assert.equal(schema.provider.address.addressLocality, site.city, city.slug);
      assert.deepEqual(schema.areaServed, { "@type": "City", name: city.name }, city.slug);
    }
  });
});

