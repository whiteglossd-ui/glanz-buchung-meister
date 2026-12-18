import { createFileRoute, notFound, useRouterState } from "@tanstack/react-router";
import { ceramicWheels, surfaceNotice } from "@/data/prices";
import { useEffect, useState, type ReactNode } from "react";
import { sandboxHeroPreload } from "@/lib/sandbox-hero";
import { PageHero } from "@/components/page-hero";
import { CityQuestions } from "@/components/city-questions";
import { PackageLink } from "@/components/offer-facts";
import { ctaGhost, ctaPrimary } from "@/components/ui";
import {
  cities,
  extraIncluded,
  quoteTotal,
  packages,
  packageServiceSlug,
  packageSlug,
  pickupTierSummary,
  processSteps,
  site,
  vehicleClasses,
  type Package,
} from "@/data/site";
import {
  campaignQuery,
  locationText,
  packagePath,
  polishText,
  ratingText,
  selectableExtras,
} from "@/data/offer-facts";
import { parseBookingSelection } from "@/lib/booking-selection";
import { breadcrumb, businessProfile, faqPageJsonLd, startingPrice } from "@/lib/page-schema";
import { serializeJsonLd } from "@/lib/json-ld";
import { pageHead } from "@/lib/seo";
import "@/styles/package-extras.css";
import { eur } from "@/lib/utils";

const fit = {
  basis:
    "Für die regelmäßige Innen- und Außenreinigung im Alltag. Wenn du eine Lackpolitur möchtest, wähle Signature oder Ceramic.",
  premium:
    "Für Textilien und Lack, die mehr als eine regelmäßige Reinigung brauchen. Die Politur ist einstufig. Für eine mehrstufige Korrektur mit Keramikschutz gibt es Ceramic.",
  keramik:
    "Für eine mehrstufige Lackkorrektur mit anschließender Versiegelung. Für eine reine Innen- und Außenreinigung genügt Classic. Wie weit wir den Lack korrigieren können, hängt von seinem Zustand ab.",
};
const heading = (p: Package) =>
  `${p.name.replace("White-Gloss ", "")} ${p.id === "keramik" ? "Keramikversiegelung" : "Fahrzeugaufbereitung"} in Horb und Loßburg – ab ${p.price} €`;
export const Route = createFileRoute("/pakete/$slug")({
  loader: ({ params }) => {
    const pack = packages.find((p) => packageSlug[p.id] === params.slug);
    if (!pack) throw notFound();
    return pack;
  },
  head: ({ loaderData: p, match }) => {
    if (!p) return {};
    const head = pageHead({
      title: heading(p),
      description: `${p.name} ab ${p.price} € für die Kompaktklasse ${site.vatNote} · ${p.duration}. ${p.kicker}. Zusatzleistungen wählen und anfragen.`,
      path: packagePath(p.id),
      robots: Object.keys(match.search).length ? "noindex,follow" : undefined,
      ...sandboxHeroPreload(packagePath(p.id)),
    });
    // The bottom-aligned hero shifts when a late face changes its line count.
    // The two primary weights already have global preloads in __root.
    const fonts = ["barlow-300", "barlow-600", "barlow-500", "bc-400"].map(name => ({
      rel: "preload" as const,
      href: `/fonts/de-v1/${name}.woff2`,
      as: "font",
      type: "font/woff2",
      crossOrigin: "anonymous" as const,
    }));
    return { ...head, links: [...head.links, ...fonts] };
  },
  component: PackageRoute,
});
function PackageRoute() {
  const pack = Route.useLoaderData();
  return <PackagePage key={pack.id} pack={pack} />;
}
function ExtrasFieldset({ children }: { children: ReactNode }) {
  // Enable the controls after hydration without re-rendering the entire page.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return <fieldset disabled={!ready}>{children}</fieldset>;
}

export function PackagePage({ pack: p }: { pack: Package }) {
  const [ids, setIds] = useState<string[]>([]);
  const search = useRouterState({ select: (s) => s.location.searchStr });
  const params = campaignQuery(search);
  const current = new URLSearchParams(search);
  const regional = current.get("standort") === "lossburg";
  const { ort } = parseBookingSelection({ ort: current.get("ort") });
  const vehicle = vehicleClasses.find((v) => v.id === current.get("klasse"));
  if (vehicle) params.set("klasse", vehicle.id);
  if (ort) params.set("ort", ort);
  params.set("paket", packageSlug[p.id]);
  params.set("extras", ids.join(","));
  const quote = quoteTotal({ packageId: p.id, classId: vehicle?.id ?? "kompakt", extraIds: ids, citySlug: ort });
  const ceramic = p.id === "keramik";
  const path = packagePath(p.id);
  const price = `Ab ${p.price} € für die Kompaktklasse ${site.vatNote} · ${p.duration}`;
  const limit =
    "Fahrzeugklasse und Zustand beeinflussen den Endpreis. Nach der Prüfung stimmen wir die Arbeiten und den Preis mit dir ab.";
  const questions = [
    { q: `Was kostet ${p.name} und wie lange dauert es?`, a: price },
    {
      q: "Wie wirkt sich die Fahrzeugklasse aus?",
      a:
        vehicleClasses.map((v) => `${v.label} ab ${eur(p.price * v.factor)}`).join(", ") +
        ". Die Faktoren gelten auch für Extras.",
    },
    { q: "Welche Arbeiten sind enthalten?", a: p.items.join(" · ") + (ceramic ? ". " + ceramicWheels : "") },
    { q: "Wann passt das Paket nicht?", a: fit[p.id] },
    ...(ceramic
      ? [
          {
            q: "Ist die Politur inklusive und wie lange hält die Versiegelung?",
            a: `${polishText} Wir sagen keine bestimmte Haltbarkeit in Jahren zu.`,
          },
        ]
      : []),
    { q: "Wie werden Alcantara und Dachhimmel zusammen berechnet?", a: surfaceNotice },
    { q: "Was kostet die Abholung und wo kann ich mein Auto abgeben?", a: pickupTierSummary() + ". " + locationText },
    {
      q: "Wie frage ich einen Termin an?",
      a: `Wähle bei Bedarf Extras und öffne die Anfrage. Prüfe deine Auswahl vor dem Absenden oder rufe uns unter ${site.phoneDisplay} an.`,
    },
  ];
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: p.name,
        description: p.items.join(" · "),
        url: site.origin + path,
        provider: businessProfile(),
        offers: {
          "@type": "Offer",
          name: `${p.name} ab ${p.price} €`,
          url: site.origin + path,
          ...startingPrice(p.price),
        },
      },
      breadcrumb(
        [{ name: "Startseite", path: "/" }, { name: "Preise", path: "/preise" }, { name: p.name }],
        path,
      ),
      faqPageJsonLd(questions),
    ],
  };
  const actions = (
    <>
      <a
        className={ctaPrimary}
        href={`${regional ? "/freudenstadt-lossburg" : "/"}?${params}#buchung`}
      >
        {p.name.replace("White-Gloss ", "")} anfragen
      </a>
      <a href={site.phoneHref} className={ctaGhost}>
        {site.phoneDisplay}
      </a>
    </>
  );
  return (
    <main id="main-content" className="long-title-page" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
      />
      <PageHero
        kicker={p.kicker}
        title={heading(p)}
        lead={price}
        alt=""
        crumbs={[
          { label: "Startseite", to: "/" },
          { label: "Preise", to: "/preise" },
          { label: p.name },
        ]}
        actions={actions}
      >
        <p>
          {ratingText} · Annahme in Horb und Loßburg ·{" "}
          <a className="underline" href="/abholservice">
            Kostenlose Abholung in neun Orten
          </a>
        </p>
      </PageHero>
      <div className="wrap space-y-12 py-12 leading-relaxed [overflow-wrap:anywhere]">
        <section className="max-w-3xl space-y-3">
          <h2 className="heading-2">{p.name} im Überblick</h2>
          <p>
            {price} · {ceramic && polishText} {locationText}
          </p>
          <p>{pickupTierSummary()}.</p>
          <p>
            {site.hoursLabel} · <a href={site.phoneHref}>{site.phoneDisplay}</a> ·{" "}
            <a href={`mailto:${site.email}`}>{site.email}</a>
          </p>
        </section>
        <div className="grid gap-8 border-y border-line py-10 lg:grid-cols-2">
          <section>
            <h2 className="heading-3">Für wen passt das Paket?</h2>
            <p className="mt-4">{fit[p.id]}</p>
            <p className="mt-4">{limit}</p>
          </section>
          <section>
            <h2 className="heading-3">Im Paket enthalten</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5">
              {p.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        </div>
        <section>
          <h2 className="heading-2">So läuft die Aufbereitung ab</h2>
          <ol className="mt-6 grid gap-6 sm:grid-cols-2">
            {processSteps.map((s) => (
              <li key={s.n}>
                <h3 className="heading-3">
                  {s.n} · {s.title}
                </h3>
                <p className="mt-2 text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>
        <table className="w-full max-w-3xl text-left">
          <caption className="heading-3 pb-4 text-left">
            {p.name} · {p.duration} · {site.vatNote}
          </caption>
          <thead>
            <tr>
              <th>Fahrzeugklasse</th>
              <th>Faktor</th>
              <th>Preis</th>
            </tr>
          </thead>
          <tbody>
            {vehicleClasses.map((v) => (
              <tr key={v.id} className="border-t border-line">
                <th scope="row" className="py-3">
                  {v.label}
                </th>
                <td>{v.factor.toLocaleString("de-DE")}</td>
                <td>ab {eur(p.price * v.factor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="package-extras">
          <ExtrasFieldset>
            <legend className="heading-2">Zusatzleistungen wählen</legend>
            <p className="my-4">
              Für die Kompaktklasse {site.vatNote} Der Fahrzeugklassenfaktor gilt auch für Extras.
            </p>
            <div className="grid gap-3 md:grid-cols-2">
              {selectableExtras.map((e) => {
                const included = extraIncluded(p.id, e.id);
                return (
                  <label
                    key={e.id}
                    className="flex items-start gap-3 rounded-card border border-line bg-surface p-4"
                  >
                    <input
                      type="checkbox"
                      className="mt-1 size-5 shrink-0"
                      disabled={included}
                      checked={included || ids.includes(e.id)}
                      onChange={() =>
                        setIds((prev) =>
                          prev.includes(e.id) ? prev.filter((id) => id !== e.id) : [...prev, e.id],
                        )
                      }
                    />
                    <span>
                      {ceramic && e.id === "felgen" ? ceramicWheels : (
                        <>
                          {e.name} · {included ? "Im Paket enthalten" : `ab ${eur(e.price)}`}
                          <small className="block text-muted">{e.hint}</small>
                        </>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
          </ExtrasFieldset>
          <div aria-live="polite" className="package-total mt-4">
            <strong>{quote.maximum ? "Höchstbetrag" : "Online-Summe ab"} {eur(quote.total)}</strong>
            {" · "}{quote.klass.label}{quote.pickupOnRequest && " zzgl. Abholung nach Absprache"}
          </div>
          {quote.maximum && <p className="mt-3" role="status">{surfaceNotice}</p>}
        </div>
        <section>
          <h2 className="heading-2">Häufige Fragen</h2>
          <CityQuestions questions={questions} />
        </section>
        <nav aria-label="Leistungen und Pakete" className="flex flex-wrap gap-5 underline">
          {packages
            .filter((other) => other.id !== p.id)
            .map((other) => (
              <PackageLink
                key={other.id}
                pack={other}
                city={cities.find((c) => c.slug === ort)}
                regional={regional}
                vehicle={vehicle?.id}
              >
                {other.name}
              </PackageLink>
            ))}
          <a href={`/leistungen/${packageServiceSlug[p.id]}`}>
            {ceramic ? "Wie die Keramikversiegelung funktioniert" : p.searchLabel + " im Detail"}
          </a>
          <a href="/preise">Preise vergleichen</a>
          <a href="/abholservice">Hol- und Bringservice</a>
          <a href="/kontakt">Kontakt</a>
        </nav>
        <section className="space-y-4 pb-20">
          <h2 className="heading-2">Deine Auswahl</h2>
          <p aria-live="polite">
            {p.name} ·{" "}
            {selectableExtras
              .filter((e) => ids.includes(e.id))
              .map((e) => ceramic && e.id === "felgen" ? "Felgen-Demontage und Tiefenreinigung" : e.name)
              .join(", ") || "Keine zusätzlichen Leistungen"}
          </p>
          <div className="flex flex-wrap gap-3">{actions}</div>
          <a className="underline" href={`mailto:${site.email}`}>
            {site.email}
          </a>
        </section>
      </div>
    </main>
  );
}
