import { OfferFacts } from "@/components/offer-facts";
import { workshopFaqs } from "@/data/home-copy";

export function WorkshopFacts() {
  return (
    <section className="sbs sbs--facts" aria-labelledby="warum-h">
      <div className="sbs__h">
        <h2 className="sh-h2" id="warum-h">Warum White-Gloss Detailing in Horb am Neckar?</h2>
      </div>
      <div className="sbs__c">
        <p>
          Du hast einen Ansprechpartner für die vereinbarten Arbeiten und bekommst eine Rechnung.
          Auf Wunsch holen wir dein Auto ab und bringen es zurück. Wir prüfen jedes Fahrzeug einzeln unter Prüflicht.
          Ab 1. Januar 2027 ist die Werkstatt in Loßburg. Büro und Fahrzeugannahme bleiben in Horb.
        </p>
        <OfferFacts kurzeOrte />
        <div className="sh-accs">
          {workshopFaqs.map(({ q, a, href, label }) => (
            <details className="sh-acc faq" key={q}>
              <summary><span>{q}</span><i aria-hidden="true" /></summary>
              <p>{a}</p>
              <p className="sh-acc__l"><a className="sh-ul" href={href}>{label}</a></p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
