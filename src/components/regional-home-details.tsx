import { Link } from "@tanstack/react-router";
import { cities, cityPickupPriceText, pickupKeramikNote, site } from "@/data/site";
import { lossburgLocation } from "@/data/home-location";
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
            <h3 className="h3">Termin vorab anfragen</h3>
            <p className="muted">
              Wähle Paket und Wunschtermin und gib als Standort Loßburg an. Wir melden uns persönlich
              und bestätigen deinen Termin ab der Eröffnung {lossburgLocation.opening}.
            </p>
            <Link
              className="btn btn--solid btn--sm"
              to="/freudenstadt-lossburg"
              hash="buchung"
              hashScrollIntoView={BOOKING_JUMP}
              onClick={focusBookingHeading}
            >
              Termin vorab anfragen <span aria-hidden="true">→</span>
            </Link>
          </article>
          <article className="loc" data-reveal>
            <h3 className="h3">Abholung in Freudenstadt</h3>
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
            <h3 className="h3">Abholung in Loßburg</h3>
            <p className="muted">
              In Loßburg bieten wir die Abholung ebenfalls nach Vereinbarung an. Für diesen Ort
              nennt unsere Abholtabelle {cityPickupPriceText(lossburg)} statt eines pauschalen
              Betrags. Bitte gib deine genaue Adresse an; wir bestätigen Kosten und Übergabezeit
              persönlich.
            </p>
            <Link className="tlink min-h-11" to="/abholservice/$city" params={{ city: "lossburg" }}>
              Abholung in Loßburg <span aria-hidden="true">→</span>
            </Link>
          </article>
        </div>
        <p className="muted small" data-reveal>
          {pickupKeramikNote()}. Alle Beträge {site.vatNote} Öffnungszeiten, Telefon und E-Mail sind
          dieselben wie in Horb: {site.hoursLabel}, {site.phoneDisplay}. Die genaue Adresse in
          Loßburg veröffentlichen wir in Kürze.
        </p>
      </div>
    </section>
  );
}
