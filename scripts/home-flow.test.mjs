import * as panelInhalte from "../src/data/panel-inhalte.ts";
import * as brandTitle from "../src/lib/brand-title.ts";
import * as priceData from "../src/data/prices.ts";
import * as utils from "../src/lib/utils.ts";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";
import ts from "typescript";
import * as React from "react";
import * as lucide from "lucide-react";
import * as jsxRuntime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import * as offerFacts from "../src/data/offer-facts.ts";
import * as siteData from "../src/data/site.ts";
import * as workshopHours from "../src/data/workshop-hours.ts";
import { contactCard } from "../src/data/contact-card.ts";
import { renderContactCard, renderVCard } from "./contact-card-template.mjs";
import * as mediaData from "../src/data/media-src.ts";
import * as googleData from "../src/data/google-profile.ts";
import * as seoPolicy from "../src/lib/seo-policy.ts";
import * as bookingSelection from "../src/lib/booking-selection.ts";
import * as cityLogistics from "../src/lib/city-logistics.ts";
import * as cityCopy from "../src/lib/city-copy.ts";
import * as homeCopy from "../src/data/home-copy.ts";
import * as homeLocation from "../src/data/home-location.ts";
import * as voucherPeriod from "../src/lib/christmas-voucher-period.ts";
import * as scrollFilm from "../src/data/scroll-film.ts";
import * as studioPublic from "../src/lib/studio-public.ts";
import * as jsonLd from "../src/lib/json-ld.ts";
import * as faqGruppen from "../src/data/faq-gruppen.ts";

// Render production sections without a website server or customer actions.
// The form boundary reports the props it receives; its actual submission flow
// remains covered by the existing booking and rundum tests.
function loadSection(file, { hash = "", hydrated = false } = {}) {
  const module = { exports: {} };
  const code = ts.transpileModule(
    readFileSync(new URL(`../src/components/${file}.tsx`, import.meta.url), "utf8"),
    {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
      },
    },
  ).outputText;
  runInNewContext(code, {
    exports: module.exports,
    window: { location: { hash } },
    require(name) {
      if (name === "@/data/prices" || name === "../data/prices.ts") return priceData;
      if (name === "react") return {
        ...React,
        useSyncExternalStore: (_subscribe, getSnapshot, getServerSnapshot) =>
          hydrated ? getSnapshot() : getServerSnapshot(),
      };
      if (name === "react/jsx-runtime") return jsxRuntime;
      if (name === "@tanstack/react-router") return {
        useRouter: () => ({ history: { subscribe: () => () => {} } }),
        Link: ({ to, children, ...props }) => React.createElement("a", { ...props, href: to }, children),
      };
      if (name === "@/data/atmosphere-media") return { conciergeAtmosphere: [] };
      if (name === "./reveal-lines") return {
        RevealLines: ({ lines }) => React.createElement(React.Fragment, null, lines.join(" ")),
      };
      if (name === "./icons") return { IconArrowRight: () => React.createElement("svg") };
      if (name === "./lazy-configurator") return {
        LazyConfigurator: ({ initialPackage, initialCity, eager }) => React.createElement("form", {
          "data-test-form": "package",
          "data-package": initialPackage,
          "data-city": initialCity,
          "data-eager": String(eager),
        }),
      };
      if (name === "./lazy-rundum-inquiry") return {
        LazyRundumInquiry: () => React.createElement("form", { "data-test-form": "rundum" }),
      };
      if (name.endsWith(".css")) return {};
      throw new Error(`Unexpected section dependency: ${name}`);
    },
  });
  return module.exports;
}

const render = (component, props = {}) => renderToStaticMarkup(React.createElement(component, props));
const text = (html) => html.replace(/<[^>]*>/g, "").replaceAll("&amp;", "&");

test("Visitenkarte und Kontaktdatei enthalten dieselben Werkstattzeiten und Kontaktdaten", () => {
  const page = text(renderContactCard(contactCard));
  const card = renderVCard(contactCard);
  for (const line of card.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75);
  const unfolded = card.replace(/\r\n /g, "");
  for (const expected of [siteData.site.legalName, siteData.site.owner, siteData.site.email,
    siteData.site.street, workshopHours.workshopCopy.compact, workshopHours.workshopCopy.policy]) {
    assert.ok(page.includes(expected));
    assert.ok(unfolded.includes(expected));
  }
  assert.ok(page.includes(siteData.site.phoneDisplay));
  assert.ok(unfolded.includes("TEL;TYPE=WORK,CELL,VOICE:+4915233540284"));
});

test("the voucher invitation ends at Berlin midnight and never creates an order", () => {
  for (const [iso, expected] of [
    ["2026-11-30T22:59:59Z", false], ["2026-11-30T23:00:00Z", true],
    ["2026-12-24T22:59:59Z", true], ["2026-12-24T23:00:00Z", false],
  ]) {
    assert.equal(voucherPeriod.isChristmasVoucherActive(Date.parse(iso)), expected);
  }
  const { ChristmasVoucher } = evaluate("components/christmas-voucher.tsx", {
    "@/data/site": siteData, "@/lib/christmas-voucher-period": voucherPeriod,
    react: { ...React, useState: () => [true, () => {}] },
  });
  const html = render(ChristmasVoucher);
  const url = new URL(html.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&"));
  assert.equal(url.searchParams.get("phone"), new URL(siteData.site.whatsapp).searchParams.get("phone"));
  assert.match(url.searchParams.get("text"), /Gutschein/);
  assert.ok(html.includes(siteData.site.phoneHref));
  assert.doesNotMatch(html, /<form/);
});

test("an inquiry load failure leaves the operator's two contact links available", () => {
  const { InquiryLoadBoundary } = evaluate("components/inquiry-load-boundary.tsx", { "@/data/site": siteData });
  const boundary = new InquiryLoadBoundary({ children: "Anfrageformular" });
  assert.equal(boundary.render(), "Anfrageformular");
  boundary.state = InquiryLoadBoundary.getDerivedStateFromError(new Error("offline"));
  const html = renderToStaticMarkup(boundary.render());
  assert.match(html, /role="alert"/);
  assert.ok(html.includes(siteData.site.phoneHref));
  assert.ok(html.includes(siteData.site.whatsapp.replaceAll("&", "&amp;")));
});

test("the shared process has four distinct steps and retains its existing anchor", () => {
  const { HomeProcess } = loadSection("home-process");
  const html = render(HomeProcess, { serviceArea: "Loßburg, Freudenstadt und Nordschwarzwald" });
  assert.match(html, /id="ablauf"/);
  assert.match(html, /id="craft-heading"/);
  assert.equal((html.match(/<li(?:\s|>)/g) ?? []).length, 4);
  assert.match(text(html), /Persönliche Beratung & Preis/);
  assert.match(text(html), /Hol- & Bringservice/);
  assert.match(text(html), /Ein fester Ansprechpartner für alles/);
  assert.match(text(html), /Übergabe mit Wow-Effekt/);
  assert.match(text(html), /Loßburg, Freudenstadt und Nordschwarzwald/);
  assert.doesNotMatch(text(html), /\b(?:Sie|Ihr|Ihnen)\b/);
});

test("all former conversion anchors resolve inside one booking section", () => {
  const { HomeBooking } = loadSection("home-booking");
  const html = render(HomeBooking);
  assert.equal((html.match(/<section(?:\s|>)/g) ?? []).length, 1);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(ids.length, new Set(ids).size, "Shared conversion anchors must be unique.");
  for (const anchor of ["buchung", "termin", "service", "rundum-service", "rundum-anfrage"]) {
    assert.ok(ids.includes(anchor), `Missing legacy conversion anchor #${anchor}`);
  }
  for (const match of html.matchAll(/aria-controls="([^"]+)"/g)) {
    assert.ok(ids.includes(match[1]), `Unresolved form control ${match[1]}`);
  }
  assert.match(html, /id="paket-formular">/);
  assert.match(html, /id="rundum-formular"[^>]*hidden=""/);
  assert.doesNotMatch(text(html), /\b(?:Sie|Ihr|Ihnen)\b/);
});

for (const hash of ["#buchung", "#termin", "#service", "#rundum-service", "#rundum-anfrage"]) {
  test(`${hash} selects the matching form without losing package or city selection`, () => {
    const { HomeBooking } = loadSection("home-booking", { hash, hydrated: true });
    const html = render(HomeBooking, {
      initialPackage: "keramik",
      initialCity: "lossburg",
      serviceArea: "Loßburg und Freudenstadt",
    });
    const rundum = ["#service", "#rundum-service", "#rundum-anfrage"].includes(hash);
    const packageTag = /<div id="paket-formular"[^>]*>/.exec(html)?.[0];
    const rundumTag = /<div id="rundum-formular"[^>]*>/.exec(html)?.[0];
    assert.equal(packageTag?.includes('hidden=""'), rundum);
    assert.equal(rundumTag?.includes('hidden=""'), !rundum);
    assert.match(html, /data-package="keramik" data-city="lossburg" data-eager="true"/);
    assert.match(text(html), /Loßburg und Freudenstadt/);
  });
}

function evaluate(relativePath, dependencies, globals = {}) {
  const module = { exports: {} };
  runInNewContext(ts.transpileModule(
    readFileSync(new URL(`../src/${relativePath}`, import.meta.url), "utf8"),
    { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } },
  ).outputText, {
    ...(Object.keys(globals).length ? { window: globals } : {}),
    URLSearchParams,
    exports: module.exports,
    require(name) {
      if (name === "@/data/prices" || name === "../data/prices.ts") return priceData;
      if (name === "@/data/site") return siteData;
      if (name === "@/data/panel-inhalte") return panelInhalte;
      if (name === "@/lib/public-font-preloads") return evaluate("lib/public-font-preloads.ts", {});
      if (name === "@/lib/image-description") return evaluate("lib/image-description.ts", {});
      if (name === "@/components/slogan-band") return evaluate("components/slogan-band.tsx", {});
      if (name === "@/data/workshop-hours") return workshopHours;
      if (name === "@/data/offer-facts") return offerFacts;
      if (name === "@/components/offer-facts") return evaluate("components/offer-facts.tsx", {
        "@/lib/utils": utils,
        "@tanstack/react-router": {
          useRouterState: () => "",
          Link: ({ to, ...props }) => React.createElement("a", { href: to, ...props }),
        },
      });
      if (name in dependencies) return dependencies[name];
      if (name === "@/components/hero-text") return evaluate("components/hero-text.tsx", {});
      if (name === "@/lib/sandbox-hero") return evaluate("lib/sandbox-hero.ts", {});
      if (name === "react") return React;
      if (name === "react/jsx-runtime") return jsxRuntime;
      if (name.endsWith(".css")) return {};
      throw new Error(`Unexpected homepage dependency: ${name}`);
    },
  });
  return module.exports;
}

const pageSchema = evaluate("lib/page-schema.ts", {
  "./utils.ts": utils,
  "../data/site.ts": siteData,
  "../data/google-profile.ts": googleData,
  "../data/workshop-hours.ts": workshopHours,
});

const seo = evaluate("lib/seo.ts", {
  "@/lib/brand-title": brandTitle,
  "@/data/site": siteData,
  "@/data/media-src": mediaData,
  "@/data/google-profile": googleData,
  "@/data/home-location": homeLocation,
  "@/lib/seo-policy": seoPolicy,
  "@/lib/page-schema": pageSchema,
});

test("the Loßburg route has its own canonical and truthful local metadata", () => {
  const { Route } = evaluate("routes/freudenstadt-lossburg.tsx", {
    "@tanstack/react-router": { createFileRoute: (path) => (options) => ({ path, ...options }) },
    "@/components/home-page": { HomePage: () => null },
    "@/data/home-location": homeLocation,
    "@/data/scroll-film": scrollFilm,
    "@/lib/booking-selection": bookingSelection,
    "@/lib/seo": seo,
  });
  assert.equal(Route.path, "/freudenstadt-lossburg");
  const head = Route.head({match:{search:{}}});
  assert.equal(head.links.find((link) => link.rel === "canonical")?.href,
    "https://white-gloss.de/freudenstadt-lossburg");
  assert.match(head.meta.find((tag) => tag.title)?.title, /Loßburg.*Freudenstadt/);
  const description = head.meta.find((tag) => tag.name === "description")?.content;
  assert.match(description, /Fahrzeugaufbereitung Loßburg/);
  assert.match(description, /Neueröffnung 1\.1\.2027/);
  assert.match(description, /Hauptstraße 45/);
  assert.match(description, /Annahme Loßburg & Horb/);
  assert.match(description, /Hol- und Bringservice/);
  assert.match(description, /ab 169 €/);
  assert.match(description, /4,9 Sterne/);
  assert.doesNotMatch(description, /Mitte\s+Januar/);
  assert.equal(head.meta.some((tag) => ["geo.position", "ICBM"].includes(tag.name)), false);
  assert.deepEqual(Route.validateSearch({ ort: "lossburg" }), { ort: "lossburg" });
});

function loadDarkHome({ hash = "", search = "", hydrated = false } = {}) {
  const router = {
    useRouterState: ({ select }) => select({ location: { searchStr: search } }),
    useRouter: () => ({ history: { subscribe: () => () => {} } }),
    Link: ({ to, params, search: _search, hash, hashScrollIntoView: _scroll, activeProps: _a, activeOptions: _o, children, ...props }) =>
      React.createElement("a", { ...props, href: routeHref(to, params, hash) }, children),
  };
  return evaluate("components/dark/dark-home.tsx", {
    "@/data/prices": priceData,
    "./slogan-marquee": evaluate("components/dark/slogan-marquee.tsx", { react: React }),
    "@/components/workshop-facts": evaluate("components/workshop-facts.tsx", { "@/data/home-copy": homeCopy }),
    "@/components/google-rating": evaluate("components/google-rating.tsx", { "@/data/google-profile": googleData }),
    react: {
      ...React,
      useSyncExternalStore: (_subscribe, getSnapshot, getServerSnapshot) =>
        hydrated ? getSnapshot() : getServerSnapshot(),
    },
    "@tanstack/react-router": router,
    "@/data/site": siteData,
    "@/data/workshop-hours": workshopHours,
    "@/data/partner-photos": evaluate("data/partner-photos.ts", {}),
    "@/data/home-copy": homeCopy,
    "@/data/scroll-film": scrollFilm,
    "@/lib/city-copy": cityCopy,
    "@/lib/seo-policy": seoPolicy,
    "@/lib/booking-anchor-focus": { focusBookingHeading: () => {} },
    "@/lib/anchor-scroll": { keepScrollOnNextNavigation: () => {} },
    "@/data/home-location": homeLocation,
    "@/lib/dark-motion": { initDarkHome: () => () => {}, tweenNumber: () => {} },
    "@/components/christmas-voucher": evaluate("components/christmas-voucher.tsx", { "@/data/site": siteData, "@/lib/christmas-voucher-period": voucherPeriod }),
    "@/components/lazy-configurator": {
      LazyConfigurator: ({ initialPackage, initialCity, eager }) => React.createElement("form", {
        "data-test-form": "package",
        "data-package": initialPackage,
        "data-city": initialCity,
        "data-eager": String(eager),
      }),
    },
    "@/components/booking-choice": evaluate("components/booking-choice.ts", { "@/data/site": siteData, "@/data/offer-facts": offerFacts }),
    "@/components/before-after-slider": { BeforeAfterSlider: () => React.createElement("div", { role: "slider" }) },
    "@/data/google-profile": googleData,
    "@/lib/utils": utils,
    "@/components/lazy-rundum-inquiry": {
      LazyRundumInquiry: () => React.createElement("form", { "data-test-form": "rundum" }),
    },
  }, { location: { hash } });
}

function routeHref(to, params, hash) {
  const path = to.replace(/\$(\w+)/g, (placeholder, key) => params?.[key] ?? placeholder);
  return hash ? `${path}#${hash}` : path;
}

test("quick card renders the transferred price and the shared-surface note before hydration", () => {
  for (const [slug, extras, expected, shared] of [
    ["classic", "tierhaar", "229", false],
    ["signature", "ozon", "429", false],
    ["ceramic", "alcantara,dachhimmel", "699", true],
  ]) {
    const search = "?" + new URLSearchParams({ paket: slug, klasse: "kompakt", extras });
    const initialPackage = siteData.parsePackageSearch(slug);
    const html = render(loadDarkHome({ search }).DarkHome, { location: "horb", initialPackage });
    const card = html.match(/<div class="quick-total".*?<\/div>/s)?.[0];
    assert.ok(card?.includes("ab " + expected + "\u00a0€"), card);
    assert.equal(html.includes(priceData.surfaceNotice), shared);
  }
});

test("card and form agree for every package, class and subset of extras", () => {
  const { quickQuote } = evaluate("components/booking-choice.ts", { "@/data/site": siteData, "@/data/offer-facts": offerFacts });
  for (const { id: packageId } of siteData.packages) {
    for (const { id: classId } of siteData.vehicleClasses) {
      for (let mask = 0; mask < 2 ** offerFacts.selectableExtras.length; mask++) {
        const extraIds = offerFacts.selectableExtras.filter((_, i) => mask & (1 << i)).map(e => e.id);
        const selection = { packageId, classId, extraIds, citySlug: "nagold" };
        const card = quickQuote(selection, false);
        const form = siteData.quoteTotal(selection);
        assert.equal(card.price, form.total);
        assert.equal(card.maximum, form.maximum);
        assert.equal(card.pickupOnRequest, form.pickupOnRequest);
      }
    }
  }
});

test("Rundum opens the service form below four packages, advice uses WhatsApp without a package or price", () => {
  const { quickQuote } = evaluate("components/booking-choice.ts", { "@/data/site": siteData, "@/data/offer-facts": offerFacts });
  assert.equal(siteData.packages.length, 4);
  assert.deepEqual(bookingSelection.parseBookingSelection({ paket: "Rundum-Service" }), {});
  for (const regional of [false, true]) {
    const html = render(loadDarkHome().DarkHome, { location: regional ? "lossburg" : "horb" });
    const picker = html.match(/<div class="quick-pills quick-pills--pakete"[^>]*>(.*?)<\/div>/s)?.[1];
    assert.ok(picker);
    const buttons = Array.from(picker.matchAll(/<button[^>]*>(.*?)<\/button>/gs), (match) => text(match[1]));
    assert.deepEqual(buttons, ["Classic", "Signature", "Ceramic", "High End"]);
    assert.match(picker, /aria-label="Ceramic High End"/);
    assert.match(picker, /class="quick-rundum" href="#rundum-anfrage"[^>]*>Rundum-Service ohne Paketwahl/);
    assert.ok(picker.indexOf("Ceramic") < picker.indexOf("Rundum-Service ohne Paketwahl"));
    assert.doesNotMatch(text(html), /Weiß ich noch nicht/);
    for (const vehicle of siteData.vehicleClasses) {
      const quote = quickQuote({ packageId: undefined, classId: vehicle.id }, regional);
      assert.equal(quote.price, undefined);
      const target = new URL(quote.whatsapp);
      assert.equal(target.origin + target.pathname, "https://wa.me/4915233540284");
      const message = target.searchParams.get("text");
      assert.ok(message.includes(`Paket: Beratung\nFahrzeugklasse: ${vehicle.label}\n`));
      assert.ok(message.includes(`Standort: ${regional ? "Loßburg" : "Horb am Neckar"}\n`));
      const advice = new URL(quote.adviceWhatsapp);
      assert.equal(advice.origin + advice.pathname, target.origin + target.pathname);
      assert.equal(advice.searchParams.get("text"), [
        "Hallo White-Gloss Detailing, ich brauche Beratung zur Fahrzeugaufbereitung.",
        `Fahrzeugklasse: ${vehicle.label}`,
        `Standort: ${regional ? "Loßburg" : "Horb am Neckar"}`,
      ].join("\n"));
      for (const pack of siteData.packages) {
        const selected = quickQuote({ packageId: pack.id, classId: vehicle.id }, regional);
        assert.equal(selected.adviceWhatsapp, advice.href);
        assert.ok(new URL(selected.whatsapp).searchParams.get("text").includes(`Paket: ${pack.name.replace(/^White-Gloss /, "")}\n`));
      }
    }
  }
});

function assertPackageCardCatalog(catalog) {
  assert.ok(catalog, "The rendered package catalog must exist");
  const links = [...catalog.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gs)];
  assert.deepEqual(links.map(([, href]) => new URL(href, siteData.site.origin).pathname),
    ["/pakete/classic", "/pakete/signature", "/pakete/ceramic", "/pakete/high-end"]);
  for (const [, , label] of links) assert.match(text(label), /\bPaketdetails\b/);
  assert.ok(text(catalog).includes(siteData.packages.find((p) => p.id === "premium").kicker));
}

test("prices expose every available extra and complete package details in the initial HTML", () => {
  const router = {
    createFileRoute: () => (options) => ({ ...options, useSearch: () => ({}) }),
    Link: ({ to, params, hash, children }) => React.createElement("a", { href: routeHref(to, params, hash) }, children),
    useRouterState: ({ select }) => select({ location: { pathname: "/preise" } }),
  };
  const { Route } = evaluate("routes/preise.tsx", {
    "@tanstack/react-router": router,
    "@/components/lazy-configurator": { LazyConfigurator: () => null },
    "@/components/whatsapp-photo-cta": { WhatsAppPhotoCta: () => null },
    "@/components/page-hero": evaluate("components/page-hero.tsx", {
      "@tanstack/react-router": router, "@/lib/utils": utils, "@/data/media-src": mediaData, "@/lib/seo": seo,
    }),
    "@/components/google-rating": evaluate("components/google-rating.tsx", { "@/data/google-profile": googleData }),
    "@/components/ui": evaluate("components/ui.tsx", { "@tanstack/react-router": router, "@/lib/utils": utils }),
    "@/data/site": siteData,
    "@/data/google-profile": googleData,
    "@/data/workshop-hours": workshopHours,
    "@/data/home-location": homeLocation,
    "@/lib/seo": seo,
    "@/lib/page-schema": pageSchema,
    "@/lib/json-ld": jsonLd,
    "@/lib/booking-selection": bookingSelection,
    "@/lib/utils": utils,
    "@/lib/booking-anchor-focus": { BOOKING_JUMP: false, focusBookingHeading: () => {} },
  });
  assert.equal(Route.head({match:{search:{}}}).links.find((link) => link.rel === "canonical").href, siteData.site.origin + "/preise");
  const html = render(Route.component);
  assertPackageCardCatalog(html.match(/<ol id="paketkatalog"[^>]*>(.*?)<\/ol>/s)?.[1]);
  assert.match(text(html), /★★★★★ 4,9 von 5 · 22 Google-Bewertungen/);
  assert.ok(html.includes(`href="${googleData.googleProfile.url}"`));
  assert.doesNotMatch(html, /<figcaption[^>]*>No Compromise/);
  const questions = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)]
    .map(([, value]) => JSON.parse(value)).filter((schema) => schema["@type"] === "FAQPage");
  assert.equal(questions.length, 1);
  assert.equal(questions[0].mainEntity.length, 3);
  assert.match(html, /href="\/#rundum-anfrage"/);
  assert.doesNotMatch(html, /<details[^>]*\bopen=/);
  const disclosures = [...html.matchAll(/<details class="pack__det">(.*?)<\/details>/gs)];
  assert.equal(disclosures.length, siteData.packages.length);
  for (const [index, pack] of siteData.packages.entries()) {
    for (const item of pack.items) assert.ok(text(disclosures[index][1]).includes(item), item);
  }
  for (const extra of siteData.extras) {
    const matches = html.split(`id="zusatz-${extra.id}"`).length - 1;
    assert.equal(matches, extra.requestable === false ? 0 : 1, extra.id);
  }
});

function legalSections(page) {
  const { Route } = evaluate(`routes/${page}.tsx`, {
    "@tanstack/react-router": {
      createFileRoute: () => (options) => options,
      Link: ({ to, children }) => React.createElement("a", { href: to }, children),
    },
    "@/components/legal-document": { LegalDocument: ({ children }) => children },
    "@/components/page-hero": { PageHero: () => null },
    "@/components/consent-banner": { CookieSettingsButton: () => null },
    "@/data/site": siteData,
    "@/data/home-location": homeLocation,
    "@/lib/seo": seo,
  });
  return new Map([...render(Route.component).matchAll(/<section><h2>(\d+[a-z]?)\..*?<\/h2>(.*?)<\/section>/gs)]
    .map(([, number, body]) => [number, text(body)]));
}

test("the FAQ publishes the visible answers for Ceramic care, pickup prices and both locations", () => {
  const { Route } = evaluate("routes/faq.tsx", {
    "@tanstack/react-router": {
      createFileRoute: () => (options) => ({ ...options, useLoaderData: () => ({ extra: [], hilfe: true }) }),
      Link: ({ to, children }) => React.createElement("a", { href: to }, children),
    },
    "@/components/page-hero": { PageHero: () => null },
    "@/components/ui": {},
    "@/data/editorial-guides.json": { default: JSON.parse(readFileSync(new URL("../src/data/editorial-guides.json", import.meta.url), "utf8")) },
    "@/data/editorial-head.json": { default: JSON.parse(readFileSync(new URL("../src/data/editorial-head.json", import.meta.url), "utf8")) },
    "@/data/site": siteData,
    "@/lib/booking-anchor-focus": { BOOKING_JUMP: false },
    "@/lib/cms.functions": {},
    "@/data/faq-gruppen": faqGruppen,
    "@/components/hilfe-frage": { HilfeFrage: () => null },
    "@/lib/website-ki.functions": {},
    "@/lib/json-ld": jsonLd,
    "@/lib/page-schema": pageSchema,
    "@/lib/seo": seo,
  });
  const html = render(Route.component);
  const items = [...html.matchAll(/<details\b[^>]*>(.*?)<\/details>/gs)].map(([, item]) => item);
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  assert.equal(schema["@type"], "FAQPage");
  assert.equal(schema.mainEntity.length, items.length);
  for (const [i, { name, acceptedAnswer }] of schema.mainEntity.entries()) {
    assert.ok(items[i].includes(render(() => name)), name);
    assert.ok(items[i].includes(render(() => acceptedAnswer.text)), name);
  }
  const care = items.find((item) => item.includes("Wie lange hält die Keramikversiegelung?"));
  assert.match(care, /Ceramic bis zu 1 Jahr, bei Ceramic High End 3 bis 4 Jahre/);
  assert.match(care, /hängt vom Lack und davon ab/);
  // Die Garantie gilt nur für High End und nur mit jährlicher Kontrolle.
  assert.match(care, /3 Jahre Garantie/);
  assert.match(care, /jährliche/);
  const pickup = items.find((item) => item.includes("Holt ihr mein Fahrzeug ab?"));
  assert.ok(pickup.includes(siteData.pickupTierSummary()));
  assert.match(pickup, /Kostenlos.*vor der Zusage.*href="\/abholservice"/);
  assert.ok(items.some((item) => item.includes(homeLocation.lossburgAddressLabel) &&
    item.includes("Fahrzeugannahme bleiben in Horb") && item.includes(siteData.site.street)));
});

test("the pickup terms include the same pickup terms for every package", () => {
  const pickup = legalSections("agb").get("4");
  assert.ok(pickup.includes(siteData.pickupTierSummary()));
  assert.ok(pickup.includes(siteData.pickupKeramikNote()));
});

test("privacy distinguishes public forms, account uploads and sending photos via WhatsApp", () => {
  const privacy = legalSections("datenschutz");
  assert.match(privacy.get("6"), /öffentlichen .*formulare .*keinen Foto-Upload/);
  assert.match(privacy.get("6"), /Fotos im geschützten Kundenbereich .*Abschnitt 7/);
  assert.match(privacy.get("6"), /Fotos per WhatsApp .*Abschnitten 4 und 5/);
  assert.match(privacy.get("7"), /keinen Foto-Upload/);
  assert.match(privacy.get("9"), /Fahrzeugfotos, die Sie im geschützten White-Gloss-Kundenbereich hochladen/);
});

test("the contact form needs JavaScript to send and keeps direct contact links without it", () => {
  for (const hydrated of [false, true]) {
    const router = {
      Link: ({ to, children }) => React.createElement("a", { href: to }, children),
      useHydrated: () => hydrated,
    };
    const { PhotoInquiry } = evaluate("components/photo-inquiry.tsx", {
      "@tanstack/react-router": router,
      "@/data/site": siteData,
      "@/lib/bookings.functions": {},
      "@/lib/public-form-validation": {},
      "@/lib/googleTag": {},
      "@/lib/metaPixel": {},
      "@/lib/booking-request-id": { createBookingRequestIdStore: () => ({}) },
      "./public-form-feedback": evaluate("components/public-form-feedback.tsx", {}),
      "./inquiry-confirmation": {},
      "./booking-draft": { useBookingDraft: (_key, value) => React.useState(value) },
      "./ui": evaluate("components/ui.tsx", { "@tanstack/react-router": router, "@/lib/utils": utils }),
    });
    const html = render(PhotoInquiry, { title: "Kontakt", contact: true, hint: "Anfrage" });
    assert.match(html, /<form[^>]*method="post"/);
    const submit = html.match(/<button[^>]*type="submit"[^>]*>/)?.[0];
    assert.ok(submit);
    assert.equal(submit.includes(' disabled=""'), !hydrated);
    assert.ok(html.includes(`href="${siteData.site.phoneHref}"`));
    assert.ok(html.includes(`href="mailto:${siteData.site.email}"`));
    assert.ok(html.includes('href="/datenschutz"'));
  }
});

test("the native classic form link also works before the page is interactive", () => {
  const initial = render(loadDarkHome().DarkHome, {});
  assert.match(initial, /href="#paket-formular"[^>]+aria-expanded="false"/);
  const fragment = render(loadDarkHome({ hash: "#paket-formular", hydrated: true }).DarkHome, {});
  assert.match(fragment, /href="#paket-formular"[^>]+aria-expanded="true"/);
  assert.match(fragment, /data-test-form="package"/);
});

test("the dark home keeps every conversion anchor in one booking section", () => {
  for (const hash of ["", "#buchung", "#termin", "#service", "#rundum-service", "#rundum-anfrage"]) {
    const { DarkHome } = loadDarkHome({ hash, hydrated: Boolean(hash) });
    const html = render(DarkHome, { initialPackage: "keramik", initialCity: "lossburg" });
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(ids.length, new Set(ids).size, "Anchors must be unique.");
    for (const anchor of ["buchung", "termin", "service", "rundum-service", "rundum-anfrage", "buchung-heading"]) {
      assert.ok(ids.includes(anchor), `Missing conversion anchor #${anchor}`);
    }
    for (const match of html.matchAll(/aria-controls="([^"]+)"/g)) {
      assert.ok(ids.includes(match[1]), `Unresolved form control ${match[1]}`);
    }
    const rundum = ["#service", "#rundum-service", "#rundum-anfrage"].includes(hash);
    assert.equal(/<div id="paket-formular"[^>]*>/.exec(html)?.[0].includes('hidden=""'), rundum);
    assert.equal(/<div id="rundum-formular"[^>]*>/.exec(html)?.[0].includes('hidden=""'), !rundum);
    assert.match(html, /data-city="lossburg" data-eager="true"/);
    assert.ok(html.includes(`aria-pressed="${!rundum}">Ceramic`));
    assert.ok(html.includes(`aria-expanded="${rundum}" aria-controls="rundum-formular"`));
    const advice = new URL(/class="quick-whatsapp" href="([^"]+)"/.exec(html)[1]).searchParams.get("text");
    assert.match(advice, /ich brauche Beratung/);
    assert.doesNotMatch(advice, /Paket|Ceramic|Termin/);
    const formCard = html.slice(html.indexOf("data-booking-form"), html.indexOf("</section>", html.indexOf("data-booking-form")));
    assert.match(formCard, /href="#rundum-anfrage"[^>]*aria-controls="rundum-formular">Rundum-Service ohne Paketwahl/);
    assert.match(formCard, /class="h3 h3--lg chrome" id="buchung-heading"[^>]*>Jetzt Termin anfragen/);
    assert.match(formCard, /class="quick-request" href="#paket-formular"[^>]*aria-controls="paket-formular">Jetzt Termin anfragen/);
    assert.match(formCard, /class="quick-whatsapp"[^>]*target="_blank" rel="noopener noreferrer"[^>]*>Brauche Beratung <span>· WhatsApp/);
    assert.match(formCard, /Rundum-Service ohne Paketwahl.*<legend>Fahrzeugklasse<\/legend>.*class="quick-request".*<\/a><a class="quick-whatsapp"/s);
    const pickup = formCard.indexOf("Abholung gewünscht?");
    assert.ok(pickup >= 0 && pickup < formCard.indexOf('id="paket-formular"'));
    assert.match(text(formCard), /zu Hause oder am Arbeitsplatz/);
    assert.doesNotMatch(text(html), /\b(?:Sie|Ihr|Ihnen)\b/);
  }
});

test("both home variants render one conversion flow and an accessible location choice", () => {
  const { DarkHome } = loadDarkHome();
  const { RegionalHomeDetails } = evaluate("components/regional-home-details.tsx", {
    "@tanstack/react-router": {
      Link: ({ to, params, hash, hashScrollIntoView: _scroll, children, ...props }) =>
        React.createElement("a", { ...props, href: routeHref(to, params, hash) }, children),
    },
    "@/data/site": siteData,
    "@/data/workshop-hours": workshopHours,
    "@/data/home-location": homeLocation,
    "@/lib/booking-anchor-focus": { BOOKING_JUMP: false, focusBookingHeading: () => {} },
  });
  const { FullService } = evaluate("components/full-service.tsx", {
    "@tanstack/react-router": {
      Link: ({ to, hash, hashScrollIntoView: _scroll, children, ...props }) =>
        React.createElement("a", { ...props, href: `${to}#${hash}` }, children),
    },
    "lucide-react": lucide,
    "@/lib/booking-anchor-focus": { BOOKING_JUMP: {}, focusBookingHeading: () => {} },
  });
  const { HomePage } = evaluate("components/home-page.tsx", {
    "@/lib/page-schema": pageSchema,
    "@/lib/json-ld": jsonLd,
    "@/lib/seo": seo,
    "@/data/home-copy": homeCopy,
    "@/components/dark/dark-home": { DarkHome },
    "@/components/website-studio-content": { WebsiteStudioContent: () => null },
    "@/components/regional-home-details": { RegionalHomeDetails },
    "@/components/full-service": { FullService },
    "@/data/home-location": homeLocation,
  });
  for (const location of ["horb", "lossburg"]) {
    const html = render(HomePage, { location });
    assertPackageCardCatalog(html.match(/<div class="prows sh-pk__grid">(.*?)<p class="sh-pk__note">/s)?.[1]);
    const booking = html.slice(html.indexOf('id="buchung"'), html.indexOf("</section>", html.indexOf('id="buchung"')));
    assert.ok(text(booking).includes(workshopHours.workshopCopy.booking));
    assert.equal(text(html).includes("Warum White-Gloss Detailing in Horb am Neckar?"), location === "horb");
    assert.ok(text(html).includes(workshopHours.workshopCopy.compact));
    assert.ok(text(html).includes(workshopHours.workshopCopy.pickup));
    assert.doesNotMatch(html, /class="loc__status">Geöffnet</);
    assert.equal((html.match(/<h1(?:\s|>)/g) ?? []).length, 1);
    assert.equal((html.match(/<div class="reel__chapter/g) ?? []).length, 2);
    // The same slogan is read once with JavaScript or plain server HTML.
    assert.match(html, /<div class="mq" lang="en"><div class="mq__t" data-mq="">No Compromise\. Only Results\.<span aria-hidden="true" data-slogan-copy=/);
    assert.doesNotMatch(html, /ribbon__toggle|headlight-wide/, "The former headlight block is gone");
    const videos = html.match(/<video\b[^>]*>/gi) ?? [];
    assert.equal(videos.length, 1, "Die Startseite enthält nur den Kundenfilm.");
    assert.match(videos[0], /src="\/videos\/white-gloss-showcase\.mp4"/);
    assert.match(videos[0], /poster="\/videos\/white-gloss-showcase\.webp"/);
    assert.match(videos[0], / playsinline=""/i);
    assert.match(videos[0], / webkit-playsinline=""/);
    assert.match(videos[0], / preload="metadata"/);
    assert.doesNotMatch(videos[0], /autoplay/i);
    assert.doesNotMatch(html, /customer-(beading|interior|exterior)\.(mp4|webm)/);
    assert.equal((html.match(/id="buchung"/g) ?? []).length, 1);
    assert.equal((html.match(/id="ablauf"/g) ?? []).length, 1);
    assert.equal((html.match(/id="abholung"/g) ?? []).length, 1);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(ids.length, new Set(ids).size, "Anchors must be unique.");
    // Both locations share the full homepage structure (owner request 28.11.2026).
    for (const id of ["top", "full-service", "preise", "ergebnisse", "ablauf", "leistungen", "standorte", "abholung", "buchung"])
      assert.ok(ids.includes(id), `${location}: missing section #${id}`);
    // Sandbox order (owner request 15.12.2026): story first, the booking form closes the page.
    const order = ["top", "bewertungen", "ablauf", "ergebnisse", "preise", "standorte", "full-service", "leistungen", "abholung", "buchung"];
    for (let i = 1; i < order.length; i++)
      assert.ok(html.indexOf(`id="${order[i - 1]}"`) < html.indexOf(`id="${order[i]}"`), `${location}: #${order[i - 1]} before #${order[i]}`);
    assert.match(text(html), /★★★★★ 4,9 von 5 · 22 Google-Bewertungen/);
    assert.doesNotMatch(html, /Erfahrungen unserer Kunden|Wir können nicht unabhängig überprüfen/);
    assert.match(html, /aria-pressed="true">Signature/);
    assert.match(html, /aria-pressed="true">Kompakt/);
    assert.match(html, /ab 379\s€<small>inkl\. 19 % MwSt\./);
    const home = location === "horb" ? "/" : "/freudenstadt-lossburg";
    assert.ok(html.includes(`href="${home}#rundum-anfrage"`), `${location}: Rundum link stays on the location page`);
    const switcher = /<nav[^>]*aria-label="Standort wählen"[^>]*>([\s\S]*?)<\/nav>/.exec(html)?.[1];
    assert.ok(switcher);
    assert.match(switcher, /href="\/"/);
    assert.match(switcher, /href="\/freudenstadt-lossburg"/);
    assert.match(switcher, /Neueröffnung 1\. Januar 2027/);
    const current = /<a[^>]*aria-current="page"[^>]*>([\s\S]*?)<\/a>/.exec(switcher)?.[1];
    assert.match(text(current), location === "horb" ? /Horb am Neckar/ : /Loßburg \(Kreis Freudenstadt\)/);
    if (location === "lossburg") {
      assert.match(new URL(/class="quick-whatsapp" href="([^"]+)"/.exec(html)[1]).searchParams.get("text"), /Standort: Loßburg/);
      assert.match(text(html), /Abholung in Freudenstadt/);
      assert.match(text(html), /Abholung in Loßburg/);
      assert.match(text(html), /Werkstatt in Loßburg ab/);
      assert.match(html, /data-opening-badge/);
      assert.ok(html.indexOf('id="standorte"') < html.indexOf('id="eroeffnung"'));
      assert.ok(html.indexOf('id="eroeffnung"') < html.indexOf('id="full-service"'));
      assert.match(html, /data-hero-cta="booking" href="\/freudenstadt-lossburg#buchung">Termin vorab anfragen/);
      assert.match(html, /data-hero-cta="pickup" href="\/abholservice\/lossburg">Abholung vor Eröffnung anfragen/);
      const opening = html.slice(html.indexOf('id="eroeffnung"'), html.indexOf('id="full-service"'));
      assert.match(opening, /href="\/freudenstadt-lossburg#buchung">Termin in Loßburg vorab anfragen/);
      assert.match(opening, /href="\/abholservice\/lossburg">Abholung vor Eröffnung anfragen/);
      assert.match(text(opening), /Der Hol- und Bringservice ist ab Signature kostenlos/);
      assert.match(text(opening), /Am Neujahrstag ist geschlossen/);
    } else {
      assert.doesNotMatch(html, /data-opening-badge|id="eroeffnung"/);
      assert.match(html, /data-hero-cta="pickup" href="#ablauf">Hol- &amp; Bringservice entdecken/);
    }
    const business = JSON.parse(/<script type="application\/ld\+json">([^<]+)<\/script>/.exec(html)?.[1]);
    const locations = business["@graph"].filter((item) => item["@type"] === "AutomotiveBusiness");
    assert.equal(locations.length, 1);
    const publishers = business["@graph"].filter((item) => item["@id"] === pageSchema.businessId);
    assert.equal(publishers.length, 1);
    const [publisher] = publishers;
    assert.equal(publisher.aggregateRating, undefined);
    for (const slug of ["classic", "signature", "ceramic"]) assert.ok(html.includes(`href="/pakete/${slug}${location==="lossburg"?"?standort=lossburg":""}"`));
    assert.match(text(html), /Hauptstraße 45, 72290 Loßburg/);
    assert.match(text(html), /Tiefgarage unter dem Kasino/);
    if (location === "lossburg") {
      const branch = locations[0];
      assert.equal(publisher["@type"], "Organization");
      assert.equal(publisher.department["@id"], branch["@id"]);
      assert.equal(branch.aggregateRating, undefined);
      assert.equal(branch["@id"], `${siteData.site.origin}/freudenstadt-lossburg#betrieb`);
      assert.equal(branch.address.streetAddress, "Hauptstraße 45");
      assert.equal(branch.address.postalCode, "72290");
      assert.equal(branch.address.addressLocality, "Loßburg");
      assert.equal(branch.branchOf["@id"], publisher["@id"]);
      assert.equal(branch.geo, undefined);
      assert.deepEqual(branch.openingHoursSpecification, [{
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [...siteData.openingHours[0].dayOfWeek],
        opens: "09:00", closes: "17:00", validFrom: "2027-01-01",
      }]);
      assert.match(branch.description, /Das Büro bleibt in Horb am Neckar/);
      assert.equal(business["@graph"].find((item) => item["@type"] === "Service").provider["@id"], branch["@id"]);
    } else {
      assert.equal(locations[0].address.addressLocality, "Horb am Neckar");
      assert.equal(locations[0]["@id"], publisher["@id"]);
      assert.equal((text(html).match(/Autoaufbereitung/g) ?? []).length, 1);
      assert.match(text(html), /Autoaufbereitung in Horb/);
      const section = /<section[^>]*id="standorte"[^>]*>([\s\S]*?)<\/section>/.exec(html)[1];
      assert.match(section, /href="\/freudenstadt-lossburg">Standort Loßburg/);
      assert.match(section, /href="\/kontakt">Kontakt &amp; Anfahrt/);
    }
    const schemas = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)]
      .flatMap(([, value]) => { const obj = JSON.parse(value); return obj["@graph"] ?? [obj]; });
    const faq = schemas.filter((s) => s["@type"] === "FAQPage");
    assert.equal(faq.length, 1);
    assert.equal(faq[0].mainEntity.length, location === "lossburg" ? 4 : 3);
    const visible = text(html.replace(/<script[^>]*>[\s\S]*?<\/script>/g, ""));
    for (const question of faq[0].mainEntity) {
      assert.ok(visible.includes(question.name));
      assert.ok(visible.includes(question.acceptedAnswer.text));
    }
    const pages = business["@graph"].filter((item) => item["@type"] === "WebPage");
    assert.equal(pages.length, 1, `${location}: one WebPage for the rendered location`);
    const [page] = pages;
    const canonical = `${siteData.site.origin}${home}`;
    assert.equal(page["@id"], `${canonical}#webpage`);
    assert.equal(page.url, canonical);
    if (location === "lossburg") {
      assert.match(page.name, /Loßburg/);
      assert.match(page.description, /Neueröffnung 1\.1\.2027/);
      assert.doesNotMatch(page.description, /Mitte\s+Januar/);
    } else {
      assert.match(page.name, /Horb am Neckar/);
      assert.match(page.description, /Fahrzeugaufbereitung Horb am Neckar/);
      assert.match(page.description, /Hol- und Bringservice/);
      assert.match(page.description, /ab 169 €/);
      assert.match(page.description, /4,9 von 5 Sternen/);
      assert.doesNotMatch(page.description, /Neueröffnung|Mitte\s+Januar/);
    }
    assert.equal(page.publisher["@id"], publisher["@id"]);
  }
});

test("Loßburg keeps the confirmed public opening and does not change Horb request notes", () => {
  assert.equal(homeLocation.lossburgLocation.opening, "1. Januar 2027");
  assert.equal(homeLocation.workshopOpeningRequestNote("lossburg"), "Standort: Loßburg (Neueröffnung 1. Januar 2027)");
  assert.equal(homeLocation.workshopOpeningRequestNote("horb"), "");
  assert.equal(homeLocation.workshopOpeningRequestNote(undefined), "");
  assert.match(homeLocation.lossburgHandoverNote, /nach bestätigtem Termin: Tiefgarage unter dem Kasino/);
  const publicCopy = readFileSync(new URL("../public/llms.txt", import.meta.url), "utf8");
  assert.equal((publicCopy.match(/Neueröffnung 1\. Januar 2027/g) ?? []).length, 2);
  assert.doesNotMatch(publicCopy, /Mitte\s+Januar 2027|zweiter Standort/i);
  assert.match(publicCopy, /No Compromise\. Only Results\./);
  assert.match(publicCopy, /★★★★★ 4,9 von 5 · 22 Google-Bewertungen/);
  assert.match(publicCopy, /Hauptstraße 45, 72290 Loßburg/);
  assert.match(publicCopy, /Das Büro bleibt in Horb am Neckar/);
  assert.match(publicCopy, /Fahrzeugannahme .* in Horb und Loßburg möglich/);
  assert.match(publicCopy, /Wir starten morgens in Horb am Neckar/);
});

test("mobile navigation and the closed contact dialog preserve booking and contact targets in SSR", () => {
  const choice = evaluate("components/booking-choice.ts", { "@/data/site": siteData, "@/data/offer-facts": offerFacts });
  const citySeo = evaluate("lib/city-seo.ts", {
    "./city-logistics.ts": cityLogistics,
    "@/data/site": siteData, "@/lib/page-schema": pageSchema, "@/lib/seo": seo,
  });
  for (const [pathname, destination, whatsapp] of [
    ["/", "/", choice.quickQuote({ packageId: "premium", classId: "kompakt" }, false).whatsapp],
    ["/freudenstadt-lossburg", "/freudenstadt-lossburg", choice.quickQuote({ packageId: "premium", classId: "kompakt" }, true).whatsapp],
    ["/abholservice/nagold", "/", citySeo.whatsappForCity("Nagold")],
    ["/preise", "/", siteData.site.whatsapp],
  ]) {
    const { WhatsAppFloat } = evaluate("components/whatsapp-float.tsx", {
      "@tanstack/react-router": {
        useRouterState: ({ select }) => select({ location: { pathname } }),
        Link: ({ to, hash, hashScrollIntoView: _scroll, activeOptions: _options, ...props }) =>
          React.createElement("a", { ...props, href: routeHref(to, undefined, hash) }),
      },
      "@/data/site": siteData,
      "@/lib/city-seo": citySeo,
      "@/lib/booking-anchor-focus": { BOOKING_JUMP: false, focusBookingHeading: () => {} },
      "./booking-choice": choice,
      "./icons": evaluate("components/icons.tsx", {}),
    });
    const html = render(WhatsAppFloat);
    const bar = html.match(/<nav class="mobile-contact"[^>]*>(.*?)<\/nav>/s)?.[1];
    assert.ok(bar);
    assert.deepEqual(Array.from(bar.matchAll(/<(button|a)\b[^>]*>(.*?)<\/\1>/gs), (match) => text(match[2])),
      ["Menü", "Termin", "Kontakt"]);
    assert.ok(bar.includes(`href="${destination}#buchung"`));
    assert.match(bar, /aria-controls="wgt-menu"/);
    assert.match(bar, /aria-controls="mobile-contact-options"/);
    const contact = html.match(/<dialog id="mobile-contact-options"[^>]*>.*?<\/dialog>/s)?.[0];
    assert.ok(contact);
    assert.doesNotMatch(contact, /<dialog[^>]*\sopen\b/);
    for (const label of ["White-Gloss Detailing", "Lars Hägele", "Anrufen", "0152 33540284", "WhatsApp"]) {
      assert.ok(text(contact).includes(label), label);
    }
    assert.deepEqual(Array.from(contact.matchAll(/href="([^"]+)"/g), (match) => match[1].replaceAll("&amp;", "&")),
      ["tel:+4915233540284", whatsapp]);
  }
});

test("Trennstellen in Titeln verändern weder Text noch Suchbegriffe", () => {
  const { heroText } = evaluate("components/hero-text.tsx", {});
  for (const title of [
    "Fahrzeugaufbereitung mit Abholung in Freudenstadt",
    "Allgemeine Geschäftsbedingungen.",
    "Lackdickenmessung in Horb vor jeder Politur",
    "Geruchsneutralisation mit Ozon",
  ]) {
    const html = renderToStaticMarkup(React.createElement("h1", null, heroText(title)));
    assert.match(html, /<span class="wg-break" aria-hidden="true"><\/span>/);
    assert.equal(text(html), title);
    assert.ok(!html.includes("\u00ad"));
  }
  assert.equal(heroText("Der Lack im Streiflicht."), "Der Lack im Streiflicht.");
});
