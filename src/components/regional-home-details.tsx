import { Link } from "@tanstack/react-router";
import { CeramicFact, LeasingFact } from "@/components/offer-facts";
import { cities, cityPickupFromText, cityPickupPriceText, pickupKeramikNote, site } from "@/data/site";
import { holidayNotice, workshopCopy } from "@/data/workshop-hours";
import { lossburgAddressLabel, lossburgFaqs, lossburgLocation, lossburgServiceCities } from "@/data/home-location";
import { BOOKING_JUMP, focusBookingHeading } from "@/lib/booking-anchor-focus";

function regionalCity(slug: "freudenstadt" | "lossburg") {
  const city = cities.find((entry) => entry.slug === slug);
  if (!city) throw new Error(`Der Abholort ${slug} fehlt.`);
  return city;
}

const freudenstadt = regionalCity("freudenstadt");
const lossburg = regionalCity("lossburg");

/**
 * Neueröffnung Loßburg (Inhaberauftrag 28.11.2026): Vorab-Termin, lokaler
 * Bezug zum Landkreis Freudenstadt und die Abholung bis zur Eröffnung.
 */
export function RegionalHomeDetails() {
  const holiday = holidayNotice();
  return (
    <section className="sec" id="eroeffnung" aria-labelledby="eroeffnung-h">
      <div className="wrap">
        <div className="sec__head">
          <div>
            <p className="label label--rule" data-reveal>
              Neueröffnung · {lossburgLocation.district}
            </p>
            <h2 className="h2 chrome" id="eroeffnung-h" data-reveal>
              Werkstatt in Loßburg ab{" "}
              <br />
              {lossburgLocation.opening}.
            </h2>
          </div>
          <p className="muted lead-r" data-reveal>
            Am Neujahrstag ist geschlossen. Die Fahrzeugannahme ist in der {lossburgLocation.handover}.{" "}
            <strong>{lossburgAddressLabel}</strong>. Bitte komm erst nach unserer Terminbestätigung.
          </p>
        </div>
        <div className="locs locs--3">
          <article className="loc" data-reveal>
            <h3 className="h3">Termin ab der Eröffnung</h3>
            <p className="muted">
              Im Formular ist Loßburg vorausgewählt. Nenne uns deinen Wunschtermin.
              Wir stimmen die Pflege und die Übergabe persönlich mit dir ab.
            </p>
            <Link
              className="btn btn--solid btn--sm"
              to="/freudenstadt-lossburg"
              hash="buchung"
              hashScrollIntoView={BOOKING_JUMP}
              onClick={focusBookingHeading}
            >
              Termin in Loßburg vorab anfragen <span aria-hidden="true">→</span>
            </Link>
          </article>
          <article className="loc" data-reveal>
            <h3 className="h3">Abholung in Freudenstadt</h3>
            <p className="muted">
              Der Hol- und Bringservice ist in Freudenstadt ab dem Paket Signature{" "}
              {cityPickupPriceText(freudenstadt)}. Wir vereinbaren die Uhrzeit direkt mit dir.
            </p>
            <Link className="tlink min-h-11" to="/abholservice/$city" params={{ city: "freudenstadt" }}>
              Abholung in Freudenstadt <span aria-hidden="true">→</span>
            </Link>
          </article>
          <article className="loc" data-reveal>
            <h3 className="h3">Abholung in Loßburg</h3>
            <p className="muted">
              Wir holen dein Auto in Loßburg ab und bringen es zurück.
              Der Hol- und Bringservice ist {cityPickupFromText(lossburg)}.
            </p>
            <Link className="tlink min-h-11" to="/abholservice/$city" params={{ city: "lossburg" }}>
              Abholung vor Eröffnung anfragen <span aria-hidden="true">→</span>
            </Link>
          </article>
        </div>
        <p className="muted small" data-reveal>
          {pickupKeramikNote()}. Alle Beträge {site.vatNote} Telefon und E-Mail bleiben
          dieselben wie in Horb. Du erreichst uns unter {site.phoneDisplay}.
        </p>
        <p className="muted small" data-reveal>Werkstattzeiten ab Eröffnung {workshopCopy.compact}</p>
        {holiday && <p className="muted small" data-reveal>{holiday}</p>}

        <div className="lossburg-local" data-reveal>
          <div className="lossburg-local__area">
            <h3 className="h3">Einzugsgebiet im Kreis Freudenstadt</h3>
            <p className="muted">
              Du kommst aus {lossburgServiceCities.slice(0, -1).join(", ")} oder{" "}
              {lossburgServiceCities.at(-1)}? Ab der Eröffnung kannst du dein Auto nach
              Terminvereinbarung direkt in Loßburg abgeben. Für Orte außerhalb des kostenlosen Abholgebiets klären wir den Preis vorab nach der Entfernung ab Horb.{" "}
              <Link to="/abholservice" className="underline">Abholorte und Preise ansehen</Link>
            </p>
            <div className="mt-9">
              <h3 className="h3">Keramik und Leasing</h3>
              <CeramicFact className="muted" place="Loßburg und Freudenstadt" />
              <LeasingFact className="muted mt-4" place="Loßburg und Freudenstadt" />
            </div>
          </div>
          <div className="lossburg-local__faq" id="lossburg-fragen">
            <h3 className="h3">Häufige Fragen zum Standort Loßburg</h3>
            <div className="faq-list">
              {lossburgFaqs.map((item) => (
                <details key={item.question} className="home-disclosure">
                  <summary>{item.question}</summary>
                  <p className="muted small">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
