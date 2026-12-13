import "@/styles/quick-booking.css";

/** Shared wording for the unpriced option in the quick picker and the classic form. */
export function ConsultationLabel() {
  return (
    <span className="consultation-label">
      <span className="block font-medium">Rundum-Service</span>{" "}
      <span className="block text-sm">(Weiß ich noch nicht)</span>
    </span>
  );
}
