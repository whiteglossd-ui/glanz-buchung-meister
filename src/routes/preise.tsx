import { createFileRoute, Link } from "@tanstack/react-router";
import { LazyConfigurator } from "@/components/lazy-configurator";
import { WhatsAppPhotoCta } from "@/components/whatsapp-photo-cta";
import { PageHero } from "@/components/page-hero";
import {
  cities,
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
import { pricePageJsonLd } from "@/lib/page-schema";
import { serializeJsonLd } from "@/lib/json-ld";
import { parseBookingSelection } from "@/lib/booking-selection";
import { eur, money } from "@/lib/utils";
import { BOOKING_JUMP, focusBookingHeading } from "@/lib/booking-anchor-focus";
import { ctaGhost, ctaPrimary, PriceLine } from "@/components/ui";
import { lossburgLocation } from "@/data/home-location";

const packagePhotos = {
  basis: ["foam-sq", "Reinigungsschaum auf schwarzem Fahrzeuglack"],
  premium: ["polish-sq", "Poliermaschine bei der Bearbeitung des Lacks"],
  keramik: ["beads-sq", "Wassertropfen auf einer versiegelten Lackoberfläche"],
} as const;

const packageImageSizes = "auto, (max-width: 820px) 90vw, (max-width: 1100px) 42vw, 380px";

const flatPickupCities = cities
  .filter((c) => c.pickupFlat !== undefined && c.pickupFlat > 0)
  .map((c) => c.name);

const pricingFaqs = [
  {
    question: "Warum sind die Paketpreise als „ab“-Preise angegeben?",
    answer:
      "Die Einstiegspreise gelten für die Kompaktklasse (bis 4,30 m) inkl. 19 % MwSt. Für größere Fahrzeuge (SUV / Limousine ×1,25, Transporter ×1,55) oder bei starker Verschmutzung passen wir den Aufwand transparent vor Beginn mit dir ab.",
  },
  {
    question: "Wann bezahle ich meine Aufbereitung?",
    answer:
      `Deine Anfrage ist komplett unverbindlich und ohne Anzahlung. Du zahlst erst nach erbrachter Leistung bei der Fahrzeugübergabe. Neben Barzahlung und Überweisung sind folgende Zahlungsarten möglich: ${site.paymentAccepted}.`,
  },
  {
    question: "Gilt der Fahrzeuggrößenfaktor auch für den Hol- und Bringservice?",
    answer:
      "Nein. Der Faktor der Fahrzeugklasse gilt nur für Pakete und Zusatzleistungen. Die Abholkosten richten sich ausschließlich nach der Entfernung bzw. der jeweiligen Ortspauschale – im Paket White-Gloss Ceramic ist die Abholung bis 60 km sogar inklusive.",
  },
] as const;

export const Route = createFileRoute("/preise")({
  validateSearch: parseBookingSelection,
  component: PreisePage,
  head: () =>
    pageHead({
      title: `Preise für Fahrzeugaufbereitung in Horb | ${site.name}`,
      description:
        `Fahrzeugaufbereitung in Horb: ${packages.map((p) => `${p.name} ab ${money(p.price)}\u00a0€`).join(", ")} inkl. MwSt. für die Kompaktklasse.`,
      path: "/preise",
      preloadShot: "keramik",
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
      <PageHero
        shot="keramik"
        alt="Spiegelnde Motorhaube eines Kundenfahrzeugs nach der Aufbereitung"
        kicker="Preisübersicht"
        title="Was kostet eine Fahrzeugaufbereitung in Horb?"
        lead={`Alle Pakete, Fahrzeugklassen und Abholkonditionen im Überblick. Die Einstiegspreise gelten für die Kompaktklasse inkl. 19\u00a0% MwSt. – gültig in Horb am Neckar sowie in Loßburg (Neueröffnung ${lossburgLocation.opening}).`}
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
              Termin in Loßburg anfragen
            </Link>
          </>
        }
      />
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
                  {p.featured && <span className="pack__tag">Beliebteste Wahl</span>}
                </picture>
                <div className="pack__body gap-3">
                  <p className="label">{p.kicker}</p>
                  <h2 className="h3">{p.name}</h2>
                  <p className="pack__price"><small>ab</small> {eur(p.price)}</p>
                  <p className="text-sm text-muted">
                    {site.vatNote} · {p.duration}
                    {p.includesPickup ? " · Hol- & Bringservice bis 60 km inkl." : ""}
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
                  >
                    Direkt im Preisrechner öffnen <span aria-hidden="true">→</span>
                  </Link>
                  <details className="pack__det">
                    <summary className="min-h-11 items-center">
                      Leistungsumfang <span aria-hidden="true">›</span>
                    </summary>
                    <p className="mt-4 text-sm leading-relaxed text-muted">{p.body}</p>
                    <ul>
                      {p.items.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                  </details>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="lossburg-banner mt-8">
          <div>
            <p className="label">Zweiter Standort · Neueröffnung {lossburgLocation.opening}</p>
            <p className="text-sm leading-relaxed text-muted">
              Alle Pakete und Festpreise gelten identisch auch für unsere neue Werkstatt in Loßburg
              (Kreis Freudenstadt). Wunschtermine ab dem {lossburgLocation.opening} kannst du schon
              jetzt vorab anfragen.
            </p>
          </div>
          <Link
            to="/freudenstadt-lossburg"
            hash="buchung"
            hashScrollIntoView={BOOKING_JUMP}
            className="tlink shrink-0"
          >
            Standort Loßburg &amp; Vorab-Termin <span aria-hidden="true">→</span>
          </Link>
        </div>

        <aside className="my-8 max-w-3xl border-l border-line-strong pl-5">
          <p className="font-display text-xl">Hinweis zu den Preisen</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Die angegebenen Einstiegspreise gelten für die Kompaktklasse und enthalten 19&nbsp;%
            Mehrwertsteuer. Fahrzeugklasse, Fahrzeugzustand und gewählte Zusatzleistungen können
            den endgültigen Preis beeinflussen. Sollte zusätzlicher Aufwand entstehen, stimmen wir
            diesen vor Beginn der Arbeiten mit dir ab.
          </p>
        </aside>

        <h2 className="heading-2 mt-20">Fahrzeuggröße &amp; Beispielpreise</h2>
        <div className="facts mt-8 grid gap-4 md:grid-cols-3">
          {vehicleClasses.map((c) => (
            <div key={c.id} className="border border-line bg-surface/60 p-6">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-display text-2xl tracking-wide">{c.label}</h3>
                <span className="text-xs uppercase tracking-[0.16em] text-subtle">
                  {c.factor === 1 ? "Basispreis" : `×${c.factor.toString().replace(".", ",")}`}
                </span>
              </div>
              <p className="mt-2 text-sm text-muted">{c.hint}</p>
              <dl className="class-prices mt-5">
                {packages.map((p) => (
                  <div key={p.id}>
                    <dt>{p.name.replace(/^White-Gloss /, "")}</dt>
                    <dd>ab {eur(p.price * c.factor)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>

        <h2 className="heading-2 mt-20">Zusatzleistungen</h2>
        <p className="mt-4 max-w-2xl text-sm text-muted">
          Alle Einstiegspreise gelten für die Kompaktklasse und verstehen sich {site.vatNote}{" "}
          Der Fahrzeuggrößenfaktor gilt für Paket und Zusatzleistungen, nicht für die Abholung.
          Bei Positionen mit Hinweis prüfen wir Material und Zustand vor Beginn direkt am Fahrzeug.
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
          {pickupKeramikNote()}. Alle Beträge verstehen sich {site.vatNote} – bei starker
          Verschmutzung oder besonderem Lackzustand stimmen wir Mehraufwand immer vorher mit dir ab.
        </p>
        <div className="pickup-table mt-6" role="region" aria-label="Abholservice-Konditionen">
          <table>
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
                    <td>{rangeLabel}</td>
                    <td>{tier.amount === 0 ? "Kostenlos" : eur(tier.amount)}</td>
                    <td>Inklusive (bis {pickupPricing.freeUpToKm} km)</td>
                  </tr>
                );
              })}
              {flatPickupCities.length > 0 && (
                <tr>
                  <td>Sonderpauschale ({new Intl.ListFormat("de-DE").format(flatPickupCities)})</td>
                  <td>{eur(30)} pauschal</td>
                  <td>Inklusive (bis {pickupPricing.freeUpToKm} km)</td>
                </tr>
              )}
              <tr>
                <td>Über {sortedTiers.at(-1)?.maxKm ?? 50} km</td>
                <td>Auf Anfrage</td>
                <td>Bis {pickupPricing.freeUpToKm} km inkl., darüber auf Anfrage</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div id="buchung" className="mt-16">
          <h2 id="buchung-heading" className="mb-8 font-display text-3xl">
            Preis berechnen
          </h2>
          <WhatsAppPhotoCta className="mb-10" headingLevel={3}>Du schwankst zwischen Classic und Signature? Zeig uns den Innenraum oder die Stellen im Lack, die dir wichtig sind. Wir erklären dir, welche Arbeiten in deinem Fall sinnvoll sind. Den endgültigen Preis bekommst du nach der Prüfung.</WhatsAppPhotoCta>
          <p className="mb-6 max-w-2xl text-sm leading-relaxed text-muted">{workshopCopy.booking}</p>
          <LazyConfigurator
            eager={Boolean(paket || ort)}
            initialPackage={paket}
            initialCity={ort}
          />
        </div>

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
