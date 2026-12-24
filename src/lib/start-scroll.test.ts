import assert from "node:assert/strict";
import { test } from "node:test";
import { createMemoryHistory, createRootRoute, createRouter } from "@tanstack/react-router";
import { keepScrollOnFirstRender } from "./start-scroll.ts";

const router = () => createRouter({
  routeTree: createRootRoute(),
  history: createMemoryHistory({ initialEntries: ["/"] }),
});

// Fällt auf, falls ein Router-Update das Feld umbenennt oder anders belegt.
test("Der Router würde beim ersten Aufbau an den Seitenanfang springen", () => {
  assert.equal(router()._scroll.n, true);
});

// Dass jeder Seitenwechsel weiter oben beginnt, prüft scripts/qa/check-qr-review.mjs im Browser.
test("Der erste Aufbau behält die Scrollposition", () => {
  assert.equal(keepScrollOnFirstRender(router())._scroll.n, false);
});
