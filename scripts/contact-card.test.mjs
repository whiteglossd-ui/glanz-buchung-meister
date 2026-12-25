import assert from "node:assert/strict";
import test from "node:test";
import { contactCard } from "../src/data/contact-card.ts";
import { renderContactCard, renderVCard } from "./contact-card-template.mjs";

test("the printed QR address exposes the current contact and package targets in static HTML", () => {
  const html = renderContactCard(contactCard);
  assert.match(html, /<link rel="canonical" href="https:\/\/white-gloss\.de\/visitenkarte\.html">/);
  assert.match(html, /<meta name="robots" content="noindex,follow">/);
  const nav = html.match(/<nav[^>]+aria-label="Kontaktmöglichkeiten"[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.deepEqual(
    [...nav.matchAll(/href="([^"]+)"/g)].map(([, href]) => href),
    [
      "/visitenkarte.vcf",
      "tel:+4915233540284",
      contactCard.whatsapp,
      "https://white-gloss.de/konfigurator",
      "https://white-gloss.de/preise",
    ],
  );
  assert.match(html, /href="https:\/\/g\.page\/r\/CXJQjwF-uLNWEAE\/review"/);
  for (const { url, name, price } of contactCard.packages) {
    const row = html.split(`href="${url}">`)[1].split("</a>")[0];
    assert.ok(row.includes(name) && !/Std|Tage/.test(row) && row.includes(`ab ${price.toLocaleString("de-DE")} €`));
  }
  assert.ok(
    html.includes(contactCard.freePickupLocations) && html.includes(contactCard.location.street),
  );
  assert.equal(html.split(contactCard.slogan).length - 1, 1);
  assert.match(html, /<p class="slogan">No Compromise\. Only Results\.<\/p>/);
  assert.doesNotMatch(html, /class="sr">No Compromise/);
  assert.match(html, /Hauptstraße 45/);
  assert.match(html, /Werkstatt ab 01\.01\.2027/);
  assert.match(html, /Büro und Fahrzeugannahme/);
  assert.doesNotMatch(html, /Wochenende/);
  assert.doesNotMatch(html, /<form\b|googletagmanager|gtag\(/i);
});

test("vCard 3.0 uses UTF-8 CRLF folding and the Horb office as the contact address", () => {
  const card = renderVCard(contactCard);
  for (const line of card.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75);
  const lines = card.replace(/\r\n /g, "").split("\r\n");
  for (const line of [
    "BEGIN:VCARD",
    "VERSION:3.0",
    "FN:White-Gloss Detailing",
    "ORG:White-Gloss Detailing",
    "TEL;TYPE=WORK,CELL,VOICE:+4915233540284",
    "EMAIL;TYPE=INTERNET,WORK:info@white-gloss.de",
    "URL:https://white-gloss.de/",
    "ADR;TYPE=WORK:;;Arnistal 27;Horb am Neckar;;72160;Deutschland",
    "END:VCARD",
  ])
    assert.ok(lines.includes(line), line);
  assert.ok(lines.some((line) => line.startsWith("NOTE:") && line.includes("Lars Hägele")));
});
