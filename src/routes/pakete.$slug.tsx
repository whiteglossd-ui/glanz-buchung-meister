import { sectionFontPreloads } from "@/lib/public-font-preloads";
import { createFileRoute, notFound, useRouterState } from "@tanstack/react-router";
import { klassenPreis, surfaceNotice } from "@/data/prices";
import { useEffect, useRef, useState } from "react";
import { sandboxHeroPreload } from "@/lib/sandbox-hero";
import { PageHero } from "@/components/page-hero";
import { CityQuestions } from "@/components/city-questions";
import { KonfiguratorLink, PackageLink } from "@/components/offer-facts";
import { ctaGhost, ctaPrimary } from "@/components/ui";
import {
  cities,
  extraIncluded,
  quoteTotal,
  aktivePakete, packages,
  packageServiceSlug,
  packageSlug,
  pickupIncluded,
  pickupTierSummary,
  processSteps,
  services,
  site,
  vehicleClasses,
  type Package,
  freePickupWord,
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
import { eur, money } from "@/lib/utils";

const fit = {
  basis:
    "Für die regelmäßige Innen- und Außenreinigung im Alltag. Wenn du eine Lackpolitur möchtest, wähle Signature oder Ceramic. Den Hol- und Bringservice gibt es ab Signature.",
  premium:
    "Für Textilien und Lack, die mehr als eine regelmäßige Reinigung brauchen. Die Politur ist einstufig. Für eine mehrstufige Korrektur mit Keramikschutz gibt es Ceramic. Vor der Leasingrückgabe empfehlen wir dir dieses Paket.",
  keramik:
    "Für eine mehrstufige Lackkorrektur mit anschließender Versiegelung. Für eine reine Innen- und Außenreinigung genügt Classic. Wie weit wir den Lack korrigieren können, hängt von seinem Zustand ab. Felgen, Scheiben und Leder sind bei Ceramic High End dabei.",
  highend:
    "Für Autos, die du lange fahren möchtest und die einmal rundum fertig werden sollen. Wenn du nur den Lack versiegeln möchtest, reicht Ceramic. Oldtimer und Luxusfahrzeuge sehen wir uns vor einem Preis persönlich an.",
};
const heading = (p: Package) =>
  `${p.name.replace("White-Gloss ", "")}${{ basis: " Fahrzeugaufbereitung", premium: " Fahrzeugaufbereitung", keramik: " Keramikversiegelung", highend: "" }[p.id]} in Horb und Loßburg – ab ${money(p.price)} €`;
export const Route = createFileRoute("/pakete/$slug")({
  loader: ({ params }) => {
    const pack = packages.find((p) => packageSlug[p.id] === params.slug);
    if (!pack) throw notFound();
    return pack;
  },
  head: ({ loaderData: p, match }) => {
    if (!p) return {};
    const head = pageHead({
      title: heading(p).replace(" in Horb und Loßburg – ", " Horb & Loßburg "),
      description: `${p.name} ab ${money(p.price)} € inkl. MwSt. (Kompaktklasse). ${p.kicker}. Zusätze wählen und anfragen.`,
      path: packagePath(p.id),
      robots: Object.keys(match.search).length ? "noindex,follow" : undefined,
      ...sandboxHeroPreload(packagePath(p.id)),
    });
    // The bottom-aligned hero shifts when a late face changes its line count.
    // The two primary weights already have global preloads in __root.
    return { ...head, links: [...head.links, ...sectionFontPreloads] };
  },
  component: PackageRoute,
});
function PackageRoute() {
  const pack = Route.useLoaderData();
  return <PackagePage key={pack.id} pack={pack} />;
}
export function PackagePage({ pack: p }: { pack: Package }) {
  const [ids, setIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const extrasRef = useRef<HTMLFieldSetElement>(null);
  // Die Zusätze sind sofort bedienbar. Wer schon vor dem Start des Skripts etwas anhakt, behält seine Auswahl.
  useEffect(() => {
    const checked = extrasRef.current?.querySelectorAll<HTMLInputElement>("input:checked") ?? [];
    if (checked.length) setIds([...checked].map((input) => input.value));
    setReady(true);
  }, []);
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
  const ceramic = p.id === "keramik" || p.id === "highend";
  const path = packagePath(p.id);
  const service = services.find((item) => item.slug === packageServiceSlug[p.id])!;
  const price = `Ab ${money(p.price)} € für die Kompaktklasse ${site.vatNote}`;
  const limit =
    "Fahrzeugklasse und Zustand beeinflussen den Endpreis. Nach der Prüfung stimmen wir die Arbeiten und den Preis mit dir ab.";
  const questions = [
    { q: `Was kostet ${p.name} und wie lange dauert es?`, a: `${price} Wie lange wir brauchen, hängt vom Zustand deines Autos ab.` },
    {
      q: "Wie wirkt sich die Fahrzeugklasse aus?",
      a:
        vehicleClasses.map((v) => `${v.label} ab ${eur(klassenPreis(p.id, v.id))}`).join(", ") +
        ". Zusatzleistungen kosten für jede Fahrzeugklasse gleich viel.",
    },
    { q: "Welche Arbeiten sind enthalten?", a: p.items.join(" · ") },
    { q: "Wann passt das Paket nicht?", a: fit[p.id] },
    ...(ceramic
      ? [
          {
            q: "Ist die Politur inklusive und wie lange hält die Versiegelung?",
            a: `${polishText} ${p.id === "highend" ? "Die Standzeit liegt bei 3 bis 4 Jahren" : "Die Standzeit liegt bei bis zu 1 Jahr"}. Wie lange genau, hängt davon ab, wie du dein Auto nutzt und pflegst.`,
          },
        ]
      : []),
    ...(p.garantie ? [{ q: "Welche Garantie gibt es?", a: p.garantie }] : []),
    { q: "Wie werden Alcantara und Dachhimmel zusammen berechnet?", a: surfaceNotice },
    { q: "Was kostet die Abholung und wo kann ich mein Auto abgeben?", a: (pickupIncluded(p.id) ? "" : `Den Hol- und Bringservice gibt es ab dem Paket Signature, bei ${p.name} bringst du dein Auto zu uns. `) + pickupTierSummary() + ". " + locationText },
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
          name: `${p.name} ab ${money(p.price)} €`,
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
  const request = (label: string) => (
    <a className={ctaPrimary} href={`${regional ? "/freudenstadt-lossburg" : "/"}?${params}#buchung`}>
      {label}
    </a>
  );
  const actions = (
    <>
      {request(`${p.name.replace("White-Gloss ", "")} anfragen`)}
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
            {pickupIncluded(p.id) ? "Kostenlose Abholung" : "Ab Signature kostenlose Abholung"} in {freePickupWord} Orten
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
            {p.garantie && <p className="mt-4">{p.garantie}</p>}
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
            {p.name} · {site.vatNote}
          </caption>
          <thead>
            <tr>
              <th>Fahrzeugklasse</th>
              <th>Preis</th>
            </tr>
          </thead>
          <tbody>
            {vehicleClasses.map((v) => (
              <tr key={v.id} className="border-t border-line">
                <th scope="row" className="py-3">
                  {v.label}
                </th>
                <td>ab {eur(klassenPreis(p.id, v.id))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="package-extras">
          <fieldset ref={extrasRef} data-ready={ready || undefined}>
            <legend className="heading-2">Zusatzleistungen wählen</legend>
            <p className="my-4">
              Preise {site.vatNote} Zusatzleistungen kosten für jede Fahrzeugklasse gleich viel.
            </p>
            <div className="grid gap-3 md:grid-cols-2">
              {selectableExtras.map((e) => {
                if (extraIncluded(p.id, e.id))
                  return (
                    <p
                      key={e.id}
                      data-included={e.id}
                      className="flex items-start gap-3 rounded-card border border-line p-4"
                    >
                      <span aria-hidden="true" className="size-5 shrink-0 text-center">✓</span>
                      <span>
                        {e.name} · Im Paket enthalten
                        {/* Was enthalten ist, trägt keinen Aufpreis. Sätze mit Beträgen gelten nur für die anderen Pakete. */}
                        <small className="block text-muted">{e.hint.split(/(?<=\.) /).filter((satz) => !satz.includes("€")).join(" ")}</small>
                      </span>
                    </p>
                  );
                return (
                  <label
                    key={e.id}
                    className="flex items-start gap-3 rounded-card border border-line bg-surface p-4"
                  >
                    <input
                      type="checkbox"
                      className="mt-1 size-5 shrink-0"
                      name="extra"
                      value={e.id}
                      checked={ids.includes(e.id)}
                      onChange={() =>
                        setIds((prev) =>
                          prev.includes(e.id) ? prev.filter((id) => id !== e.id) : [...prev, e.id],
                        )
                      }
                    />
                    <span>
                      {e.name} · {`ab ${eur(e.price)}`}
                      <small className="block text-muted">{e.hint}</small>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div aria-live="polite" className="package-total mt-4">
            <strong>Online-Summe ab {eur(quote.total)}</strong>
            {" · "}{quote.klass.label}{quote.pickupOnRequest && pickupIncluded(p.id) && " zzgl. Abholung nach Absprache"}
          </div>
          {quote.maximum && <p className="mt-3" role="status">{surfaceNotice}</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            {request("Mit dieser Auswahl anfragen")}
            <KonfiguratorLink />
          </div>
        </div>
        <section>
          <h2 className="heading-2">Häufige Fragen</h2>
          <CityQuestions questions={questions} />
        </section>
        <nav aria-label="Leistungen und Pakete" className="flex flex-wrap gap-5 underline">
          {aktivePakete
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
          <a href={`/leistungen/${service.slug}`}>
            {service.nav} im Detail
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
              .map((e) => e.name)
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
