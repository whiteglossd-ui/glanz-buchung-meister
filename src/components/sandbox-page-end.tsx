import { Link } from "@tanstack/react-router";
import { site } from "@/data/site";
import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";
import "@/styles/sandbox-pages.css";

// Seiten mit eigenem Formular oder rein rechtlichem Inhalt: kein zweiter Terminblock.
const NO_REQUEST_BLOCK = [
  "/kontakt", "/preise", "/danke", "/auftragsstatus", "/fahrzeug-zustand", "/login",
  "/agb", "/datenschutz", "/datenloeschung", "/impressum", "/widerruf", "/barrierefreiheit",
  "/folierung", "/lackierarbeiten", "/dellen-druecken", "/smart-repair",
];

/**
 * Abschluss jeder Unterseite im Aufbau der Sandbox (Inhaberauftrag 15.12.2026):
 * Terminblock „Gib uns den Schlüssel.“ mit Weg zum bestehenden Buchungsformular
 * und die Laufschrift vor der Fußzeile. Das Formular selbst bleibt auf der
 * Startseite, damit es genau eine Buchungsstrecke gibt.
 */
export function SandboxPageEnd({ pathname }: { pathname: string }) {
  const path = pathname.replace(/\/$/, "") || "/";
  const request = !NO_REQUEST_BLOCK.some((entry) => path === entry || path.startsWith(`${entry}/`));
  const regional = /lossburg|freudenstadt/.test(path);
  return (
    <>
      {request && (
        <section className="sp-end" aria-labelledby="sp-end-h">
          <div className="sp-end__head">
            <p className="sh-eyebrow">Pflege und Reparatur aus einer Hand</p>
            <h2 className="sp-end__title" id="sp-end-h">Gib uns den Schlüssel.</h2>
          </div>
          <div className="sp-end__body">
            <p>Du kennst Leistungen und Festpreis, bevor du zusagst. Wir bestätigen deinen Termin persönlich.</p>
            <div className="sh-cta">
              <Link className="btn btn--solid" to={regional ? "/freudenstadt-lossburg" : "/"} hash="buchung" hashScrollIntoView={BOOKING_JUMP}>
                Jetzt Termin anfragen <span aria-hidden="true">→</span>
              </Link>
              <a className="btn btn--line" href={site.whatsapp} target="_blank" rel="noopener noreferrer">Beratung per WhatsApp</a>
            </div>
            <p className="sp-end__alt">
              Lieber direkt? Telefon <a className="sh-ul" href={site.phoneHref}>{site.phoneDisplay}</a>
            </p>
          </div>
        </section>
      )}
      <div className="sp-mq" aria-hidden="true">
        <div className="sp-mq__t">
          <span>No Compromise. Only Results.&nbsp;</span>
          <span>No Compromise. Only Results.&nbsp;</span>
        </div>
      </div>
    </>
  );
}
