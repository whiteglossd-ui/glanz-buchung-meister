import { createServerFn } from "@tanstack/react-start";

/** Stand für die Seite: Preismodell, Texte und Fotos. Wartet nie auf das Panel (Lesekopie im Prozess). */
export const getKonfiguratorStand = createServerFn({ method: "GET" })
  .validator((input: unknown) => ({ probe: (input as { probe?: unknown } | undefined)?.probe === true }))
  .handler(async ({ data }) => {
    const { sharedFassungReader } = await import("./fassung.server");
    const { konfiguratorStand } = await import("./konfigurator.server");
    const reader = sharedFassungReader();
    void reader.maybeRefresh();
    // Probe wirkt nur im isolierten Prüfserver (siehe probeErlaubt).
    const stand = konfiguratorStand(process.env, reader.current(), undefined, { probe: data.probe, photo: reader.photo });
    // Im Panel ersetzte Beispielbilder: Dort steht kein Hinweis „KI-Beispiel“ mehr.
    const { photoAlts } = await import("@/data/foto-alt");
    const { websiteKi } = await import("./website-ki.server");
    // Die Fahrzeugliste geht gepackt an den Browser, rund ein Viertel so groß. Nichts davon kommt von Dritten.
    const { packeFahrzeuge } = await import("./fahrzeugerkennung.mjs");
    const { fahrzeuge, ...angebot } = stand.katalog.angebot;
    return { ...stand, katalog: { ...stand.katalog, angebot }, fahrzeuge: packeFahrzeuge(fahrzeuge), hilfe: websiteKi().aktuell().an, eigeneBilder: Object.keys(photoAlts()).filter((src) => src.startsWith("/media/konfigurator/")) };
  });

/** Anfrage aus dem Konfigurator. Der Server prüft alles, rechnet den Preis selbst und speichert vor der Übergabe an das Panel. */
export const sendeKonfiguratorAnfrage = createServerFn({ method: "POST" })
  .validator((input: unknown) => input)
  .handler(async ({ data }) => {
    const { assertSameSiteRequest } = await import("./auth/isolation.server");
    const { assertPublicPostLimit } = await import("./rate-limit");
    assertSameSiteRequest();
    assertPublicPostLimit("konfigurator", 5);
    const { sharedFassungReader } = await import("./fassung.server");
    const { bearbeiteKonfiguratorAnfrage, konfiguratorStand } = await import("./konfigurator.server");
    const { katalog } = konfiguratorStand(process.env, sharedFassungReader().current());
    // Die freiwillige OpenAI-Messung läuft neben der Anfrage: Sie steht weder in der Prüfung noch in der Datenbank.
    const { openAiMeasurement, ...anfrageDaten } = (typeof data === "object" && data !== null ? data : {}) as Record<string, unknown>;
    let gemessen = false;
    const ergebnis = await bearbeiteKonfiguratorAnfrage(anfrageDaten, {
      katalog,
      uebergabe: async (anfrage) => {
        const { getSql } = await import("./db");
        const { saveKonfiguratorAnfrage } = await import("./konfigurator-workflow");
        const { deliverPanelIntake } = await import("./panel-intake");
        const { kickBookingDelivery } = await import("./booking-delivery");
        const sql = await getSql();
        const { booking, replayed } = await saveKonfiguratorAnfrage(sql, anfrage);
        gemessen = replayed;
        const handoff = await deliverPanelIntake(sql, Number(booking.id));
        kickBookingDelivery(sql);
        return handoff;
      },
    });
    if (openAiMeasurement && !gemessen) {
      const { openAiMeasurementSchema } = await import("./booking-schema");
      const { reportOpenAiLead } = await import("./openai-conversions.server");
      const messung = openAiMeasurementSchema.safeParse(openAiMeasurement);
      if (messung.success && (await reportOpenAiLead(String(anfrageDaten.kennung), messung.data)) === "failed") console.warn("OpenAI conversion delivery failed");
    }
    return ergebnis;
  });
