import { qaBase, controlBase } from "./ports.mjs";
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { toJSONAsync, fromCrossJSON } from "seroval";
import { defaultSerovalPlugins } from "@tanstack/router-core/ssr/client";
import { prepareBrowserFixture } from "./browser-fixture.mjs";
import { feiertag } from "../../src/lib/feiertage.mjs";
import { STARTAUSWAHL } from "../../src/lib/konfigurator.model.ts";
const base = qaBase;
const identity = await fetch(controlBase + "/identity");
const qaRunId = identity.headers.get("x-qa-run-id");
assert.ok(qaRunId, "The isolated server must identify this QA run.");
assert.deepEqual(
  await identity.json(),
  { isolated: true, database: "in-memory-pglite", externalFetch: "blocked" },
  "Start the isolated QA server before running these mutations.",
);
const ids = {};
for (const file of await readdir(".output/server/_ssr")) {
  if (!/^(bookings|konfigurator|admin)\.functions-/.test(file)) continue;
  const source = await readFile(".output/server/_ssr/" + file, "utf8");
  for (const match of source.matchAll(/id: "([a-f0-9]+)",\s*name: "(\w+)"/g))
    ids[match[2]] = match[1];
}
let requestId = 10;
async function rpc(name, data, cookie = "") {
  assert.ok(ids[name], name);
  const response = await fetch(`${base}/_serverFn/${ids[name]}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-tsr-serverFn": "true",
      "sec-fetch-site": "same-origin",
      "x-forwarded-for": `127.0.0.${requestId++}`,
      // Same TLS-termination contract as Caddy -> Node in production.
      "x-forwarded-proto": "https",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(await toJSONAsync({ data })),
  });
  const body = fromCrossJSON(await response.json(), { plugins: defaultSerovalPlugins });
  return {
    body,
    cookie: response.headers
      .getSetCookie()
      .map((v) => v.split(";")[0])
      .join("; "),
    cookieAttributes: response.headers.getSetCookie().map((v) => v.slice(v.indexOf(";"))),
  };
}
// The committed booking returns before its background delivery pass finishes.
// Future reminders and retry backoff are settled; due work and active leases are not.
async function evidence() {
  const signal = AbortSignal.timeout(10_000);
  let pending = [];
  try {
    for (;;) {
      const response = await fetch(controlBase + "/evidence", { signal });
      assert.equal(response.status, 200, "Local QA evidence is unavailable");
      const snapshot = await response.json();
      assert.equal(
        snapshot.blocked.length,
        0,
        "An external request escaped the isolated provider stubs",
      );
      pending = snapshot.tables.outbound_queue.filter((row) => {
        if (row.status === "processing") return true;
        if (row.status !== "queued") return false;
        const next = Date.parse(row.next_attempt_at);
        return !Number.isFinite(next) || next <= Date.now();
      });
      if (pending.length === 0) return snapshot;
      await delay(100, undefined, { signal });
    }
  } catch (error) {
    if (signal.aborted) {
      throw new Error(
        `Local notifications did not settle within 10 seconds: ${pending.map((row) => `${row.id}:${row.status}`).join(", ")}`,
      );
    }
    throw error;
  }
}
const control = (flags) =>
  fetch(controlBase + "/control", {
    method: "POST",
    headers: { "x-qa-run-id": qaRunId },
    body: JSON.stringify(flags),
  }).then(async (response) => {
    if (!response.ok) {
      throw new Error(
        `Local QA control failed (${response.status}): ${(await response.text()).slice(0, 500)}`,
      );
    }
    return response;
  });
const results = [];
// Einziger Buchungsweg der Webseite ist der Konfigurator (Lars, 25.12.2026). Die alten Endpunkte gibt es nicht mehr.
for (const name of ["createPublicBooking", "createPublicRundumInquiry"])
  assert.equal(ids[name], undefined, name + " must not be published");
const input = {
  kennung: randomUUID(),
  website: "",
  auswahl: {
    ...STARTAUSWAHL, marke: "VW", modell: "Golf", baujahr: "2019", ausfuehrung: "Golf", material: "stoff", ziel: "lackglanz", paket: "signature",
    partner: ["dellen", "lackierung"], abholung: "nagold-unbekannt",
  },
  kontakt: { name: "QA Integration", email: "qa@example.invalid", telefon: "", nachricht: "Isolierter Test", wunschtag: "", datenschutz: true },
};
const unknownPlace = await rpc("sendeKonfiguratorAnfrage", input);
assert.ok(unknownPlace.body.error, "An unknown pickup place is rejected before storage");
assert.equal((await evidence()).tables.bookings.length, 0);
input.auswahl.abholung = "freudenstadt";
const noConsent = await rpc("sendeKonfiguratorAnfrage", { ...input, kontakt: { ...input.kontakt, datenschutz: false } });
assert.ok(noConsent.body.error, "Without the privacy confirmation nothing is stored");
const forgedPrice = await rpc("sendeKonfiguratorAnfrage", { ...input, auswahl: { ...input.auswahl, preisEur: 1 } });
assert.ok(forgedPrice.body.error, "The browser cannot send a price of its own");
assert.equal((await evidence()).tables.bookings.length, 0);
const booking = await rpc("sendeKonfiguratorAnfrage", input);
assert.match(booking.body.result?.referenz ?? "", /^WG-\d+$/, JSON.stringify(booking.body));
assert.equal(booking.body.result.panelSaved, true);
let state = await evidence();
const first = state.tables.bookings.at(-1);
assert.equal(first.total_cents, 37900);
assert.equal(first.status, "neu");
assert.equal(first.request_kind, "konfigurator");
assert.equal(first.pickup_requested, true);
assert.equal(first.vehicle_make, "VW");
assert.equal(first.vehicle_model, "Golf");
assert.match(first.note, /Isolierter Test/);
assert.equal(state.panelIntakes.length, 1);
assert.equal(Number(state.panelIntakes[0].inquiry.total_cents), 37900);
assert.equal(state.mails.length + state.whatsapp.length, 0, "Only the panel writes to the customer");
results.push(
  "Configurator request: price computed by the server, partner work without a price, stored once, pending, handed to the panel",
);
const duplicate = await rpc("sendeKonfiguratorAnfrage", input);
assert.equal(duplicate.body.result?.referenz, booking.body.result.referenz);
state = await evidence();
assert.equal(state.tables.bookings.length, 1);
assert.equal(state.tables.inbox_messages.length, 1);
assert.equal(state.panelIntakes.length, 1);
results.push(
  "Same request UUID is idempotent across response loss: one booking, one inbox entry, one panel handoff",
);
const changedReplay = await rpc("sendeKonfiguratorAnfrage", { ...input, kontakt: { ...input.kontakt, name: "Changed request" } });
assert.ok(changedReplay.body.error, "Reusing a UUID with changed data must fail");
assert.equal((await evidence()).tables.bookings.length, 1);
results.push("Reused UUID with different booking data is rejected");
const file = { name: "fahrzeug.webp", mime: "image/webp", base64: (await readFile("public/media/hero-720.webp")).toString("base64") };
const payload = { vorgang: booking.body.result.referenz, files: [file] };
for (const cookie of ["", booking.cookie, "__Host-wg-upload-legacy=retained-old-value"]) {
  const denied = await rpc("attachBookingPhotos", payload, cookie);
  assert.ok(denied.body.error, "Public uploads are rejected even for a former request browser");
}
state = await evidence();
assert.equal(state.uploads.length, 0);
assert.equal(state.tables.booking_photos.length, 0);
results.push("Public upload endpoint rejects all callers before storage; existing storage is not deleted");
const photo = await rpc("createPublicPhotoInquiry", {
  requestId: randomUUID(), title: "Begutachtung Dellen", name: "QA Beschreibung", phone: "",
  email: "description@example.invalid", text: "Delle links", privacy: true, website: "",
});
assert.equal(photo.body.result?.ok, true, JSON.stringify(photo.body));
state = await evidence();
assert.equal(state.objects.length, 0);
const repairInquiry = state.tables.bookings.find((row) => row.email === "description@example.invalid");
assert.ok(repairInquiry, "Existing repair form saves its customer's request");
assert.equal(repairInquiry.package_id, "service-inquiry");
assert.equal(repairInquiry.request_kind, "service-inquiry");
assert.equal(repairInquiry.phone, "");
assert.equal(repairInquiry.note, "Begutachtung Dellen\nDelle links");
results.push("Existing repair inquiry persists without photos or a mandatory phone number");
await control({ failPanel: true });
const future = new Date();
future.setUTCDate(future.getUTCDate() + 14);
// Wochenenden und Feiertage sind als Termin gesperrt.
while ([0, 6].includes(future.getUTCDay()) || feiertag(future.toISOString().slice(0, 10)))
  future.setUTCDate(future.getUTCDate() + 1);
const saturday = new Date(future);
while (saturday.getUTCDay() !== 6) saturday.setUTCDate(saturday.getUTCDate() + 1);
const request = (name, day) => ({ ...input, kennung: randomUUID(),
  kontakt: { ...input.kontakt, name, email: `${name.toLowerCase().replaceAll(" ", "-")}@example.invalid`, wunschtag: day.toISOString().slice(0, 10) } });
const weekend = await rpc("sendeKonfiguratorAnfrage", request("QA Samstag", saturday));
assert.ok(weekend.body.error, "Weekends are not offered as an appointment");
const booking2 = await rpc("sendeKonfiguratorAnfrage", request("QA Panelausfall", future));
assert.equal(booking2.body.result?.panelSaved, false, JSON.stringify(booking2.body));
await control({ failPanel: false });
state = await evidence();
const row2 = state.tables.bookings.find((row) => row.email === "qa-panelausfall@example.invalid");
assert.equal(row2.status, "neu");
assert.equal(state.panelIntakes.length, 2, "Configurator and repair form reached the panel, the failed handoff did not");
results.push("Panel outage keeps the request durable and pending; weekends are rejected by the server");
const foreign = await rpc("attachBookingPhotos", { ...payload, vorgang: booking2.body.result.referenz }, booking.cookie);
assert.ok(foreign.body.error);
assert.equal((await evidence()).objects.length, 0);
results.push("Cookie for another booking cannot authorize upload");
const booking3 = await rpc("sendeKonfiguratorAnfrage", request("QA Gleicher Wunschtermin", future));
assert.equal(booking3.body.result?.panelSaved, true, JSON.stringify(booking3.body));
state = await evidence();
const row3 = state.tables.bookings.find((row) => row.email === "qa-gleicher-wunschtermin@example.invalid");
const id2 = row2.id, id3 = row3.id;
for (const row of [row2, row3]) assert.equal(row.status, "neu");
results.push(
  "Different UUIDs for the same desired appointment are both recorded as pending requests",
);

// Hub pull: read-only, server-to-server, never 410.
const hub = (init = {}) =>
  fetch(base + "/api/hub", {
    method: "POST",
    body: JSON.stringify({ action: "list" }),
    ...init,
    headers: {
      "content-type": "application/json",
      accept: "application/json",
      authorization: "Bearer isolated-qa-hub-sync-token-32-characters",
      ...init.headers,
    },
  });
const hubDenied = await fetch(base + "/api/hub", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ action: "list" }),
});
assert.equal(hubDenied.status, 401);
assert.deepEqual(await hubDenied.json(), { error: "unauthorized" });
assert.equal((await hub({ headers: { authorization: "Bearer wrong" } })).status, 401);
assert.equal((await fetch(base + "/api/hub")).status, 405);
assert.equal((await hub({ body: JSON.stringify({ action: "sync" }) })).status, 400);
const hubFirst = await hub();
assert.equal(hubFirst.status, 200);
assert.equal(hubFirst.headers.get("access-control-allow-origin"), null);
const pulled = (await hubFirst.json()).inquiries;
const pulledIds = pulled.map((row) => row.id);
for (const id of [id3, id2])
  assert.equal(pulledIds.filter((value) => value === id).length, 1, String(id));
assert.ok(pulledIds.indexOf(id3) < pulledIds.indexOf(id2));
for (const row of pulled) {
  assert.ok(Number.isSafeInteger(row.id) && row.id > 0);
  assert.ok(Number.isInteger(row.total_cents) && Number.isInteger(row.pickup_cents));
  assert.equal(row.review_email_consent, false);
  assert.ok(Object.values(row).every((value) => value !== null));
}
assert.deepEqual((await (await hub()).json()).inquiries, pulled);
results.push("Hub pull lists open requests with stable ids; missing or wrong token gets 401");

// The former website CRM cannot be used to bypass Bitrix24 decisions.
for (const name of [
  "confirmBooking",
  "updateBookingStatus",
  "updateBookingDetails",
  "createManualBooking",
  "runAgentCommand",
  "sendQontoInvoice",
])
  assert.equal(ids[name], undefined, name + " must not be published");
for (const route of ["/api/zoho-webhook", "/api/operator"])
  assert.equal((await fetch(base + route, { method: "POST", body: "{}" })).status, 410, route);
// RO App was removed on 29.11.2026: its callback route no longer exists.
assert.ok(
  [404, 405].includes(
    (await fetch(base + "/api/ro-callback", { method: "POST", body: "{}" })).status,
  ),
  "/api/ro-callback",
);
assert.equal(
  (await fetch(base + "/api/bitrix-workshop", { method: "POST", body: "{}" })).status,
  410,
);
results.push(
  "Legacy CRM actions are absent, legacy callbacks return 410, the retired app bridge returns 410",
);

// Im echten Betrieb führt das Panel die Aufträge (BOOKING_OPERATIONS=panel): Nur dann holt der Zeitplan eine verpasste Übergabe nach.
await prepareBrowserFixture({ runId: qaRunId, scenario: "flows" });
await control({ retryBookingId: id2 });
const cron = await fetch(base + "/api/automation-cron", {
  method: "POST",
  headers: { authorization: "Bearer isolated-qa-cron-secret-32-characters" },
});
assert.equal(cron.status, 200);
state = await evidence();
assert.equal(state.panelIntakes.filter((item) => item.inquiry.id === id2).length, 1);
assert.equal(state.panelIntakes.length, 4);
assert.equal(state.tables.bookings.find((row) => row.id === id2).status, "neu");
results.push("Authenticated cron delivers the missed panel handoff once without confirming the booking");

// Zustellung und Wiederholung des Nachrichtenversands prüft src/lib/notification-worker.test.ts gegen dieselbe Datenbank.
const receipt = JSON.stringify({
  object: "whatsapp_business_account",
  entry: [
    {
      id: "000000000000",
      changes: [
        {
          field: "messages",
          value: {
            messaging_product: "whatsapp",
            metadata: { phone_number_id: "000000000000" },
            statuses: [
              {
                id: "local-whatsapp-unknown",
                status: "delivered",
                timestamp: String(Math.floor(Date.now() / 1000)),
                recipient_id: "490000000000",
              },
            ],
            messages: [{ text: { body: `bestätige ${id3}` } }],
          },
        },
      ],
    },
  ],
});
const signature = `sha256=${createHmac("sha256", "isolated-qa-not-an-app-secret").update(receipt).digest("hex")}`;
const webhook = (signed) =>
  fetch(`${base}/api/whatsapp-webhook`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(signed ? { "x-hub-signature-256": signature } : {}),
    },
    body: receipt,
  });
assert.equal((await webhook(false)).status, 403);
assert.equal((await webhook(true)).status, 200);
const afterWebhook = await evidence();
assert.equal((await webhook(true)).status, 200);
state = await evidence();
assert.equal(state.webhookReceiptCount, 1);
assert.equal(state.mails.length, afterWebhook.mails.length);
assert.equal(state.whatsapp.length, afterWebhook.whatsapp.length);
assert.equal(state.tables.bookings.find((row) => row.id === id3).status, "neu");
results.push(
  "Signed WhatsApp receipts are idempotent; missing signature fails and incoming chat text never confirms bookings",
);
assert.equal(state.blocked.length, 0);
await writeFile(
  ".qa-output/flow-results.json",
  JSON.stringify({ passed: results.length, results }, null, 2),
);
console.log(JSON.stringify({ passed: results.length, results }, null, 2));
