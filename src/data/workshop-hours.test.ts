import assert from "node:assert/strict";
import test from "node:test";
import { holidayNotice, workshopCopy } from "./workshop-hours.ts";

const text =
  "24., 25., 26. und 31. Dezember 2026 sowie 1. Januar 2027 geschlossen. Telefonisch tagsüber trotzdem erreichbar, Anfragen werden bearbeitet.";

test("holiday notice shows the exact wording until 1 January 2027 ends in Berlin", () => {
  assert.equal(holidayNotice(new Date("2026-12-16T09:00:00Z")), text);
  // 1. Januar 2027, 23:59:59 Uhr Berlin (MEZ, UTC+1)
  assert.equal(holidayNotice(new Date("2027-01-01T22:59:59Z")), text);
});

test("holiday notice disappears from 2 January 2027, 00:00 Uhr Berlin", () => {
  assert.equal(holidayNotice(new Date("2027-01-01T23:00:00Z")), null);
  assert.equal(holidayNotice(new Date("2027-03-01T12:00:00Z")), null);
});

test("workshop copy promises appointments and pickup only within weekday opening hours", () => {
  const texts = Object.values(workshopCopy).join("\n");
  assert.match(workshopCopy.regular, /Mo–Fr: 09:00–17:00 Uhr/);
  assert.match(workshopCopy.compact, /Termine & Abholungen nur nach Absprache innerhalb der Öffnungszeiten/);
  assert.doesNotMatch(texts, /Wochenende möglich|am Wochenende möglich|auch am Wochenende/);
  assert.match(workshopCopy.notice, /Wochenendtermine und Abholung am Wochenende bieten wir nicht an/);
});
