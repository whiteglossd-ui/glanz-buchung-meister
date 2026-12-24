import { packagePrice } from "@/data/offer-facts";
import { OfferFacts } from "@/components/offer-facts";
import { servicePageCopy } from "@/data/service-page-copy";
import { sandboxHeroPreload } from "@/lib/sandbox-hero";
import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";
import { EditorialLayout } from "@/components/editorial-layout";
import { ServiceQuestions, ServiceSteps } from "@/components/service-sections";
import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { PageHero } from "@/components/page-hero";
import { GoogleRating } from "@/components/google-rating";
import { WhatsAppPhotoCta } from "@/components/whatsapp-photo-cta";
import { ctaGhost, ctaPrimary, PriceLine } from "@/components/ui";
import {
  cities,
  leasingLimit,
  defaultRequestDetails,
  packageServiceSlug,
  packages,
  pickupTierSummary,
  services,
  site,
} from "@/data/site";
import { parseBookingSelection, serviceBookingSelection } from "@/lib/booking-selection";
import { pageHead } from "@/lib/seo";
import { eur, money } from "@/lib/utils";
import { ResultsTeaser } from "@/components/results-teaser";
import { serializeJsonLd } from "@/lib/json-ld";
import { businessId, faqPageJsonLd, startingPrice } from "@/lib/page-schema";
import { ServiceDetail } from "@/components/service-detail";
import { ServicePriceNote } from "@/components/service-price-note";
import { consolidatedServices, pickupAreaLink } from "@/lib/seo-policy";
import { articleNavigation } from "@/lib/article-navigation";
import { WebsiteStudioContent } from "@/components/website-studio-content";
import { loadPublicStudioDocument } from "@/lib/studio-public.functions";
import { studioHero, studioMetadata } from "@/lib/studio-public";
import { lossburgAddressLabel, lossburgLocation } from "@/data/home-location";

export const Route = createFileRoute("/leistungen/$slug/")({
  component: ServicePage,
  validateSearch: (search: Record<string, unknown>): { ort?: string } => {
    const { ort } = parseBookingSelection(search);
    return ort ? { ort } : {};
  },
  loader: async ({ params }) => {
    const service = services.find((s) => s.slug === params.slug);
    if (!service) throw notFound();
    if (Object.hasOwn(consolidatedServices, service.slug)) {
      throw redirect({ href: consolidatedServices[service.slug], statusCode: 301 });
    }
    const [document, guides] = await Promise.all([
      loadPublicStudioDocument(`service:${service.slug}`),
      service.pendingApproval ? [] : import("@/data/ratgeber").then(({ articles }) => {
        const mapped = articles
          .filter((article) => articleNavigation[article.slug]?.service === service.slug)
          .slice(0, 3);
        const listed = (service.guideSlugs ?? []).flatMap((slug) =>
          articles.filter((article) => article.slug === slug && !mapped.includes(article)),
        );
        return [...listed, ...mapped].map(({ slug, title }) => ({ slug, title }));
      }),
    ]);
    return { service, document, guides };
  },
  head: ({ loaderData }) =>
    pageHead({
      ...studioMetadata(loaderData?.document, {
        title: loaderData?.service.metaTitle ?? site.name,
        description: loaderData?.service.description ?? "",
      }),
      path: `/leistungen/${loaderData?.service.slug ?? ""}`,
      image: studioHero(loaderData?.document)?.src ?? loaderData?.service.image,
      ...sandboxHeroPreload(`/leistungen/${loaderData?.service.slug ?? ""}`),
    }),
});

function ServicePage() {
  const { service: s, document, guides } = Route.useLoaderData();
  const isDetailing = s.slug === "fahrzeugaufbereitung";
  const isCeramic = s.slug === "keramikversiegelung";
  const isLeasing = s.slug === "leasingrueckgabe";
  const pageFaqs = isDetailing || isCeramic || isLeasing ? servicePageCopy[s.slug]?.questions : undefined;
  const hero = studioHero(document);
  const title = document?.content.title.trim() || s.title;
  const intro = document?.content.lead.trim() || servicePageCopy[s.slug]?.intro || s.intro || s.teaser;
  const lead = isLeasing ? `${intro} ${leasingLimit}` : intro;
  const { ort } = Route.useSearch();
  const request = serviceBookingSelection(s.slug, ort);
  const advisoryCta = s.advisoryOnly ? (
    <Link to="/kontakt" hash="nachricht" hashScrollIntoView={BOOKING_JUMP} className={ctaPrimary}>
      Frage zur Lackprüfung stellen
    </Link>
  ) : null;
  const pack = packages.find((p) => packageServiceSlug[p.id] === s.slug);
  const relatedServices = (s.relatedServices ?? []).flatMap((slug) =>
    services.filter((item) => item.slug === slug && !item.pendingApproval),
  );
  const resultService = isCeramic
    ? "White-Gloss Ceramic"
    : s.slug === "innenraumreinigung" || s.slug === "lederpflege"
      ? "Innenraum"
      : s.slug === "lackkorrektur"
        ? "Lackkorrektur"
        : null;

  return (
    <main id="main-content" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": s.pendingApproval || s.advisoryOnly ? "WebPage" : "Service",
                "@id": `${site.origin}/leistungen/${s.slug}#service`,
                name: title,
                url: `${site.origin}/leistungen/${s.slug}`,
                description: document?.content.metaDescription.trim() || s.description,
                ...(!s.pendingApproval && !s.advisoryOnly
                  ? {
                      serviceType: s.seoNav,
                      provider: isCeramic || isLeasing
                        ? { "@type": "AutomotiveBusiness", "@id": businessId, name: site.legalName }
                        : { "@id": businessId },
                      areaServed: cities.map((city) => ({ "@type": "City", name: city.name })),
                      ...(s.fromPrice
                        ? {
                            offers: {
                              "@type": "Offer",
                              ...(isCeramic || isLeasing
                                ? { name: pack?.name ?? s.nav, description: lead }
                                : {}),
                              url: `${site.origin}/leistungen/${s.slug}`,
                              ...startingPrice(s.fromPrice),
                            },
                          }
                        : {}),
                    }
                  : {}),
              },
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Startseite", item: site.origin },
                  {
                    "@type": "ListItem",
                    position: 2,
                    name: "Leistungen",
                    item: `${site.origin}/leistungen`,
                  },
                  {
                    "@type": "ListItem",
                    position: 3,
                    name: s.nav,
                    item: `${site.origin}/leistungen/${s.slug}`,
                  },
                ],
              },
            ],
          }),
        }}
      />
      {pageFaqs?.length ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqPageJsonLd(pageFaqs)) }}
        />
      ) : null}
      <PageHero
        src={s.slug === "lackdickenmessung" ? undefined : s.image}
        alt={hero?.alt ?? s.imageAlt}
        media={
          hero ? (
            <img
              src={hero.src}
              alt={hero.alt}
              width={hero.width}
              height={hero.height}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="size-full object-cover"
            />
          ) : undefined
        }
        kicker={isCeramic && pack ? pack.name : "Leistung"}
        title={title}
        lead={lead}
        crumbs={[
          { label: "Startseite", to: "/" },
          { label: "Leistungen", to: "/leistungen" },
          { label: s.nav },
        ]}
        actions={
          s.pendingApproval ? (
            <Link to="/" search={{ anliegen: "scheinwerferpruefung" }} hash="rundum-anfrage" hashScrollIntoView={BOOKING_JUMP} className={ctaPrimary}>
              Scheinwerferprüfung anfragen
            </Link>
          ) : advisoryCta ?? (
            <>
              <Link
                to={request.leistung ? "/fahrzeug-zustand" : "/"}
                hash="buchung" hashScrollIntoView={BOOKING_JUMP}
                search={request}
                className={ctaPrimary}
              >
                {request.leistung || isDetailing ? "Termin anfragen" : "Termin in Horb anfragen"}
              </Link>
              {!request.leistung && (
                <Link
                  to="/freudenstadt-lossburg"
                  hash="buchung" hashScrollIntoView={BOOKING_JUMP}
                  search={request}
                  className={ctaGhost}
                >
                  Termin in Loßburg anfragen
                </Link>
              )}
            </>
          )
        }
      >
        {(isDetailing || isCeramic || isLeasing) && <GoogleRating />}
      </PageHero>
      {(isCeramic || isLeasing) && <div className="wrap space-y-5 py-8">
        {isCeramic && <>
          <h2 className="heading-2">Keramikversiegelung für Freudenstadt, Loßburg und Horb</h2>
          <p>Du möchtest eine Keramikversiegelung in Freudenstadt? White-Gloss Ceramic gibt es ab {eur(s.fromPrice!)} inklusive Politur. Wir holen dein Auto in <a className="underline" href="/abholservice/freudenstadt">Freudenstadt</a> kostenlos ab und bringen es zurück.{" "}<a className="underline" href="/pakete/ceramic">Ceramic mit Politur konfigurieren und anfragen</a>{" "}Länger hält <a className="underline" href="/pakete/high-end">Ceramic High End ab {eur(packagePrice("highend"))}</a>, mit 3 bis 4 Jahren Standzeit.</p>
        </>}
        <OfferFacts />
      </div>}
      <EditorialLayout links={[
        { id: "umfang", label: "Leistungsumfang" },
        ...(!s.pendingApproval ? [
          { id: "ablauf", label: "Ablauf" },
          ...(!s.advisoryOnly ? [{ id: "fragen", label: "Häufige Fragen" }] : []),
          { id: "service-request-heading", label: s.advisoryOnly ? "Fragen zur Lackprüfung" : "Termin anfragen" },
        ] : []),
        { id: "abholorte", label: "Abholorte" },
      ]}>
        <h2 id="umfang" className="mb-5 font-display text-2xl">
          {isLeasing ? "Für private Leasingnehmer" : "Leistungsumfang"}
        </h2>
        {s.advisoryOnly ? (
          <p className="text-sm uppercase tracking-[0.16em] text-subtle">
            Teil der Lackprüfung · nicht einzeln buchbar
          </p>
        ) : s.fromPrice ? (
          <p className="font-display text-4xl tracking-tight tabular-nums">
            ab {money(s.fromPrice)}&nbsp;€{" "}
            <span className="ml-2 text-sm font-sans text-subtle">{site.vatNote}</span>
          </p>
        ) : (
          <p className="text-sm uppercase tracking-[0.16em] text-subtle">
            {s.pendingApproval ? "Für den Straßenverkehr ist eine Aufbereitung nicht buchbar" : "Preis nach Prüfung"}
          </p>
        )}
        {!s.advisoryOnly && <ServicePriceNote service={s} />}
        {isLeasing && (
          <>
            <p className="mt-5 text-muted">
              Für{" "}
              <Link to="/b2b" className="underline underline-offset-4 hover:text-fg">
                Leasingrückläufer von Händlern und Flotten
              </Link>{" "}
              erstellen wir ein individuelles Angebot.
            </p>
            <h3 className="mt-10 font-display text-xl">Was wir vor der Rückgabe prüfen</h3>
          </>
        )}
        <ul className={isLeasing ? "mt-5 space-y-3" : "mt-10 space-y-3"}>
          {s.bullets.map((b) => (
            <li key={b} className="border-l border-line pl-4 text-sm text-fg">
              {b}
            </li>
          ))}
        </ul>
        {document ? (
          <div className="mt-8 space-y-4 text-muted leading-relaxed">
            <WebsiteStudioContent
              content={document.content}
              assets={document.assets}
              headingLevel={1}
              showIntro={false}
              showHero={false}
            />
          </div>
        ) : (
          <ServiceDetail title={s.pendingApproval ? "Was unterscheidet Reinigung und Aufbereitung?" : `${s.nav} im Detail`}>
            {s.body.map((p) => <p key={p}>{p}</p>)}
            {s.pendingApproval && (
              <p>
                <a className="underline underline-offset-4" href="https://www.gesetze-im-internet.de/stvzo_2012/__22a.html">
                  § 22a Abs. 1 Nr. 7 StVZO zur Bauartgenehmigung
                </a>{" · "}
                <a className="underline underline-offset-4" href="https://www.adac.de/rund-ums-fahrzeug/ausstattung-technik-zubehoer/licht-und-beleuchtung/scheinwerfer-polieren/">
                  ADAC zu matten Scheinwerfern
                </a>
              </p>
            )}
          </ServiceDetail>
        )}
        {s.comparison ? (
          <section className="mt-12" aria-labelledby="service-comparison-heading">
            <h2 id="service-comparison-heading" className="font-display text-2xl tracking-tight">
              {s.comparison.heading}
            </h2>
            <dl className="mt-6 divide-y divide-line border-y border-line">
              {s.comparison.items.map((item) => (
                <div key={item.name} className="py-4">
                  <dt className="text-sm text-fg">{item.name}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-muted">{item.text}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}
        {relatedServices.length ? (
          <section className="mt-12" aria-labelledby="service-related-heading">
            <h2 id="service-related-heading" className="font-display text-2xl tracking-tight">
              {s.advisoryOnly ? "Passende Leistungen" : "Einzelleistungen im Detail"}
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-muted">
              {relatedServices.map((related) => (
                <li key={related.slug} className="border-l border-line pl-4">
                  <Link
                    to="/leistungen/$slug"
                    params={{ slug: related.slug }}
                    className="inline-flex min-h-11 items-center text-fg underline underline-offset-4 hover:text-fg"
                  >
                    {related.seoNav}
                  </Link>
                  <span className="block leading-relaxed">{related.teaser}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {s.suitedFor || s.outcome ? (
          <ServiceDetail title="Für wen lohnt sich die Leistung und was ist möglich?">
            {s.suitedFor && (
              <ul className="list-disc space-y-2 pl-5">
                {s.suitedFor.map((item) => <li key={item}>{item}</li>)}
              </ul>
            )}
            {s.outcome && <p>{s.outcome}</p>}
          </ServiceDetail>
        ) : null}
        {s.honestNote ? (
          <p className="mt-8 border border-line bg-surface p-5 text-sm leading-relaxed text-fg">
            {s.honestNote}
          </p>
        ) : null}
        {!s.advisoryOnly && s.priceRows ? (
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {s.priceRows.map((row) => (
              <PriceLine key={row.name} name={row.name} price={row.price} note={row.note} />
            ))}
          </ul>
        ) : null}
        <ServiceSteps service={s} />
        {s.beforeBooking ? (
          <ServiceDetail title="Wie bereitest du den Termin vor?">
            <ul className="space-y-3">
              {s.beforeBooking.map((item) => (
                <li key={item} className="border-l border-line pl-4">
                  {item}
                </li>
              ))}
            </ul>
          </ServiceDetail>
        ) : null}
        {!s.advisoryOnly && <ServiceQuestions service={s} />}
        {!s.advisoryOnly && pack ? (
          <p className="mt-10 border border-line bg-surface p-5 text-sm leading-relaxed">
            Paket {pack.name} ab {eur(pack.price)} {site.vatNote}
          </p>
        ) : null}
        {!s.pendingApproval ? (
          <section
            className="mt-12 border border-line bg-surface p-5 sm:p-6"
            aria-labelledby="service-request-heading"
          >
            <h2 id="service-request-heading" className="font-display text-2xl tracking-tight">
              {s.advisoryOnly ? "Fragen zur Lackprüfung" : "So fragst du an"}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              {s.advisoryOnly
                ? "Für eine erste Einschätzung helfen uns diese Angaben."
                : "Beschreib uns kurz dein Fahrzeug und deine Wünsche. Fotos kannst du nach der Anfrage im geschützten Kundenbereich ergänzen."}
            </p>
            <ul className="mt-4 space-y-2">
              {(s.requestDetails ?? defaultRequestDetails).map((item) => (
                <li key={item} className="border-l border-line pl-4 text-sm text-fg">
                  {item}
                </li>
              ))}
            </ul>
            {!s.advisoryOnly && (
              <p className="mt-4 text-sm text-muted" data-location-choice>
                Büro und Fahrzeugannahme bleiben in Horb ({site.street}, {site.postalCode} {site.city}).
                Ab dem {lossburgLocation.opening} ist unsere Werkstatt in der {lossburgAddressLabel}.
                Nach bestätigtem Termin nehmen wir dein Auto dort in der {lossburgLocation.handover} an.
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              {advisoryCta ?? (
                <>
                  <Link
                    to={request.leistung ? "/fahrzeug-zustand" : "/"}
                    hash="buchung" hashScrollIntoView={BOOKING_JUMP}
                    search={request}
                    className={ctaPrimary}
                  >
                    {request.leistung ? "Termin anfragen" : "Termin in Horb anfragen"}
                  </Link>
                  {!request.leistung && (
                    <Link
                      to="/freudenstadt-lossburg"
                      hash="buchung" hashScrollIntoView={BOOKING_JUMP}
                      search={request}
                      className={ctaGhost}
                    >
                      Termin in Loßburg anfragen
                    </Link>
                  )}
                </>
              )}
              <a
                href={site.phoneHref}
                className="inline-flex min-h-11 items-center text-sm text-fg underline-offset-4 hover:underline"
              >
                Anrufen: {site.phoneDisplay}
              </a>
            </div>
          </section>
        ) : null}
        {resultService ? <ResultsTeaser service={resultService} /> : null}
        <WhatsAppPhotoCta className="mt-12">{servicePageCopy[s.slug]?.photoHint}</WhatsAppPhotoCta>
        {guides.length ? (
          <section className="mt-12" aria-labelledby="service-guides-heading">
            <h2 id="service-guides-heading" className="font-display text-2xl tracking-tight">
              Passende Ratgeber
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-muted">
              {guides.map((article) => (
                <li key={article.slug}>
                  <Link
                    to="/ratgeber/$slug"
                    params={{ slug: article.slug }}
                    className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-fg"
                  >
                    {article.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <h2 id="abholorte" className="mt-16 font-display text-3xl tracking-tight">
          Hol- und Bringservice nach Stadt
        </h2>
        <p className="mt-4 max-w-prose text-muted">
          {pickupTierSummary()}.{" "}
          <Link to="/abholservice" className="underline underline-offset-4">Abholbedingungen ansehen</Link>
        </p>
        <ul className="mt-6 grid grid-cols-1 gap-x-8 text-sm text-muted sm:grid-cols-2">
          {cities.map((c) => (
            <li key={c.slug}>
              <Link
                {...(s.pendingApproval
                  ? { to: "/abholservice/$city" as const, params: { city: c.slug } }
                  : pickupAreaLink(s.slug, c.slug))}
                className="inline-flex min-h-11 max-w-full items-center hover:text-fg"
              >
                {s.advisoryOnly || s.pendingApproval ? `Abholung aus ${c.name}` : `${s.seoNav} für ${c.name}`}
              </Link>
            </li>
          ))}
        </ul>
      </EditorialLayout>
    </main>
  );
}
