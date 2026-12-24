// Read-only HTTP crawl. Does not launch a browser/server or submit a form.
import assert from "node:assert/strict";
import { imageInventory } from "./image-inventory.mjs";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { assertIsolatedGithubCi } from "../hosting-policy.mjs";
import { googleProfile, googleRating } from "../../src/data/google-profile.ts";
import { consolidatedPaths, publicSeo, filterIndexableSitemap } from "../../src/lib/seo-policy.ts";
import { resolveSeoIntent } from "../../src/lib/seo-intents.ts";
import { cities, highEndGarantie, site, packages, packageSlug } from "../../src/data/site.ts";
import { citySeoCopy } from "../../src/lib/city-copy.ts";
import { TITLE_MAX, brandTitle } from "../../src/lib/brand-title.ts";
import { qaBase } from "./ports.mjs";

const live = process.argv.includes("--live");
if (!live) assertIsolatedGithubCi();
const base = live ? site.origin : qaBase;
const output = resolve(process.env.SEO_OUTPUT_DIR || ".qa-output");
const inventory = await readFile(
  new URL("../../src/data/sitemap-static.xml", import.meta.url),
  "utf8",
);
const locations = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const paths = [...new Set([...locations(inventory).map((url) => new URL(url).pathname), ...Object.keys(consolidatedPaths)])];
const expectedSitemap = new Set(locations(filterIndexableSitemap(inventory)));
const failures = [];
const pages = [];
const imageRows = [];
const check = (ok, message) => {
  if (!ok) failures.push(message);
};
const decode = (text) =>
  text.replace(
    /&(?:amp|quot|#x27|#39|apos|nbsp|lt|gt);/g,
    (m) =>
      ({
        "&amp;": "&",
        "&quot;": '"',
        "&#x27;": "'",
        "&#39;": "'",
        "&apos;": "'",
        "&nbsp;": " ",
        "&lt;": "<",
        "&gt;": ">",
      })[m],
  );
const attr = (tag, name) => decode(new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(tag)?.[1] || "");
const plain = (html) =>
  decode(
    html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
      // Optional CSS hyphens do not insert spaces into German compounds.
      .replace(/<span class="wg-break" aria-hidden="true"><\/span>/g, "")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
const get = (path) =>
  fetch(new URL(path, base), { redirect: "manual", signal: AbortSignal.timeout(15000) });

const sitemapResponse = await get("/sitemap.xml");
check(sitemapResponse.status === 200, "sitemap status");
const sitemapXml = await sitemapResponse.text();
const sitemapUrls = locations(sitemapXml);
for (const [, url, lastmod] of filterIndexableSitemap(inventory).matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)) {
  check(sitemapXml.includes(`<loc>${url}</loc><lastmod>${lastmod}</lastmod>`), `missing lastmod for ${url}`);
}
check(new Set(sitemapUrls).size === sitemapUrls.length, "duplicate sitemap URLs");
for (const url of expectedSitemap) check(sitemapUrls.includes(url), `missing sitemap URL: ${url}`);
for (const url of sitemapUrls) {
  const parsed = new URL(url);
  check(
    parsed.origin === site.origin &&
      !parsed.search &&
      !parsed.hash &&
      publicSeo(parsed.pathname).status === "index",
    `invalid sitemap URL: ${url}`,
  );
  if (!paths.includes(parsed.pathname)) paths.push(parsed.pathname); // Published CMS articles too.
}

// Four bounded workers: avoid a burst of 185 concurrent production requests.
let next = 0;
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (next < paths.length) {
      const path = paths[next++];
      try {
        const response = await get(path);
        const decision = publicSeo(path);
        if (decision.status === "redirect") {
          const target = new URL(response.headers.get("location") || "/", base).pathname;
          check(
            response.status === 301 && target === decision.target,
            `${path}: wrong 301 target/status`,
          );
          check(publicSeo(target).status !== "redirect", `${path}: redirect chain`);
          pages.push({ path, status: response.status, seo: decision.status, target });
          await response.body?.cancel();
          continue;
        }
        const html = await response.text();
        if (sitemapUrls.includes(site.origin + path)) {
          for (const image of imageInventory(html)) {
            imageRows.push({ path, ...image });
            check(image.category !== "unresolved", path + ": missing or conflicting alt/aria-hidden for " + image.src);
          }
        }
        const tags = [...html.matchAll(/<meta\b[^>]*>/g)].map((m) => m[0]);
        const meta = (key) =>
          tags
            .filter((tag) => attr(tag, "name") === key || attr(tag, "property") === key)
            .map((tag) => attr(tag, "content"));
        const titles = [...html.matchAll(/<title>([\s\S]*?)<\/title>/g)].map((m) => decode(m[1]));
        const h1 = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => plain(m[1]));
        const canonical = [...html.matchAll(/<link\b[^>]*>/g)]
          .filter((m) => attr(m[0], "rel") === "canonical")
          .map((m) => attr(m[0], "href"));
        const schemas = [
          ...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
        ].map((m) => JSON.parse(m[1]));
        const outgoing = [
          ...new Set(
            [...html.matchAll(/<a\b[^>]*href="([^"]+)"/g)].flatMap((m) => {
              try {
                const u = new URL(decode(m[1]), site.origin + path);
                return u.origin === site.origin ? [u.pathname] : [];
              } catch {
                return [];
              }
            }),
          ),
        ];
        check(response.status === 200, `${path}: status ${response.status}`);
        check(titles.length === 1 && !!titles[0], `${path}: one nonempty title required`);
        // Betreiber, 23.12.2026: Kein Titel wird bei Google abgeschnitten.
        if (sitemapUrls.includes(site.origin + path)) check(titles[0].length <= TITLE_MAX, `${path}: title has ${titles[0].length} characters`);
        check(
          meta("description").length === 1 && !!meta("description")[0],
          `${path}: one description required`,
        );
        check(h1.length === 1 && !!h1[0], `${path}: one H1 required`);
        const city = cities.find((item) => path === `/abholservice/${item.slug}`);
        if (city) {
          const copy = citySeoCopy(city);
          check(titles[0] === brandTitle(copy.title), `${path}: local vehicle-detailing title missing`);
          check(h1[0] === copy.heading, `${path}: local vehicle-detailing H1 missing`);
          check(meta("description")[0] === copy.description, `${path}: city description mismatch`);
        }
        if (path === "/abholservice") {
          const anchors = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)];
          for (const area of cities) {
            check(
              anchors.some(
                (match) =>
                  attr(match[1], "href") === `/abholservice/${area.slug}` &&
                  plain(match[2]).includes(citySeoCopy(area).linkLabel),
              ),
              `${path}: missing vehicle-detailing keyword link for ${area.name}`,
            );
          }
        }
        check(
          canonical.length === 1 && canonical[0] === site.origin + path,
          `${path}: self canonical required`,
        );
        check(
          meta("robots").length === 1 &&
            (decision.status === "index" ? /^index(?:,|$)/ : /^noindex(?:,|$)/).test(
              meta("robots")[0],
            ),
          `${path}: robots conflicts with policy`,
        );
        check(
          !response.headers.get("x-robots-tag")?.includes("noindex") ||
            decision.status === "noindex",
          `${path}: conflicting X-Robots-Tag`,
        );
        check(
          meta("og:url")[0] === site.origin + path && !!meta("og:image")[0],
          `${path}: OG URL/image missing`,
        );
        if (path === "/" || /^\/(leistungen|abholservice|ratgeber)\//.test(path))
          check(schemas.length > 0, `${path}: missing JSON-LD`);
        const home = path === "/" || path === "/freudenstadt-lossburg";
        const service = path === "/leistungen/fahrzeugaufbereitung";
        const ceramic = path === "/leistungen/keramikversiegelung";
        const leasing = path === "/leistungen/leasingrueckgabe";
        if (home || path === "/leistungen" || path === "/preise" ||
          path === "/ratgeber/leasingrueckgabe-checkliste" ||
          path === "/ratgeber/leasingrueckgabe-aufbereitung-vermeiden-mehrkosten") {
          check(outgoing.includes("/leistungen/leasingrueckgabe"), `${path}: leasing service link missing`);
        }
        const nodes = schemas.flatMap((schema) => schema["@graph"] ?? [schema]);
        let ratings = 0;
        const walk = (node) => {
          if (!node || typeof node !== "object") return;
          // Only the Loßburg workshop may use the future address.
          const lossburgNode = node["@id"] === `${site.origin}/freudenstadt-lossburg#betrieb`;
          if (node.address?.addressLocality)
            check(
              lossburgNode
                ? node.address.addressLocality === "Loßburg"
                : node.address.addressLocality === site.city,
              `${path}: non-Horb business address`,
            );
          // No ratings for individual services, partner businesses or the future workshop.
          if ("aggregateRating" in node) {
            ratings++;
            const rating = node.aggregateRating;
            check(home && node["@id"] === site.origin + "/#betrieb" &&
              node["@type"] === (path === "/" ? "AutomotiveBusiness" : "Organization") &&
              rating?.["@type"] === "AggregateRating" && rating.url === googleProfile.url &&
              rating.ratingValue === googleRating.ratingValue && rating.bestRating === googleRating.bestRating &&
              rating.reviewCount === googleRating.reviewCount, `${path}: unverified aggregate rating`);
          }
          for (const child of Object.values(node))
            if (child && typeof child === "object") walk(child);
        };
        schemas.forEach(walk);
        const text = plain(/<main\b[^>]*>([\s\S]*?)<\/main>/.exec(html)?.[1] || "");
        const pack = packages.find(p=>path==="/pakete/"+packageSlug[p.id]);
        if(pack){
          const one = type => {
            const values=nodes.filter(n=>n["@type"]===type);
            check(values.length===1,path+" exactly one "+type);
            return values[0];
          };
          const svc=one("Service"), offer=svc?.offers, faq=one("FAQPage"), trail=one("BreadcrumbList");
          check(schemas.some(s=>s["@context"]==="https://schema.org") && svc?.url===site.origin+path &&
            svc.name===pack.name && svc.provider?.["@type"] && svc.description,path+" service identity");
          check(offer?.["@type"]==="Offer" && offer.url===svc.url && offer.priceCurrency==="EUR" &&
            offer.priceSpecification?.["@type"]==="PriceSpecification" && offer.priceSpecification.minPrice===pack.price &&
            offer.priceSpecification.priceCurrency==="EUR" && offer.priceSpecification.valueAddedTaxIncluded===true,path+" price");
          check(faq?.mainEntity?.length>=4 && faq.mainEntity.every(q=>q["@type"]==="Question" && q.acceptedAnswer?.["@type"]==="Answer" &&
            text.includes(q.name) && text.includes(q.acceptedAnswer.text.replace(/\s+/g," "))),path+" FAQ parity");
          check(trail?.itemListElement?.length===3 && trail.itemListElement.every((v,i)=>v["@type"]==="ListItem" &&
            v.position===i+1 && v.name && v.item===site.origin+["/","/preise",path][i]),path+" breadcrumbs");
          console.log("SCHEMA",path,"Service Offer FAQPage BreadcrumbList",faq?.mainEntity?.length);
        }
        check(ratings === 0, `${path}: unexpected number of ratings`);
        if (path === "/leistungen")
          check(!/ca\. \d+ (Std|Tage)/.test(text), `${path}: Arbeitszeit genannt`);
        if (home || service || ceramic || leasing || path === "/kontakt" || path.startsWith("/abholservice/") || path === "/leistungen" || path === "/preise") {
          check(text.includes("★★★★★ 4,9 von 5 · 22 Google-Bewertungen"), `${path}: visible Google rating missing`);
        }
        if (home || service || ceramic || leasing || path === "/preise") {
          const faqs = nodes.filter((node) => node["@type"] === "FAQPage");
          const count = leasing ? 7 : ceramic ? 6 : path === "/freudenstadt-lossburg" ? 4 : service ? 2 : 3;
          check(faqs.length === 1 && faqs[0].mainEntity.length === count, `${path}: incomplete FAQPage`);
          for (const q of faqs[0]?.mainEntity ?? []) {
            check(q["@type"] === "Question" && q.acceptedAnswer?.["@type"] === "Answer" &&
              text.includes(q.name) && text.includes(q.acceptedAnswer.text.replace(/\s+/g, " ")),
              `${path}: FAQ does not match the page: ${q.name}`);
          }
        }
        const lead = plain(/<p class="hero__lead">([\s\S]*?)<\/p>/.exec(html)?.[1] ?? "");
        if (ceramic || leasing) {
          const services = nodes.filter((node) => node["@type"] === "Service");
          const [detail] = services;
          const offer = detail?.offers;
          const price = offer?.priceSpecification;
          const towns = detail?.areaServed?.map((area) => area.name) ?? [];
          check(services.length === 1 && detail.provider?.name === site.legalName &&
            [site.city, "Loßburg", "Freudenstadt", "Nagold", "Rottenburg am Neckar"].every((town) => towns.includes(town)),
            `${path}: provider or locations missing`);
          check(offer?.["@type"] === "Offer" && offer.name === (ceramic ? "White-Gloss Ceramic" : "Leasingaufbereitung") &&
            !("price" in offer) && offer.priceCurrency === "EUR" && price?.minPrice === (ceramic ? 599 : 379) &&
            price.priceCurrency === "EUR" && price.valueAddedTaxIncluded === true,
            `${path}: incorrect starting price`);
          check(lead === offer?.description?.replace(/\s+/g, " "), `${path}: intro and offer must match`);
          if (leasing) {
            check(text.includes("Für private Leasingnehmer") && text.includes("Was wir vor der Rückgabe prüfen") &&
              text.includes("2–4 Wochen") && text.includes("keine Garantie") && outgoing.includes("/b2b"),
              `${path}: incomplete private leasing information`);
            for (const copy of [lead, meta("description")[0] ?? ""]) {
              check((copy.includes("unnötige Nachzahlungen vermeiden") || copy.includes("Keine Garantie auf null Nachzahlung")) && copy.includes("ab 379 €") &&
                copy.includes("Hol- und Bringservice"), `${path}: leasing summary is incomplete`);
            }
          }
        }
        if (ceramic) {
          const localHeading = "Keramikversiegelung für Freudenstadt, Loßburg und Horb";
          check([...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].some((m) => plain(m[1]) === localHeading)
            && outgoing.includes("/abholservice/freudenstadt") && outgoing.includes("/pakete/ceramic"),
            `${path}: regional heading and links to pickup and Ceramic`);
          check(lead.includes("ab 599 € inkl. 19 % MwSt.") && !lead.includes("ca. 2 Tage") &&
            lead.includes("Politur vor der Versiegelung inklusive") && text.includes("Hol- und Bringservice"),
            `${path}: incomplete Ceramic intro`);
          check((html.match(/class="mq__t"/g) ?? []).length === 1 && html.includes("No Compromise. Only Results.") &&
            text.includes("So viel wie nötig. So schonend wie möglich."), `${path}: missing Ceramic copy`);
          // Freigegeben sind nur die Standzeiten (Ceramic bis zu 1 Jahr, High End 3 bis 4 Jahre) und die eine High-End-Garantie im Wortlaut.
          const claims = [text, meta("description")[0], JSON.stringify(nodes)].join(" ")
            .replaceAll(highEndGarantie, "").replace(/bis zu 1 Jahr\b|3 bis 4 Jahren?\b/g, "");
          check(!/garantie|warranty|\d+\s*Jahr|(?:1[.\s]?800|3[.\s]?000)\s*€/i.test(claims), `${path}: unapproved claim`);
        }
        if (path === "/freudenstadt-lossburg") {
          const shops = nodes.filter((n) => n["@type"] === "AutomotiveBusiness");
          const [shop] = shops;
          check(shops.length === 1 && shop["@id"] === site.origin + path + "#betrieb" &&
            shop.address?.streetAddress === "Hauptstraße 45" && shop.address.postalCode === "72290" &&
            shop.openingHoursSpecification?.[0]?.validFrom === "2027-01-01" &&
            nodes.some((n) => n["@type"] === "WebPage" && n.mainEntity?.["@id"] === shop["@id"]),
            "Loßburg: workshop and mainEntity must match the announced opening");
        }
        pages.push({
          path,
          status: response.status,
          seo: decision.status,
          title: titles[0],
          description: meta("description")[0],
          h1: h1[0],
          canonical: canonical[0],
          robots: meta("robots")[0],
          schemas: schemas.length,
          outgoing,
          text,
          intent: resolveSeoIntent(path, {
            title: titles[0] || "",
            description: meta("description")[0] || "",
          }),
        });
      } catch (error) {
        failures.push(`${path}: ${error.message}`);
      }
    }
  }),
);
const indexable = pages.filter((p) => p.seo === "index");
const clusters = new Map();
for (const page of indexable) {
  const cluster = page.intent?.cluster.trim().toLowerCase();
  check(!!cluster && !!page.intent?.purpose.trim(), `${page.path}: primary intent missing`);
  check(
    !clusters.has(cluster),
    `${page.path}: primary cluster also owned by ${clusters.get(cluster)}`,
  );
  clusters.set(cluster, page.path);
  for (const target of page.outgoing || []) {
    if (/^\/leistungen\/[^/]+\/[^/]+$/.test(target))
      check(
        publicSeo(target).status === "index",
        `${page.path}: navigation to excluded matrix ${target}`,
      );
  }
}
for (const key of ["title", "description"]) {
  const seen = new Map();
  for (const page of indexable) {
    check(!seen.has(page[key]), `duplicate ${key}: ${page.path} / ${seen.get(page[key])}`);
    seen.set(page[key], page.path);
  }
}
for (const page of indexable) {
  page.incoming = pages
    .filter(
      (source) =>
        source.path !== page.path && source.seo === "index" && source.outgoing?.includes(page.path),
    )
    .map((source) => source.path);
  check(page.incoming.length > 0, `${page.path}: no incoming link from an indexable page`);
}
// Similarity is a diagnostic, not a ranking factor or a word-count threshold.
const shingles = (text) => {
  const words = text.toLowerCase().split(/\s+/);
  return new Set(words.slice(0, -4).map((_, i) => words.slice(i, i + 5).join(" ")));
};
const local = pages.filter(
  (p) => /\/(abholservice|leistungen)\/[^/]+(?:\/[^/]+)?$/.test(p.path) && p.text,
);
const similarity = [];
for (let i = 0; i < local.length; i++)
  for (let j = i + 1; j < local.length; j++) {
    const a = local[i],
      b = local[j];
    if (a.path.split("/").slice(0, -1).join("/") !== b.path.split("/").slice(0, -1).join("/"))
      continue;
    const sa = shingles(a.text),
      sb = shingles(b.text);
    const intersection = [...sa].filter((s) => sb.has(s)).length;
    const score = intersection / (sa.size + sb.size - intersection || 1);
    if (score >= 0.7)
      similarity.push({
        a: a.path,
        b: b.path,
        similarity: Math.round(score * 1000) / 1000,
        bothIndexable: a.seo === "index" && b.seo === "index",
      });
  }
const imageTotals = Object.fromEntries(["described", "decorative", "unresolved"].map(
  key => [key, imageRows.filter(row => row.category === key).length],
));
console.log("ALT", sitemapUrls.length, "Sitemap pages", imageRows.length, "images", JSON.stringify(imageTotals));
const report = {
  images: { total: imageRows.length, ...imageTotals, occurrences: imageRows },
  checkedAt: new Date().toISOString(),
  base,
  requests: paths.length,
  sitemapUrls: sitemapUrls.length,
  indexable: indexable.length,
  failures,
  similarity,
  pages: pages
    .sort((a, b) => a.path.localeCompare(b.path))
    .map(({ text, ...p }) => ({ ...p, words: text?.split(/\s+/).length })),
};
await mkdir(output, { recursive: true });
await writeFile(resolve(output, "seo-results.json"), JSON.stringify(report, null, 2));
console.log(
  JSON.stringify({
    requests: paths.length,
    sitemapUrls: sitemapUrls.length,
    failures,
    similarityPairs: similarity.length,
  }),
);
assert.equal(failures.length, 0, "SEO crawl failed; see seo-results.json");
