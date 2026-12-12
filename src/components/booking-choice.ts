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

export function quickQuote({ packageId, classId }: Pick<Choice, "packageId" | "classId">, regional: boolean) {
  const pack = packages.find((item) => item.id === packageId);
  const vehicle = vehicleClasses.find((item) => item.id === classId)!;
  const label = pack?.name.replace(/^White-Gloss /, "") ?? "Weiß ich noch nicht";
  const message = [
    "Hallo White-Gloss Detailing, ich möchte eine Fahrzeugaufbereitung anfragen.",
    `Paket: ${label}`,
    `Fahrzeugklasse: ${vehicle.label}`,
    `Standort: ${regional ? "Loßburg" : "Horb am Neckar"}`,
    "Wann wäre ein Termin möglich?",
  ].join("\n");
  return {
    label,
    vehicle,
    price: pack ? pack.price * vehicle.factor : undefined,
    whatsapp: `https://wa.me/4915233540284?text=${encodeURIComponent(message)}`,
  };
}
