import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyBookingSelection,
  parseBookingSelection,
  serviceBookingSelection,
} from "./booking-selection.ts";
import { extras, packageServiceSlug, quoteTotal, services } from "../data/site.ts";

test("interior, polish and ceramic links select the advertised package", () => {
  assert.deepEqual(serviceBookingSelection("innenraumreinigung"), { paket: "basis" });
  assert.deepEqual(serviceBookingSelection("lackkorrektur"), { paket: "premium" });
  assert.deepEqual(serviceBookingSelection("keramikversiegelung", "nagold"), {
    paket: "keramik",
    ort: "nagold",
  });
});
test("Smart Repair links open an individual inquiry without a package", () => {
  assert.deepEqual(parseBookingSelection({ anliegen: "smart-repair" }), { anliegen: "smart-repair" });
});
test("individual services do not silently add a priced package", () => {
  assert.deepEqual(serviceBookingSelection("lederpflege", "nagold"), {
    leistung: "lederpflege",
    ort: "nagold",
  });
});
test("paint thickness measurement is not a standalone service, package or priced extra", () => {
  const slug = "lackdickenmessung";
  const service = services.find((item) => item.slug === slug);
  assert.ok(service);
  assert.equal(service.fromPrice, undefined);
  assert.equal(service.priceRows, undefined);
  assert.ok(!Object.values(packageServiceSlug).includes(slug));
  assert.ok(!extras.some((item) => item.id === slug || /lackdickenmessung/i.test(item.name)));
  assert.deepEqual(serviceBookingSelection(slug), {});
  assert.deepEqual(serviceBookingSelection(slug, "nagold"), { ort: "nagold" });
  assert.deepEqual(parseBookingSelection({ leistung: slug, ort: "nagold", paket: "keramik" }), {
    ort: "nagold",
    paket: "keramik",
  });
});
test("direct and malformed inputs do not override the customer's selection", () => {
  for (const raw of [
    {},
    { paket: "__proto__", ort: "unknown" },
    { paket: "constructor" },
    { paket: ["basis"] },
  ]) {
    assert.deepEqual(parseBookingSelection(raw), {});
  }
  assert.deepEqual(parseBookingSelection({ paket: "Pur" }), { paket: "basis" });
  for (const [name, id] of [
    ["Classic", "basis"], ["White-Gloss Classic", "basis"],
    ["Signature", "premium"], ["White-Gloss Signature", "premium"],
    ["Ceramic", "keramik"], ["White-Gloss Ceramic", "keramik"],
    ["Basisreinigung", "basis"], ["Reinigung & Politur", "premium"], ["Keramikschutz", "keramik"],
  ]) {
    assert.deepEqual(parseBookingSelection({ paket: name }), { paket: id });
  }
  const current = {
    packageId: "keramik" as const,
    citySlug: "nagold",
    name: "Test",
    extraIds: ["ozon"],
  };
  assert.deepEqual(applyBookingSelection(current, {}), current);
  assert.deepEqual(applyBookingSelection(current, { paket: "basis" }), {
    ...current,
    packageId: "basis",
  });
});
test("quote preserves class factors and adds pickup after the vehicle services", () => {
  assert.equal(
    quoteTotal({ packageId: "basis", classId: "kompakt", extraIds: [], citySlug: "horb-am-neckar" })
      .total,
    169,
  );
  const q = quoteTotal({
    packageId: "basis",
    classId: "suv",
    extraIds: ["ozon"],
    citySlug: "nagold",
  });
  // 169 × 1,25 + 50 = 261,25, nächste 9: 259 €.
  assert.equal(q.subtotal, 259);
  assert.equal(q.total, q.subtotal + (q.pickup ?? 0));
});
test("included glass sealing and leather care are not charged again; wheel disassembly stays separate", () => {
  const base = { packageId: "keramik" as const, classId: "kompakt" as const, citySlug: "nagold" };
  assert.equal(quoteTotal({ ...base, extraIds: ["glas"] }).total, 899);
  assert.equal(quoteTotal({ ...base, extraIds: ["glas", "leder"] }).total, 899);
  assert.equal(quoteTotal({ ...base, extraIds: ["glas", "felgen"] }).total, 1019);
  assert.equal(quoteTotal({ ...base, packageId: "basis", extraIds: ["glas"] }).extrasSum, 99);
});

test("package landing pages retain canonical slugs, filter extras and pass campaign parameters", async () => {
  const { bookingQuery } = await import("./booking-selection.ts");
  const { selectedExtras, campaignQuery, selectableExtras } = await import("../data/offer-facts.ts");
  for (const [slug, id] of Object.entries({
    classic: "basis", signature: "premium", ceramic: "keramik", basis: "basis", premium: "premium",
  })) {
    const query = bookingQuery({ paket: slug, ort: "lossburg" });
    assert.equal(query.paket, slug);
    assert.deepEqual(parseBookingSelection(query), { paket: id, ort: "lossburg" });
  }
  assert.equal(selectableExtras.length, 11);
  const all = selectableExtras.map(e => e.id);
  for (const id of ["basis", "premium", "keramik"] as const) {
    assert.deepEqual(selectedExtras(id, ""), []);
    assert.deepEqual(selectedExtras(id, [...all, "ozon", "keramik-ultra", "unknown"].join(",")),
      all.filter(key => id !== "keramik" || !["glas", "leder"].includes(key)));
  }
  assert.equal(campaignQuery("?utm_source=ads&utm_medium=cpc&gclid=abc&email=test&paket=other").toString(),
    "utm_source=ads&utm_medium=cpc&gclid=abc");
});
