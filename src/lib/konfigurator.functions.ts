import { createServerFn } from "@tanstack/react-start";

/** Anfrage aus dem Konfigurator. Der Server prüft alles, rechnet den Preis selbst und speichert vor der Übergabe an das Panel. */
export const sendeKonfiguratorAnfrage = createServerFn({ method: "POST" })
  .validator((input: unknown) => input)
  .handler(async ({ data }) => {
    const { assertSameSiteRequest } = await import("./auth/isolation.server");
    const { assertPublicPostLimit } = await import("./rate-limit");
    assertSameSiteRequest();
    assertPublicPostLimit("konfigurator", 5);
    const { pruefeAnfrage } = await import("./konfigurator.model");
    const { getSql } = await import("./db");
    const { saveKonfiguratorAnfrage } = await import("./konfigurator-workflow");
    const { deliverPanelIntake } = await import("./panel-intake");
    const { kickBookingDelivery } = await import("./booking-delivery");
    const anfrage = pruefeAnfrage(data);
    const sql = await getSql();
    const { booking } = await saveKonfiguratorAnfrage(sql, anfrage);
    const { reference, panelSaved, emailStatus } = await deliverPanelIntake(sql, Number(booking.id));
    kickBookingDelivery(sql);
    return {
      referenz: reference,
      panelSaved,
      emailStatus,
      preisText: anfrage.zusammenfassung.preisText,
      dauerText: anfrage.zusammenfassung.dauerText,
    };
  });
