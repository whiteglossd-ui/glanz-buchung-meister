import { pickupKeramikNote, vehicleClasses, type ServicePage } from "@/data/site";
import { ServiceDetail } from "./service-detail";

export function ServicePriceNote({ service }: { service: ServicePage }) {
  if (!service.fromPrice || service.pendingApproval) return null;
  return (
    <>
      <p className="mt-3 text-muted">
        {service.slug === "lederreparatur"
          ? "Die Preise gelten je Reparaturstelle oder Fläche für die Kompaktklasse."
          : "Der Einstiegspreis gilt für die Kompaktklasse."}{" "}
        Den verbindlichen Preis stimmen wir nach der Prüfung mit dir ab.
      </p>
      <ServiceDetail title="Wie beeinflusst die Fahrzeugklasse den Preis?">
        <p>
          Der Anfragerechner berücksichtigt bei Paketen und Zusatzleistungen einschließlich
          ausgewählter Reparaturen die folgenden Faktoren.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          {vehicleClasses.map((vehicle) => (
            <li key={vehicle.id}>
              {vehicle.label} · Faktor {vehicle.factor.toLocaleString("de-DE")}
            </li>
          ))}
        </ul>
        {service.slug === "keramikversiegelung" && (
          <p>{pickupKeramikNote()}. Größere Entfernungen klären wir auf Anfrage.</p>
        )}
      </ServiceDetail>
    </>
  );
}
