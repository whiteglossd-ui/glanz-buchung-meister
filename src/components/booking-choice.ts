import { useSyncExternalStore } from "react";
import { packages, vehicleClasses, type PackageId, type VehicleClass } from "@/data/site";

type Choice = { packageId: PackageId | undefined; classId: VehicleClass["id"]; revision: number };
const defaults: Choice = { packageId: "premium", classId: "kompakt", revision: 0 };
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

// A new selection above the form returns it to step 1 without discarding its draft.
export function chooseOnCard(next: Partial<Pick<Choice, "classId" | "packageId">>) {
  update({ ...choice, ...next, revision: choice.revision + 1 });
}

export function useBookingChoice() {
  return useSyncExternalStore(subscribe, () => choice, () => defaults);
}

function whatsAppLink(lines: string[]) {
  return `https://wa.me/4915233540284?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function quickQuote({ packageId, classId }: Pick<Choice, "packageId" | "classId">, regional: boolean) {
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
    price: pack ? pack.price * vehicle.factor : undefined,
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
