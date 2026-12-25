import { KonfiguratorCta } from "@/components/konfigurator-cta";
import { imageDescription } from "@/lib/image-description";
import { businessProfile } from "@/lib/page-schema";
import { Link } from "@tanstack/react-router";
import { ServiceDetail } from "@/components/service-detail";
import type { LucideIcon } from "lucide-react";
import { PageCrumbs } from "@/components/page-hero";
import { WhatsAppPhotoCta } from "@/components/whatsapp-photo-cta";
import { partnerPages } from "@/data/service-directory";
import { mitPanelFragen, neuePanelFragen, panelInhalte } from "@/data/panel-inhalte";
import { cities, site } from "@/data/site";
import { serializeJsonLd } from "@/lib/json-ld";
import type { PartnerInquiry } from "@/lib/rundum-service";
import { absUrl } from "@/lib/seo";
import "@/components/dark/home-partner.css";
import "@/styles/partner-services.css";
import "@/styles/partner-landing.css";
import { lossburgAddressLabel, lossburgLocation } from "@/data/home-location";

/**
 * Premium landing page for the partner services (Folierung, Lackierarbeiten,
 * Dellen drücken, Smart Repair). Same visual language as the homepage:
 * full-bleed hero, chrome headlines, large numbered steps.
 * Content must stay factual: no prices, durations, partner names or certificates.
 */
export type SlotPhoto = { src: string; srcSet?: string; alt: string; width: number; height: number };

export type LandingOption = {
  id: string;
  label: string;
  title: string;
  text: string;
  points: string[];
  icon: LucideIcon;
  /** Fill in once the owner supplies a released photo (public/media/partner/). */
  photo?: SlotPhoto;
};

export type PartnerPageId = Exclude<PartnerInquiry, "scheinwerferpruefung">;

export type PartnerLandingConfig = {
  id: PartnerPageId;
  path: `/${string}`;
  serviceName: string;
  alternateNames: string[];
  description: string;
  crumb: string;
  heroImage: SlotPhoto;
  kicker: string;
  title: string;
  lead: string;
  primaryCta: string;
  introLabel: string;
  introTitle: string;
  intro: string;
  options: LandingOption[];
  steps: readonly (readonly [string, string])[];
  faqs: { q: string; a: string }[];
  inquiryTitle: string;
  inquiryHint: string;
  articles?: { slug: string; label: string }[];
  /** Caption under the option images. Defaults to "Symbolbilder." */
  photoNote?: string;
  /** Explanatory knowledge blocks between the options and the steps. */
  guides?: LandingGuide[];
};

export type LandingGuide = {
  id: string;
  title: string;
  intro?: string;
  items: { title: string; text: string }[];
  /** Plain-text note under the cards, e.g. where a figure comes from. */
  note?: string;
};

const photoHints: Record<PartnerPageId, string> = {
  "folierung": "Zeig uns das Fahrzeug von der Seite und die Teile, die du folieren lassen möchtest. Sind im Lack schon Steinschläge oder nachlackierte Stellen bekannt, sag uns das gleich dazu.",
  "lackierarbeiten": "Bei einem Lackschaden helfen zwei Bilder: das ganze Bauteil und eine Nahaufnahme der Kante oder Schramme. So kann der Lackierbetrieb die Lage der Stelle einordnen.",
  "dellen-druecken": "Fotografiere die Delle leicht von der Seite. Eine Spiegelung im Blech macht die Verformung oft deutlicher als ein Bild direkt von vorn.",
  "smart-repair": "Ist die Felge, der Sitz oder ein lackiertes Teil betroffen? Zeig uns den Schaden und etwas von der Umgebung. So sehen wir, ob er auf einer Fläche oder an einer Kante sitzt.",
};

const facts = [
  ["Ein Ansprechpartner", "Wir koordinieren die Arbeiten und fassen sie auf einer Rechnung zusammen."],
  ["Preis vor Zusage", "Nach der Begutachtung erhältst du ein Angebot mit dem genauen Umfang."],
  ["Erfahrene Partner", "Spezialisierte Fachbetriebe, teils Meisterbetriebe."],
  ["Hol- und Bringservice", "Abholung, Rückgabe und Fahrtkosten stimmen wir mit dir ab."],
] as const;

function FaqItem({ faq }: { faq: { q: string; a: string } }) {
  return (
    <details>
      <summary>
        <span>{faq.q}</span>
        <span className="pl-faq__plus" aria-hidden="true">+</span>
      </summary>
      <p className="muted">{faq.a}</p>
    </details>
  );
}

function PartnerGuides({ guides }: { guides: LandingGuide[] }) {
  return (
    <section className="psvc-sec" aria-labelledby="wissen">
      <div className="wrap">
        <h2 className="h2 chrome" id="wissen">Gut zu wissen</h2>
        <div className="pl-faq mt-8">
          {guides.map((guide) => (
            <details key={guide.id} id={`wissen-panel-${guide.id}`}>
              <summary>
                {guide.title}
                <span className="pl-faq__plus" aria-hidden="true">+</span>
              </summary>
              {guide.intro ? <p className="muted pl-split__text">{guide.intro}</p> : null}
              <ul className="pl-guide">
                {guide.items.map((item) => (
                  <li key={item.title}>
                    <h3 className="h3">{item.title}</h3>
                    <p className="muted">{item.text}</p>
                  </li>
                ))}
              </ul>
              {guide.note ? <p className="muted pl-guide__note">{guide.note}</p> : null}
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function OptionFigure({ option }: { option: LandingOption }) {
  const Icon = option.icon;
  if (option.photo) {
    return (
      <figure className="psvc__media">
        <img
          src={option.photo.src}
          srcSet={option.photo.srcSet}
          sizes="(min-width: 1100px) 45vw, (min-width: 760px) 50vw, 100vw"
          {...imageDescription(option.photo.src, option.photo.alt)}
          width={option.photo.width}
          height={option.photo.height}
          loading="lazy"
          decoding="async"
        />
      </figure>
    );
  }
  return (
    <div className="psvc__media psvc__media--slot" aria-hidden="true">
      <Icon size={40} strokeWidth={1.1} />
      <span>{option.label}</span>
    </div>
  );
}

/** Partnerseite → Partnerleistung im Konfigurator. */
const PARTNER = { "dellen-druecken": "dellen", "smart-repair": "smart-repair", folierung: "folierung", lackierarbeiten: "lackierung" } as const;

export function PartnerLanding({ config: eingebaut }: { config: PartnerLandingConfig }) {
  // Im Panel geänderte Texte gehen vor.
  const config: PartnerLandingConfig = {
    ...eingebaut,
    ...panelInhalte().seiten[eingebaut.path],
    faqs: [...mitPanelFragen(eingebaut.faqs), ...neuePanelFragen(eingebaut.path)],
  };
  const wunsch = { partner: PARTNER[config.id] };
  const url = absUrl(config.path);
  const serviceLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: config.serviceName,
    alternateName: config.alternateNames,
    serviceType: config.serviceName,
    description: config.description,
    url,
    areaServed: cities.map((city) => ({ "@type": "City", name: city.name })),
    broker: businessProfile(),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: config.serviceName,
      itemListElement: config.options.map((option) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: option.title },
      })),
    },
  };
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: config.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: { "@type": "Answer", text: faq.a },
    })),
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Startseite", item: site.origin },
      { "@type": "ListItem", position: 2, name: "Leistungen", item: absUrl("/leistungen") },
      { "@type": "ListItem", position: 3, name: config.crumb, item: url },
    ],
  };
  const others = partnerPages.filter((page) => page.id !== config.id);
  const hasPhotos = config.options.some((option) => option.photo);
  const img = config.heroImage;

  return (
    <main id="main-content" tabIndex={-1} className="pl">
      {[serviceLd, faqLd, breadcrumbLd].map((ld) => (
        <script
          key={ld["@type"]}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(ld) }}
        />
      ))}

      <section className="pl-hero" aria-labelledby="pl-title">
        <div className="pl-hero__bg" aria-hidden="true">
          <img
            src={img.src}
            srcSet={img.srcSet}
            width={img.width}
            height={img.height}
            sizes="100vw"
            alt="" aria-hidden="true"
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
        </div>
        <div className="wrap pl-hero__in">
          <PageCrumbs
            items={[
              { label: "Startseite", to: "/" },
              { label: "Leistungen", to: "/leistungen" },
              { label: config.crumb },
            ]}
          />
          <p className="label label--rule">{config.kicker}</p>
          <h1 className="pl-hero__title chrome" id="pl-title">
            {config.title}
          </h1>
          <p className="pl-hero__lead">{config.lead}</p>
          <div className="pl-hero__actions">
            <KonfiguratorCta wunsch={wunsch}>
              {config.primaryCta} <span className="arr" aria-hidden="true">→</span>
            </KonfiguratorCta>
            <a href={site.whatsapp} className="btn btn--line" target="_blank" rel="noopener noreferrer">
              Fotos per WhatsApp
            </a>
          </div>
          <ul className="psvc-chips" aria-label="Auf dieser Seite">
            {config.options.map((option) => (
              <li key={option.id}>
                <a href={`#${option.id}`}>{option.label}</a>
              </li>
            ))}
            {config.guides?.length ? (
              <li>
                <a href="#wissen">Wissen</a>
              </li>
            ) : null}
            <li>
              <a href="#fragen">Häufige Fragen</a>
            </li>
          </ul>
        </div>
      </section>

      <section className="pl-facts" aria-label="Darauf kannst du dich verlassen">
        <ul className="wrap pl-facts__grid">
          {facts.map(([title, text]) => (
            <li key={title}>
              <p className="pl-facts__t">{title}</p>
              <p className="muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="psvc-sec" aria-labelledby="pl-intro">
        <div className="wrap">
          <div className="pl-split">
            <div>
              <p className="label label--rule">{config.introLabel}</p>
              <h2 className="h2 chrome" id="pl-intro">
                {config.introTitle}
              </h2>
            </div>
            <p className="muted pl-split__text">{config.intro}</p>
          </div>
          <ol className="psvc-grid">
            {config.options.map((option, index) => (
              <li key={option.id} id={option.id} className="psvc">
                <OptionFigure option={option} />
                <div className="psvc__body">
                  <p className="psvc__num" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h3 className="h3">{option.title}</h3>
                  <p className="muted">{option.text}</p>
                  <ServiceDetail title={`Details zu „${option.label}“`}>
                    <ul className="psvc__points">
                      {option.points.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  </ServiceDetail>
                </div>
              </li>
            ))}
          </ol>
          {hasPhotos ? <p className="muted pl-photo-note">{config.photoNote ?? "Symbolbilder."}</p> : null}
        </div>
      </section>

      {config.guides?.length ? <PartnerGuides guides={config.guides} /> : null}

      <section className="psvc-sec" aria-labelledby="ablauf">
        <div className="wrap">
          <p className="label label--rule">Ablauf</p>
          <h2 className="h2 chrome" id="ablauf">
            In vier Schritten zum Ergebnis.
          </h2>
          <ol className="pl-steps">
            {config.steps.map(([title, text], index) => (
              <li key={title}>
                <p className="pl-steps__n" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="h3">{title}</h3>
                <p className="muted">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="psvc-sec" aria-labelledby="region">
        <div className="wrap pl-split">
          <div>
            <p className="label label--rule">Region</p>
            <h2 className="h2 chrome" id="region">
              Fahrzeugannahme in Horb, Abholung in der Region.
            </h2>
          </div>
          <div>
            <p className="muted pl-split__text">
              Ab {lossburgLocation.opening} findest du unsere Werkstatt in der{" "}
              <Link to="/freudenstadt-lossburg">{lossburgAddressLabel}</Link>. Die Fahrzeugannahme in{" "}
              <Link to="/kontakt">{site.city}</Link> bleibt bestehen.{" "}
              <Link to="/abholservice/$city" params={{ city: "freudenstadt" }}>Abholung in Freudenstadt</Link>
            </p>
            <ul className="pl-towns">
              {cities.map((city) => (
                <li key={city.slug}>
                  <Link to="/abholservice/$city" params={{ city: city.slug }}>
                    {city.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="psvc-sec" aria-labelledby="fragen">
        <div className="wrap pl-split">
          <div>
            <h2 className="h2 chrome" id="fragen">
              Häufige Fragen.
            </h2>
          </div>
          <div className="pl-faq">
            {config.faqs.map((faq) => (
              <FaqItem key={faq.q} faq={faq} />
            ))}
          </div>
        </div>
      </section>

      <section className="psvc-sec" aria-labelledby="mehr">
        <div className="wrap">
          <p className="label label--rule">Mit Partnerbetrieben</p>
          <h2 className="h2 chrome" id="mehr">
            Mehr rund um Karosserie und Lack.
          </h2>
          <ul className="hpart__grid pl-more">
            {others.map((page, index) => (
              <li key={page.id}>
                <Link to={page.to} className="hpart__card">
                  <span className="hpart__num" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="hpart__name">{page.label}</span>
                  <span className="muted">{page.teaser}</span>
                </Link>
              </li>
            ))}
          </ul>
          {config.articles?.length ? (
            <p className="muted pl-articles">
              Mehr im Ratgeber:{" "}
              {config.articles.map((article, index) => (
                <span key={article.slug}>
                  {index > 0 ? " · " : null}
                  <Link to="/ratgeber/$slug" params={{ slug: article.slug }}>
                    {article.label}
                  </Link>
                </span>
              ))}
            </p>
          ) : null}
        </div>
      </section>

      <section className="psvc-sec pl-inquiry" aria-labelledby="pl-inquiry-h">
        <div className="wrap pl-inquiry__in">
          <p className="label label--rule">Anfrage</p>
          <h2 className="h2 chrome" id="pl-inquiry-h">
            {config.serviceName} anfragen
          </h2>
          <div className="pl-inquiry__wa">
            <WhatsAppPhotoCta>{photoHints[config.id]}</WhatsAppPhotoCta>
          </div>
          <div id="anfrage" className="pl-inquiry__form">
            <p className="muted">{config.inquiryHint}</p>
            <KonfiguratorCta wunsch={wunsch}>{config.inquiryTitle}</KonfiguratorCta>
          </div>
          <p className="muted pl-inquiry__phone">
            Lieber direkt sprechen? <a href={site.phoneHref}>{site.phoneDisplay}</a>
          </p>
        </div>
      </section>
    </main>
  );
}
