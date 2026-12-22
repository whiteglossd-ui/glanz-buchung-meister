import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("./qa/package-lighthouse.mjs", import.meta.url), "utf8");
const homepage = await readFile(new URL("./qa/check-lighthouse.mjs", import.meta.url), "utf8");

test("package Lighthouse retries an incomplete NO_NAVSTART trace once and keeps three valid samples", () => {
  assert.match(source, /for \(let sample = 1; sample <= 3; sample\+\+\)/);
  assert.match(source, /for \(let attempt = 1; attempt <= 2 && !recorded; attempt\+\+\)/);
  assert.match(source, /lhr\.runtimeError\?\.code === "NO_NAVSTART" && attempt === 1/);
  assert.match(source, /"-invalid-" \+ attempt/);
  assert.match(source, /preserve invalid report and retry once/);
  // Same rule as the homepage check, no other error code is retried.
  assert.match(homepage, /report\.runtimeError\?\.code === "NO_NAVSTART" && attempt === 1/);
  assert.equal(source.match(/runtimeError\?\.code/g).length, 1);
});

test("a second aborted package measurement stays red and names its reason", () => {
  assert.match(source, /assert\.ok\(!lhr\.runtimeError, JSON\.stringify\(lhr\.runtimeError\)\)/);
  assert.match(source, /assert\.ok\(recorded, /);
});
