import { it, vi } from "vitest";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { packages, quoteTotal, faqs, leasingFromPrice } from "../data/site.ts";
import { PackagePage } from "../routes/pakete.$slug";
import { Route } from "../routes/preise";
import { pricePageJsonLd } from "./page-schema";
import { selectedExtras } from "../data/offer-facts";
import { offerFiles } from "../../scripts/write-offers.mjs";

vi.mock("../data/prices.ts", async (load) => {
  const real = await load<typeof import("../data/prices.ts")>();
  // Direkt im Katalog ändern, damit auch `klassenPreis` mit den Testwerten rechnet.
  Object.assign(real.vehicleFactors, { suv: 1.2 });
  Object.assign(real.prices, { keramik: 977, premium: 357 });
  return real;
});
it("propagates a test-only ceramic price from the catalogue to every sales surface", async () => {
  const pack = packages.find((p) => p.id === "keramik")!;
  assert.equal(pack.price, 977);
  // Leasingaufbereitung ist Signature (Lars, 24.12.2026) und folgt dessen Preis.
  assert.equal(leasingFromPrice, 357);
  // 977 × 1,2 = 1.172,40, nächste 9: 1.169 €.
  assert.equal(quoteTotal({ packageId: "keramik", classId: "suv", extraIds: [] }).total, 1169);
  assert.match(pack.body, /977/);
  const root = createRootRoute();
  const route = createRoute({
    getParentRoute: () => root,
    path: "/pakete/ceramic",
    component: () => createElement(PackagePage, { pack }),
  });
  const priceRoute = createRoute({
    getParentRoute: () => root,
    path: "/preise",
    component: Route.options.component,
  });
  const router = createRouter({
    routeTree: root.addChildren([route, priceRoute]),
    history: createMemoryHistory({ initialEntries: ["/pakete/ceramic"] }),
  });
  await router.load();
  const html = renderToStaticMarkup(createElement(RouterProvider, { router }));
  assert.match(html, /<h1[^>]*>.*?977 €<\/h1>/);
  assert.match(html, /"minPrice":977/);
  assert.match(html, /1\.169/);
  assert.doesNotMatch(html, /1\.172/);
  assert.match(JSON.stringify(pricePageJsonLd()), /"minPrice":977/);
  assert.match(JSON.stringify(faqs), /977/);
  await router.navigate({ to: "/preise" });
  assert.match(renderToStaticMarkup(createElement(RouterProvider, { router })), /977/);
  for (const file of offerFiles()) {
    assert.match(file, /White-Gloss Ceramic ab 977 €/);
    assert.match(file, /Leasingaufbereitung mit White-Gloss Signature ab 357 €/);
    assert.match(file, /- SUV \/ Limousine: Classic ab 199\s€, Signature ab 429\s€, Ceramic ab 1\.169\s€, Ceramic High End ab 1\.439\s€\n/);
  }
  const chosen = selectedExtras("keramik", "leder,glas,felgen,alcantara,dachhimmel");
  // Leder- und Glasschutz sind bei Ceramic nicht dabei, bei High End ist alles enthalten.
  assert.deepEqual([...chosen].sort(), ["alcantara", "dachhimmel", "felgen", "glas", "leder"]);
  assert.deepEqual(selectedExtras("highend", "leder,glas,felgen,alcantara,dachhimmel"), []);
  const q = quoteTotal({ packageId: "keramik", classId: "kompakt", extraIds: ["felgen", "alcantara", "dachhimmel"] });
  // 977 + 120 + 100 (höherer Betrag von Alcantara und Dachhimmel) = 1.197, nächste 9: 1.199 €.
  assert.equal(q.total, 1199);
  assert.equal(q.maximum, true);
  assert.equal(
    quoteTotal({ packageId: "keramik", classId: "kompakt", extraIds: ["alcantara"] }).maximum,
    false,
  );
});
