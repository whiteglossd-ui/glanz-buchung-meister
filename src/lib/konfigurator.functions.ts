import { createServerFn } from "@tanstack/react-start";

/** Stand für die Seite: Modus und Preismodell. Wartet nie auf das Panel (Lesekopie im Prozess). */
export const getKonfiguratorStand = createServerFn({ method: "GET" })
  .validator((input: unknown) => ({ probe: (input as { probe?: unknown } | undefined)?.probe === true }))
  .handler(async ({ data }) => {
    const { sharedFassungReader } = await import("./fassung.server");
    const { konfiguratorStand } = await import("./konfigurator.server");
    const reader = sharedFassungReader();
    void reader.maybeRefresh();
    // Probe wirkt nur in der Vorschau des isolierten Prüfservers (siehe konfiguratorModus).
    return konfiguratorStand(process.env, reader.current(), undefined, { probe: data.probe, photo: reader.photo });
  });

/** Anfrage aus dem Konfigurator. Der Server prüft alles, rechnet den Preis selbst und speichert vor der Übergabe an das Panel. */
export const sendeKonfiguratorAnfrage = createServerFn({ method: "POST" })
  .validator((input: unknown) => input)
  .handler(async ({ data }) => {
    const { assertSameSiteRequest } = await import("./auth/isolation.server");
    const { assertPublicPostLimit } = await import("./rate-limit");
    assertSameSiteRequest();
    assertPublicPostLimit("konfigurator", 6);
    const { sharedFassungReader } = await import("./fassung.server");
    const { bearbeiteKonfiguratorAnfrage, konfiguratorStand } = await import("./konfigurator.server");
    const stand = konfiguratorStand(process.env, sharedFassungReader().current());
    return bearbeiteKonfiguratorAnfrage(data, {
      modus: stand.modus,
      model: stand.priceModel,
      uebergabe: async (anfrage) => {
        const { getSql } = await import("./db");
        const { saveKonfiguratorAnfrage } = await import("./konfigurator-workflow");
        const { deliverPanelIntake } = await import("./panel-intake");
        const { kickBookingDelivery } = await import("./booking-delivery");
        const sql = await getSql();
        const { booking } = await saveKonfiguratorAnfrage(sql, anfrage);
        const handoff = await deliverPanelIntake(sql, Number(booking.id));
        kickBookingDelivery(sql);
        return handoff;
      },
    });
  });
