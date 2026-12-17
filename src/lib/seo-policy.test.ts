import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import redirectLegacyHorb from "../../server/middleware/seo-redirects.ts";
import { AGENT_LINK_HEADER, addAgentLinkHeader, markdownResponse, wantsMarkdown } from "../../server/agent-discovery.ts";
import { cities, services } from "../data/site.ts";
import { serviceBookingSelection } from "./booking-selection.ts";
import {
  consolidatedPaths,
  consolidatedServices,
  filterIndexableSitemap,
  hasLocalSeoEvidence,
  isConsolidatedService,
  publicSeo,
  seoRobots,
  serviceCitySeo,
  serviceAreaLink,
  pickupAreaLink,
  type LocalSeoEvidence,
} from "./seo-policy.ts";

const inventory = readFileSync(new URL("../data/sitemap-static.xml", import.meta.url), "utf8");
const robots = readFileSync(new URL("../../public/robots.txt", import.meta.url), "utf8");

// Test the ASCII path rules used by this file, not a general-purpose REP parser.
// Google: longest matching rule wins, with Allow winning equally specific rules.
// https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec
function crawlerAllowed(source: string, path: string) {
  const rules = [...source.matchAll(/^(Allow|Disallow):\s*(\S+)/gim)]
    .map(([, directive, rule]) => {
      const anchored = rule.endsWith("$");
      const pattern = (anchored ? rule.slice(0, -1) : rule)
        .split("*")
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join(".*");
      return {
        allowed: directive.toLowerCase() === "allow",
        specificity: rule.replace(/\*+$/, "").length,
        matches: new RegExp(`^${pattern}${anchored ? "$" : ""}`).test(path),
      };
    })
    .filter((rule) => rule.matches)
    .sort((a, b) => b.specificity - a.specificity || Number(b.allowed) - Number(a.allowed));
  return rules[0]?.allowed ?? true;
}

test("crawler path fixture follows Google's specificity and wildcard examples", () => {
  assert.equal(crawlerAllowed("Allow: /p\nDisallow: /", "/page"), true);
  assert.equal(crawlerAllowed("Disallow: /folder\nAllow: /folder", "/folder/page"), true);
  assert.equal(crawlerAllowed("Allow: /page\nDisallow: /*.htm", "/page.htm"), false);
  assert.equal(crawlerAllowed("Allow: /page\nDisallow: /*.ph", "/page.php5"), true);
  assert.equal(crawlerAllowed("Allow: /$\nDisallow: /", "/page.htm"), false);
  assert.equal(crawlerAllowed("Allow: /$\nDisallow: /", "/"), true);
});

test("robots allows published Studio images while previews and private APIs remain blocked", () => {
  // One group for all crawlers, including the named AI crawlers. Private paths stay private.
  assert.deepEqual(robots.slice(0, robots.indexOf("Allow: /")).trim().split(/\r?\n/), [
    "User-agent: *", "User-agent: GPTBot", "User-agent: ClaudeBot",
    "User-agent: PerplexityBot", "User-agent: Google-Extended",
    "User-agent: OAI-SearchBot", "User-agent: ChatGPT-User", "User-agent: Claude-SearchBot",
    "User-agent: Claude-User", "User-agent: Perplexity-User", "User-agent: Bingbot",
  ]);
  assert.doesNotMatch(robots.slice(robots.indexOf("Allow: /")), /^User-agent:/im);
  assert.ok(robots.includes("Sitemap: https://white-gloss.de/sitemap.xml"));
  assert.ok(robots.includes("https://white-gloss.de/llms.txt"));
  const image = "/api/studio-media/12345678-1234-4123-8123-123456789abc";
  for (const [path, allowed] of [
    ["/", true],
    ["/galerie", true],
    [image, true],
    [`${image}?preview=1`, false],
    [`${image}?version=2&preview=1`, false],
    [`${image}?download=1`, false],
    ["/api/studio-media-upload", false],
    ["/api/operator", false],
    ["/api/ro-photo?id=private-photo", false],
    ["/api/availability", false],
    ["/admin/website-studio", false],
    ["/login", false],
  ] as const) {
    assert.equal(crawlerAllowed(robots, path), allowed, path);
    // REP precedence must not accidentally depend on directive order.
    assert.equal(crawlerAllowed(robots.split(/\r?\n/).reverse().join("\n"), path), allowed, path);
  }
});

const evidence: LocalSeoEvidence = {
  reviewedOn: "2026-09-27",
  available: true,
  demand: {
    kind: "gsc",
    query: "test combination",
    value: 1,
    period: "test period",
    reference: "synthetic fixture, not production evidence",
  },
  facts: [
    { text: "test fact one", reference: "fixture" },
    { text: "test fact two", reference: "fixture" },
  ],
  proof: { label: "Synthetic proof", url: "https://example.com/test-proof", kind: "photo" },
};

test("all service-city combinations have one decision; unavailable services redirect without chains", () => {
  const decisions = services.flatMap((service) =>
    cities.map((city) => serviceCitySeo(service.slug, city.slug)),
  );
  assert.equal(decisions.length, services.length * cities.length);
  const redirected = (s: (typeof services)[number]) =>
    s.pendingApproval || s.advisoryOnly || isConsolidatedService(s.slug);
  assert.equal(decisions.filter((d) => d.status === "noindex").length, services.filter((s) => !redirected(s)).length * cities.length);
  assert.equal(decisions.filter((d) => d.status === "redirect").length, services.filter(redirected).length * cities.length);
  const targets = new Set([
    "/leistungen/scheinwerferaufbereitung",
    "/leistungen/lackdickenmessung",
    ...Object.values(consolidatedServices),
  ]);
  for (const decision of decisions)
    if (decision.status === "redirect") {
      assert.notEqual(publicSeo(decision.target).status, "redirect");
      assert.ok(targets.has(decision.target), decision.target);
    }
  for (const [from, to] of Object.entries(consolidatedPaths)) {
    assert.deepEqual(publicSeo(from), { status: "redirect", target: to, reason: "page-consolidated" });
    assert.equal(publicSeo(to).status, "index");
  }
});

test("the legacy Horb URL goes directly to the canonical service page in one 301", () => {
  const from = "/autoaufbereitung-horb-am-neckar";
  const target = "/leistungen/fahrzeugaufbereitung";
  const request = (path: string, method: string) =>
    redirectLegacyHorb(
      { url: new URL(path, "https://white-gloss.de"), req: { method } },
      () => undefined,
    );
  assert.deepEqual(publicSeo(from), { status: "redirect", target, reason: "page-consolidated" });
  assert.equal(publicSeo(target).status, "index");
  const sitemap = filterIndexableSitemap(inventory);
  assert.ok(!sitemap.includes(from));
  assert.ok(sitemap.includes(`https://white-gloss.de${target}</loc>`));
  for (const method of ["GET", "HEAD"]) {
    for (const suffix of ["", "/", "?utm_source=test", "/?next=/kontakt"]) {
      const response = request(from + suffix, method);
      assert.ok(response instanceof Response);
      assert.equal(response.status, 301);
      assert.equal(response.headers.get("location"), target);
    }
    for (const path of [target, from + "/details", from + "-alt", "/"])
      assert.equal(request(path, method), undefined);
  }
  assert.equal(request(from, "POST"), undefined);
});

test("Horb ad paths redirect to the relevant page with campaign parameters intact", () => {
  for (const [from, to] of [
    ["/horb/aufbereitung", "/leistungen/fahrzeugaufbereitung"],
    ["/horb/leasing", "/leistungen/leasingrueckgabe"],
  ]) {
    assert.equal(publicSeo(to).status, "index");
    assert.ok(!filterIndexableSitemap(inventory).includes(from));
    for (const method of ["GET", "HEAD", "POST"]) {
      for (const suffix of ["", "/", "/?gclid=123&utm_source=google&next=//example.org"]) {
        const url = new URL(from + suffix, "https://white-gloss.de");
        const response = redirectLegacyHorb({ url, req: { method } }, () => undefined);
        if (method === "POST") assert.equal(response, undefined);
        else {
          assert.ok(response instanceof Response);
          assert.equal(response.status, 301);
          assert.equal(response.headers.get("location"), to + url.search);
        }
      }
    }
  }
});

test("old gallery and process URLs and trailing slashes redirect permanently", () => {
  const request = (path: string, method = "GET") =>
    redirectLegacyHorb(
      { url: new URL(path, "https://white-gloss.de"), req: { method } },
      () => undefined,
    );
  for (const [from, to] of [["/ergebnisse", "/galerie"], ["/arbeitsweise", "/qualitaet"]]) {
    assert.equal(publicSeo(to).status, "index");
    for (const suffix of ["", "/", "?utm_source=test"]) {
      const response = request(from + suffix);
      assert.ok(response instanceof Response);
      assert.equal(response.status, 301);
      assert.equal(response.headers.get("location"), to);
    }
  }
  for (const [from, to] of [["/faq/", "/faq"], ["/ratgeber//", "/ratgeber"], ["/preise/?paket=basis", "/preise?paket=basis"]]) {
    const response = request(from, "HEAD");
    assert.ok(response instanceof Response, from);
    assert.equal(response.status, 301);
    assert.equal(response.headers.get("location"), to);
  }
  // Never an open redirect, never on writes, API keeps its own handling.
  for (const path of ["//evil.example/", "/\\evil.example/", "/api/availability/", "/faq", "/"])
    assert.equal(request(path), undefined, path);
  assert.equal(request("/faq/", "POST"), undefined);
});

test("index requires demand AND two distinct facts AND public proof AND availability", () => {
  assert.equal(hasLocalSeoEvidence(evidence), true);
  for (const incomplete of [
    undefined,
    { ...evidence, facts: [evidence.facts[0]] },
    { ...evidence, facts: [evidence.facts[0], evidence.facts[0]] },
    { ...evidence, demand: { ...evidence.demand, value: 0 } },
    { ...evidence, proof: { ...evidence.proof, url: "javascript:alert(1)" } },
    { ...evidence, reviewedOn: "unverified" },
  ])
    assert.equal(hasLocalSeoEvidence(incomplete), false);
  const approved = {
    "keramikversiegelung/nagold": evidence,
    "scheinwerferaufbereitung/nagold": evidence,
  };
  assert.equal(serviceCitySeo("keramikversiegelung", "nagold", approved).status, "index");
  assert.equal(serviceCitySeo("scheinwerferaufbereitung", "nagold", approved).status, "redirect");
  assert.equal(serviceCitySeo("unknown", "nagold", approved).status, "noindex");
});

test("paint thickness measurement has one indexable URL and no city-specific offer", () => {
  const slug = "lackdickenmessung";
  const path = `/leistungen/${slug}`;
  const filtered = filterIndexableSitemap(inventory);
  assert.equal(publicSeo(path).status, "index");
  assert.match(seoRobots(path), /^index,follow/);
  assert.equal(filtered.split(`https://white-gloss.de${path}</loc>`).length - 1, 1);
  assert.ok(!filtered.includes(`${path}/`));
  const variant = `${path}/nagold`;
  assert.deepEqual(serviceCitySeo(slug, "nagold", { [`${slug}/nagold`]: evidence }), {
    status: "redirect",
    target: path,
    reason: "advisory-service-consolidated",
  });
  assert.equal(seoRobots(variant), "noindex,follow");
  assert.equal(pickupAreaLink(slug, "nagold").to, "/abholservice/$city");
  assert.equal(pickupAreaLink(slug, "nagold").search?.leistung, undefined);
});

test("sitemap, robots and links agree and cannot override noindex", () => {
  const filtered = filterIndexableSitemap(inventory);
  const pickupHubs = [...filtered.matchAll(/<loc>https:\/\/white-gloss\.de\/abholservice\/([^<]+)<\/loc>/g)]
    .map((match) => match[1]);
  assert.deepEqual(pickupHubs.sort(), cities.map((city) => city.slug).sort());
  assert.ok(filtered.includes("/leistungen/scheinwerferaufbereitung</loc>"));
  assert.doesNotMatch(
    filtered,
    /scheinwerferaufbereitung\/|\/impressum|\/datenschutz|\/agb|\/widerruf|\/barrierefreiheit|\/datenloeschung/,
  );
  for (const [, loc] of filtered.matchAll(/<loc>([^<]+)<\/loc>/g))
    assert.equal(publicSeo(new URL(loc).pathname).status, "index");
  assert.equal(
    seoRobots("/leistungen/keramikversiegelung/nagold", "index,follow"),
    "noindex,follow",
  );
  assert.equal(seoRobots("/", "noindex,nofollow"), "noindex,nofollow");
  assert.match(seoRobots("/preise"), /^index,follow/);
  assert.equal(serviceAreaLink("keramikversiegelung", "nagold").to, "/leistungen/$slug");
  const details = serviceAreaLink("keramikversiegelung", "nagold");
  assert.equal(details.search?.ort, "nagold");
  assert.equal(serviceBookingSelection("keramikversiegelung", details.search?.ort).ort, "nagold");
  assert.equal(pickupAreaLink("keramikversiegelung", "nagold").to, "/abholservice/$city");
  assert.equal(
    pickupAreaLink("keramikversiegelung", "nagold").search?.leistung,
    "keramikversiegelung",
  );
  for (const loc of [
    "https://other.example/",
    "https://white-gloss.de/preise?test=1",
    "https://white-gloss.de/preise/",
  ]) {
    assert.doesNotMatch(
      filterIndexableSitemap(`<urlset><url><loc>${loc}</loc></url></urlset>`),
      /<loc>/,
    );
  }
});


test("homepage serves llms.txt as Markdown only when an agent asks for it", async () => {
  assert.equal(wantsMarkdown("text/markdown"), true);
  assert.equal(wantsMarkdown("text/markdown, */*;q=0.1"), true);
  assert.equal(wantsMarkdown("text/html,application/xhtml+xml,*/*;q=0.8"), false);
  assert.equal(wantsMarkdown("text/html, text/markdown"), false);
  assert.equal(wantsMarkdown(undefined), false);
  const response = markdownResponse("/", "GET", "text/markdown", "# White-Gloss");
  assert.ok(response);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "text/markdown; charset=utf-8");
  assert.equal(response.headers.get("vary"), "Accept");
  assert.equal(response.headers.get("link"), AGENT_LINK_HEADER);
  assert.equal(await response.text(), "# White-Gloss");
  assert.equal(await markdownResponse("/", "HEAD", "text/markdown", "# x")?.text(), "");
  assert.equal(markdownResponse("/", "GET", "text/html", "# x"), undefined);
  assert.equal(markdownResponse("/", "POST", "text/markdown", "# x"), undefined);
  assert.equal(markdownResponse("/kontakt", "GET", "text/markdown", "# x"), undefined);
  assert.equal(markdownResponse("/index.md", "GET", "text/html", "# x")?.status, 200);
});

test("public HTML pages advertise llms.txt and their Markdown alternate via Link", () => {
  const html = { "content-type": "text/html; charset=utf-8" };
  const home = new Response("<html>", { headers: { ...html, vary: "Accept-Encoding" } });
  addAgentLinkHeader("/", home);
  assert.equal(home.headers.get("link"), AGENT_LINK_HEADER);
  assert.equal(home.headers.get("vary"), "Accept-Encoding, Accept");
  assert.match(AGENT_LINK_HEADER, /<\/llms\.txt>; rel="describedby"/);
  const contact = new Response("<html>", { headers: html });
  addAgentLinkHeader("/kontakt", contact);
  assert.equal(contact.headers.get("link"), '</llms.txt>; rel="describedby"; type="text/plain", </kontakt>; rel="alternate"; type="text/markdown"');
  for (const path of ["/admin", "/api/availability", "/login", "/robots.txt"]) {
    const other = new Response("<html>", { headers: html });
    addAgentLinkHeader(path, other);
    assert.equal(other.headers.get("link"), null, path);
  }
  const json = new Response("{}", { headers: { "content-type": "application/json" } });
  addAgentLinkHeader("/kontakt", json);
  assert.equal(json.headers.get("link"), null);
});
