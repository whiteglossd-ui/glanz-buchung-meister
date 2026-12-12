import { Link } from "@tanstack/react-router";
import { cities, cityPickupPriceText, pickupKeramikNote, site } from "@/data/site";
import { workshopCopy } from "@/data/workshop-hours";
import { lossburgAddressLabel, lossburgFaqs, lossburgHandoverNote, lossburgLocation, lossburgServiceCities } from "@/data/home-location";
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
  return (
    <section className="sec" id="eroeffnung" aria-labelledby="eroeffnung-h">
      <div className="wrap">
        <div className="sec__head">
          <div>
            <p className="label label--rule" data-reveal>
              Neueröffnung · {lossburgLocation.district}
            </p>
            <h2 className="h2 chrome" id="eroeffnung-h" data-reveal>
              Loßburg öffnet{" "}
              <br />
              {lossburgLocation.opening}.
            </h2>
          </div>
          <p className="muted lead-r" data-reveal>
            Unsere zweite Werkstatt entsteht in Loßburg im Landkreis Freudenstadt. Dich erwarten
            dieselben Pakete, Festpreise und Zusatzleistungen wie in Horb am Neckar, von der
            Innenraumreinigung bis zur Keramikversiegelung. Du kannst deinen Termin schon jetzt
            vorab anfragen.
          </p>
        </div>
        <div className="locs locs--3">
          <article className="loc" data-reveal>
            <p className="h3">Termin ab der Eröffnung</p>
            <p className="muted">
              Loßburg ist im Formular schon ausgewählt. Schick uns deinen Wunschtermin für die Zeit
              ab der Eröffnung {lossburgLocation.opening}. Wir bestätigen ihn dir persönlich.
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
            <p className="h3">Abholung in Freudenstadt</p>
            <p className="muted">
              Bis zur Eröffnung holen wir den Wagen nach Absprache ab, bereiten ihn in Horb auf und
              bringen ihn zurück. Für die Ortsmitte nennt unsere aktuelle Abholtabelle{" "}
              {cityPickupPriceText(freudenstadt)}; bei einer anderen Adresse prüfen wir den Betrag
              vor deiner Zusage.
            </p>
            <Link className="tlink min-h-11" to="/abholservice/$city" params={{ city: "freudenstadt" }}>
              Abholung in Freudenstadt <span aria-hidden="true">→</span>
            </Link>
          </article>
          <article className="loc" data-reveal>
            <p className="h3">Abholung in Loßburg</p>
            <p className="muted">
              Du brauchst die Aufbereitung schon vorher? Nach Absprache holen wir dein Auto in
              Loßburg ab, bereiten es in Horb auf und bringen es zurück. Die Abholung ist{" "}
              {cityPickupPriceText(lossburg)} möglich. Den Preis klären wir anhand deiner Adresse.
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
        <p className="muted small" data-reveal>
          <strong>{lossburgAddressLabel}</strong><br />{lossburgHandoverNote}
        </p>
        <p className="muted small" data-reveal>Werkstattzeiten ab Eröffnung {workshopCopy.compact}</p>

        <div className="lossburg-local" data-reveal>
          <div className="lossburg-local__area">
            <h3 className="h3">Einzugsgebiet im Kreis Freudenstadt</h3>
            <p className="muted">
              Mit der neuen Werkstatt in Loßburg verkürzt sich dein Weg aus dem gesamten
              Nordschwarzwald deutlich – unter anderem aus{" "}
              {lossburgServiceCities.join(", ")}. Bis zur Eröffnung am{" "}
              {lossburgLocation.opening} überbrücken wir die Strecke zuverlässig mit unserem
              Hol- und Bringservice nach Horb am Neckar.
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
