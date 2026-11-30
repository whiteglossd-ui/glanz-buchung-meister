import assert from "node:assert/strict";
import { test } from "node:test";
import { bookingBackend } from "./booking-backend.ts";
import { runBitrixSync, queueBitrixBooking, queueBitrixPhotos } from "./bitrix-sync.ts";
import { readBitrixWebhook } from "./bitrix-credentials.server.ts";
import type { Sql } from "./db.ts";

test("panel mode prevents Bitrix queueing, reads and writes even with injected credentials", async () => {
  process.env.BOOKING_OPERATIONS = "panel";
  const sql = (() => assert.fail("Bitrix must not touch the database")) as unknown as Sql;
  try {
    await queueBitrixBooking(sql, { id: 1, version: 1 });
    await queueBitrixPhotos(sql, { id: 1, version: 1 });
    assert.equal(await readBitrixWebhook(sql), "");
    assert.equal(
      (await runBitrixSync(sql, { request: async () => assert.fail("parallel write") })).skipped,
      1,
    );
  } finally {
    delete process.env.BOOKING_OPERATIONS;
  }
});
test("backend configuration fails closed and no longer accepts the removed RO App", () => {
  assert.equal(bookingBackend(), "panel");
  for (const mode of ["typo", "roapp"]) {
    process.env.BOOKING_OPERATIONS = mode;
    assert.throws(() => bookingBackend(), /invalid/);
  }
  delete process.env.BOOKING_OPERATIONS;
});
