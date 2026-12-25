import { z } from "zod";
import { createServerFn } from "@tanstack/react-start";
import { getSql } from "@/lib/db";
import { kickBookingDelivery } from "@/lib/booking-delivery";
import { assertPublicPostLimit } from "@/lib/rate-limit";
import { assertSameSiteRequest } from "@/lib/auth/isolation.server";
import { publicBookingSchema } from "@/lib/booking-schema";
import { deliverPanelIntake } from "@/lib/panel-intake";
import { publicInquirySchema } from "@/lib/rundum-schema";
import { saveTextInquiry } from "@/lib/rundum-workflow";

export { publicBookingSchema };
export type { PublicBookingInput } from "@/lib/booking-schema";

export const createPublicPhotoInquiry = createServerFn({ method: "POST" })
  .validator((input: unknown) => publicInquirySchema.parse(input))
  .handler(async ({ data }) => {
    assertSameSiteRequest();
    assertPublicPostLimit("service-inquiry", 6);
    const sql = await getSql();
    const { booking } = await saveTextInquiry(sql, data);
    const handoff = await deliverPanelIntake(sql, Number(booking.id));
    kickBookingDelivery(sql);
    return { ok: true as const, ...handoff };
  });

/** Historical files stay intact; customer uploads now require the panel session. */
export const attachBookingPhotos = createServerFn({ method: "POST" })
  .validator((input: unknown) =>
    z.object({ vorgang: z.string(), files: z.array(z.unknown()).max(8) }).parse(input),
  )
  .handler(async (): Promise<{ count: number }> => {
    throw new Error("Fotos kannst du nach deiner Anfrage in deinem Kundenbereich ergänzen.");
  });
