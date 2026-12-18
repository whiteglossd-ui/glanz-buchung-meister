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
  return {
    ...real,
    vehicleFactors: { ...real.vehicleFactors, suv: 1.2 },
    prices: { ...real.prices, keramik: 977, premium: 357 },
  };
});
it("propagates a test-only ceramic price from the catalogue to every sales surface", async () => {
  const pack = packages.find((p) => p.id === "keramik")!;
  assert.equal(pack.price, 977);
  assert.equal(leasingFromPrice, 357);
  assert.equal(
    Math.round(100 * quoteTotal({ packageId: "keramik", classId: "suv", extraIds: [] }).total),
    117240,
  );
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
  assert.match(html, /1\.172,40/);
  assert.match(JSON.stringify(pricePageJsonLd()), /"minPrice":977/);
  assert.match(JSON.stringify(faqs), /977/);
  await router.navigate({ to: "/preise" });
  assert.match(renderToStaticMarkup(createElement(RouterProvider, { router })), /977/);
  for (const file of offerFiles()) {
    assert.match(file, /White-Gloss Ceramic ab 977 €/);
    assert.match(file, /Leasingaufbereitung ab 357 €/);
    assert.ok(file.includes("SUV / Limousine Faktor 1,2\n"));
  }
  const chosen = selectedExtras("keramik", "leder,glas,felgen,alcantara,dachhimmel");
  const q = quoteTotal({ packageId: "keramik", classId: "kompakt", extraIds: chosen });
  assert.deepEqual(chosen, ["felgen", "alcantara", "dachhimmel"]);
  assert.equal(q.total, 977 + 119 + 99 + 139);
  assert.equal(q.maximum, true);
  assert.equal(
    quoteTotal({ packageId: "keramik", classId: "kompakt", extraIds: ["alcantara"] }).maximum,
    false,
  );
});
