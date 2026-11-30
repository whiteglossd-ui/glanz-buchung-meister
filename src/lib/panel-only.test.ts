import assert from "node:assert/strict";
import { test } from "node:test";
import type { Sql } from "./db.ts";
import {
  bookingBackend,
  assertBitrixActive,
  assertWebsiteApprovalEnabled,
} from "./booking-backend.ts";
import { queueCrmBooking, queueCrmPhotos, runCrmSync, crmBusyWindows } from "./booking-crm.ts";
import { queueBitrixBooking, queueBitrixPhotos, runBitrixSync } from "./bitrix-sync.ts";
import { readBitrixWebhook } from "./bitrix-credentials.server.ts";
import { bitrixBusyWindows } from "./bitrix-calendar.ts";
import { rejectOrCancelBooking, completeServiceWithPayment } from "./booking-operations.ts";
import { saveManualBookingRequest, changeBookingStatus, editBooking } from "./booking-workflow.ts";

test("panel mode blocks both provider queues, credentials, forced calendars and probes before any access", async () => {
  process.env.BOOKING_OPERATIONS = "panel";
  const sql = (() => assert.fail("Disabled providers must not touch SQL")) as unknown as Sql;
  const request = async <T>() => {
    assert.fail("Disabled providers must not contact an API");
    return {} as T;
  };
  for (const queue of [
    queueCrmBooking,
    queueCrmPhotos,
    queueBitrixBooking,
    queueBitrixPhotos,
  ])
    await queue(sql, { id: 1, version: 1 });
  const idleSql = Object.assign(async () => [], {
    query: async () => [],
    transaction: async () => undefined,
  }) as unknown as Sql;
  assert.deepEqual(await runCrmSync(idleSql), { backend: "panel", saved: 0, checked: 0 });
  assert.equal((await runBitrixSync(sql, { request })).skipped, 1);
  assert.equal(await readBitrixWebhook(sql), "");
  assert.deepEqual(await crmBusyWindows(sql, "2026-10-06", "2026-10-07", true), []);
  assert.deepEqual(
    await bitrixBusyWindows(sql, "2026-10-06", "2026-10-07", {
      force: true,
      fetchImpl: async () => assert.fail("Bitrix calendar"),
    }),
    [],
  );
  assert.throws(assertBitrixActive, /White-Gloss-Panel/);
  assert.throws(assertWebsiteApprovalEnabled, /White-Gloss-Panel/);
  await assert.rejects(rejectOrCancelBooking(sql, 1, 1, "owner", "storniert"), /White-Gloss-Panel/);
  await assert.rejects(
    completeServiceWithPayment(sql, 1, 1, "owner", {} as never),
    /White-Gloss-Panel/,
  );
  await assert.rejects(saveManualBookingRequest(sql, {} as never, "owner"), /White-Gloss-Panel/);
  await assert.rejects(changeBookingStatus(sql, 1, 1, "storniert", "owner"), /White-Gloss-Panel/);
  await assert.rejects(editBooking(sql, 1, 1, {} as never, "owner"), /White-Gloss-Panel/);
  delete process.env.BOOKING_OPERATIONS;
  assert.equal(bookingBackend(), "panel");
});
