/** The private panel owns operations by default; legacy providers require an explicit mode. */
export function bookingBackend(): "panel" | "bitrix" {
  const mode = process.env.BOOKING_OPERATIONS?.trim() || "panel";
  // RO App was removed on 29.11.2026; BOOKING_OPERATIONS=roapp is no longer valid.
  if (mode !== "panel" && mode !== "bitrix")
    throw new Error("booking_backend_invalid");
  return mode;
}
export function panelOnlyEnabled(): boolean {
  return bookingBackend() === "panel";
}
export function assertWebsiteOperationsActive(): void {
  if (panelOnlyEnabled())
    throw new Error("Aufträge bitte ausschließlich im White-Gloss-Panel bearbeiten.");
}
export function assertBitrixActive(): void {
  if (bookingBackend() !== "bitrix")
    throw new Error("Die Auftragsbearbeitung erfolgt im White-Gloss-Panel.");
}
export function assertWebsiteApprovalEnabled(): void {
  if (panelOnlyEnabled())
    throw new Error("Preis und Termin bitte im White-Gloss-Panel prüfen und freigeben.");
}
