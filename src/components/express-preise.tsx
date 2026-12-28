import { express, site, vehicleClasses } from "@/data/site";
import { ctaGhost } from "@/components/ui";
import { eur } from "@/lib/utils";
import "@/styles/pricing.css";

/** Fahrzeugklasse der Webseite ↔ Spalte der Express-Preise. */
const expressKlasse = { kompakt: "kompakt", suv: "suv", transporter: "transporter" } as const;

const anfrage = `${site.whatsappHref}&text=${encodeURIComponent("Hallo White-Gloss, habt ihr spontan eine Lücke für eine Express-Reinigung frei?")}`;

/** Express-Preise aus dem Panel und die Anfrage per WhatsApp, für /preise und /express. */
export function ExpressPreise() {
  return (
    <>
      <ul className="pricing-vehicles" role="list">
        {express.map((x) => (
          <li key={x.id} className="pricing-vehicle">
            <h3 className="pricing-card-title">{x.label}</h3>
            {x.text ? <p className="pricing-card-copy">{x.text}</p> : null}
            <dl className="class-prices">
              {vehicleClasses.map((c) => (
                <div key={c.id}>
                  <dt>{c.label}</dt>
                  <dd>{eur(x.preise[expressKlasse[c.id]])}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      <a className={`${ctaGhost} mt-6`} href={anfrage} target="_blank" rel="noopener noreferrer">
        Express per WhatsApp anfragen
      </a>
    </>
  );
}
