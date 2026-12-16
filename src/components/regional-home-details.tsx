import { Link } from "@tanstack/react-router";
import { cities, cityPickupPriceText, pickupKeramikNote, site } from "@/data/site";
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
              Loßburg öffnet am{" "}
              <br />
              {lossburgLocation.opening}.
            </h2>
          </div>
          <p className="muted lead-r" data-reveal>
            Die Fahrzeugannahme ist in der {lossburgLocation.handover}.{" "}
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
              Für die Ortsmitte kostet der Hol- und Bringservice mit Classic oder Signature{" "}
              {cityPickupPriceText(freudenstadt)}. Für andere Adressen prüfen wir den Preis vorab.
            </p>
            <Link className="tlink min-h-11" to="/abholservice/$city" params={{ city: "freudenstadt" }}>
              Abholung in Freudenstadt <span aria-hidden="true">→</span>
            </Link>
          </article>
          <article className="loc" data-reveal>
            <h3 className="h3">Abholung in Loßburg</h3>
            <p className="muted">
              Wir holen dein Auto in Loßburg ab, bereiten es in Horb auf und bringen es zurück.
              Den Preis für die Abholung nennen wir dir {cityPickupPriceText(lossburg)} anhand deiner Adresse.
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
              Terminvereinbarung direkt in Loßburg abgeben. Ob wir dein Auto abholen können und was
              die Fahrt kostet, hängt von der Adresse ab.{" "}
              <Link to="/abholservice" className="underline">Abholorte und Preise ansehen</Link>
            </p>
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
