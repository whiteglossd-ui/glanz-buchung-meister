import { packagePrice } from "@/data/offer-facts";
import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";
import { EditorialLayout } from "@/components/editorial-layout";
import { ServiceDetail } from "@/components/service-detail";
import { ServiceQuestions, ServiceSteps } from "@/components/service-sections";
import { serializeJsonLd } from "@/lib/json-ld";
import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { GoogleRating } from "@/components/google-rating";
import { PageHero } from "@/components/page-hero";
import { KonfiguratorLink } from "@/components/offer-facts";
import { ctaPrimary } from "@/components/ui";
import { cities, cityPickupPriceText, services, site } from "@/data/site";
import { cityAreaWorkshopLine } from "@/lib/city-area";
import { cityAreaPickupSentence } from "@/lib/city-logistics";
import { workshopCopy } from "@/data/workshop-hours";
import { serviceBookingSelection } from "@/lib/booking-selection";
import { serviceCityHeading, serviceCityTitle } from "@/lib/city-seo";
import { businessProfile } from "@/lib/page-schema";
import { pageHead } from "@/lib/seo";
import { eur } from "@/lib/utils";
import { ServicePriceNote } from "@/components/service-price-note";
import { isConsolidatedService, localSeoEvidence, serviceCitySeo } from "@/lib/seo-policy";

export const Route = createFileRoute("/leistungen/$slug/$city")({
  loader: ({ params }) => {
    const service = services.find((s) => s.slug === params.slug);
    const city = cities.find((c) => c.slug === params.city);
    if (!service || !city) throw notFound();
    const seo = serviceCitySeo(service.slug, city.slug);
    if (seo.status === "redirect") throw redirect({ href: seo.target, statusCode: 301 });
    return { service, city };
  },
  head: ({ loaderData }) => {
    const service = loaderData?.service;
    const city = loaderData?.city;
    if (!service || !city) return {};
    const pickup = cityPickupPriceText(city);
    return pageHead({
      title: serviceCityTitle(service.seoNav, city),
      description: service.pendingApproval
        ? service.description
        : `${service.seoNav} für ${city.name}. Hol- und Bringservice: ${pickup}. Wir stimmen die Abholung und Rückgabe vor der Zusage mit dir ab.`,
      path: `/leistungen/${service.slug}/${city.slug}`,
    });
  },
  component: ServiceCityPage,
});

function ServiceCityPage() {
  const { service, city } = Route.useLoaderData();
  const request = serviceBookingSelection(service.slug, city.slug);
  const otherServices = services.filter((s) => s.slug !== service.slug && !s.pendingApproval && !isConsolidatedService(s.slug));
  const evidence = localSeoEvidence[`${service.slug}/${city.slug}`];
  const pickup = cityAreaPickupSentence(city);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": service.pendingApproval ? "WebPage" : "Service",
        "@id": `${site.origin}/leistungen/${service.slug}/${city.slug}#service`,
        name: `${service.seoNav} ${city.name}`,
        url: `${site.origin}/leistungen/${service.slug}/${city.slug}`,
        ...(!service.pendingApproval ? {
          provider: businessProfile(),
          areaServed: { "@type": "City", name: city.name },
        } : {}),
        description: `${service.description} ${pickup}`,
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
            name: service.seoNav,
            item: `${site.origin}/leistungen/${service.slug}`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: city.name,
            item: `${site.origin}/leistungen/${service.slug}/${city.slug}`,
          },
        ],
      },
    ],
  };

  return (
    <main id="main-content" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <PageHero
        src={service.slug === "lackdickenmessung" ? undefined : service.image}
        alt={service.imageAlt}
        kicker={`${city.name} · ${city.km === 0 ? "Büro und Annahme" : "Hol- und Bringservice"}`}
        title={serviceCityHeading(service.slug === "geruchsneutralisation" && city.km === 0 ? "Ozonbehandlung" : service.seoNav, city)}
        lead={service.teaser}
        crumbs={[
          { label: "Startseite", to: "/" },
          { label: "Leistungen", to: "/leistungen" },
          { label: service.nav, to: `/leistungen/${service.slug}` },
          { label: city.name },
        ]}
        actions={service.pendingApproval ? <Link to="/kontakt" className={ctaPrimary}>Rückfrage zur Zulässigkeit</Link> :
          <Link
            to={request.leistung ? "/fahrzeug-zustand" : "/"}
            hash="buchung" hashScrollIntoView={BOOKING_JUMP}
            search={request}
            className={ctaPrimary}
          >
            Abholung anfragen
          </Link>
        }
      >
        <GoogleRating />
      </PageHero>
      <EditorialLayout links={[
        ...(!service.pendingApproval ? [{ id: "abholung", label: "Anfahrt und Abholung" }] : []),
        { id: "umfang", label: "Leistungsumfang" },
        ...(!service.pendingApproval ? [{ id: "ablauf", label: "Ablauf" }, { id: "fragen", label: "Häufige Fragen" }] : []),
        { id: "leistungen", label: "Weitere Leistungen" },
      ]}>
        {service.pendingApproval ? (
          <p className="mb-8 rounded-card border border-line bg-surface p-4 text-sm">
            Diese Leistung bieten wir derzeit nicht an, auch nicht mit Hol- und Bringservice aus {city.name}. Für Fragen nutze bitte das Kontaktformular.
          </p>
        ) : (
          <section id="abholung" aria-label={`Anfahrt und Abholung aus ${city.name}`} className="mb-8 space-y-4">
            <h2 className="font-display text-2xl">
              {city.km === 0 ? "Fahrzeugannahme in Horb" : `Abholung aus ${city.name} planen`}
            </h2>
            <p className="text-muted">{city.blurb}</p>
            <p className="text-muted">{pickup}</p>
            <ServiceDetail title="Übergabe, Fahrzeit und Adresse">
              {city.pickupNote && <p>{city.pickupNote}</p>}
              <p>
                {city.km === 0
                  ? "Bei Selbstanlieferung ist deine Wunschzeit die Zeit der Fahrzeugabgabe."
                  : city.minutes === null
                    ? "Die Fahrzeit hängt von deiner Abholadresse ab."
                    : `Die Fahrt von Horb nach ${city.name} dauert etwa ${city.minutes} Minuten.`}{" "}
                {workshopCopy.pickup}
              </p>
              <p>
                {cityAreaWorkshopLine}{" "}
                <Link to="/kontakt" className="underline">Kontakt und Anfahrt</Link>
              </p>
            </ServiceDetail>
            <Link to="/abholservice/$city" params={{ city: city.slug }} search={{ leistung: service.slug }} className="inline-flex min-h-11 items-center underline">
              Abholbedingungen für {city.name}
            </Link>
            {evidence && serviceCitySeo(service.slug, city.slug).status === "index" ? <div className="space-y-3">
              {evidence.facts.map((fact) => <p key={fact.text} className="text-muted">{fact.text}</p>)}
              <a href={evidence.proof.url} className="underline">{evidence.proof.label}</a>
            </div> : null}
          </section>
        )}
        <h2 id="umfang" className="mt-10 font-display text-2xl">Leistungsumfang</h2>
        {service.fromPrice && !service.pendingApproval && (
          <p className="mt-4 text-fg">
            {service.nav} ab {eur(service.fromPrice)} {site.vatNote}
          </p>
        )}
        <ul className="mt-5 space-y-3">
          {service.bullets.map((b) => (
            <li key={b} className="border-l border-line pl-4 text-sm text-fg">
              {b}
            </li>
          ))}
        </ul>
        {service.body.length > 0 && (
          <ServiceDetail title={`Mehr zu ${service.nav}`}>
            {service.body.map((p) => <p key={p}>{p}</p>)}
          </ServiceDetail>
        )}
        {service.honestNote ? <p className="mt-6 border border-line p-4 text-sm">{service.honestNote}</p> : null}
        <ServicePriceNote service={service} />
        <ServiceSteps service={service} />
        <ServiceQuestions service={service} />
        {service.slug === "keramikversiegelung" ? (
          <p className="mt-8 text-sm">
            Paket White-Gloss Ceramic ab {eur(packagePrice("keramik"))} {site.vatNote} Politur vor der Versiegelung inklusive.
          </p>
        ) : null}
        {service.pendingApproval ? null : <Link
          to={request.leistung ? "/fahrzeug-zustand" : "/"}
          search={request}
          hash="buchung" hashScrollIntoView={BOOKING_JUMP}
          className={`${ctaPrimary} mt-10`}
        >
          Abholung aus {city.name} anfragen
        </Link>}
        <div className="mt-6"><KonfiguratorLink /></div>
        <h2 id="leistungen" className="mt-16 font-display text-2xl">Weitere Leistungen für {city.name}</h2>
        <ul className="mt-4 grid gap-2 text-muted sm:grid-cols-2">
          {otherServices.map((s) => (
            <li key={s.slug}>
              <Link
                to="/leistungen/$slug"
                params={{ slug: s.slug }}
                search={{ ort: city.slug }}
                className="inline-flex min-h-11 items-center hover:text-fg"
              >
                {s.nav}
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-12 text-sm text-muted"><Link to="/abholservice" className="underline">Abholorte und Konditionen</Link> · <Link to="/preise" className="underline">Pakete und Preise</Link></p>
      </EditorialLayout>
    </main>
  );
}
