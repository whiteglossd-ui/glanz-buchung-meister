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

/** Anfrage aus dem Konfigurator. Der Server prüft alles und rechnet den Preis selbst. */
export const sendeKonfiguratorAnfrage = createServerFn({ method: "POST" })
  .validator((input: unknown) => input)
  .handler(async ({ data }) => {
    const { assertPublicPostLimit } = await import("./rate-limit");
    assertPublicPostLimit("konfigurator", 5);
    const { sharedFassungReader } = await import("./fassung.server");
    const { bearbeiteKonfiguratorAnfrage, konfiguratorStand } = await import("./konfigurator.server");
    const stand = konfiguratorStand(process.env, sharedFassungReader().current());
    return bearbeiteKonfiguratorAnfrage(data, {
      modus: stand.modus,
      model: stand.priceModel,
      token: process.env.HUB_SYNC_TOKEN?.trim() ?? "",
    });
  });
