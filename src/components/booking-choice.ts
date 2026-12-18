import { useSyncExternalStore } from "react";
import { selectedExtras } from "@/data/offer-facts";
import { packages, quoteTotal, vehicleClasses, type PackageId, type VehicleClass } from "@/data/site";

type Choice = {
  packageId: PackageId | undefined;
  classId: VehicleClass["id"];
  extraIds: string[];
  citySlug: string;
  revision: number;
};
const defaults: Choice = {
  packageId: "premium", classId: "kompakt", extraIds: [], citySlug: "horb-am-neckar", revision: 0,
};

export function transferredOptions(packageId: PackageId | undefined, search: string) {
  if (!packageId) return undefined;
  const params = new URLSearchParams(search);
  const raw = params.get("extras");
  if (raw === null) return undefined;
  return {
    extraIds: selectedExtras(packageId, raw),
    classId: vehicleClasses.find((v) => v.id === params.get("klasse"))?.id ?? defaults.classId,
  };
}

let choice = defaults;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

// One tab-local selection for the quick card, WhatsApp and the classic form.
// A server render only reads defaults. Never store customer or vehicle details here.
function update(next: Choice) {
  choice = next;
  for (const listener of listeners) listener();
}

export function resetBookingChoice() {
  update(defaults);
}

export function selectPackage(packageId: Choice["packageId"]) {
  update({ ...choice, packageId });
}

export function selectClass(classId: Choice["classId"]) {
  update({ ...choice, classId });
}

export function selectExtras(value: string[] | ((previous: string[]) => string[])) {
  const extraIds = typeof value === "function" ? value(choice.extraIds) : value;
  if (extraIds !== choice.extraIds) update({ ...choice, extraIds });
}

export function selectCity(citySlug: string) {
  if (citySlug !== choice.citySlug) update({ ...choice, citySlug });
}

// A new selection above the form returns it to step 1 without discarding its draft.
export function chooseOnCard(next: Partial<Omit<Choice, "revision">>) {
  update({ ...choice, ...next, revision: choice.revision + 1 });
}

export function useBookingChoice() {
  return useSyncExternalStore(subscribe, () => choice, () => defaults);
}

function whatsAppLink(lines: string[]) {
  return `https://wa.me/4915233540284?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function quickQuote(
  { packageId, classId, extraIds = [], citySlug }: Pick<Choice, "packageId" | "classId"> & Partial<Pick<Choice, "extraIds" | "citySlug">>,
  regional: boolean,
) {
  const quote = packageId ? quoteTotal({ packageId, classId, extraIds, citySlug }) : undefined;
  const pack = packages.find((item) => item.id === packageId);
  const vehicle = vehicleClasses.find((item) => item.id === classId)!;
  const label = pack?.name.replace(/^White-Gloss /, "") ?? "Beratung";
  const details = [
    `Fahrzeugklasse: ${vehicle.label}`,
    `Standort: ${regional ? "Loßburg" : "Horb am Neckar"}`,
  ];
  return {
    label,
    vehicle,
    price: quote?.total,
    maximum: quote?.maximum ?? false,
    pickupOnRequest: quote?.pickupOnRequest ?? false,
    whatsapp: whatsAppLink([
      "Hallo White-Gloss Detailing, ich möchte eine Fahrzeugaufbereitung anfragen.",
      `Paket: ${label}`,
      ...details,
      "Wann wäre ein Termin möglich?",
    ]),
    // The preselected package is not a request from a customer looking for advice.
    adviceWhatsapp: whatsAppLink([
      "Hallo White-Gloss Detailing, ich brauche Beratung zur Fahrzeugaufbereitung.",
      ...details,
    ]),
  };
}
