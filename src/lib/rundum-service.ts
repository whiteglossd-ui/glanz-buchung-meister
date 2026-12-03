/** Public request labels shared with server validation; repair work is quoted individually. */
export const RUNDUM_SERVICES = [
  "Fahrzeugaufbereitung",
  "Dellenentfernung",
  "Smart Repair",
  "Lackierarbeiten",
  "Folierung",
  "Scheinwerferprüfung durch Meisterpartner",
  "Felgenreparatur",
  "Brandlochreparatur",
  "Beratung / noch unsicher",
] as const;

export const partnerInquiries = {
  "dellen-druecken": "Dellenentfernung",
  "smart-repair": "Smart Repair",
  folierung: "Folierung",
  lackierarbeiten: "Lackierarbeiten",
  scheinwerferpruefung: "Scheinwerferprüfung durch Meisterpartner",
} as const satisfies Record<string, (typeof RUNDUM_SERVICES)[number]>;

export type PartnerInquiry = keyof typeof partnerInquiries;

export function isPartnerInquiry(value: unknown): value is PartnerInquiry {
  return typeof value === "string" && Object.hasOwn(partnerInquiries, value);
}
