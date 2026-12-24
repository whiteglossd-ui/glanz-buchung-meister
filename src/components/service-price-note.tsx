import { classPriceLine, pickupKeramikNote, vehicleClasses, type ServicePage } from "@/data/site";
import { ServiceDetail } from "./service-detail";

/** Zusatzleistungen und Reparaturen kosten für jede Fahrzeugklasse gleich viel (Preissystem V10). */
const classIndependent = new Set(["lederpflege", "geruchsneutralisation"]);

export function ServicePriceNote({ service }: { service: ServicePage }) {
  if (!service.fromPrice || service.pendingApproval) return null;
  return (
    <>
      <p className="mt-3 text-muted">
        {service.slug === "lederreparatur"
          ? "Die Preise gelten je Reparaturstelle oder Fläche, für jede Fahrzeugklasse gleich."
          : classIndependent.has(service.slug)
            ? "Der Einstiegspreis gilt für jede Fahrzeugklasse."
            : "Der Einstiegspreis gilt für die Klasse Kompakt."}{" "}
        Den verbindlichen Preis stimmen wir nach der Prüfung mit dir ab.
      </p>
      <ServiceDetail title="Wie beeinflusst die Fahrzeugklasse den Preis?">
        <p>
          Der Paketpreis richtet sich nach der Fahrzeugklasse. Zusatzleistungen und Reparaturen
          kosten für jede Klasse gleich viel.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          {vehicleClasses.map((vehicle) => (
            <li key={vehicle.id}>
              {vehicle.label}: {classPriceLine(vehicle)}
            </li>
          ))}
        </ul>
        {service.slug === "keramikversiegelung" && (
          <p>{pickupKeramikNote()}.</p>
        )}
      </ServiceDetail>
    </>
  );
}
