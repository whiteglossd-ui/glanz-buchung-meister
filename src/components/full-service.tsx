import { Link } from "@tanstack/react-router";
import { CarFront, ClipboardCheck, KeyRound } from "lucide-react";
import { BOOKING_JUMP, focusBookingHeading } from "@/lib/booking-anchor-focus";

const steps = [
  {
    icon: ClipboardCheck,
    title: "Besichtigung & Abstimmung",
    regionalText: "Sag uns, ob du die Aufbereitung noch vor der Eröffnung brauchst. Bis dahin sehen wir uns dein Auto in Horb an.",
    text: "Wir schauen uns den Zustand deines Autos an und besprechen mit dir, welche Arbeiten du dir wünschst.",
  },
  {
    icon: KeyRound,
    title: "Abholung & Reparatur",
    regionalText: "Für die Abholung vereinbaren wir einen Treffpunkt in Loßburg oder Freudenstadt. Um die Abstimmung mit dem Partnerbetrieb kümmern wir uns.",
    text: "Du übergibst uns den Schlüssel. Wir holen dein Auto ab und stimmen die vereinbarten Arbeiten mit unseren Partnerbetrieben ab.",
  },
  {
    icon: CarFront,
    title: "Rückgabe & Übergabe",
    regionalText: "Bei der Rückgabe gehen wir mit dir um das Auto. Du kannst direkt nachfragen, wenn dir an einer bearbeiteten Stelle etwas auffällt.",
    text: "Wir bringen dir dein Fahrzeug frisch aufbereitet zurück. Gemeinsam schauen wir uns das Ergebnis an – für das Gefühl, wieder in ein neues Auto zu steigen.",
  },
];

export function FullService({ homePath = "/" }: { homePath?: "/" | "/freudenstadt-lossburg" }) {
  const regional = homePath === "/freudenstadt-lossburg";
  return (
    <section className="sec" id="full-service" aria-labelledby="full-service-heading">
      <div className="wrap">
        <div className="grid items-end gap-x-16 gap-y-4 lg:grid-cols-[1.2fr_1fr]" data-reveal>
          <div>
            <p className="label label--rule">Hol- &amp; Bringservice</p>
            <h2 className="h2 chrome" id="full-service-heading">Full-Service für dein Fahrzeug.</h2>
          </div>
          <p className="muted max-w-prose pb-5">
            {regional
              ? "Du möchtest eine Delle oder einen Lackschaden gleich mit der Aufbereitung erledigen lassen? Schick uns ein Bild der Stelle. Wir klären die Möglichkeiten mit dem Partnerbetrieb und sprechen die Übergabe mit dir ab."
              : "Eine Delle in der Tür, ein Kratzer im Lack? Für Lackschäden, Dellen und Smart Repair arbeiten wir mit spezialisierten Partnerbetrieben zusammen. Dein Ansprechpartner bleibt White-Gloss."}
          </p>
        </div>
        <ol className="steps2" aria-label="So läuft der Full-Service ab">
          {steps.map(({ icon: Icon, title, text, regionalText }, index) => (
            <li key={title} data-reveal>
              <div className="mb-5 flex items-center gap-3 text-[var(--ink-3)]" aria-hidden="true">
                <Icon size={22} strokeWidth={1.4} />
                <span className="text-xs tabular-nums">0{index + 1}</span>
              </div>
              <h3 className="h3">{title}</h3>
              <p>{regional ? regionalText : text}</p>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <Link to={homePath} hash="rundum-anfrage" hashScrollIntoView={BOOKING_JUMP} onClick={focusBookingHeading} className="btn btn--solid">
            Angebot anfragen <span aria-hidden="true">→</span>
          </Link>
          <Link to="/folierung-smart-repair" className="btn">
            Folierung, Lack &amp; Smart Repair <span aria-hidden="true">→</span>
          </Link>
          <p className="muted small max-w-prose">
            Preise nach Absprache, nach Besichtigung und Abstimmung mit den Partnerbetrieben.
          </p>
        </div>
      </div>
    </section>
  );
}
