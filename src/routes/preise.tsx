import { imageDescription } from "@/lib/image-description";
import { leasingText } from "@/data/offer-facts";
import { ceramicWheels, klassenPreis, priced, surfaceNotice } from "@/data/prices";
import { PackageLink } from "@/components/offer-facts";
import { sandboxHeroPreload } from "@/lib/sandbox-hero";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LazyConfigurator } from "@/components/lazy-configurator";
import { WhatsAppPhotoCta } from "@/components/whatsapp-photo-cta";
import { PageHero } from "@/components/page-hero";
import { GoogleRating } from "@/components/google-rating";
import { heroText } from "@/components/hero-text";
import {
  freePickupCities,
  extras,
  PARTNER_SEITE,
  partnerleistungen,
  vanStarkHinweis,
  packageAnchor,
  aktivePakete,
  express,
  pickupKeramikNote,
  pickupAddressNote,
  pickupTierSummary,
  vehicleClasses,
  site,
} from "@/data/site";
import { workshopCopy } from "@/data/workshop-hours";
import { pageHead } from "@/lib/seo";
import { faqPageJsonLd, pricePageJsonLd } from "@/lib/page-schema";
import { serializeJsonLd } from "@/lib/json-ld";
import { bookingQuery, parseBookingSelection } from "@/lib/booking-selection";
import { eur, money } from "@/lib/utils";
import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";
import { ctaGhost, ctaPrimary, PriceLine } from "@/components/ui";
import { lossburgAddressLabel, lossburgLocation } from "@/data/home-location";
import "@/components/dark/home-partner.css";
import "@/styles/pricing.css";

const packagePhotos = {
  basis: ["cockpit-wide", "Lenkrad und Armaturenbrett in einem dunklen Fahrzeuginnenraum"],
  premium: ["polish-sq", "Poliermaschine bei der Bearbeitung des Lacks"],
  keramik: ["beads-sq", "Wassertropfen auf einer versiegelten Lackoberfläche"],
  highend: ["foam-sq", "Schaum auf dunklem Lack bei der Fahrzeugwäsche"],
} as const;

/** Fahrzeugklasse der Webseite ↔ Spalte der Express-Preise. */
const expressKlasse = { kompakt: "kompakt", suv: "suv", transporter: "transporter" } as const;

const packageImageSizes = "auto, (max-width: 699px) 90vw, (max-width: 1279px) 43vw, 330px";

const pricingFaqs = priced(() => [
  {
    question: "Warum sind die Paketpreise als „ab“-Preise angegeben?",
    answer:
      `Ein größerer Innenraum oder hartnäckige Verschmutzungen können mehr Zeit erfordern. Der Rechner berücksichtigt die Fahrzeugklasse und deine Extras. ${ceramicWheels} ${surfaceNotice}`,
  },
  {
    question: "Wann bezahle ich meine Aufbereitung?",
    answer:
      `Eine Anzahlung ist nicht nötig. Wenn wir nichts anderes vereinbaren, zahlst du nach der Aufbereitung vor Ort in bar oder überweist den Betrag innerhalb von sieben Tagen nach Abschluss der Arbeiten. Wir akzeptieren auch ${site.paymentAccepted}.`,
  },
  {
    question: "Kostet die Abholung für ein größeres Auto mehr?",
    answer:
      `Nein. Für den Hol- und Bringservice zählt der Abholort. ${pickupTierSummary()}. ${pickupKeramikNote()}.`,
  },
] as const);

export const Route = createFileRoute("/preise")({
  validateSearch: bookingQuery,
  component: PreisePage,
  head: ({ match }) =>
    pageHead({
      title: "Fahrzeugaufbereitung Preise Horb & Loßburg",
      description:
        `Fahrzeugaufbereitung Preise: ${aktivePakete.map((p) => `${p.name.replace("White-Gloss ", "")} ab ${money(p.price)}\u00a0€`).join(", ")} inkl. MwSt. Hol- und Bringservice ab Signature.`,
      path: "/preise",
      robots: match.search.paket ? "noindex,follow" : undefined,
      ...sandboxHeroPreload("/preise"),
    }),
});

function PreisePage() {
  const { paket, ort } = parseBookingSelection(Route.useSearch());

  return (
    <main id="main-content" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(pricePageJsonLd()) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(faqPageJsonLd(pricingFaqs.map(({ question, answer }) => ({ q: question, a: answer })))),
        }}
      />
      <PageHero
        alt=""
        kicker="Preisübersicht"
        title="Was kostet eine Fahrzeugaufbereitung in Horb und Loßburg?"
        lead={`Vergleiche die Pakete oder berechne den Preis für dein Auto. Die Einstiegspreise gelten für die Klasse Kompakt ${site.vatNote}`}
        crumbs={[
          { label: "Startseite", to: "/" },
          { label: "Preise & Pakete" },
        ]}
        actions={
          <>
            <Link to="/konfigurator" className={ctaPrimary}>
              Preis direkt berechnen
            </Link>
            <Link to="/freudenstadt-lossburg" hash="buchung" hashScrollIntoView={BOOKING_JUMP} className={ctaGhost}>
              Termin für Loßburg anfragen
            </Link>
          </>
        }
      >
        <GoogleRating />
      </PageHero>
      <div className="wrap pricing-content">
        <ol id="paketkatalog" className="packs list-none p-0" aria-label="Aufbereitungspakete">
          {aktivePakete.map((p) => {
            const [image, alt] = packagePhotos[p.id];
            const photo = `/media/dark/gen/${image}`;
            const classic = p.id === "basis";
            const webpSmall = classic ? "/media/pricing/cockpit-wide-320.webp" : `${photo}-320.webp`;
            return (
              <li
                key={p.id}
                id={packageAnchor(p.id)}
                className={`pack${p.featured ? " pack--featured" : ""}`}
              >
                <picture className="pack__img">
                  <source
                    type="image/avif"
                    srcSet={`/media/pricing/${image}-320.avif 320w, /media/pricing/${image}-800.avif 800w`}
                    sizes={packageImageSizes}
                    width={320}
                    height={classic ? 160 : 240}
                  />
                  <img
                    src={webpSmall}
                    srcSet={`${webpSmall} 320w, ${photo}-800.webp 800w`}
                    sizes={packageImageSizes}
                    width={320}
                    height={classic ? 160 : 320}
                    loading="lazy"
                    decoding="async"
                    {...imageDescription(webpSmall, alt)}
                  />
                  {p.featured && <span className="pack__tag">Unsere Empfehlung</span>}
                </picture>
                <div className="pack__body">
                  <h2 className="pricing-card-title">{p.name}</h2>
                  <p className="pricing-card-copy">{heroText(p.kicker)}</p>
                  <p className="pack__price"><small>ab</small> {eur(p.price)}</p>
                  <p className="pricing-card-copy">
                    {site.vatNote}
                    {p.id === "keramik" || p.id === "highend" ? " · Politur vor dem Versiegeln inklusive" : ""}
                  </p>
                  <div className="pricing-actions">
                    <PackageLink pack={p} className={ctaPrimary}>
                      Paketdetails<span className="sr-only"> für {p.name}</span>
                    </PackageLink>
                  </div>
                  <details className="pack__det">
                    <summary className="min-h-11 items-center" aria-label={`Leistungsumfang von ${p.name}`}>
                      Leistungsumfang <span aria-hidden="true">›</span>
                    </summary>
                    <ul className="mt-4">
                      {p.items.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                    {p.id === "basis" && <p className="mt-3 text-sm text-muted">Eine Lackpolitur ist erst ab Signature enthalten.</p>}
                    {p.id === "keramik" && (
                      <p className="mt-3 text-sm text-muted">
                        Wie lange die Versiegelung hält, hängt auch davon ab, wie du dein Auto nutzt und pflegst.
                      </p>
                    )}
                    {p.garantie && <p className="mt-3 text-sm text-muted">{p.garantie}</p>}
                  </details>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="lossburg-banner mt-8">
          <div>
            <p className="label">Werkstatt Loßburg · Neueröffnung {lossburgLocation.opening}</p>
            <p className="text-sm leading-relaxed text-muted">
              Nach Terminbestätigung nehmen wir dein Auto in Loßburg ({lossburgAddressLabel})
              in der {lossburgLocation.handover} an. In Horb bleiben Büro und Fahrzeugannahme
              an der bisherigen Adresse
              ({site.street}, {site.postalCode} {site.city}). Die Paketpreise sind an beiden Orten gleich.
            </p>
          </div>
          <Link
            to="/freudenstadt-lossburg"
            hash="buchung"
            hashScrollIntoView={BOOKING_JUMP}
            className="tlink shrink-0"
          >
            Zur Werkstatt Loßburg <span aria-hidden="true">→</span>
          </Link>
        </div>

        <section className="pricing-section">
          <h2 className="pricing-section-title"><a href="/leistungen/leasingrueckgabe">Vor der Leasingrückgabe</a></h2>
          <p className="pricing-intro">{leasingText}</p>
        </section>
        <section className="pricing-section" aria-labelledby="fahrzeugpreise-heading">
          <h2 id="fahrzeugpreise-heading" className="pricing-section-title">
            Fahrzeuggrößen und Beispielpreise
          </h2>
          <p className="pricing-intro">
            Der Paketpreis richtet sich nach deiner Fahrzeugklasse. Zusatzleistungen kosten für jede Klasse gleich viel.
            Wenn mehr Arbeit nötig ist, besprechen wir die Kosten vorher mit dir.
          </p>
          <ul className="pricing-vehicles" role="list">
            {vehicleClasses.map((c) => (
              <li key={c.id} className="pricing-vehicle">
                <h3 className="pricing-card-title">{c.label}</h3>
                <p className="pricing-card-copy">{c.hint}</p>
                <dl className="class-prices">
                  {aktivePakete.map((p) => (
                    <div key={p.id}>
                      <dt>{p.name.replace(/^White-Gloss /, "")}</dt>
                      <dd>ab {eur(klassenPreis(p.id, c.id))}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          <p className="pricing-intro mt-6">{vanStarkHinweis()}</p>
        </section>

        {express.length > 0 && (
          <section className="pricing-section" aria-labelledby="express-heading">
            <h2 id="express-heading" className="pricing-section-title">Express: spontan, wenn gerade Platz ist</h2>
            <p className="pricing-intro">
              Kurze Reinigung für Autos in normalem Zustand. Schreib uns per WhatsApp, dann sagen wir dir, ob gerade eine Lücke frei ist.
              Du bringst dein Auto selbst, eine Termingarantie gibt es nicht. Flecken, Tierhaare, Geruch, Politur und Versiegelung gehören nicht dazu.
            </p>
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
            <a className={`${ctaGhost} mt-6`} href={`${site.whatsappHref}&text=${encodeURIComponent("Hallo White-Gloss, habt ihr spontan eine Lücke für eine Express-Reinigung frei?")}`} target="_blank" rel="noopener noreferrer">
              Express per WhatsApp anfragen
            </a>
          </section>
        )}

        <section className="pricing-section" aria-labelledby="zusatzleistungen">
          <h2 id="zusatzleistungen" className="pricing-section-title">Zusatzleistungen</h2>
          <p className="pricing-intro">
            Die Preise gelten für jede Fahrzeugklasse {site.vatNote} Bei gekennzeichneten Arbeiten
            prüfen wir vorher Material und Zustand am Fahrzeug.
          </p>
          <p className="pricing-intro">{ceramicWheels} {surfaceNotice}</p>
          {(["pflege", "reparatur"] as const).map((group) => (
            <div key={group} className="pricing-extra-group">
              <h3 className="pricing-card-title">
                {group === "pflege" ? "Pflege und Aufbereitung" : "Reparatur"}
              </h3>
              <ul className="mt-2 divide-y divide-line border-y border-line">
                {extras
                  .filter((e) => e.group === group && e.requestable !== false)
                  .map((e) => (
                    <PriceLine
                      key={e.id}
                      id={`zusatz-${e.id}`}
                      name={e.name}
                      hint={e.hint}
                      price={e.price}
                      note={e.inspect ? "nach Prüfung am Fahrzeug" : undefined}
                    />
                  ))}
              </ul>
            </div>
          ))}
        </section>

        {partnerleistungen.length > 0 && (
          <section className="pricing-section" aria-labelledby="partnerleistungen">
            <h2 id="partnerleistungen" className="pricing-section-title">Partnerleistungen auf Anfrage</h2>
            <p className="pricing-intro">
              Diese Arbeiten übernehmen unsere Meister-Partner, wir stimmen alles für dich ab. Den Preis nennen wir nach der Prüfung,
              er gehört nicht zum Paketpreis.
            </p>
            <ul className="mt-6 divide-y divide-line border-y border-line" role="list">
              {partnerleistungen.map((p) => (
                <li key={p.id} className="py-4">
                  <div className="flex items-baseline gap-3">
                    {PARTNER_SEITE[p.id]
                      ? <a href={PARTNER_SEITE[p.id]} className="min-w-0 break-words text-fg underline underline-offset-4">{p.label}</a>
                      : <span className="min-w-0 break-words text-fg">{p.label}</span>}
                    <span className="min-w-6 flex-1 border-b border-dotted border-line" aria-hidden />
                    <span className="shrink-0 text-fg">{p.preisEur === null ? "auf Anfrage" : `ab ${eur(p.preisEur)}`}</span>
                  </div>
                  {p.text ? <p className="mt-1 text-sm text-muted">{p.text}</p> : null}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="pricing-section" aria-labelledby="abholpreise-heading">
          <h2 id="abholpreise-heading" className="pricing-section-title">Hol- und Bringservice</h2>
          <p className="pricing-intro">{workshopCopy.pickup}</p>
          <p className="pricing-intro">
            Den Hol- und Bringservice gibt es ab dem Paket Signature, bei Classic und Express bringst du dein Auto zu uns. Alle Preise {site.vatNote}{" "}
            <Link to="/abholservice" className="underline underline-offset-4">
              Alle Abholorte ansehen
            </Link>
          </p>
          <div className="pickup-table mt-6" role="region" tabIndex={0} aria-label="Kosten für Abholung und Rückgabe">
            <table style={{ minWidth: 0 }}>
              <caption className="sr-only">Abholkosten ab dem Paket Signature</caption>
              <thead>
                <tr>
                  <th scope="col">Abholort</th>
                  <th scope="col">Hol- und Bringservice</th>
                </tr>
              </thead>
              <tbody>
                {freePickupCities.map((city) => (
                  <tr key={city.slug} data-abholort={city.slug}>
                    <th scope="row">
                      <Link to="/abholservice/$city" params={{ city: city.slug }} className="underline underline-offset-4">{city.name}</Link>
                    </th>
                    <td>kostenlos</td>
                  </tr>
                ))}
                <tr>
                  <th scope="row">Alle anderen Orte</th>
                  <td>Preis nach Entfernung ab Horb am Neckar, kein Festpreis. {pickupAddressNote}.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <div id="buchung" className="pricing-section">
          <h2 id="buchung-heading" tabIndex={-1} className="pricing-section-title">
            Preis berechnen
          </h2>
          <p className="pricing-intro mb-6">
            Zustand und Politur mit einrechnen?{" "}
            <Link to="/konfigurator" className="underline underline-offset-4">
              Zum Preis-Konfigurator
            </Link>
            <br />
            Du bist dir unsicher, was dein Auto braucht?{" "}
            <Link to="/" hash="rundum-anfrage" hashScrollIntoView={BOOKING_JUMP} className="underline underline-offset-4">
              Rundum-Service ohne Paketwahl anfragen
            </Link>
          </p>
          <LazyConfigurator
            eager={Boolean(paket || ort)}
            initialPackage={paket}
            initialCity={ort}
          />
          <details className="home-disclosure mt-6">
            <summary>Wann kann ich mein Auto abgeben?</summary>
            <p className="muted small">{workshopCopy.booking}</p>
          </details>
        </div>
        <WhatsAppPhotoCta className="mt-10">
          Du schwankst zwischen Classic und Signature? Schick uns ein Foto vom Innenraum oder von
          der Stelle am Lack. Wir sagen dir, welche Arbeiten sich lohnen.
        </WhatsAppPhotoCta>

        <section className="pricing-section" aria-labelledby="preise-faq-h">
          <h2 id="preise-faq-h" className="pricing-section-title">Häufige Fragen zu Preisen</h2>
          <div className="faq-list mt-6">
            {pricingFaqs.map((item) => (
              <details key={item.question} className="home-disclosure">
                <summary>{item.question}</summary>
                <p className="muted small">{item.answer}</p>
              </details>
            ))}
          </div>
          <p className="mt-8 text-sm">
            <Link to="/faq" className="tlink">
              Alle häufigen Fragen zu Kosten und Dauer <span aria-hidden="true">→</span>
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
