import { Link } from "@tanstack/react-router";
import { useEffect, useState, type ComponentType } from "react";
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
 * und das Schriftband vor der Fußzeile (wie auf der Startseite, gleitet nur beim
 * Scrollen). Das Formular selbst bleibt auf der Startseite, damit es genau eine
 * Buchungsstrecke gibt (Inhaberentscheidung: Knopf statt Formular). Ratgeber-Artikel
 * enden wie in der Sandbox ohne Schriftband.
 */
export function SandboxPageEnd({ pathname }: { pathname: string }) {
  const path = pathname.replace(/\/$/, "") || "/";
  const request = !NO_REQUEST_BLOCK.some((entry) => path === entry || path.startsWith(`${entry}/`));
  const regional = /lossburg|freudenstadt/.test(path);
  const article = path.startsWith("/ratgeber/");
  return (
    <>
      {request && (
        <section className="sp-end" aria-labelledby="sp-end-h">
          <div className="sp-end__head">
            <p className="sh-eyebrow">Jetzt Termin anfragen</p>
            <h2 className="sp-end__title" id="sp-end-h">Gib uns den Schlüssel.</h2>
          </div>
          <div className="sp-end__body">
            <p>Du kennst Leistungen und Festpreis, bevor du zusagst. Wir bestätigen deinen Termin persönlich.</p>
            <div className="sh-cta">
              <Link className="btn btn--solid" to={regional ? "/freudenstadt-lossburg" : "/"} hash="buchung" hashScrollIntoView={BOOKING_JUMP}>
                Zum Anfrageformular <span aria-hidden="true">→</span>
              </Link>
            </div>
            <p className="sp-end__alt">
              Lieber direkt? Telefon <a className="sh-ul" href={site.phoneHref}>{site.phoneDisplay}</a>
              {" · "}
              <a className="sh-ul" href={site.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>
              {" · "}
              <a className="sh-ul" href={`mailto:${site.email}`}>{site.email}</a>
            </p>
          </div>
        </section>
      )}
      {!article && <PageSlogan />}
    </>
  );
}

/**
 * Schriftband der Unterseiten. Der Server liefert sofort die fertige Zeile; die
 * Scroll-Bewegung (SloganMarquee) wird erst im Browser nachgeladen, damit sie nicht
 * im Startpaket der Startseite landet (Lighthouse mobil).
 */
function PageSlogan() {
  const [Band, setBand] = useState<ComponentType | null>(null);
  useEffect(() => {
    let live = true;
    void import("@/components/dark/slogan-marquee").then(({ SloganMarquee }) => {
      if (live) setBand(() => SloganMarquee);
    });
    return () => {
      live = false;
    };
  }, []);
  if (Band) return <Band />;
  return (
    <div className="mq" aria-hidden="true" lang="en">
      <div className="mq__t" data-mq="">
        {"No Compromise. Only Results. — ".repeat(3)}
      </div>
    </div>
  );
}
