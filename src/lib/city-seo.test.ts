import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryHistory, createRootRoute, createRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import { CityLanding } from "@/components/city-landing";
import { cities, faqs, site } from "@/data/site";
import { googleProfile } from "@/data/google-profile";
import { localBusinessJsonLd } from "./seo.ts";
import { cityJsonLd, serviceCityHeading, serviceCityTitle, whatsappForCity } from "./city-seo.ts";

describe("city landing SEO", () => {
  it("beschränkt die regulären Werkstattzeiten in beiden Startseiten auf Montag bis Freitag", () => {
    for (const location of ["horb", "lossburg"] as const) {
      const graph = localBusinessJsonLd(location)["@graph"];
      const businesses = graph.filter((item) => "openingHoursSpecification" in item);
      assert.equal(businesses.length, 1);
      const business = businesses[0];
      assert.deepEqual(business.openingHoursSpecification, [{
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "09:00",
        closes: "17:00",
      }]);
      assert.equal(business.name, googleProfile.name);
      assert.equal(business.telephone, "+4915233540284");
      assert.equal(business.email, "info@white-gloss.de");
      assert.equal(business.address?.streetAddress, "Arnistal 27");
      assert.equal(business.address?.postalCode, "72160");
      assert.equal(business.address?.addressLocality, "Horb am Neckar");
    }
  });

  it("trennt in den FAQ Werkstattzeiten und individuell vereinbarte Ausnahmen", () => {
    const answers = faqs.filter(({ group }) => group === "Werkstatt & Termine").map(({ a }) => a);
    assert.ok(answers.some((a) => /Samstag und Sonntag.*geschlossen.*nur nach Terminvereinbarung/.test(a)));
    assert.ok(answers.some((a) => /nach vorheriger Absprache.*außerhalb.*Wochenende.*Abholung und Rückgabe/.test(a)));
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

