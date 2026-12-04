import { pickupKeramikNote, vehicleClasses, type ServicePage } from "@/data/site";

const priceDetails: Partial<Record<string, string>> = {
  fahrzeugaufbereitung: "Welche Pflege dein Auto braucht, klären wir bei der Besichtigung.",
  innenraumreinigung: "Bei Sitzen und Fußräumen hängt der Aufwand auch davon ab, ob wir losen Staub, Tierhaare oder eingezogene Flecken entfernen.",
  lackkorrektur: "Wie viele Polierschritte sinnvoll sind, besprechen wir nach dem Blick auf den Lack.",
  lederpflege: "Für die Einschätzung sehen wir uns zuerst die Sitzflächen und die äußeren Wangen an.",
  leasingrueckgabe: "Vor der Rückgabe stimmen wir ab, welche Gebrauchsspuren du behandeln lassen möchtest.",
  geruchsneutralisation: "Bei Gerüchen richtet sich die Vorarbeit nach Ursache und betroffenem Material.",
};

export function ServicePriceNote({ service }: { service: ServicePage }) {
  if (!service.fromPrice || service.pendingApproval) return null;
  return <p className="mt-3 text-sm text-muted">
    {priceDetails[service.slug] && <>{priceDetails[service.slug]}{" "}</>}
    {service.slug === "lederreparatur" ? "Orientierungspreise je angegebener Reparaturstelle bzw. Fläche für die Kompaktklasse. " : "Einstiegspreis für die Kompaktklasse. "}
    Der Anfragerechner berücksichtigt {vehicleClasses.filter((c) => c.factor !== 1).map((c) => `${c.label}: Faktor ${c.factor.toLocaleString("de-DE")}`).join("; ")} auf Paket und Zusatzleistungen, auch auf ausgewählte Reparaturen. {service.slug === "keramikversiegelung" ? `${pickupKeramikNote()}; darüber auf Anfrage.` : "Für eine gewünschte Abholung gelten die Abholkonditionen."} Umfang und verbindlichen Preis stimmen wir nach Prüfung vor Beginn ab.
  </p>;
}
