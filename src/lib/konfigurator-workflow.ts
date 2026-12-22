import { createHash } from "node:crypto";
import type { Sql } from "./db.ts";
import { ensureBookingOperationsSchema } from "./booking-operations.ts";
import type { Row } from "./hub-inquiries.ts";
import type { GepruefteAnfrage } from "./konfigurator.model.ts";
import { queuePanelIntake } from "./panel-intake.ts";

const hash = (value: string) => createHash("sha256").update(value).digest("hex");

/**
 * Speichert eine geprüfte Anfrage aus dem Preis-Konfigurator, gleicher Weg wie die übrigen Formulare:
 * Anfrage, Posteingang und Übergabe an das Panel in einer Transaktion. So geht keine Anfrage verloren,
 * auch wenn das Panel gerade nicht erreichbar ist (die Warteschlange holt die Übergabe nach).
 */
export async function saveKonfiguratorAnfrage(sql: Sql, anfrage: GepruefteAnfrage) {
  const i = anfrage.inquiry;
  await ensureBookingOperationsSchema(sql);
  const key = hash(`konfigurator:${anfrage.kennung}`);
  const fingerprint = hash(JSON.stringify(anfrage.angaben));
  return sql.transaction(async (tx) => {
    await tx`update booking_workflow_locks set revision=revision+1 where shop_id='white-gloss'`;
    const [existing] = await tx<
      Row & { request_fingerprint: string }
    >`select * from bookings where shop_id='white-gloss' and request_key_hash=${key}`;
    if (existing) {
      if (existing.request_fingerprint !== fingerprint)
        throw new Error("Diese Anfragekennung wurde bereits verwendet. Bitte eine neue Anfrage beginnen.");
      return { booking: existing as Row, replayed: true };
    }
    const [row] =
      await tx<Row>`insert into bookings(shop_id,status,customer_name,phone,email,package_id,class_id,extra_ids,city_slug,total_cents,pickup_cents,note,preferred_date,vehicle_make,vehicle_model,customer_street,customer_city,request_key_hash,request_fingerprint,request_kind,requested_services,pickup_requested,intake_version,review_email_consent)
      values('white-gloss','neu',${i.customer_name},${i.phone},${i.email},${i.package_id},${i.class_id},${JSON.stringify(i.extra_ids)},${i.city_slug || null},${i.total_cents},0,${i.note},${i.preferred_date || null},${i.vehicle_make || null},${i.vehicle_model || null},${i.customer_street || null},${i.customer_city || null},${key},${fingerprint},'konfigurator','[]',${i.pickup_requested},1,false) returning *`;
    await tx`insert into inbox_messages(shop_id,channel,sender,subject,body,booking_id) values('white-gloss','form',${i.customer_name},'Neue Anfrage aus dem Preis-Konfigurator',${i.note},${row.id})`;
    await queuePanelIntake(tx, row);
    return { booking: row, replayed: false };
  });
}
