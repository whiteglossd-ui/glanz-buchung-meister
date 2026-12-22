import { BOOKING_JUMP } from "@/lib/booking-anchor-focus";
import { sandboxHeroPreload } from "@/lib/sandbox-hero";
import { serializeJsonLd } from "@/lib/json-ld";
import { createFileRoute, Link } from "@tanstack/react-router";
import { IconArrowRight } from "@/components/icons";
import { MediaTile, PageHero, type MediaTilePhoto } from "@/components/page-hero";
import { ctaPrimary } from "@/components/ui";
import { atmosphere, atmosphereSubjects } from "@/data/partner-photos";
import { priced } from "@/data/prices";
import { articles, type Article } from "@/data/ratgeber";
import editorial from "@/data/editorial-guides.json";
import editorialHead from "@/data/editorial-head.json";
import { listPublishedCms } from "@/lib/cms.functions";
import { site } from "@/data/site";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/ratgeber/")({
  loader: async () => {
    try {
      return { extra: await listPublishedCms({ data: { kind: "blog" } }) };
    } catch {
      return { extra: [] as Awaited<ReturnType<typeof listPublishedCms>> };
    }
  },
  component: RatgeberIndex,
  head: () =>
    pageHead({
      title: editorialHead.blog.title,
      description: editorialHead.blog.description,
      path: "/ratgeber",
      ...sandboxHeroPreload("/ratgeber"),
    }),
});

const topics = priced(() => Array.from(
  new Set(articles.map((a) => a.category ?? "Weitere Themen")),
  (category, index) => ({
    category,
    id: `thema-${index + 1}`,
    entries: articles.filter((a) => (a.category ?? "Weitere Themen") === category),
  }),
));

function squareGuidePhoto(name: "foam-sq" | "polish-sq", alt: string): MediaTilePhoto {
  const photo = `/media/dark/gen/${name}`;
  const avif = `/media/pricing/${name}`;
  return {
    src: `${photo}-320.webp`,
    srcSet: `${photo}-320.webp 320w, ${photo}-800.webp 800w`,
    avifSrcSet: `${avif}-320.avif 320w, ${avif}-800.avif 800w`,
    width: 320,
    height: 320,
    alt,
  };
}

// Illustrations for the overview only. Article photos and their metadata stay independent.
const guidePhotos: Partial<Record<string, MediaTilePhoto>> = {
  "hol-und-bringservice": atmosphere("profile-wide", 1600, 681),
  "fahrzeugaufbereitung-horb-am-neckar": atmosphere("studio-wide"),
  "innenraumreinigung-komplettguide-auto": atmosphere("leather-wide"),
  "lackkorrektur-swirls-kratzer-politur": atmosphere("hood-wide", 1600, 800),
  "folieren-oder-lackieren": atmosphere("chrome-curves"),
  "smart-repair-oder-lackkorrektur": atmosphere("inspection", 1024, 1536),
  "keramikversiegelung-langzeitschutz": atmosphere("drops-wide"),
  "keramikversiegelung-kosten": atmosphere("applicator", 1024, 1536),
  "keramikversiegelung-pflege": squareGuidePhoto("foam-sq", "Reinigungsschaum auf schwarzem Fahrzeuglack"),
  "keramikversiegelung-lackvorbereitung-pflege": squareGuidePhoto("polish-sq", atmosphereSubjects["polish-sq"]),
};

function GuideCard({ article }: { article: Article }) {
  return (
    <article className="relative min-w-0 border-b border-line pb-4">
      <MediaTile src={article.image} alt={article.imageAlt ?? ""} photo={guidePhotos[article.slug]}>
        <p className="kicker">
          <time dateTime={article.date}>
            {new Date(article.date).toLocaleDateString("de-DE", {
              day: "2-digit",
              month: "long",
              year: "numeric",
              timeZone: "UTC",
            })}
          </time>
        </p>
        <h3 className="heading-3 mt-3 max-w-md">
          <Link
            to="/ratgeber/$slug"
            params={{ slug: article.slug }}
            className="after:absolute after:inset-0 hover:underline"
          >
            {article.title}
          </Link>
        </h3>
        <p className="mt-3 max-w-sm leading-relaxed text-muted">
          {article.cardText ?? article.excerpt}
        </p>
        <span className="mt-3 inline-flex min-h-11 items-center gap-2 text-fg" aria-hidden="true">
          Lesen
          <IconArrowRight className="link-arrow size-4" />
        </span>
      </MediaTile>
    </article>
  );
}

function RatgeberIndex() {
  const { extra } = Route.useLoaderData();
  const slugs = new Set(articles.map((article) => article.slug));
  const cmsOnly = extra.filter((row) => {
    if (!row.slug || slugs.has(row.slug)) return false;
    slugs.add(row.slug);
    return true;
  });
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Blog",
        name: "Ratgeber Fahrzeugpflege | White-Gloss Detailing",
        url: `${site.origin}/ratgeber`,
        blogPost: [
          ...articles.map((article) => ({
            "@id": `${site.origin}/ratgeber/${article.slug}#article`,
          })),
          ...cmsOnly.map((row) => ({ "@id": `${site.origin}/ratgeber/${row.slug}#article` })),
        ],
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Startseite", item: site.origin },
          { "@type": "ListItem", position: 2, name: "Ratgeber", item: `${site.origin}/ratgeber` },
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
        shot="keramik"
        alt="Keramikversiegelung von Hand auf dem Lack"
        kicker="Wissen aus der Werkstatt"
        title="Ratgeber zur Fahrzeugpflege"
        lead={editorial.blog.lead}
        crumbs={[{ label: "Startseite", to: "/" }, { label: "Ratgeber" }]}
        actions={
          <Link to="/" hash="buchung" hashScrollIntoView={BOOKING_JUMP} className={ctaPrimary}>
            Termin anfragen
          </Link>
        }
      />
      <div className="wrap">
        <nav
          className="flex flex-wrap gap-x-6 border-b border-line py-6"
          aria-label="Ratgeber nach Thema"
        >
          {topics.map(({ category, id }) => (
            <a
              key={id}
              href={`#${id}`}
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              {category}
            </a>
          ))}
          {cmsOnly.length > 0 && (
            <a
              href="#aktuell"
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              Aktuell
            </a>
          )}
        </nav>
        {topics.map(({ category, id, entries }) => (
          <section key={id} aria-labelledby={id} className="mt-12 md:mt-20">
            <h2 id={id} className="heading-2 mb-7 scroll-mt-28">
              {category}
            </h2>
            <div className="grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
              {entries.map((article) => (
                <GuideCard key={article.slug} article={article} />
              ))}
            </div>
          </section>
        ))}
        {cmsOnly.length > 0 && (
          <section aria-labelledby="aktuell" className="mt-12 md:mt-20">
            <h2 id="aktuell" className="heading-2 mb-7 scroll-mt-28">
              Aktuell
            </h2>
            <div className="grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
              {cmsOnly.map((r) => {
                let excerpt = r.body.slice(0, 160);
                try {
                  excerpt = (JSON.parse(r.extra) as { note?: string }).note || excerpt;
                } catch {
                  /* ignore */
                }
                return (
                  <article
                    key={r.id}
                    className="group relative min-w-0 border-b border-line bg-surface p-6 sm:p-8"
                  >
                    <h3 className="heading-3">
                      <Link
                        to="/ratgeber/$slug"
                        params={{ slug: r.slug as string }}
                        className="after:absolute after:inset-0 hover:underline"
                      >
                        {r.title}
                      </Link>
                    </h3>
                    <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">{excerpt}</p>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
      <p className="mx-auto max-w-3xl px-4 py-10 text-muted sm:px-6">
        Du suchst eine schnelle Antwort zu Preis, Dauer oder Abholung? Schau in unsere{" "}
        <Link to="/faq" className="underline underline-offset-4 hover:text-fg">
          häufigen Fragen zur Fahrzeugaufbereitung
        </Link>
        .
      </p>
    </main>
  );
}
