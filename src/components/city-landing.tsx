import { PackageLink, OfferFacts } from "@/components/offer-facts";
import { serializeJsonLd } from "@/lib/json-ld";
import { Link } from "@tanstack/react-router";
import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";
import { GoogleRating } from "@/components/google-rating";
import { PageHero } from "@/components/page-hero";
import { ctaGhost, ctaPrimary } from "@/components/ui";
import { cityJsonLd, whatsappForCity } from "@/lib/city-seo";
import {
  leasingFromPrice,
  aktivePakete,
  cityPickupPriceText,
  services,
  site,
  type City,
} from "@/data/site";
import { workshopCopy } from "@/data/workshop-hours";
import { eur, money } from "@/lib/utils";
import { IconMessage } from "@/components/icons";
import { isConsolidatedService, serviceAreaLink } from "@/lib/seo-policy";
import { ServiceDetail } from "@/components/service-detail";
import { citySeoCopy } from "@/lib/city-copy";
import { cityPlanningText, cityLogisticsFaq, cityAreaPickupSentence } from "@/lib/city-logistics";
import { serviceBookingSelection } from "@/lib/booking-selection";
import { localProofFor } from "@/lib/local-proof";
import { CityRegionalService } from "@/components/city-regional-service";
import { PartnerCityLinks } from "@/components/partner-city-links";
import { CityLocalProofSection } from "@/components/city-local-proof";
import { WebsiteStudioContent } from "@/components/website-studio-content";
import { studioHero, type PublishedStudioDocument } from "@/lib/studio-public";
import { localQuestions } from "@/data/offer-facts";
import { CityQuestions } from "@/components/city-questions";
import { CityAreaGuide } from "@/components/city-area-guide";
import { cityAreaFaqs, cityAreaFor, cityAreaJsonLd, cityAreaWorkshopLine } from "@/lib/city-area";
import { faqPageJsonLd } from "@/lib/page-schema";

export function CityLanding({ city, serviceSlug, editorial }: { city: City; serviceSlug?: string; editorial?: PublishedStudioDocument | null }) {
  const regional = city.slug === "lossburg" || city.slug === "freudenstadt";
  const jsonLd = cityJsonLd(city);
  const wa = whatsappForCity(city.name);
  const pickup = cityPickupPriceText(city);
  const copy = citySeoCopy(city);
  const logisticsFaq = cityLogisticsFaq(city);
  const request = serviceBookingSelection(serviceSlug || "fahrzeugaufbereitung", city.slug);
  const selectedService = services.find((s) => s.slug === serviceSlug && !s.pendingApproval);
  const proof = localProofFor(city.slug);
  const hero = studioHero(editorial);
  // Orte mit eigenem Ortsabschnitt (Beauftragung Lars, 16.12.2026).
  const area = cityAreaFor(city);
  const areaFaqs = cityAreaFaqs(city);

  const questions = [
    ...(logisticsFaq ? [{ q: logisticsFaq.question, a: logisticsFaq.answer }] : []),
    ...(proof?.faqs ?? []).map(({ question, answer }) => ({ q: question, a: answer })),
    ...areaFaqs,
    ...localQuestions(city),
  ].filter((item,i,all)=>all.findIndex(other=>other.q===item.q)===i);

  return (
    <main id="main-content" data-pickup-city={city.slug} tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(cityAreaJsonLd(city)) }}
      />
      {questions.length > 0 && !regional ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqPageJsonLd(questions)) }}
        />
      ) : null}

      <PageHero
        alt={hero?.alt ?? ""}
        media={hero ? <img src={hero.src} alt={hero.alt} width={hero.width} height={hero.height} loading="eager" fetchPriority="high" decoding="async" className="size-full object-cover" /> : undefined}
        crumbs={[
          { label: "Startseite", to: "/" },
          { label: "Hol- und Bringservice", to: "/abholservice" },
          { label: city.name },
        ]}
        kicker="Mit Hol- und Bringservice"
        title={copy.heading}
        lead={editorial?.content.lead.trim() || city.blurb}
        actions={<>
          <Link to={request.leistung ? "/fahrzeug-zustand" : "/"} hash="buchung" hashScrollIntoView={BOOKING_JUMP} search={request} className={ctaPrimary}>
            Termin anfragen
          </Link>
          <a data-city-whatsapp href={wa} className={ctaGhost} target="_blank" rel="noopener noreferrer">
            <IconMessage className="size-4" aria-hidden />
            Beratung per WhatsApp
          </a>
        </>}
      >
        {selectedService && (
          <p className="mt-4 text-sm text-muted">
            Deine Auswahl: {selectedService.nav}. Die Leistung ist für deine Anfrage vorgemerkt.
          </p>
        )}
        <p className="mt-5 max-w-2xl text-muted">
          {cityAreaPickupSentence(city)} {copy.detail}
        </p>
        <GoogleRating />
      </PageHero>

      {editorial && (editorial.content.sections.length > 0 || editorial.content.faqs.length > 0 || editorial.content.images.some((image) => image.assetId !== editorial.content.heroAssetId)) && (
        <section className="section mx-auto max-w-7xl px-4 sm:px-6" aria-label={`Weitere Informationen für ${city.name}`}>
          <WebsiteStudioContent content={editorial.content} assets={editorial.assets} headingLevel={1} showIntro={false} showHero={false} showBody={false} />
        </section>
      )}

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <h2 className="heading-3 mb-4">Autoaufbereitung für {city.name}</h2>
        <OfferFacts city={city} />
        <p className="max-w-3xl leading-relaxed text-muted">{workshopCopy.pickup}</p>
      </div>

      {proof ? <CityLocalProofSection city={city} proof={proof} /> : null}

      {area ? <CityAreaGuide city={city} area={area} /> : null}

      {regional ? (
        <CityRegionalService
          city={city}
          body={editorial?.content.body.trim()}
          faqs={questions.map(({ q, a }) => ({ question: q, answer: a }))}
        />
      ) : <>
      <section className="cv-auto border-t border-line bg-surface">
        <div className="section mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="heading-2">Pakete für {city.name}</h2>
          <p className="mt-4 max-w-xl text-muted">
            Die Einstiegspreise gelten für die Kompaktklasse {site.vatNote}{" "}
            <Link to="/preise" className="underline">Alle Fahrzeugklassen und Preise</Link>
          </p>
          <ol className="mt-12 divide-y divide-line border-y border-line">
            {aktivePakete.map((p, i) => (
              <li key={p.id} className="gd-pack py-8">
                <p className="ga-num font-display text-3xl text-subtle tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <div className="ga-pack-copy">
                  <h3 className="heading-3 mt-2">{p.name}</h3>
                  <p className="mt-2 max-w-lg text-sm text-muted">{p.kicker}</p>
                  {p.id === "keramik" && (
                    <p className="mt-2 max-w-lg text-sm text-muted">
                      Wir messen die Lackdicke, polieren mehrstufig und korrigieren den Lack. Erst dann folgt die Keramikversiegelung mit bis zu 1 Jahr Standzeit. Politur vor der Versiegelung inklusive.
                    </p>
                  )}
                </div>
                <p className="ga-price flex flex-col items-end gap-2">
                  <span className="font-display text-3xl tabular-nums">
                    ab {money(p.price)}&nbsp;€
                  </span>
                  <span className="block text-xs text-subtle">{site.vatNote}</span>
                  <PackageLink pack={p} city={city}
                    className="mt-3 inline-flex min-h-11 items-center text-sm text-fg hover:underline"
                  >
                    Paketdetails
                  </PackageLink>
                </p>
              </li>
            ))}
          </ol>
          {!area && (
            <p className="mt-6 max-w-2xl leading-relaxed text-muted">
              <Link to="/leistungen/$slug" params={{ slug: "keramikversiegelung" }} className="underline">Keramikversiegelung für {city.name}</Link>
              {" · "}
              <Link to="/leistungen/$slug" params={{ slug: "leasingrueckgabe" }} className="underline">Private Leasingrückgabe ab {eur(leasingFromPrice)}</Link>.
              Wir prüfen dein Auto und richten nach Absprache, was sich lohnt, damit du möglichst wenig nachzahlen musst. Wie viel dir berechnet wird, entscheidet dein Leasinggeber.
            </p>
          )}
        </div>
      </section>

      <section className="cv-auto border-t border-line">
        <div className="section mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="heading-2">
            {city.km === 0 ? `Direkte Fahrzeugabgabe in ${site.city}` : `Abholung in ${city.name}: Strecke und Übergabe`}
          </h2>
          <p className="mt-5 max-w-2xl text-muted">
            {cityAreaWorkshopLine}{" "}
            <Link to="/kontakt" className="underline">Kontakt und Anfahrt</Link>
          </p>
          <ServiceDetail title={`So planst du die Übergabe in ${city.name}`}>
            <p className="mb-4 whitespace-pre-line leading-relaxed text-muted">
              {editorial?.content.body.trim() || cityPlanningText(city)}
            </p>
            <Link to="/ratgeber/$slug" params={{ slug: "hol-und-bringservice" }} className="mb-3 inline-flex min-h-11 items-center underline">
              Abholung und Rückgabe Schritt für Schritt
            </Link>
          </ServiceDetail>
          <dl className="mt-10 grid gap-4 sm:grid-cols-3">
            {city.km === 0 ? (
              <div className="border border-line p-5">
                <dt className="text-xs uppercase tracking-[0.16em] text-subtle">Standort</dt>
                <dd className="mt-2 font-display text-3xl">Horb am Neckar</dd>
              </div>
            ) : (
              <>
                <div className="border border-line p-5">
                  <dt className="text-xs uppercase tracking-[0.16em] text-subtle">Entfernung ab Horb</dt>
                  <dd className="mt-2 font-display text-3xl">{city.km === null ? "Nach Adresse" : `ca. ${city.km} km`}</dd>
                </div>
                <div className="border border-line p-5">
                  <dt className="text-xs uppercase tracking-[0.16em] text-subtle">Fahrzeit</dt>
                  <dd className="mt-2 font-display text-3xl">{city.minutes === null ? "Nach Absprache" : `ca. ${city.minutes} Min.`}</dd>
                </div>
              </>
            )}
            {city.km === 0 ? (
              <div className="border border-line p-5">
                <dt className="text-xs uppercase tracking-[0.16em] text-subtle">Abgabe</dt>
                <dd className="mt-2 font-display text-3xl">Direkt vor Ort</dd>
              </div>
            ) : null}
            <div className="border border-line p-5">
              <dt className="text-xs uppercase tracking-[0.16em] text-subtle">Hol- und Bringservice</dt>
              <dd className="mt-2 font-display text-3xl">{pickup}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="cv-auto border-t border-line">
        <div className="section mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="heading-2">Leistungen mit Abholung in {city.name}</h2>
          <ul className="mt-8 columns-1 gap-x-10 sm:columns-2">
            {services
              .filter((s) => !s.pendingApproval && !isConsolidatedService(s.slug))
              .map((s) => (
                <li key={s.slug} className="break-inside-avoid">
                  <Link
                    {...serviceAreaLink(s.slug, city.slug)}
                    className="flex min-h-11 items-center text-sm text-muted hover:text-fg"
                  >
                    {s.nav}
                  </Link>
                </li>
              ))}
          </ul>
          <PartnerCityLinks city={city} />
          <div className="mt-12 flex flex-wrap gap-3">
            <Link
              to={request.leistung ? "/fahrzeug-zustand" : "/"}
              hash="buchung" hashScrollIntoView={BOOKING_JUMP}
              search={request}
              className={ctaPrimary}
            >
              Termin anfragen
            </Link>
            <Link to="/abholservice" className={ctaGhost}>
              Alle Abholorte
            </Link>
            <Link to="/galerie" className={ctaGhost}>
              Ergebnisse ansehen
            </Link>
          </div>
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted">
            Nenne bei der Anfrage deine Übergabeadresse in {city.name}, den Fahrzeugzustand und
            deinen Wunschtermin. Abholung, Preis und Rückgabezeit stimmen wir vor dem Termin mit dir ab.
          </p>
        </div>
      </section>

      {questions.length > 0 && (
        <section className="cv-auto border-t border-line bg-surface">
          <div className="section mx-auto max-w-7xl px-4 sm:px-6">
            <h2 className="heading-2">Fragen zur Abholung in {city.name}</h2>
            <CityQuestions questions={questions} />
          </div>
        </section>
      )}
      </>}
    </main>
  );
}
