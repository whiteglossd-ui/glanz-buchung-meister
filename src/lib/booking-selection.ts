import {
  cities,
  packageServiceSlug,
  parsePackageSearch,
  services,
  type PackageId,
} from "../data/site.ts";
import { isPartnerInquiry, type PartnerInquiry } from "./rundum-service.ts";

export type BookingSelection = { paket?: PackageId; ort?: string; leistung?: string; anliegen?: PartnerInquiry };

export function parseBookingSelection(raw: Record<string, unknown>): BookingSelection {
  const paket = typeof raw.paket === "string" ? parsePackageSearch(raw.paket) : undefined;
  const ort =
    typeof raw.ort === "string" && cities.some((c) => c.slug === raw.ort) ? raw.ort : undefined;
  const leistung =
    typeof raw.leistung === "string" &&
    services.some((s) => s.slug === raw.leistung && !s.pendingApproval && !s.advisoryOnly)
      ? raw.leistung
      : undefined;
  return {
    ...(isPartnerInquiry(raw.anliegen) ? { anliegen: raw.anliegen } : {}),
    ...(paket ? { paket } : {}),
    ...(ort ? { ort } : {}),
    ...(leistung ? { leistung } : {}),
  };
}

// Keep canonical public aliases in the URL. Resolve the storage ID at the form boundary.
export function bookingQuery(raw: Record<string, unknown>) {
  const clean = parseBookingSelection(raw);
  const paket = raw.paket;
  if (paket === "classic" || paket === "signature" || paket === "ceramic" || paket === "high-end") {
    return { ...clean, paket } as const;
  }
  return clean;
}

/** Only the three documented package services select a priced package. */
export function serviceBookingSelection(slug: string, city?: string): BookingSelection {
  const service = services.find((item) => item.slug === slug);
  if (service?.pendingApproval) return {};
  if (service?.advisoryOnly) return parseBookingSelection({ ort: city });
  const paket = (Object.keys(packageServiceSlug) as PackageId[]).find(
    (id) => packageServiceSlug[id] === slug,
  );
  return parseBookingSelection({
    paket,
    ort: city,
    leistung: paket || slug === "fahrzeugaufbereitung" ? undefined : slug,
  });
}

export function applyBookingSelection<T extends { packageId: PackageId | undefined; citySlug: string }>(
  current: T,
  selection: BookingSelection,
): T {
  return {
    ...current,
    ...(selection.paket ? { packageId: selection.paket } : {}),
    ...(selection.ort ? { citySlug: selection.ort } : {}),
  };
}
