import { packagePrice } from "@/data/offer-facts";
import { workshopCopy } from "@/data/workshop-hours";
import { Link } from "@tanstack/react-router";
import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";
import { ctaGhost, ctaPrimary } from "@/components/ui";
import { ServiceDetail } from "@/components/service-detail";
import { leasingFromPrice, aktivePakete, packages, site, type City } from "@/data/site";
import type { CityAreaPage } from "@/data/city-area-pages";
import {
  cityAreaPickupPrice,
  cityAreaProcess,
  cityAreaServiceNote,
  cityAreaWorkshopLine,
} from "@/lib/city-area";
import { serviceBookingSelection } from "@/lib/booking-selection";
import { eur } from "@/lib/utils";

/**
 * Eigener Ortsabschnitt der Ortsseiten (Beauftragung Lars, 16.12.2026).
 * Der gesamte Text steht ohne JavaScript im HTML; Details liegen in
 * nativen Aufklapp-Feldern. Preise kommen aus `site.ts`, Ortstexte aus
 * `city-area-pages.ts`.
 */
export function CityAreaGuide({ city, area }: { city: City; area: CityAreaPage }) {
  const request = serviceBookingSelection("fahrzeugaufbereitung", city.slug);
  const n = city.name;
  const keramik = packages.find((p) => p.id === "keramik")!;
  const facts = [
    { label: "Anbieter", value: `White-Gloss Detailing, Inhaber ${site.owner}` },
    {
      label: "Leistungen",
      value: "Fahrzeugaufbereitung, Autoaufbereitung, Innenraumreinigung, Lackpolitur, Keramikversiegelung, Leasingaufbereitung",
    },
    { label: "Annahme", value: cityAreaWorkshopLine },
    { label: `Hol- und Bringservice ${n}`, value: cityAreaPickupPrice(city) },
    {
      label: "Preise",
      value: `Kompaktklasse ${site.vatNote}: ${aktivePakete.map((p) => `${p.name.replace(/^White-Gloss /, "")} ab ${eur(p.price)}`).join(" · ")}`,
    },
    { label: "Kontakt", value: `${site.phoneDisplay} · ${site.email} · ${workshopCopy.regular}` },
  ];

  return (
    <>
      <section className="cv-auto border-t border-line" aria-labelledby="ort-autoaufbereitung">
        <div className="section mx-auto max-w-7xl px-4 sm:px-6">
          <p className="kicker">{site.owner} · {area.county}</p>
          <h2 id="ort-autoaufbereitung" className="heading-2 mt-4 max-w-3xl">
            Autoaufbereitung in {n} mit Hol- und Bringservice
          </h2>
          <p className="mt-5 max-w-2xl leading-relaxed text-muted">{area.intro}</p>
          <p className="mt-4 max-w-2xl leading-relaxed text-muted">{area.places}</p>
          <p className="mt-4 max-w-2xl leading-relaxed text-muted">{area.handover}</p>
          {city.slug === "oberndorf-am-neckar" && (
            <p className="mt-4 max-w-2xl leading-relaxed text-muted">
              Eine Fahrzeugaufbereitung für dein Auto aus Oberndorf gibt es mit Classic ab {eur(packagePrice("basis"))}, mit Politur im Paket
              Signature ab {eur(packagePrice("premium"))}. Die{" "}
              <a className="underline" href="/leistungen/keramikversiegelung">Keramikversiegelung mit Politur</a> beginnt bei{" "}
              {eur(keramik.price)}, die{" "}
              <a className="underline" href="/leistungen/leasingrueckgabe">Aufbereitung vor der Leasingrückgabe</a> bei{" "}
              {eur(leasingFromPrice)}. Für Hol- und Bringservice nach Oberndorf rechnen wir nach der Entfernung ab Horb. Du kennst den Preis,
              bevor du zusagst.{" "}
              <a className="underline" href="/abholservice">Alle Abholorte und Preise</a>
            </p>
          )}
          <dl className="mt-8 grid max-w-4xl gap-6 sm:grid-cols-2">
            {facts.map((fact) => (
              <div key={fact.label} className="border-l border-line pl-4">
                <dt className="text-xs uppercase tracking-[0.16em] text-subtle">{fact.label}</dt>
                <dd className="mt-2 leading-relaxed text-muted">{fact.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to={request.leistung ? "/fahrzeug-zustand" : "/"}
              hash="buchung"
              hashScrollIntoView={BOOKING_JUMP}
              search={request}
              className={ctaPrimary}
            >
              Termin anfragen
            </Link>
            <Link to="/kontakt" className={ctaGhost}>
              Kontakt und Annahme
            </Link>
          </div>
        </div>
      </section>

      <section className="cv-auto border-t border-line" aria-labelledby="ort-keramik">
        <div className="section mx-auto max-w-7xl px-4 sm:px-6">
          <h2 id="ort-keramik" className="heading-2 max-w-3xl">
            Keramikversiegelung für Kunden aus {n}
          </h2>
          <p className="mt-5 max-w-2xl leading-relaxed text-muted">{area.ceramic}</p>
          {city.slug === "freudenstadt" && (
            <p className="mt-4 max-w-2xl leading-relaxed text-muted">
              Für eine <a className="underline" href="/leistungen/keramikversiegelung">Keramikversiegelung in Freudenstadt</a> kommen wir zu dir:
              Der Hol- und Bringservice ist hier ab dem Paket Signature kostenlos. Ceramic gibt es ab {eur(keramik.price)} inklusive Politur.
            </p>
          )}
          <p className="mt-4 max-w-2xl leading-relaxed text-muted">
            White-Gloss Ceramic ab {eur(keramik.price)} {site.vatNote} Zuerst messen wir die Lackdicke, dann folgen mehrstufige Politur und Lackkorrektur. Erst danach versiegeln wir den Lack, Standzeit bis zu 1 Jahr. Ceramic High End mit 3 bis 4 Jahren Standzeit gibt es ab {eur(packagePrice("highend"))}.
          </p>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-1">
            <Link to="/leistungen/$slug" params={{ slug: "keramikversiegelung" }} className="inline-flex min-h-11 items-center underline">
              Keramikversiegelung für {n}
            </Link>
            <Link to="/preise" className="inline-flex min-h-11 items-center underline">
              Preise und Fahrzeugklassen
            </Link>
          </div>
        </div>
      </section>

      <section className="cv-auto border-t border-line" aria-labelledby="ort-leasing">
        <div className="section mx-auto max-w-7xl px-4 sm:px-6">
          <h2 id="ort-leasing" className="heading-2 max-w-3xl">
            Leasingrückgabe: Aufbereitung vor der Rückgabe
          </h2>
          <p className="mt-5 max-w-2xl leading-relaxed text-muted">
            Für private Leasingrückgaben prüfen wir das Auto vorher und richten alles Sinnvolle, damit möglichst wenig nachzuzahlen
            ist. Eine Garantie auf null Nachzahlung geben wir nicht. Wir empfehlen White-Gloss Signature ab {eur(leasingFromPrice)}{" "}
            {site.vatNote}
          </p>
          <p className="mt-4 max-w-2xl leading-relaxed text-muted">{area.leasing}</p>
          <Link to="/leistungen/$slug" params={{ slug: "leasingrueckgabe" }} className="mt-4 inline-flex min-h-11 items-center underline">
            Leasingrückgabe-Aufbereitung für {n}
          </Link>
        </div>
      </section>

      <section className="cv-auto border-t border-line" aria-labelledby="ort-innenraum">
        <div className="section mx-auto max-w-7xl px-4 sm:px-6">
          <h2 id="ort-innenraum" className="heading-2 max-w-3xl">
            Innenraumreinigung und Lederpflege
          </h2>
          <p className="mt-5 max-w-2xl leading-relaxed text-muted">{cityAreaServiceNote}</p>
          <ServiceDetail title="So läuft die Aufbereitung ab">
            <ol className="list-decimal space-y-2 pl-5">
              {cityAreaProcess.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p>Grundsatz: So viel wie nötig. So schonend wie möglich.</p>
          </ServiceDetail>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-1">
            <Link to="/leistungen" className="inline-flex min-h-11 items-center underline">
              Alle Leistungen
            </Link>
            <Link to="/leistungen/$slug" params={{ slug: "innenraumreinigung" }} className="inline-flex min-h-11 items-center underline">
              Innenraumreinigung für {n}
            </Link>
            <Link to="/abholservice" className="inline-flex min-h-11 items-center underline">
              Alle Abholorte
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
