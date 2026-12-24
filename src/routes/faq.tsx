import { PackageLink } from "@/components/offer-facts";
import { faqPageJsonLd } from "@/lib/page-schema";
import { sandboxHeroPreload } from "@/lib/sandbox-hero";
import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";
import { serializeJsonLd } from "@/lib/json-ld";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero } from "@/components/page-hero";
import { ctaGhost, ctaPrimary } from "@/components/ui";
import { holidayNotice } from "@/data/workshop-hours";
import { leasingText, ratingText } from "@/data/offer-facts";
import { faqs, aktivePakete, site } from "@/data/site";
import editorial from "@/data/editorial-guides.json";
import editorialHead from "@/data/editorial-head.json";
import { listPublishedCms } from "@/lib/cms.functions";
import { pageHead } from "@/lib/seo";
import { mitPanelFragen, neuePanelFragen } from "@/data/panel-inhalte";

export const Route = createFileRoute("/faq")({
  loader: async () => {
    try {
      return { extra: await listPublishedCms({ data: { kind: "faq" } }) };
    } catch {
      return { extra: [] as Awaited<ReturnType<typeof listPublishedCms>> };
    }
  },
  component: FaqPage,
  head: () =>
    pageHead({
      title: editorialHead.faq.title,
      description: editorialHead.faq.description,
      path: "/faq",
      ...sandboxHeroPreload("/faq"),
    }),
});

function FaqPage() {
  const { extra } = Route.useLoaderData();
  const extraFaqs = extra.map((row) => {
    let group = "Aktuell";
    try {
      group = (JSON.parse(row.extra) as { note?: string }).note || group;
    } catch {
      /* ignore */
    }
    return { group, q: row.title, a: row.body };
  });
  type Question = { q: string; a: string; link?: { path: string; label: string } };
  const seen = new Set<string>();
  const dedupe = (items: Question[]) =>
    items.filter(({ q }) => {
      const key = q
        .toLocaleLowerCase("de-DE")
        .normalize("NFKC")
        .trim()
        .replace(/\s+/g, " ")
        .replace(/[?.!]+$/, "");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  const holidays = holidayNotice();
  const base = [
    { group:"Kosten", q:"Was kostet die Leasingaufbereitung und kann trotzdem eine Nachzahlung anfallen?", a:leasingText },
    { group:"Allgemein", q:"Wie wird White-Gloss bei Google bewertet?", a:ratingText },
    ...(holidays ? [{group:"Allgemein", q:"Wann ist über Weihnachten und Neujahr geschlossen?",a:holidays}]:[]),
    ...faqs, ...extraFaqs,
    ...neuePanelFragen("/faq").map((frage) => ({ group: "Weitere Fragen", ...frage })),
  ];
  const groups = [
    ...editorial.faq.groups.map((group) => ({ ...group, items: dedupe(mitPanelFragen(group.items)) })),
    ...[...new Set(base.map((f) => f.group))].map((title, i) => ({
      id: title === "Dauer" ? "faq-dauer" : `faq-basis-${i}`,
      title,
      items: dedupe(base.filter((f) => f.group === title)),
    })),
  ].filter((group) => group.items.length > 0);
  const jsonLd = faqPageJsonLd(groups.flatMap((group) => group.items));

  return (
    <main id="main-content" className="long-title-page" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <PageHero
        shot="atelier"
        alt="Werkstatt von White-Gloss Detailing"
        kicker="Antworten vorab"
        title="Häufige Fragen zur Fahrzeugaufbereitung in Horb und Loßburg"
        lead={editorial.faq.lead}
        crumbs={[{ label: "Startseite", to: "/" }, { label: "Häufige Fragen" }]}
        actions={
          <>
            <Link to="/" hash="buchung" hashScrollIntoView={BOOKING_JUMP} className={ctaPrimary}>
              Termin anfragen
            </Link>
            <a href={site.phoneHref} className={ctaGhost}>
              {site.phoneDisplay}
            </a>
          </>
        }
      />
        <nav aria-label="Paketdetails" className="flex flex-wrap gap-5 pt-8">
          {aktivePakete.map((p) => (
            <PackageLink key={p.id} pack={p}>{p.name} · Paketdetails</PackageLink>
          ))}
        </nav>
      <div className="wrap">
        <div className="grid items-start gap-10 py-12 lg:grid-cols-[minmax(12rem,1fr)_minmax(0,2.3fr)] lg:gap-16 lg:py-20">
          <nav aria-label="FAQ-Themen" className="border-t border-line pt-5">
            <p className="kicker">Direkt zur Antwort</p>
            <ul className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-x-4 border-b border-line pb-3 lg:grid-cols-1">
              {groups.map((group) => (
                <li key={group.id}>
                  <a
                    className="inline-flex min-h-11 items-center py-1.5 hyphens-auto text-muted underline-offset-4 [overflow-wrap:anywhere] hover:text-fg hover:underline"
                    href={`#${group.id}`}
                  >
                    {group.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="min-w-0">
            {groups.map((g) => (
              <section key={g.id} id={g.id} className="mb-12 scroll-mt-28 [overflow-wrap:anywhere]">
                <h2 className="font-display text-3xl sm:text-4xl">{g.title}</h2>
                <div className="mt-5 divide-y divide-line border-y border-line">
                  {g.items.map((f) => (
                    <details key={f.q} className="group py-2">
                      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-6 text-left font-display text-xl tracking-tight">
                        {f.q}
                        <span
                          className="shrink-0 text-subtle motion-safe:transition-transform motion-safe:duration-200 group-open:rotate-45"
                          aria-hidden
                        >
                          +
                        </span>
                      </summary>
                      <p className="mb-4 mt-2 max-w-[65ch] whitespace-pre-line leading-relaxed text-muted">{f.a}</p>
                      {f.link ? (
                        <Link
                          to={f.link.path as never}
                          className="mt-1 inline-flex min-h-11 items-center text-sm underline underline-offset-4"
                        >
                          {f.link.label}
                        </Link>
                      ) : null}
                    </details>
                  ))}
                </div>
              </section>
            ))}
            <p className="mt-8 text-muted">
              Im{" "}
              <Link to="/ratgeber" className="underline underline-offset-4 hover:text-fg">
                Ratgeber
              </Link>{" "}
              erklären wir, was du selbst machen kannst und wann sich Aufbereitung lohnt.
            </p>
            <p className="mt-8 text-muted">
              Deine Frage fehlt? Ruf uns an unter{" "}
              <a href={site.phoneHref} className="underline hover:text-fg">
                {site.phoneDisplay}
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
