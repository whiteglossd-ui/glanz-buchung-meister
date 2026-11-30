import type { Sql } from "./db.ts";
import type { WorkflowBooking } from "./booking-workflow.ts";
import { panelOnlyEnabled } from "./booking-backend.ts";

type Booking = Pick<WorkflowBooking, "id" | "version">;
export async function queueCrmBooking(sql: Sql, booking: Booking) {
  if (panelOnlyEnabled()) return;
  const { queueBitrixBooking } = await import("./bitrix-sync.ts");
  return queueBitrixBooking(sql, booking);
}
export async function queueCrmPhotos(sql: Sql, booking: Booking) {
  if (panelOnlyEnabled()) return;
  const { queueBitrixPhotos } = await import("./bitrix-sync.ts");
  return queueBitrixPhotos(sql, booking);
}
export async function runCrmSync(sql: Sql) {
  if (panelOnlyEnabled()) {
    const { runPanelIntake } = await import("./panel-intake.ts");
    return { backend: "panel", ...(await runPanelIntake(sql)) };
  }
  const { runBitrixSync } = await import("./bitrix-sync.ts");
  return { backend: "bitrix", ...(await runBitrixSync(sql)) };
}
export async function crmBusyWindows(sql: Sql, from: string, to: string, force = false) {
  // Requests contain preferred times. The panel separately confirms the actual appointment.
  if (panelOnlyEnabled()) return [];
  const { bitrixBusyWindows } = await import("./bitrix-calendar.ts");
  return bitrixBusyWindows(sql, from, to, force ? { force: true, nativeOnly: true } : undefined);
}
