import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";
import { EditorialLayout } from "@/components/editorial-layout";
import { ServiceQuestions, ServiceSteps } from "@/components/service-sections";
import { Link, notFound } from "@tanstack/react-router";
import { PageHero } from "@/components/page-hero";
import { WhatsAppPhotoCta } from "@/components/whatsapp-photo-cta";
import { ctaGhost, ctaPrimary, PriceLine } from "@/components/ui";
import {
  cities,
  defaultRequestDetails,
  packageAnchor,
  packageServiceSlug,
  packages,
  services,
  site,
  type ServicePage,
} from "@/data/site";
import { parseBookingSelection, serviceBookingSelection } from "@/lib/booking-selection";
import { pageHead } from "@/lib/seo";
import { withJsonLd } from "@/lib/seo-head";
import {
  relatedServices,
  serviceCanonicalDescription,
  serviceCanonicalTitle,
  servicePageJsonLd,
  servicePath,
} from "@/lib/service-seo";
import { eur, money } from "@/lib/utils";
import { ResultsTeaser } from "@/components/results-teaser";
import { ServicePriceNote } from "@/components/service-price-note";
import { pickupAreaLink } from "@/lib/seo-policy";
import { articleNavigation } from "@/lib/article-navigation";
import { WebsiteStudioContent } from "@/components/website-studio-content";
import { loadPublicStudioDocument } from "@/lib/studio-public.functions";
import { studioHero, studioMetadata } from "@/lib/studio-public";
import { lossburgLocation } from "@/data/home-location";
import { serviceSeoBody } from "@/data/service-seo-body";
import type { PublishedStudioDocument } from "@/lib/studio-public";

export type ServiceRouteData = {
  service: ServicePage;
  document: PublishedStudioDocument | null;
  guides: { slug: string; title: string }[];
};

/**
 * Shared route options for the canonical top-level service pages
 * (e.g. /keramikversiegelung). Head carries title, meta description,
 * canonical, OG/Twitter and the Service + BreadcrumbList JSON-LD in <head>.
 */
export function serviceRouteOptions(slug: string, path: string) {
  return {
    validateSearch: (search: Record<string, unknown>): { ort?: string } => {
      const { ort } = parseBookingSelection(search);
      return ort ? { ort } : {};
    },
    loader: async (): Promise<ServiceRouteData> => {
      const service = services.find((s) => s.slug === slug);
      if (!service) throw notFound();
      const [document, guides] = await Promise.all([
        loadPublicStudioDocument(`service:${service.slug}`),
        service.pendingApproval ? [] : import("@/data/ratgeber").then(({ articles }) =>
          articles
            .filter((article) => articleNavigation[article.slug]?.service === service.slug)
            .slice(0, 3)
            .map(({ slug, title }) => ({ slug, title })),
        ),
      ]);
      return { service, document, guides };
    },
    head: ({ loaderData }: { loaderData?: ServiceRouteData }) => {
      const service = loaderData?.service;
      if (!service) return pageHead({ title: site.name, description: "", path });
      const meta = studioMetadata(loaderData?.document, {
        title: serviceCanonicalTitle(service),
        description: serviceCanonicalDescription(service),
      });
      const hero = studioHero(loaderData?.document);
      return withJsonLd(
        pageHead({
          ...meta,
          path,
          ...(hero ? { preloadImage: hero.src, image: hero.src } : {}),
        }),
        servicePageJsonLd(service, path, meta.description),
      );
    },
  };
}

function RelatedServices({ slug }: { slug: string }) {
  const related = relatedServices(slug);
  if (!related.length) return null;
  return (
    <section className="mt-12" aria-labelledby="service-related-heading">
      <h2 id="service-related-heading" className="font-display text-2xl tracking-tight">
        Das gehört zur Fahrzeugaufbereitung in Horb am Neckar
      </h2>
      <ul className="mt-4 space-y-3 text-sm text-muted">
        {related.map((item) => (
          <li key={item.slug}>
            <Link
              to={servicePath(item.slug) as never}
              className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-fg"
            >
              {item.seoNav} in Horb am Neckar
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ServicePage({
  service: s,
  document,
  guides,
  path,
  ort,
}: ServiceRouteData & { path: string; ort?: string }) {
  const hero = studioHero(document);
  const title = document?.content.title.trim() || s.title;
  const lead = document?.content.lead.trim() || s.intro || s.teaser;
  const request = serviceBookingSelection(s.slug, ort);
  const pack = packages.find((p) => packageServiceSlug[p.id] === s.slug);
  const resultService =
    s.slug === "keramikversiegelung"
      ? "White-Gloss Ceramic"
      : s.slug === "innenraumreinigung" || s.slug === "lederpflege"
        ? "Innenraum"
        : s.slug === "lackkorrektur"
          ? "Lackkorrektur"
          : null;

  return (
    <main id="main-content" tabIndex={-1}>
      <PageHero
        src={s.image}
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
        kicker="Leistung"
        title={title}
        lead={lead}
        crumbs={[
          { label: "Startseite", to: "/" },
          { label: "Leistungen", to: "/leistungen" },
          { label: s.nav },
        ]}
        actions={
          s.pendingApproval ? (
            <Link to="/kontakt" className={ctaPrimary}>
              Rückfrage zur Zulässigkeit
            </Link>
          ) : (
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
          )
        }
      />
      <EditorialLayout links={[
        { id: "umfang", label: "Leistungsumfang" },
        ...(!s.pendingApproval ? [
          { id: "ablauf", label: "Ablauf" },
          { id: "fragen", label: "Häufige Fragen" },
          { id: "service-request-heading", label: "Termin anfragen" },
        ] : []),
        { id: "service-related-heading", label: "Verwandte Leistungen" },
        { id: "abholorte", label: "Abholorte" },
      ]}>
        <h2 id="umfang" className="mb-5 font-display text-2xl">Leistungsumfang</h2>
        {s.fromPrice ? (
          <p className="font-display text-4xl tracking-tight tabular-nums">
            ab {money(s.fromPrice)}&nbsp;€{" "}
            <span className="ml-2 text-sm font-sans text-subtle">{site.vatNote}</span>
          </p>
        ) : (
          <p className="text-sm uppercase tracking-[0.16em] text-subtle">
            {s.pendingApproval ? "Derzeit nicht buchbar" : "Preis nach Prüfung"}
          </p>
        )}
        <ServicePriceNote service={s} />
        <ul className="mt-10 space-y-3">
          {s.bullets.map((b) => (
            <li key={b} className="border-l border-line pl-4 text-sm text-fg">
              {b}
            </li>
          ))}
        </ul>
        <div className="mt-8 space-y-4 text-muted leading-relaxed">
          {document ? (
            <WebsiteStudioContent
              content={document.content}
              assets={document.assets}
              headingLevel={1}
              showIntro={false}
              showHero={false}
            />
          ) : (
            s.body.map((p) => <p key={p}>{p}</p>)
          )}
          {(serviceSeoBody[s.slug] ?? []).map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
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
        {s.suitedFor ? (
          <section className="mt-12" aria-labelledby="service-suited-heading">
            <h2 id="service-suited-heading" className="font-display text-2xl tracking-tight">
              Geeignet für
            </h2>
            <ul className="mt-4 space-y-3">
              {s.suitedFor.map((item) => (
                <li key={item} className="border-l border-line pl-4 text-sm text-fg">
                  {item}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {s.outcome ? (
          <section className="mt-12" aria-labelledby="service-outcome-heading">
            <h2 id="service-outcome-heading" className="font-display text-2xl tracking-tight">
              Was realistisch erreichbar ist
            </h2>
            <p className="mt-4 leading-relaxed text-muted">{s.outcome}</p>
          </section>
        ) : null}
        {s.honestNote ? (
          <p className="mt-8 border border-line bg-surface p-5 text-sm leading-relaxed text-fg">
            {s.honestNote}
          </p>
        ) : null}
        {s.priceRows ? (
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {s.priceRows.map((row) => (
              <PriceLine key={row.name} name={row.name} price={row.price} note={row.note} />
            ))}
          </ul>
        ) : null}
        <ServiceSteps service={s} />
        {s.beforeBooking ? (
          <section className="mt-12" aria-labelledby="service-before-heading">
            <h2 id="service-before-heading" className="font-display text-2xl tracking-tight">
              Gut zu wissen vor dem Termin
            </h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-muted">
              {s.beforeBooking.map((item) => (
                <li key={item} className="border-l border-line pl-4">
                  {item}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <ServiceQuestions service={s} />
        {pack ? (
          <p className="mt-10 border border-line bg-surface p-5 text-sm leading-relaxed">
            Paket{" "}
            <Link to="/preise" hash={packageAnchor(pack.id)} className="underline underline-offset-4">
              {pack.name}
            </Link>{" "}
            ab {eur(pack.price)} {site.vatNote} · {pack.duration.replace(/\.$/, "")}.
          </p>
        ) : null}
        {!s.pendingApproval ? (
          <section
            className="mt-12 border border-line bg-surface p-5 sm:p-6"
            aria-labelledby="service-request-heading"
          >
            <h2 id="service-request-heading" className="font-display text-2xl tracking-tight">
              So fragst du an
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Für eine erste Einschätzung helfen uns diese Angaben. Fotos kannst du nach der
              Anfrage im geschützten Kundenbereich ergänzen.
            </p>
            <ul className="mt-4 space-y-2">
              {(s.requestDetails ?? defaultRequestDetails).map((item) => (
                <li key={item} className="border-l border-line pl-4 text-sm text-fg">
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-muted" data-location-choice>
              Wähle deinen Standort: Horb am Neckar oder Loßburg (Neueröffnung {lossburgLocation.opening}).
              Leistungen, Pakete und Preise sind an beiden Standorten gleich.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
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
        <WhatsAppPhotoCta className="mt-12" />
        {guides.length ? (
          <section className="mt-12" aria-labelledby="service-guides-heading">
            <h2 id="service-guides-heading" className="font-display text-2xl tracking-tight">
              Passende Ratgeber zur {s.seoNav}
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
        <RelatedServices slug={s.slug} />
        <h2 id="abholorte" className="mt-16 font-display text-3xl tracking-tight">
          Hol- und Bringservice nach Stadt
        </h2>
        <ul className="mt-6 grid grid-cols-1 gap-x-8 text-sm text-muted sm:grid-cols-2">
          {cities.map((c) => (
            <li key={c.slug}>
              <Link
                {...pickupAreaLink(s.slug, c.slug)}
                className="inline-flex min-h-11 max-w-full items-center hover:text-fg"
              >
                {s.seoNav} für {c.name}
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-muted">
          <Link to="/standort-horb-am-neckar" className="underline underline-offset-4">
            Standort & Anfahrt in Horb am Neckar
          </Link>{" "}
          ·{" "}
          <Link to="/" className="underline underline-offset-4">
            Zurück zur Startseite
          </Link>
        </p>
      </EditorialLayout>
    </main>
  );
}
