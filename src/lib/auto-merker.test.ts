import assert from "node:assert/strict";
import test from "node:test";
import { merkeAuto, nimmAuto } from "./auto-merker.ts";

test("Das Auto von der Startseite kommt genau einmal im Konfigurator an", () => {
  assert.equal(nimmAuto(), "");
  merkeAuto("  BMW 320d Touring 2019 ");
  assert.equal(nimmAuto(), "BMW 320d Touring 2019");
  assert.equal(nimmAuto(), "", "ein zweiter Aufruf füllt nichts mehr aus");
  merkeAuto("x".repeat(500));
  assert.equal(nimmAuto().length, 120, "die Eingabe ist begrenzt");
});
