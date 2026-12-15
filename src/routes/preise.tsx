import { heroText } from "@/components/hero-text";
import { sandboxHeroPreload } from "@/lib/sandbox-hero";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LazyConfigurator } from "@/components/lazy-configurator";
import { WhatsAppPhotoCta } from "@/components/whatsapp-photo-cta";
import { PageHero } from "@/components/page-hero";
import { GoogleRating } from "@/components/google-rating";
import { PackageKicker } from "@/components/package-kicker";
import {
  cities,
  cityPickupFee,
  extras,
  packageAnchor,
  packages,
  pickupKeramikNote,
  pickupPricing,
  vehicleClasses,
  site,
} from "@/data/site";
import { workshopCopy } from "@/data/workshop-hours";
import { pageHead } from "@/lib/seo";
import { faqPageJsonLd, pricePageJsonLd } from "@/lib/page-schema";
import { serializeJsonLd } from "@/lib/json-ld";
import { parseBookingSelection } from "@/lib/booking-selection";
import { eur, money } from "@/lib/utils";
import { BOOKING_JUMP, focusBookingHeading } from "@/lib/booking-anchor-focus";
import { ctaGhost, ctaPrimary, PriceLine } from "@/components/ui";
import { lossburgAddressLabel, lossburgLocation } from "@/data/home-location";

const packagePhotos = {
  basis: ["foam-sq", "Reinigungsschaum auf schwarzem Fahrzeuglack"],
  premium: ["polish-sq", "Poliermaschine bei der Bearbeitung des Lacks"],
  keramik: ["beads-sq", "Wassertropfen auf einer versiegelten Lackoberfläche"],
} as const;

const packageImageSizes = "auto, (max-width: 820px) 90vw, (max-width: 1100px) 42vw, 380px";

const flatPickupCities = new Map<number, string[]>();
for (const city of cities) {
  const price = city.pickupFlat;
  if (price && cityPickupFee(city, "basis") === price) {
    flatPickupCities.set(price, [...(flatPickupCities.get(price) ?? []), city.name]);
  }
}

const pricingFaqs = [
  {
    question: "Warum sind die Paketpreise als „ab“-Preise angegeben?",
    answer:
      "Ein größerer Innenraum oder hartnäckige Verschmutzungen können mehr Zeit erfordern. Der Rechner berücksichtigt die Fahrzeugklasse und deine Extras. Den endgültigen Preis stimmen wir vor Beginn mit dir ab.",
  },
  {
    question: "Wann bezahle ich meine Aufbereitung?",
    answer:
      `Eine Anzahlung ist nicht nötig. Wenn wir nichts anderes vereinbaren, zahlst du nach der Aufbereitung vor Ort in bar oder überweist den Betrag innerhalb von sieben Tagen nach Abschluss der Arbeiten. Wir akzeptieren auch ${site.paymentAccepted}.`,
  },
  {
    question: "Kostet die Abholung für ein größeres Auto mehr?",
    answer:
      `Nein. Gibt es für deinen Ort einen Festpreis, gilt dieser. Sonst richtet sich der Preis nach der Entfernung. ${pickupKeramikNote()}.`,
  },
] as const;

export const Route = createFileRoute("/preise")({
  validateSearch: parseBookingSelection,
  component: PreisePage,
  head: () =>
    pageHead({
      title: `Preise für Fahrzeugaufbereitung in Horb | ${site.name}`,
      description:
        `Preise Fahrzeugaufbereitung: ${packages.map((p) => `${p.name.replace("White-Gloss ", "")} ab ${money(p.price)}\u00a0€`).join(", ")} inkl. MwSt. 4,9 Sterne (21 Bewertungen), Hol- und Bringservice.`,
      path: "/preise",
      ...sandboxHeroPreload("/preise"),
    }),
});

function PreisePage() {
  const { paket, ort } = Route.useSearch();
  const sortedTiers = [...pickupPricing.tiers].sort((a, b) => a.maxKm - b.maxKm);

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
        showSlogan
        shot="keramik"
        alt="Spiegelnde Motorhaube eines Kundenfahrzeugs nach der Aufbereitung"
        kicker="Preisübersicht"
        title="Was kostet eine Fahrzeugaufbereitung in Horb?"
        lead={`Vergleiche die drei Pakete oder berechne den Preis für dein Auto. Die Einstiegspreise gelten für die Kompaktklasse ${site.vatNote}`}
        crumbs={[
          { label: "Startseite", to: "/" },
          { label: "Preise & Pakete" },
        ]}
        actions={
          <>
            <a href="#buchung" onClick={focusBookingHeading} className={ctaPrimary}>
              Preis direkt berechnen
            </a>
            <Link to="/freudenstadt-lossburg" hash="buchung" hashScrollIntoView={BOOKING_JUMP} className={ctaGhost}>
              Termin für Loßburg anfragen
            </Link>
          </>
        }
      >
        <GoogleRating />
      </PageHero>
      <div className="wrap section">
        <ol id="paketkatalog" className="packs list-none p-0" aria-label="Aufbereitungspakete">
          {packages.map((p) => {
            const [image, alt] = packagePhotos[p.id];
            const photo = `/media/dark/gen/${image}`;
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
                    height={240}
                  />
                  <img
                    src={`${photo}-320.webp`}
                    srcSet={`${photo}-320.webp 320w, ${photo}-800.webp 800w`}
                    sizes={packageImageSizes}
                    width={320}
                    height={320}
                    loading="lazy"
                    decoding="async"
                    alt={alt}
                  />
                  {p.featured && <span className="pack__tag">Unsere Empfehlung</span>}
                </picture>
                <div className="pack__body gap-3">
                  <p className="label"><PackageKicker text={p.kicker} /></p>
                  <h2 className="h3">{p.name}</h2>
                  <p className="pack__price"><small>ab</small> {eur(p.price)}</p>
                  <p className="text-sm text-muted">
                    {site.vatNote} · {p.duration}
                    {p.includesPickup ? ` · Hol- und Bringservice bis ${pickupPricing.freeUpToKm} km inklusive` : ""}
                  </p>
                  <Link
                    to="/"
                    search={{ paket: p.id }}
                    hash="buchung"
                    hashScrollIntoView={BOOKING_JUMP}
                    aria-label={`Termin anfragen für ${p.name}`}
                    className={ctaPrimary}
                  >
                    Termin anfragen
                  </Link>
                  <Link
                    to="/preise"
                    search={{ paket: p.id }}
                    hash="buchung"
                    hashScrollIntoView={BOOKING_JUMP}
                    onClick={focusBookingHeading}
                    className="tlink"
                    aria-label={`${p.name} im Preisrechner öffnen`}
                  >
                    Im Preisrechner öffnen <span aria-hidden="true">→</span>
                  </Link>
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
                        Wie lange die Versiegelung hält, hängt von der Beschichtung, der Nutzung und der Pflege ab.
                      </p>
                    )}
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
              In der neuen Werkstatt ({lossburgAddressLabel}) gelten die gleichen Pakete und Preise wie in Horb.
              Die Fahrzeugannahme bleibt auch in Horb möglich ({site.street}, {site.postalCode} {site.city}).
              Deinen Wunschtermin ab der Eröffnung kannst du vorab anfragen.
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

        <h2 className="heading-2 mt-20">{heroText("Fahrzeuggröße & Beispielpreise")}</h2>
        <p className="mt-4 max-w-2xl text-muted">
          Die Fahrzeugklasse bestimmt den Preis für dein Paket und die Extras.
          Falls zusätzliche Arbeit nötig ist, besprechen wir die Kosten vorab mit dir.
        </p>
        <div className="facts mt-8 grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-4">
          {vehicleClasses.map((c) => (
            <div key={c.id} className="border border-line bg-surface/60 p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h3 className="font-display text-2xl tracking-wide">{c.label}</h3>
                <span className="text-xs uppercase tracking-[0.16em] text-subtle">
                  {c.factor === 1 ? "Basispreis" : `×${c.factor.toString().replace(".", ",")}`}
                </span>
              </div>
              <p className="mt-2 text-sm text-muted">{c.hint}</p>
              <dl className="class-prices mt-5">
                {packages.map((p) => (
                  <div key={p.id} className="flex-wrap">
                    <dt>{p.name.replace(/^White-Gloss /, "")}</dt>
                    <dd>ab {eur(p.price * c.factor)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>

        <h2 id="zusatzleistungen" className="heading-2 mt-20">{heroText("Zusatzleistungen")}</h2>
        <p className="mt-4 max-w-2xl text-sm text-muted">
          Preise für die Kompaktklasse {site.vatNote} Bei gekennzeichneten Arbeiten prüfen
          wir zuerst Material und Zustand am Fahrzeug.
        </p>
        {(["pflege", "reparatur"] as const).map((group) => (
          <div key={group}>
            <h3 className="mt-12 text-xs uppercase tracking-[0.2em] text-subtle">
              {group === "pflege" ? "Pflege & Aufbereitung" : "Reparatur"}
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

        <h2 className="heading-2 mt-20">Hol- und Bringservice</h2>
        <p className="mt-4 max-w-2xl">{workshopCopy.pickup}</p>
        <p className="mt-4 max-w-2xl text-sm text-muted">
          Die Entfernungsstaffel dient zur Orientierung. Die{" "}
          <Link to="/abholservice" className="underline underline-offset-4">Festpreise in der Ortsliste</Link>{" "}
          haben Vorrang. {pickupKeramikNote()}. Alle Preise {site.vatNote}
        </p>
        <div className="pickup-table mt-6" role="region" tabIndex={0} aria-label="Kosten für Abholung und Rückgabe">
          <table>
            <caption className="sr-only">Abholkosten je Paket und Entfernung von Horb am Neckar</caption>
            <thead>
              <tr>
                <th scope="col">Entfernung / Regelung</th>
                <th scope="col">Classic &amp; Signature</th>
                <th scope="col">White-Gloss Ceramic</th>
              </tr>
            </thead>
            <tbody>
              {sortedTiers.map((tier, index) => {
                const prev = index === 0 ? 0 : sortedTiers[index - 1].maxKm;
                const rangeLabel = index === 0 ? `Bis ${tier.maxKm} km um Horb` : `${prev + 1}–${tier.maxKm} km`;
                return (
                  <tr key={tier.maxKm}>
                    <th scope="row">{rangeLabel}</th>
                    <td>{tier.amount === 0 ? "Kostenlos" : eur(tier.amount)}</td>
                    <td>Inklusive (bis {pickupPricing.freeUpToKm} km)</td>
                  </tr>
                );
              })}
              {Array.from(flatPickupCities, ([price, names]) => (
                <tr key={price}>
                  <th scope="row">Sonderpauschale ({new Intl.ListFormat("de-DE").format(names)})</th>
                  <td>{eur(price)} pauschal</td>
                  <td>Inklusive (bis {pickupPricing.freeUpToKm} km)</td>
                </tr>
              ))}
              <tr>
                <th scope="row">Über {sortedTiers.at(-1)?.maxKm} km</th>
                <td>Auf Anfrage</td>
                <td>Bis {pickupPricing.freeUpToKm} km inkl., darüber auf Anfrage</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div id="buchung" className="mt-16">
          <h2 id="buchung-heading" tabIndex={-1} className="mb-8 font-display text-3xl">
            Preis berechnen
          </h2>
          <p className="mb-6 max-w-2xl text-muted">
            Noch unsicher, was dein Auto braucht?{" "}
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
          Du schwankst zwischen Classic und Signature? Zeig uns den Innenraum oder die Stelle im Lack, die dir wichtig ist. Wir erklären dir, welche Arbeiten sich lohnen.
        </WhatsAppPhotoCta>

        <section className="mt-20" aria-labelledby="preise-faq-h">
          <h2 id="preise-faq-h" className="heading-2">Häufige Fragen zu Preisen</h2>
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
