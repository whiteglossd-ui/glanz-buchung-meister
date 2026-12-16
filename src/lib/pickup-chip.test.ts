import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cities, cityPickupPriceText } from "../data/site.ts";
import { pickupDistanceLabel, pickupStatus } from "./city-copy.ts";

describe("Abholort-Chips", () => {
  it("zeigen Entfernungen mit dem Wortlaut der Ortsseiten", () => {
    assert.equal(pickupDistanceLabel({ km: null }), "Nach Adresse");
    assert.equal(pickupDistanceLabel({ km: 0 }), "Standort");
    assert.equal(pickupDistanceLabel({ km: 35 }), "ca. 35 km");
  });

  it("leiten den Status aus derselben Preislogik ab wie der angezeigte Preis", () => {
    for (const city of cities) {
      const text = cityPickupPriceText(city);
      assert.equal(pickupStatus(city), text === "kostenlos" ? "free" : "request", city.slug);
    }
  });

  it("leiten den Preis unabhängig von einer fehlenden Entfernung aus dem Ort ab", () => {
    assert.equal(pickupStatus({ slug: "alpirsbach" }), "free");
    assert.equal(pickupStatus({ slug: "lossburg" }), "free");
    assert.equal(pickupStatus({ slug: "baiersbronn" }), "request");
    assert.equal(pickupStatus({ slug: "unbekannt" }), "request");
  });
});
