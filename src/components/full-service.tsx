import { Link } from "@tanstack/react-router";
import { BOOKING_JUMP, focusBookingHeading } from "@/lib/booking-anchor-focus";

const steps = [
  {
    title: "Schaden einschätzen",
    regionalText: "Sag uns, ob du die Aufbereitung noch vor der Eröffnung brauchst. Bis dahin sehen wir uns dein Auto in Horb an.",
    text: "Zeig uns die Stelle am Fahrzeug oder schick uns ein Foto. Wir klären, was sich reparieren lässt.",
  },
  {
    title: "Angebot abstimmen",
    regionalText: "Für die Abholung vereinbaren wir einen Treffpunkt in Loßburg oder Freudenstadt. Um die Abstimmung mit dem Partnerbetrieb kümmern wir uns.",
    text: "Wir holen das Angebot des Partnerbetriebs ein und stimmen mit dir ab, welche Arbeiten wir beauftragen.",
  },
  {
    title: "Eine Rechnung",
    regionalText: "Wir zeigen dir die bearbeiteten Stellen. Für die über uns beauftragten Arbeiten erhältst du eine gemeinsame Rechnung.",
    text: "Bei der Rückgabe sehen wir uns das Ergebnis gemeinsam an. Für die über uns beauftragten Arbeiten bekommst du eine Rechnung.",
  },
];

export function FullService({ homePath = "/" }: { homePath?: "/" | "/freudenstadt-lossburg" }) {
  const regional = homePath === "/freudenstadt-lossburg";
  return (
    <section className="sbs sbs--bg" id="full-service" aria-labelledby="full-service-heading">
      <div className="sbs__bg sbs__bg--l" aria-hidden="true">
        <img src="/media/sandbox/bg-wheel-wide.webp" alt="" aria-hidden="true" width="1400" height="788" loading="lazy" decoding="async" />
      </div>
      <div className="sbs__h">
        <p className="sh-eyebrow">Hol- &amp; Bringservice</p>
        <h2 className="sh-h2" id="full-service-heading">Aufbereitung und Reparatur</h2>
      </div>
      <div className="sbs__c">
        <p>
          {regional
            ? "Du möchtest eine Delle oder einen Lackschaden gleich mit der Aufbereitung erledigen lassen? Schick uns ein Bild der Stelle. Wir klären die Möglichkeiten mit dem Partnerbetrieb und sprechen die Übergabe mit dir ab."
            : "Eine Delle in der Tür, ein Kratzer im Lack? Für Lackschäden, Dellen und Smart Repair arbeiten wir mit spezialisierten Partnerbetrieben zusammen. Dein Ansprechpartner bleibt White-Gloss."}
        </p>
        <ol className="sh-stps" aria-label="So läuft der Full-Service ab">
          {steps.map(({ title, text, regionalText }, index) => (
            <li key={title} className="sh-stp">
              <span className="sh-stp__n" aria-hidden="true">0{index + 1}</span>
              <h3 className="sh-stp__t">{title}</h3>
              <p>{regional ? regionalText : text}</p>
            </li>
          ))}
        </ol>
        <div className="sh-cta">
          <Link to={homePath} hash="rundum-anfrage" hashScrollIntoView={BOOKING_JUMP} onClick={focusBookingHeading} className="btn btn--solid">
            Angebot anfragen <span aria-hidden="true">→</span>
          </Link>
          <Link to="/folierung-smart-repair" className="btn btn--line">
            Folierung, Lack &amp; Smart Repair
          </Link>
        </div>
        <p className="sh-note">Den Preis klären wir nach der Besichtigung mit dem Partnerbetrieb und mit dir.</p>
      </div>
    </section>
  );
}
