import { SloganBand } from "@/components/slogan-band";
import { useEffect, useState, type ComponentType } from "react";
import { site } from "@/data/site";
import { KonfiguratorCta } from "@/components/konfigurator-cta";
import { leseWunsch } from "@/lib/konfigurator-wunsch";
import "@/styles/sandbox-pages.css";

// Seiten mit eigenem Formular oder rein rechtlichem Inhalt: kein zweiter Terminblock.
const NO_REQUEST_BLOCK = [
  "/konfigurator", "/kontakt", "/preise", "/danke", "/auftragsstatus", "/fahrzeug-zustand", "/login",
  "/agb", "/datenschutz", "/datenloeschung", "/impressum", "/widerruf", "/barrierefreiheit",
  "/folierung", "/lackierarbeiten", "/dellen-druecken", "/smart-repair",
];

/**
 * Abschluss jeder Unterseite im Aufbau der Sandbox (Inhaberauftrag 15.12.2026):
 * Terminblock „Gib uns den Schlüssel.“ mit Weg zum Konfigurator, der einzigen
 * Buchungsstrecke (Lars, 25.12.2026), und das Schriftband vor der Fußzeile (wie auf der
 * Startseite, gleitet nur beim Scrollen). Ort und Leistung der Seite sind dort vorgemerkt. Ratgeber-Artikel
 * enden wie in der Sandbox ohne Schriftband.
 */
export function SandboxPageEnd({ pathname }: { pathname: string }) {
  const path = pathname.replace(/\/$/, "") || "/";
  const request = !NO_REQUEST_BLOCK.some((entry) => path === entry || path.startsWith(`${entry}/`));
  const [bereich, erstes, zweites] = path.split("/").slice(1);
  const wunsch = bereich === "abholservice" ? { ort: erstes }
    : bereich === "leistungen" ? { leistung: erstes, ort: zweites }
    : bereich === "pakete" ? { paket: erstes }
    : {};
  const article = path.startsWith("/ratgeber/");
  return (
    <>
      {request && (
        <section className="sp-end" aria-labelledby="sp-end-h">
          <div className="sp-end__head">
            <p className="sh-eyebrow">Preis und Termin</p>
            <h2 className="sp-end__title" id="sp-end-h">Gib uns den Schlüssel.</h2>
          </div>
          <div className="sp-end__body">
            <p>Du kennst Leistungen und Preis, bevor du zusagst. Wir bestätigen deinen Termin persönlich.</p>
            <div className="sh-cta">
              <KonfiguratorCta wunsch={leseWunsch(wunsch)}>
                Preis &amp; Termin anfragen <span aria-hidden="true">→</span>
              </KonfiguratorCta>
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
  return <SloganBand />;
}
