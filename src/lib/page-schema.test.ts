import assert from "node:assert/strict";
import { test } from "node:test";
import { site } from "../data/site.ts";
import { money } from "./utils.ts";
import {
  b2bPageJsonLd,
  businessId,
  conditionCheckPageJsonLd,
  contactPageJsonLd,
  packageCatalogId,
  packagesOfferCatalog,
  pickupServiceJsonLd,
  pricePageJsonLd,
  qualityPageJsonLd,
} from "./page-schema.ts";

type JsonLdNode = {
  "@type"?: string;
  "@id"?: string;
  itemListElement?: Array<{
    url?: string;
    name?: string;
    item?: string;
    itemOffered?: { url?: string; provider?: { "@id": string } };
    priceSpecification?: {
      minPrice?: number;
      priceCurrency?: string;
      valueAddedTaxIncluded?: boolean;
    };
  }>;
  provider?: { "@id": string };
  isPartOf?: { "@id": string };
  about?: { "@id": string };
  mainEntity?: { "@id": string };
  areaServed?: Array<{ "@type": string }>;
};

type GraphPage = { "@graph": Array<JsonLdNode> };

test("Der Preis-Katalog bleibt eine stabile Entität mit verankerten Paketpreisen", () => {
  const catalog: JsonLdNode = packagesOfferCatalog();
  assert.equal(catalog["@id"], `${site.origin}/preise#paketkatalog`);
  assert.equal(packageCatalogId, `${site.origin}/preise#paketkatalog`);
  const offers = catalog.itemListElement ?? [];
  assert.ok(offers.length > 3);
  const serviceUrls = offers
    .map((offer) => offer.itemOffered?.url)
    .filter((url): url is string => Boolean(url));
  assert.equal(new Set(serviceUrls).size, serviceUrls.length);
  const priced = offers.filter((offer) => offer.priceSpecification);
  assert.deepEqual(priced.map((offer) => offer.priceSpecification?.minPrice), [169, 379, 599, 1199, 379]);
  assert.equal(priced.at(-1)?.name, "Leasingaufbereitung mit White-Gloss Signature ab 379 €");
  for (const offer of priced) {
    const spec = offer.priceSpecification;
    if (!spec) continue;
    assert.equal(spec.priceCurrency, "EUR");
    assert.equal(spec.valueAddedTaxIncluded, true);
    assert.equal("price" in spec || "price" in offer, false);
    assert.ok(offer.name?.endsWith(`ab ${money(spec.minPrice!)} €`));
    assert.equal(offer.itemOffered?.provider?.["@id"], businessId);
    if (offer === priced.at(-1)) assert.equal(offer.url, `${site.origin}/leistungen/leasingrueckgabe`);
    else assert.ok(offer.url?.startsWith(`${site.origin}/preise#paket-`));
  }
});

test("Die Preisseite liefert Katalog und sichtbare Brotkrumen als Schema", () => {
  const [catalog, breadcrumb] = (pricePageJsonLd() as GraphPage)["@graph"];
  assert.equal(catalog["@id"], `${site.origin}/preise#paketkatalog`);
  assert.equal(breadcrumb["@id"], `${site.origin}/preise#breadcrumb`);
  assert.deepEqual(
    (breadcrumb.itemListElement ?? []).map((entry) => entry.name ?? ""),
    ["Startseite", "Preise & Pakete"],
  );
  assert.equal((breadcrumb.itemListElement ?? []).at(-1)?.item, `${site.origin}/preise`);
});

test("Der Abholhub beschreibt den Hol- und Bringservice als Leistung des Horber Betriebs", () => {
  const graph = (pickupServiceJsonLd() as GraphPage)["@graph"];
  const [service, breadcrumb] = graph;
  assert.equal(service["@type"], "Service");
  assert.equal(service["@id"], `${site.origin}/abholservice#service`);
  assert.equal(service.provider?.["@id"], businessId);
  assert.ok(Array.isArray(service.areaServed));
  assert.ok((service.areaServed ?? []).every((city) => city["@type"] === "City"));
  assert.equal(breadcrumb["@id"], `${site.origin}/abholservice#breadcrumb`);
});

test("Die Kontaktseite hängt sich als ContactPage an das Betriebsprofil", () => {
  const graph = (contactPageJsonLd() as GraphPage)["@graph"];
  const [page, breadcrumb] = graph;
  assert.equal(page["@type"], "ContactPage");
  assert.equal(page["@id"], `${site.origin}/kontakt#webpage`);
  assert.equal(page.isPartOf?.["@id"], `${site.origin}/#website`);
  assert.equal(page.about?.["@id"], businessId);
  assert.equal(breadcrumb["@id"], `${site.origin}/kontakt#breadcrumb`);
});

test("Qualität, Zustand prüfen und B2B liefern WebPage-, Service- und Brotkrumen-Schema", () => {
  const [qualPage, qualCrumb] = (qualityPageJsonLd() as GraphPage)["@graph"];
  assert.equal(qualPage["@type"], "WebPage");
  assert.equal(qualPage["@id"], `${site.origin}/qualitaet#webpage`);
  assert.equal(qualPage.about?.["@id"], businessId);
  assert.equal(qualCrumb["@id"], `${site.origin}/qualitaet#breadcrumb`);

  const [condPage, condService, condCrumb] = (conditionCheckPageJsonLd() as GraphPage)["@graph"];
  assert.equal(condPage["@type"], "WebPage");
  assert.equal(condPage.mainEntity?.["@id"], `${site.origin}/fahrzeug-zustand#service`);
  assert.equal(condService["@type"], "Service");
  assert.equal(condService.provider?.["@id"], businessId);
  assert.equal(condCrumb["@id"], `${site.origin}/fahrzeug-zustand#breadcrumb`);

  const [b2bPage, b2bService, b2bCrumb] = (b2bPageJsonLd() as GraphPage)["@graph"];
  assert.equal(b2bPage["@type"], "WebPage");
  assert.equal(b2bPage.mainEntity?.["@id"], `${site.origin}/b2b#service`);
  assert.equal(b2bService["@type"], "Service");
  assert.equal(b2bService.provider?.["@id"], businessId);
  assert.equal(b2bCrumb["@id"], `${site.origin}/b2b#breadcrumb`);
});
