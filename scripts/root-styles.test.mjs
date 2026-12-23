import assert from "node:assert/strict";
import test from "node:test";
import { withoutRootStyles } from "./root-styles.mjs";

const list = (...files) =>
  `const d=(m.f||(m.f=[${files.map((file) => JSON.stringify(file)).join(",")}]));load([0,1,2])`;

test("nachgeladene Seiten fordern die Haupt-Stile nicht erneut an, Positionen bleiben gleich", () => {
  const before = list(
    "assets/configurator-a.js",
    "assets/index-b.css",
    "assets/configurator-c.css",
  );
  assert.equal(
    withoutRootStyles(before, ["assets/index-b.css"], "assets/index-d.js"),
    list("assets/configurator-a.js", "assets/index-d.js", "assets/configurator-c.css"),
  );
});

test("Dateien ohne Haupt-Stile bleiben unverändert", () => {
  const code = list("assets/preise-a.js", "assets/pricing-b.css");
  assert.equal(withoutRootStyles(code, ["assets/index-b.css"], "assets/index-d.js"), code);
  assert.equal(
    withoutRootStyles("export const a=1", ["assets/index-b.css"], "assets/index-d.js"),
    "export const a=1",
  );
});
