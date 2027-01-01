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
import { cityAreaPickupSentence } from "./city-logistics.ts";
import { cityAreaPages } from "../data/city-area-pages.ts";
import { cityAreaFaqs, cityAreaJsonLd, cityAreaPickupPrice } from "./city-area.ts";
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
    assert.deepEqual(business.specialOpeningHoursSpecification.map((day) => day.validFrom), [
      "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-31", "2027-01-01",
    ]);
    assert.ok(business.specialOpeningHoursSpecification.every((day) =>
      day.validFrom === day.validThrough && day.opens === "00:00" && day.closes === "00:00",
    ));
    assert.equal(business.name, googleProfile.name);
    assert.equal(business.telephone, "+49 152 33540284");
    assert.equal(business.url, "https://white-gloss.de/");
    assert.equal(business.founder.name, "Lars Hägele");
    assert.equal(business.founder.jobTitle, "Inhaber");
    assert.equal(business.priceRange, "€€");
    assert.match(business.description, /ab 169 € inkl\. MwSt\./);
    assert.equal(business.paymentAccepted, "EC-Karte, Debitkarte, Kreditkarte (Visa, Mastercard, American Express), NFC-Zahlung");
    assert.deepEqual(business.sameAs, [googleProfile.url, site.instagram]);
    assert.equal(business.areaServed.length, 30);
    assert.deepEqual(business.areaServed.map(({ name }) => name).sort(), [
      "Horb am Neckar", "Empfingen", "Schopfloch", "Vöhringen", "Sulz am Neckar", "Dornhan",
      "Dornstetten", "Nagold", "Freudenstadt", "Loßburg", "Oberndorf am Neckar", "Rottenburg am Neckar",
      "Herrenberg", "Tübingen", "Balingen", "Rottweil", "Böblingen", "Sindelfingen", "Calw", "Reutlingen",
      "Alpirsbach", "Baiersbronn", "Bad Rippoldsau-Schapbach", "Eutingen im Gäu", "Glatten", "Grömbach",
      "Pfalzgrafenweiler", "Seewald", "Waldachtal", "Wörnersberg",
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
        assert.deepEqual(branch.specialOpeningHoursSpecification, [{
          "@type": "OpeningHoursSpecification", validFrom: "2027-01-01", validThrough: "2027-01-01",
          opens: "00:00", closes: "00:00",
        }]);
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it("trennt in den FAQ Werkstattzeiten und individuell vereinbarte Ausnahmen", () => {
    const answers = faqs.filter(({ group }) => group === "Werkstatt & Termine").map(({ a }) => a);
    assert.ok(answers.some((a) => /Samstag und Sonntag.*geschlossen.*nur nach Terminvereinbarung/.test(a)));
    assert.ok(answers.some((a) => /Abholungen über unseren Hol- und Bringservice.*nur nach vorheriger Absprache innerhalb dieser Öffnungszeiten/.test(a)));
    assert.ok(answers.every((a) => !/Wochenende möglich/.test(a)));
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
      assert.match(html, /Abholung und Rückgabe.*nur nach vorheriger Absprache innerhalb der Öffnungszeiten/i, slug);
      assert.doesNotMatch(html, /am Wochenende möglich/i, slug);
      assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1);
      assert.equal((html.match(/data-city-whatsapp/g) ?? []).length, 1, slug);
      const content = html.replace(/<script[^>]*>[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, "");
      assert.equal((html.match(/class="hero__rating"/g) ?? []).length, 1, slug);
      assert.ok(content.includes("★★★★★ 4,9 von 5 · 22 Google-Bewertungen"), slug);
      assert.ok(content.includes("Politur vor der Versiegelung inklusive"), slug);
      assert.ok(content.includes(cityAreaPickupSentence(city)), slug);
      assert.ok(content.includes("Tiefgarage unter dem Kasino"), slug);
      assert.ok(content.includes("Arnistal 27") && content.includes("Hauptstraße 45"), slug);
      assert.doesNotMatch(html, /bis (10|20|50|60) km|Werkstatt in Horb|Just Gloss|Preisstaffel/i, slug);
      for (const href of ["/preise", "/leistungen/keramikversiegelung", "/leistungen/leasingrueckgabe", "/kontakt"]) {
        assert.ok(html.includes(`href="${href}"`), `${slug} ${href}`);
      }
      const faqSchemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
        .map(([, json]) => JSON.parse(json)).filter((schema) => schema["@type"] === "FAQPage");
      assert.equal(faqSchemas.length, 1, slug);
      assert.ok(faqSchemas[0].mainEntity.some((item: { acceptedAnswer: { text: string } }) =>
        item.acceptedAnswer.text.includes(city.name) && content.includes(item.acceptedAnswer.text),
      ), slug);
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
      assert.ok(html.includes(`href="/konfigurator?ort=${slug}"`));
      assert.ok(html.includes(`href="/pakete/ceramic?ort=${slug}"`));
      assert.ok(html.includes(`href="/abholservice/${slug === "lossburg" ? "freudenstadt" : "lossburg"}"`));
    }
  });

  it("keeps every city canonical and service area attached to the Horb office", () => {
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

// Von Lars am 16.12.2026 beauftragt: sieben Ortsseiten mit eigenem Inhalt, FAQ und Schema.
describe("Ortsseiten mit eigenem Ortsabschnitt", () => {
  const slugs = Object.keys(cityAreaPages);

  async function render(city: (typeof cities)[number]) {
    const root = createRootRoute();
    const route = createRoute({
      getParentRoute: () => root,
      path: "/abholservice/$city",
      component: () => createElement(CityLanding, { city }),
    });
    const router = createRouter({
      routeTree: root.addChildren([route]),
      history: createMemoryHistory({ initialEntries: [`/abholservice/${city.slug}`] }),
    });
    await router.load();
    return renderToStaticMarkup(createElement(RouterProvider, { router }));
  }

  const schemas = (html: string) =>
    [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(([, json]) => JSON.parse(json));

  it("deckt genau die beauftragten Orte ab und jeder Ort hat eine eigene URL", () => {
    assert.deepEqual([...slugs].sort(), [
      "alpirsbach", "baiersbronn", "dornhan", "freudenstadt", "lossburg", "oberndorf-am-neckar", "rottenburg-am-neckar", "sulz-am-neckar",
    ]);
    for (const slug of slugs) assert.ok(cities.some((city) => city.slug === slug), slug);
    assert.equal(new Set(cities.map((city) => city.slug)).size, cities.length);
  });

  it("trennt kostenlose Orte von Abholung nach Entfernung auch ohne gemessene Strecke", () => {
    for (const slug of ["alpirsbach", "baiersbronn"]) {
      const city = cities.find((entry) => entry.slug === slug)!;
      assert.equal(city.km, null);
      assert.equal(city.minutes, null);
      assert.equal(citySeoCopy(city).heading, `Fahrzeugaufbereitung ${city.name} mit Abholung`);
    }
    for (const slug of slugs) {
      const city = cities.find((entry) => entry.slug === slug)!;
      const free = ["alpirsbach", "baiersbronn", "freudenstadt", "lossburg", "sulz-am-neckar"].includes(slug);
      assert.equal(cityAreaPickupPrice(city), free ? "ab Signature kostenlos" : "Preis nach Entfernung");
      const faq = cityAreaFaqs(city).map(({ a }) => a).join(" ");
      if (free) assert.match(faq, /Hol- und Bringservice ab dem Paket Signature kostenlos/);
      else assert.match(faq, /Preis nach Entfernung.*morgens in Horb am Neckar.*Adresse.*vor der Zusage/);
    }
  });

  it("rendert H1, Fakten, Pakete, Leasing, FAQ, Bewertung und interne Links ohne JavaScript", async () => {
    for (const slug of slugs) {
      const city = cities.find((entry) => entry.slug === slug)!;
      const html = await render(city);
      assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1, slug);
      const heading = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]*>/g, "");
      assert.equal(heading, citySeoCopy(city).heading, slug);
      assert.ok(html.includes(`Autoaufbereitung in ${city.name} mit Hol- und Bringservice`), slug);
      assert.ok(html.includes(`Keramikversiegelung für Kunden aus ${city.name}`), slug);
      assert.ok(html.includes("Leasingrückgabe: Aufbereitung vor der Rückgabe"), slug);
      assert.ok(html.includes("Innenraumreinigung und Lederpflege"), slug);
      assert.ok(html.includes("4,9 von 5 · 22 Google-Bewertungen"), slug);
      for (const price of ["169", "379", "599"]) assert.ok(html.includes(`ab ${price}`), `${slug} ${price}`);
      assert.ok(html.includes("Politur vor der Versiegelung inklusive"), slug);
      for (const href of ["/preise", "/leistungen/keramikversiegelung", "/leistungen/leasingrueckgabe", "/kontakt", "/leistungen/innenraumreinigung"]) {
        assert.ok(html.includes(`href="${href}"`), `${slug} ${href}`);
      }
      assert.doesNotMatch(html, /Garantie(zeit)? von|Jahre Garantie|Jahre Haltbarkeit/i, slug);
    }
  });

  it("gibt FAQ-Schema nur mit den sichtbaren Fragen aus und führt den Ort im Einzugsgebiet", async () => {
    for (const slug of slugs) {
      const city = cities.find((entry) => entry.slug === slug)!;
      const html = await render(city);
      const faqSchemas = schemas(html).filter((schema) => schema["@type"] === "FAQPage");
      assert.equal(faqSchemas.length, 1, slug);
      const questions = faqSchemas[0].mainEntity as { name: string; acceptedAnswer: { text: string } }[];
      for (const { q } of cityAreaFaqs(city)) {
        assert.ok(questions.some((entry) => entry.name === q), `${slug}: ${q}`);
      }
      for (const entry of questions) {
        assert.ok(html.includes(`<summary>${entry.name}`), `${slug}: Frage nicht sichtbar: ${entry.name}`);
        assert.ok(html.includes(entry.acceptedAnswer.text.replaceAll("&", "&amp;")), `${slug}: Antwort nicht sichtbar: ${entry.name}`);
      }
      const faqQuestions = cityAreaFaqs(city).map(({ q }) => q);
      for (const expected of [
        `Holt ihr mein Auto in ${city.name} ab?`,
        `Was kostet eine Fahrzeugaufbereitung in ${city.name}?`,
        "Wo gebe ich mein Auto ab, in Horb oder in Loßburg?",
        `Wer macht Keramikversiegelung in ${city.name}?`,
        `Was kostet die Aufbereitung vor der Leasingrückgabe in ${city.name}?`,
      ]) assert.ok(faqQuestions.includes(expected), `${slug}: ${expected}`);

      const graph = cityAreaJsonLd(city)["@graph"];
      assert.deepEqual(graph.map((node) => node.serviceType), [
        "Fahrzeugaufbereitung", "Autoaufbereitung", "Innenraumreinigung", "Keramikversiegelung", "Leasingaufbereitung",
      ]);
      for (const node of graph) {
        assert.deepEqual(node.areaServed, { "@type": "City", name: city.name });
        assert.equal(node.provider["@id"], `${site.origin}/#betrieb`);
        assert.ok(node.offers.priceSpecification.minPrice >= 169);
        assert.doesNotMatch(JSON.stringify(node), /warranty|Garantie|aggregateRating|reviewCount/i);
      }
    }
  });

  it("unterscheidet die Ortstexte deutlich voneinander", () => {
    const fields = ["intro", "places", "handover", "ceramic", "leasing", "where"] as const;
    for (const field of fields) {
      const values = slugs.map((slug) => cityAreaPages[slug][field]);
      assert.equal(new Set(values).size, values.length, field);
    }
    const sentences = slugs.flatMap((slug) =>
      fields.flatMap((field) => cityAreaPages[slug][field].split(/(?<=[a-zäöüß][.!?])\s+/)),
    );
    const repeated = sentences.filter((sentence, index) => sentences.indexOf(sentence) !== index);
    assert.deepEqual(repeated, []);
  });
});
