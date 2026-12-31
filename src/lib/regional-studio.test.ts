import assert from "node:assert/strict";
import { test } from "node:test";
import { cities, cityPickupPriceText, packages, quoteTotal, services, site } from "../data/site.ts";
import { cityAreaPages } from "../data/city-area-pages.ts";
import { cityJourneyText, citySeoCopy, pickupCardPrice, pickupCardLabel } from "./city-copy.ts";
import { cityPlanningText, cityLogisticsFaq } from "./city-logistics.ts";
import { localQuestions } from "../data/offer-facts.ts";
import { isConsolidatedService, publicSeo, serviceCitySeo } from "./seo-policy.ts";
import { studioMetadata } from "./studio-public.ts";

const confirmed: Record<string, [number | null, number | null, string]> = {
  "horb-am-neckar": [0, 10, "kostenlos"],
  "sulz-am-neckar": [12, 13, "kostenlos"],
  empfingen: [10, 12, "kostenlos"],
  voehringen: [17, 19, "kostenlos"],
  dornhan: [20, 23, "Preis nach Entfernung"],
  dornstetten: [19, 19, "kostenlos"],
  schopfloch: [11, 11, "kostenlos"],
  nagold: [20, 25, "Preis nach Entfernung"],
  "rottenburg-am-neckar": [25, 30, "Preis nach Entfernung"],
  freudenstadt: [30, 35, "kostenlos"],
  lossburg: [null, null, "kostenlos"],
  // 16.12.2026: Nicht gemessene Entfernungen ändern die Ortsregel nicht.
  alpirsbach: [null, null, "kostenlos"],
  baiersbronn: [null, null, "kostenlos"],
  "oberndorf-am-neckar": [30, 35, "Preis nach Entfernung"],
  herrenberg: [35, 40, "Preis nach Entfernung"],
  tuebingen: [35, 40, "Preis nach Entfernung"],
  calw: [40, 45, "Preis nach Entfernung"],
  balingen: [45, 50, "Preis nach Entfernung"],
  rottweil: [45, 50, "Preis nach Entfernung"],
  "bad-rippoldsau-schapbach": [null, null, "kostenlos"],
  "eutingen-im-gaeu": [null, null, "kostenlos"],
  glatten: [null, null, "kostenlos"],
  groembach: [null, null, "kostenlos"],
  pfalzgrafenweiler: [null, null, "kostenlos"],
  seewald: [null, null, "kostenlos"],
  waldachtal: [null, null, "kostenlos"],
  woernersberg: [null, null, "kostenlos"],
  boeblingen: [50, 55, "Preis nach Entfernung"],
  reutlingen: [50, 55, "Preis nach Entfernung"],
  sindelfingen: [52, 60, "Preis nach Entfernung"],
};

test("all pickup hubs retain distinct metadata, index policy and their confirmed logistics", () => {
  assert.deepEqual(cities.map((city) => city.slug).sort(), Object.keys(confirmed).sort());
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const city of cities) {
    const copy = citySeoCopy(city);
    const metadata = studioMetadata(null, copy);
    titles.add(metadata.title);
    descriptions.add(metadata.description);
    assert.ok(metadata.title.includes(city.name.replace(" am Neckar", "")), city.slug);
    assert.ok(metadata.description.includes(cityPickupPriceText(city)), city.slug);
    assert.ok(metadata.description.length <= 160, city.slug);
    assert.equal(pickupCardPrice(city), confirmed[city.slug][2]);
    assert.ok(pickupCardLabel(city).includes(city.name) && pickupCardLabel(city).endsWith(confirmed[city.slug][2]));
    assert.deepEqual(
      [city.km, city.minutes, cityPickupPriceText(city).replace(/\u00a0/g, " ")],
      confirmed[city.slug],
      city.slug,
    );
    if (city.minutes !== null) assert.ok(cityJourneyText(city).includes(String(city.minutes)), city.slug);
    else assert.equal(cityJourneyText(city), "Entfernung und Fahrzeit nach Abholadresse");
    assert.equal(publicSeo(`/abholservice/${city.slug}`).status, "index", city.slug);
    for (const service of services) {
      const decision = serviceCitySeo(service.slug, city.slug);
      assert.equal(
        decision.status,
        service.pendingApproval || service.advisoryOnly || isConsolidatedService(service.slug)
          ? "redirect"
          : "noindex",
        `${service.slug}/${city.slug}`,
      );
      if (service.advisoryOnly && decision.status === "redirect") {
        assert.equal(decision.target, `/leistungen/${service.slug}`);
      }
    }
  }
  assert.equal(titles.size, cities.length);
  assert.equal(descriptions.size, cities.length);
});

test("all pickup plans add useful information without repeating the introduction or losing local handover notes", () => {
  const plans = cities.map((city) => cityPlanningText(city));
  assert.equal(new Set(plans).size, cities.length);
  for (const city of cities) {
    const plan = cityPlanningText(city);
    assert.ok(plan.length > 100, city.slug);
    assert.ok(!plan.includes(city.blurb), `${city.slug}: do not repeat the hero introduction`);
    if (city.pickupNote) assert.equal(plan, city.pickupNote, city.slug);
    else assert.ok(plan.includes(cityPickupPriceText(city)), city.slug);
    if (/kostenlos/.test(plan)) assert.match(plan, /ab (?:dem Paket )?Signature kostenlos/, city.slug);
  }
  assert.equal(cities.filter((city) => city.pickupNote).length, 16);
  const nagold = cities.find((city) => city.slug === "nagold")!;
  const changedLogistics = { ...nagold, km: 25, minutes: 32 };
  const changedPlan = cityPlanningText(changedLogistics);
  assert.ok(changedPlan.includes(`${changedLogistics.km} km`));
  assert.ok(changedPlan.includes(`${changedLogistics.minutes} Minuten`));
  assert.ok(changedPlan.includes(cityPickupPriceText(changedLogistics)));
});

test("planning paragraphs and logistics FAQs for every city have no doubled sentence punctuation", () => {
  for (const city of cities) {
    const faq = cityLogisticsFaq(city);
    for (const text of [cityPlanningText(city), faq?.question, faq?.answer]) {
      if (text) assert.doesNotMatch(text, /\.\s*\./, city.slug);
    }
    if (city.minutes !== null) assert.match(cityJourneyText(city), /Min\.$/, "Compact distance labels retain their abbreviation");
  }
});

test("all hubs have individual location FAQs without a Ceramic exemption", () => {
  const localAnswers = new Set<string>();
  for (const city of cities) {
    if (cityAreaPages[city.slug]) continue; // Der ausführliche Abschnitt wird im SSR-Test geprüft.
    const faq = cityLogisticsFaq(city);
    assert.ok(faq, city.slug);
    assert.ok(faq.question.endsWith("?"), city.slug);
    assert.ok(faq.answer.includes(city.name), city.slug);
    // Preis und Ortsregel stehen genau in der Preisfrage derselben Seite.
    const price = localQuestions(city)[0].a;
    if (cityPickupPriceText(city) === "kostenlos") assert.match(price, /kostenlos/, city.slug);
    else assert.match(price, /Preis nach Entfernung/, city.slug);
    localAnswers.add(faq.answer.split(" In " + city.name)[0].split(" Für den Hol- und Bringservice")[0]);
  }
  assert.equal(localAnswers.size + Object.keys(cityAreaPages).length, cities.length);
  const horb = cities.find((city) => city.slug === "horb-am-neckar")!;
  assert.ok(cityLogisticsFaq(horb)!.answer.includes(site.street));
  const empfingen = cities.find((city) => city.slug === "empfingen")!;
  assert.match(cityLogisticsFaq(empfingen)!.answer, /Wiesenstetten.*Dommelsberg/);
});

test("Loßburg, Alpirsbach and Baiersbronn are free from Signature on despite missing distance", () => {
  for (const slug of ["lossburg", "alpirsbach", "baiersbronn"]) {
    const city = cities.find((entry) => entry.slug === slug)!;
    assert.equal(city.km, null);
    if (slug === "lossburg") assert.match(city.blurb, /1\. Januar 2027.*Tiefgarage unter dem Kasino.*Horb/);
    for (const { id: packageId } of packages) {
      const quote = quoteTotal({ packageId, classId: "kompakt", citySlug: city.slug, extraIds: [] });
      // Hol- und Bringservice ab Signature (Lars, 24.12.2026, 02:11 Uhr).
      const free = packageId !== "basis";
      assert.equal(quote.pickup, free ? 0 : null);
      assert.equal(quote.pickupOnRequest, !free);
    }
  }
});
