#!/usr/bin/env node
/**
 * Read-only source guard for a visual-only redesign. No server or build needed.
 *
 * It compares the working tree with a Git commit, not with snapshots silently
 * updated by the build. Source checks complement (and do not replace) rendered
 * CI checks: CSS visibility, live CMS content and runtime layout need a browser.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import rundumContentApproval from "./rundum-content-approval.json" with { type: "json" };

export const DESIGN_BASE = "db305e3c190cf53a0213c90ea3e788625ece091d";
// PR #327 was approved and merged after the visual redesign. Its immutable
// source snapshot replaces the copy baseline for exactly these two files;
// it is not an exemption from comparing their new content and metadata.
const approvedBookingBaseline = Object.freeze({
  commit: "6daf3fc01834e94720ef4834f36e0534dfc93aaa",
  pullRequest: 327,
  pullRequestUrl: "https://github.com/White-Gloss/glanz-buchung-meister/pull/327",
});
export const APPROVED_SOURCE_BASELINES = Object.freeze({
  "src/components/configurator.tsx": approvedBookingBaseline,
  "src/routes/danke.tsx": approvedBookingBaseline,
});
// Explicitly approved CTA wording; these replace one literal each, not the
// file's source baseline. Other occurrences and all SEO/link checks remain.
export const APPROVED_CTA_LABELS = Object.freeze({
  "src/components/site-chrome.tsx": Object.freeze({
    className: "header-film-booking", before: "Termin anfragen", after: "Jetzt Termin anfragen",
  }),
  "src/components/scroll-film-hero.tsx": Object.freeze({
    className: "scroll-film-cta", before: "Fahrzeug verwandeln lassen", after: "Jetzt Termin anfragen",
  }),
});
// These exact Git blobs cover the November 14 SEO update; advanced 30.11.2026 for the
// operator-approved SEO task (branch vibe/seo-sandbox-e75b81): JSON-LD in <head>,
// top-level service/city URLs with 301 mapping, per-page metadata, image attributes. All other sources
// keep their original design or booking baselines. Hash the file locally so
// the check also works with a shallow GitHub checkout and squash merges.
export const APPROVED_SEO_BLOBS = Object.freeze({
  // 30.11.2026 SEO-Task: Abholort-Pfad auf /fahrzeugaufbereitung-[ort] umgestellt.
  "src/data/search-watchlist.ts": "18493c0f95edf92c95b48e5d874eafca8b8ade8e",
  // November 18: public du address, one hero action, package numbering,
  // Horb distance copy and the external name White-Gloss Detailing.
  // Files also listed in the Rundum approval keep that semantic delta;
  // these pins cover every other reviewed public and SEO source.
  "src/components/booking-status.tsx": "3ea2dede5d2a7e56bf3f42e3e1f5d5e34d064e93",
  "src/components/city-landing.tsx": "dd3db6df773b718ff82aaf4e7256119cf06f5476",
  "src/components/compare-slider.tsx": "c412455434d8330d4c86e40ee4f595ed653e98ee",
  "src/components/configurator.tsx": "0ae4ab51bc485846db76b6287c5727f6411616ff",
  "src/components/consent-banner.tsx": "b955cd31f63130fb4cff7d5722e179920be24c2e",
  "src/components/customer-video-gallery.tsx": "8317df4f3c9e283a2078ce4d1e95275af6145a9a",
  // November 26: owner-requested Google customer stories, with official share links.
  "src/components/google-reviews.tsx": "9a9d378e93ae53f4cc726aa1fe61e46ffdfccece",
  "src/components/lazy-google-reviews.tsx": "4985026e22a5c7bf81e5b9e196c0beed4b43cb06",
  "src/components/lazy-configurator.tsx": "2e1849b66392f02c2d985a1637d4f28dc26e8dfd",
  "src/components/not-found.tsx": "d51d876dacc59d458fdf2352e227fc3012e9ae07",
  "src/components/package-showcase.tsx": "1b581f66949db7302e259e9b38c0831c9f1eb19c",
  "src/components/photo-inquiry.tsx": "7725bca81ff7014ceb9c59e5045c5b5862dc98ee",
  "src/components/scroll-film-hero.tsx": "22dd7d41339d72c84788cc437e381a6bb6890665",
  "src/components/site-chrome.tsx": "32364402f57286d7399566054bf4e72fc1991951",
  "src/components/website-studio.tsx": "33cc6b97e51f52e72ff891778811febf2d591dde",
  "src/components/whatsapp-photo-cta.tsx": "3704cf1c778940e396cbf4fb5da6de766c724b1e",
  "src/components/workshop-map.tsx": "7f2ecb4c0d7ccb3c6acfcc916125642ad84f5d9f",
  // November 26: FAQ/editorial additions and owner-requested panel/partner explanations.
  "src/data/editorial-guides.json": "0f7a73327fcdd0571fdb66a8d4cee5ae9f328cb7",
  "src/data/review-links.json": "07399789ba5aac7f36e52ae45293fb83f7bfe2e7",
  "src/data/ratgeber.ts": "8980c307cc8d0792cc72732c815a53f66b9a4739",
  "src/data/site.ts": "90bc2dc46ed683d2739cb509b09c858ad865bfb9",
  "src/lib/article-navigation.ts": "fdce84a10deab3ca061662ae973905cf7b76d802",
  "src/lib/city-copy.ts": "0ffcde4f646a6976be1a91895af556b495088983",
  "src/lib/city-logistics.ts": "cc8c8062b074b9979b99a39a00efe6c9a9534a9b",
  "src/lib/seo-intents.ts": "6baddb16860d260c6ea797cb6aaa76f947e9ab7d",
  "src/lib/seo.ts": "df0dac4f55c771a67f7870d3779d55744d44e433",
  "src/routes/abholservice.index.tsx": "0319fb7859ce2ca0ed76efb600a215623071bc5c",
  "src/routes/agb.tsx": "b7c8e3d55a45ed6bb3998c28aeb07550841524eb",
  "src/routes/auftragsstatus.tsx": "0a156a04e81fa47a3988dc3926c05c29c964c341",
  // Navigation targets and section labels only; wording and pageHead unchanged.
  "src/routes/b2b.tsx": "e2e9bfecc1bb149bb4093068a7bc926e66dc0fe5",
  "src/routes/barrierefreiheit.tsx": "4b55056195f54ada1eb43c3700be72e58d44d57b",
  "src/routes/danke.tsx": "4c9357017fed3ded9576661cca066e3816fbe29e",
  "src/routes/datenloeschung.tsx": "5d7ed089ce2e5261bce7d65ea2dddfd897f3999b",
  // Hostinger/privacy update inherited unchanged from origin/main (88b70c3).
  "src/routes/datenschutz.tsx": "1b27b4f84163149ab82d225bf028a1ef0498267d",
  "src/routes/fahrzeug-zustand.tsx": "bedd60f3e73d284d1ebce3ffe8eaba90e49b42bf",
  "src/routes/faq.tsx": "26a0bcdaf0af8def767e7b867e5ca0e518b18d70",
  "src/routes/galerie.tsx": "da05c4356e6984e015ddde18686584601ed0b974",
  "src/routes/impressum.tsx": "f1b104d7c3dcce02d762abe2b608f740d4aef354",
  "src/routes/index.tsx": "19d4b7c346f476f8481e0bb373de421906cd39bd",
  "src/routes/kontakt.tsx": "1b32f3b9642ec53f8235f096bdb4eecd6e20f2cc",
  "src/routes/leistungen.$slug.$city.tsx": "045b932be0bc1818799cf1893315de4b591793e3",
  "src/routes/leistungen.$slug.index.tsx": "5077ede79d1bb641e7beaeeb260523de833c247f",
  "src/routes/leistungen.index.tsx": "3f2d39bf4c2e1f3486c70fd955afffebaa31eb3b",
  "src/routes/luxusfahrzeuge.tsx": "56a11cb7a8c521fa681599bc05ba5ba287dd00e4",
  "src/routes/preise.tsx": "a52430a149757ca5a6563b237ef3c1b6ccff9449",
  "src/routes/qualitaet.tsx": "d65673bb27492812e30b3359b51f5f9a0a743e69",
  "src/routes/ratgeber.$slug.tsx": "049919f9ef00b9e4dda4f7f52e982cf111d92381",
  "src/routes/ratgeber.index.tsx": "68644cd33c4ced88030234d371d82c43c178cb7e",
  "src/routes/ueber-uns.tsx": "f09b09286d26e93720e0034d0f73828a4b539e1b",
  "src/routes/widerruf.tsx": "66621d31a30e395b984f8a0a86079aaaececcff7",
});

// Reviewed public sources for the November 22 homepage, regional entry and
// shared booking change; updated for the explicit November 23 owner request
// (docs/homepage-ux-2026-11-23.md). Exact bytes protect new files that were absent
// at the original redesign baseline. No additional Git history is needed.
const APPROVED_HOME_BLOBS = Object.freeze({
  "src/components/deferred-package-photo.tsx": "d82763c73e2a8a4eaaa46687cb631cfcfbf0a571",
  "src/components/city-landing.tsx": "dd3db6df773b718ff82aaf4e7256119cf06f5476",
  "src/components/city-regional-service.tsx": "81b8487d1a11897c923cae36c87c797ec7f9d8cf",
  "src/components/customer-video-gallery.tsx": "8317df4f3c9e283a2078ce4d1e95275af6145a9a",
  "src/components/home-booking.tsx": "32e0a0d8591c554dbd6bfd315b288ab91e0ee9f3",
  "src/components/home-process.tsx": "ef2d188275880831c56d7cf9fa925ff103653cbf",
  "src/components/lazy-rundum-inquiry.tsx": "5d59095e9e985a6e1de6a2164e3c17c477f2bce1",
  "src/components/media-rail.tsx": "eea74893c74a9e60c4704df77d6eec2ee1ca0b3e",
  "src/components/package-showcase.tsx": "1b581f66949db7302e259e9b38c0831c9f1eb19c",
  "src/components/results-teaser.tsx": "e83305034ab50f33bb98a029c89db5fa8b5c0f0d",
  "src/components/review-showcase.tsx": "724fa4e9b460a614370d335bf7acfe2098950159",
  // November 24 owner request: improve the second scroll-film chapter.
  // See docs/homepage-cinematic-2026-11-24.md; all other content pins remain.
  "src/components/scroll-film-hero.tsx": "22dd7d41339d72c84788cc437e381a6bb6890665",
  // November 25 owner request: Dark-Edition template header, menu and footer;
  // phase 2 the same day wraps subpages in the template root (.wgt-page);
  // the wrapper element stays stable across routes so pages never remount.
  // See docs/homepage-dark-edition-2026-11-25.md.
  "src/components/site-chrome.tsx": "32364402f57286d7399566054bf4e72fc1991951",
  "src/components/website-studio.tsx": "33cc6b97e51f52e72ff891778811febf2d591dde",
  "src/data/home-copy.ts": "f829b684e32560fbde054e7e4405568036b5ca82",
  "src/data/site.ts": "90bc2dc46ed683d2739cb509b09c858ad865bfb9",
  "src/data/sitemap-static.xml": "58aebb61fc1fb59dd8ce8dd0c1eb6621de752140",
  "src/lib/city-copy.ts": "0ffcde4f646a6976be1a91895af556b495088983",
  "src/lib/city-logistics.ts": "cc8c8062b074b9979b99a39a00efe6c9a9534a9b",
  "src/routes/index.tsx": "19d4b7c346f476f8481e0bb373de421906cd39bd",
  "src/routes/leistungen.$slug.$city.tsx": "045b932be0bc1818799cf1893315de4b591793e3",
  "src/lib/seo-intents.ts": "6baddb16860d260c6ea797cb6aaa76f947e9ab7d",
  // November 25 owner request: homepage rebuilt on the Dark-Edition template.
  "src/components/home-page.tsx": "7435d3a8a56544514bccfecccd74032945ff0671",
  "src/data/home-location.ts": "dd629a7bd2176127c5907cac0d5f92cb68152a23",
  "src/components/lazy-configurator.tsx": "2e1849b66392f02c2d985a1637d4f28dc26e8dfd",
});

// November 27: the operator requested corrections after a crawl of all public
// pages. The reviewed changes and evidence are documented in
// docs/site-audit-remediation-2026-11-27.md. Exact blobs keep the content guard
// active for these sources; every unrelated source retains its previous pin.
const APPROVED_SITE_AUDIT_BLOBS = Object.freeze({
  "src/components/city-landing.tsx": "dd3db6df773b718ff82aaf4e7256119cf06f5476",
  "src/components/dark/dark-home.tsx": "54aa36e359472ea53e351a7f6e3f806367a11d16",
  "src/components/home-page.tsx": "7435d3a8a56544514bccfecccd74032945ff0671",
  "src/components/regional-home-details.tsx": "a2377e1628c06789755592991047c802190a0c9c",
  "src/components/review-showcase.tsx": "724fa4e9b460a614370d335bf7acfe2098950159",
  "src/components/reviews-spotlight.tsx": "6e09e3867ae99a35a7899a4de18686f00aaa66f9",
  "src/data/home-location.ts": "dd629a7bd2176127c5907cac0d5f92cb68152a23",
  "src/data/site.ts": "90bc2dc46ed683d2739cb509b09c858ad865bfb9",
});

// The requested subpage redesign moves existing copy into shared components.
// Each entry locks the reviewed implementation, including the four metadata
// fields split out of editorial-guides.json. See docs/unterseiten-2026-11-27.md.
const APPROVED_SUBPAGE_BLOBS = Object.freeze({
  "src/components/before-after-slider.tsx": "50fd54034216e8e6e4f8a61a7313084f8d75c1f6",
  "src/components/city-landing.tsx": "dd3db6df773b718ff82aaf4e7256119cf06f5476",
  // Mount later steps on first use. All copy and the visited form match revision 1d605b6.
  "src/components/configurator.tsx": "0ae4ab51bc485846db76b6287c5727f6411616ff",
  "src/components/customer-video-gallery.tsx": "8317df4f3c9e283a2078ce4d1e95275af6145a9a",
  "src/components/dark/dark-chrome.tsx": "550f83ddbe3724587ca91584299d89e068ecca9f",
  "src/components/full-service.tsx": "4055c88b9ef15615ae74e394aea0e8575895c61d",
  "src/components/home-page.tsx": "7435d3a8a56544514bccfecccd74032945ff0671",
  "src/components/legal-document.tsx": "c627515179afda0c91fea634784e8c01123db47a",
  "src/components/not-found.tsx": "d51d876dacc59d458fdf2352e227fc3012e9ae07",
  "src/components/page-hero.tsx": "30a5769b3b5651839f3297fd03b01b77f1718873",
  "src/components/photo-inquiry.tsx": "7725bca81ff7014ceb9c59e5045c5b5862dc98ee",
  "src/components/regional-home-details.tsx": "a2377e1628c06789755592991047c802190a0c9c",
  "src/components/results-teaser.tsx": "e83305034ab50f33bb98a029c89db5fa8b5c0f0d",
  "src/components/rundum-service-form.tsx": "818bbe4c808c435455a439ce20ad75f62239a618",
  "src/components/service-sections.tsx": "b9fef29a5aca35cea9b971bca63501e80d88a764",
  "src/data/customer-videos.ts": "da0f25cfa4912298b1aa2384ca76bddc4498b625",
  "src/data/editorial-guides.json": "0f7a73327fcdd0571fdb66a8d4cee5ae9f328cb7",
  "src/data/editorial-head.json": "b3aae66745e99c8cc978fcbe8b1a5c7d57b07a7c",
  "src/lib/seo.ts": "df0dac4f55c771a67f7870d3779d55744d44e433",
  "src/routes/__root.tsx": "df3d24593d9dac530ff6c8118e3e1d84d8a9a647",
  "src/routes/abholservice.$city.tsx": "8d7240e827fed8384046ae5f5bc7cc1e5796fb0b",
  "src/routes/abholservice.index.tsx": "0319fb7859ce2ca0ed76efb600a215623071bc5c",
  "src/routes/agb.tsx": "b7c8e3d55a45ed6bb3998c28aeb07550841524eb",
  "src/routes/auftragsstatus.tsx": "0a156a04e81fa47a3988dc3926c05c29c964c341",
  "src/routes/b2b.tsx": "e2e9bfecc1bb149bb4093068a7bc926e66dc0fe5",
  "src/routes/barrierefreiheit.tsx": "4b55056195f54ada1eb43c3700be72e58d44d57b",
  "src/routes/datenloeschung.tsx": "5d7ed089ce2e5261bce7d65ea2dddfd897f3999b",
  "src/routes/faq.tsx": "26a0bcdaf0af8def767e7b867e5ca0e518b18d70",
  "src/routes/galerie.tsx": "da05c4356e6984e015ddde18686584601ed0b974",
  "src/routes/impressum.tsx": "f1b104d7c3dcce02d762abe2b608f740d4aef354",
  "src/routes/kontakt.tsx": "1b32f3b9642ec53f8235f096bdb4eecd6e20f2cc",
  "src/routes/leistungen.$slug.$city.tsx": "045b932be0bc1818799cf1893315de4b591793e3",
  "src/routes/leistungen.$slug.index.tsx": "5077ede79d1bb641e7beaeeb260523de833c247f",
  "src/routes/leistungen.index.tsx": "3f2d39bf4c2e1f3486c70fd955afffebaa31eb3b",
  "src/routes/luxusfahrzeuge.tsx": "56a11cb7a8c521fa681599bc05ba5ba287dd00e4",
  "src/routes/preise.tsx": "a52430a149757ca5a6563b237ef3c1b6ccff9449",
  "src/routes/qualitaet.tsx": "d65673bb27492812e30b3359b51f5f9a0a743e69",
  "src/routes/ratgeber.$slug.tsx": "049919f9ef00b9e4dda4f7f52e982cf111d92381",
  "src/routes/ratgeber.index.tsx": "68644cd33c4ced88030234d371d82c43c178cb7e",
  "src/routes/ueber-uns.tsx": "f09b09286d26e93720e0034d0f73828a4b539e1b",
  "src/routes/widerruf.tsx": "66621d31a30e395b984f8a0a86079aaaececcff7",
});

// November 27 owner request: new partner services page (Folierung, Dellen
// drücken, Lackierarbeiten, Smart Repair) linked from menu, footer, homepage
// and the service overview. Only links and the new tile were added; all
// existing copy stays. See docs/folierung-smart-repair-2026-11-27.md.
// Second update (27.11.2026): /folierung SEO page, menu/footer links and the
// homepage partner block, two Ratgeber articles on Folierung, and the premium
// landing pages /lackierarbeiten, /dellen-druecken and /smart-repair. Owner decision:
// /dellen-hagelschaden and /leistungen/smart-repair redirect (301) to /dellen-druecken
// (seo-policy consolidatedPaths/consolidatedServices); links updated site-wide.
// See docs/folierung-2026-11-27.md.
const APPROVED_PARTNER_SERVICES_BLOBS = Object.freeze({
  "src/components/dark/dark-chrome.tsx": "550f83ddbe3724587ca91584299d89e068ecca9f",
  "src/components/dark/dark-home.tsx": "54aa36e359472ea53e351a7f6e3f806367a11d16",
  "src/components/full-service.tsx": "4055c88b9ef15615ae74e394aea0e8575895c61d",
  "src/data/sitemap-static.xml": "58aebb61fc1fb59dd8ce8dd0c1eb6621de752140",
  "src/lib/seo-intents.ts": "6baddb16860d260c6ea797cb6aaa76f947e9ab7d",
  "src/routes/leistungen.index.tsx": "3f2d39bf4c2e1f3486c70fd955afffebaa31eb3b",
  "public/llms.txt": "39f889f87711ae0c6c28d834635fdd681e826d78",
  "src/data/editorial-guides.json": "0f7a73327fcdd0571fdb66a8d4cee5ae9f328cb7",
  "src/routes/leistungen.$slug.$city.tsx": "045b932be0bc1818799cf1893315de4b591793e3",
  "src/routes/leistungen.$slug.index.tsx": "5077ede79d1bb641e7beaeeb260523de833c247f",
  "src/routes/ratgeber.$slug.tsx": "049919f9ef00b9e4dda4f7f52e982cf111d92381",
  "src/routes/ueber-uns.tsx": "f09b09286d26e93720e0034d0f73828a4b539e1b",
  "src/lib/seo-policy.ts": "2d7b421b4aa6281af44431b9a27937ad38fca4da",
  "src/routes/dellen-hagelschaden.tsx": "c023db13858ba444fe446ecd3ae66ef884fff8b1",
  "src/routes/luxusfahrzeuge.tsx": "56a11cb7a8c521fa681599bc05ba5ba287dd00e4",
  "src/components/city-landing.tsx": "dd3db6df773b718ff82aaf4e7256119cf06f5476",
  "src/components/city-regional-service.tsx": "81b8487d1a11897c923cae36c87c797ec7f9d8cf",
});

// November 28 owner request: Loßburg as second full location (opening mid-January
// 2027, address follows), smooth anchor jumps below the fixed header and dark text on
// light buttons. Facts confirmed by the owner; see docs/lossburg-standort-2026-11-28.md.
const APPROVED_LOSSBURG_BLOBS = Object.freeze({
  "src/components/city-regional-service.tsx": "81b8487d1a11897c923cae36c87c797ec7f9d8cf",
  "src/data/site.ts": "90bc2dc46ed683d2739cb509b09c858ad865bfb9",
  "src/lib/city-copy.ts": "0ffcde4f646a6976be1a91895af556b495088983",
  "src/lib/seo-intents.ts": "6baddb16860d260c6ea797cb6aaa76f947e9ab7d",
  "src/components/home-page.tsx": "7435d3a8a56544514bccfecccd74032945ff0671",
  "src/data/home-location.ts": "dd629a7bd2176127c5907cac0d5f92cb68152a23",
  "src/components/dark/dark-home.tsx": "54aa36e359472ea53e351a7f6e3f806367a11d16",
  "src/components/regional-home-details.tsx": "a2377e1628c06789755592991047c802190a0c9c",
  "src/components/configurator.tsx": "0ae4ab51bc485846db76b6287c5727f6411616ff",
  "src/components/dark/dark-chrome.tsx": "550f83ddbe3724587ca91584299d89e068ecca9f",
  "src/components/full-service.tsx": "4055c88b9ef15615ae74e394aea0e8575895c61d",
  "src/components/rundum-service-form.tsx": "818bbe4c808c435455a439ce20ad75f62239a618",
  "src/data/editorial-guides.json": "0f7a73327fcdd0571fdb66a8d4cee5ae9f328cb7",
  "src/lib/seo.ts": "df0dac4f55c771a67f7870d3779d55744d44e433",
  "src/routes/__root.tsx": "df3d24593d9dac530ff6c8118e3e1d84d8a9a647",
  "src/routes/leistungen.$slug.index.tsx": "5077ede79d1bb641e7beaeeb260523de833c247f",
  "src/routes/preise.tsx": "a52430a149757ca5a6563b237ef3c1b6ccff9449",
  "public/llms.txt": "39f889f87711ae0c6c28d834635fdd681e826d78",
});

// November 29 owner-requested site check, approved 30.11.2026: mobile CSS hides
// <br> in headings, so a space now precedes each break ("inLoßburg" -> "in Loßburg").
// Wording is unchanged.
const APPROVED_HEADING_SPACE_BLOBS = Object.freeze({
  "src/components/dark/dark-home.tsx": "54aa36e359472ea53e351a7f6e3f806367a11d16",
  "src/components/regional-home-details.tsx": "a2377e1628c06789755592991047c802190a0c9c",
});

// November 30 owner request: full website review and correction (30-point order).
// Copy, price formatting and Loßburg status from one central value; decisions and the
// change log are in docs/gesamtpruefung-2026-11-30.md.
const APPROVED_GESAMTPRUEFUNG_BLOBS = Object.freeze({
  "src/components/city-landing.tsx": "dd3db6df773b718ff82aaf4e7256119cf06f5476",
  "src/components/city-regional-service.tsx": "81b8487d1a11897c923cae36c87c797ec7f9d8cf",
  "src/components/review-showcase.tsx": "724fa4e9b460a614370d335bf7acfe2098950159",
  "src/data/site.ts": "90bc2dc46ed683d2739cb509b09c858ad865bfb9",
  "src/lib/city-copy.ts": "0ffcde4f646a6976be1a91895af556b495088983",
  "src/lib/city-logistics.ts": "cc8c8062b074b9979b99a39a00efe6c9a9534a9b",
  "src/components/dark/dark-home.tsx": "54aa36e359472ea53e351a7f6e3f806367a11d16",
  "src/components/configurator.tsx": "0ae4ab51bc485846db76b6287c5727f6411616ff",
  "src/components/dark/dark-chrome.tsx": "550f83ddbe3724587ca91584299d89e068ecca9f",
  "src/components/rundum-service-form.tsx": "818bbe4c808c435455a439ce20ad75f62239a618",
  "src/routes/kontakt.tsx": "1b32f3b9642ec53f8235f096bdb4eecd6e20f2cc",
  "src/routes/leistungen.$slug.index.tsx": "5077ede79d1bb641e7beaeeb260523de833c247f",
  "src/routes/leistungen.index.tsx": "3f2d39bf4c2e1f3486c70fd955afffebaa31eb3b",
  "src/routes/preise.tsx": "a52430a149757ca5a6563b237ef3c1b6ccff9449",
  "src/components/whatsapp-photo-cta.tsx": "3704cf1c778940e396cbf4fb5da6de766c724b1e",
});

// November 30 owner request (Lars approved in the project thread): /luxusfahrzeuge
// shows the professional customer photos from the homepage gallery
// (public/media/dark/customer-selection) instead of the older S-Class coupé edits.
// Copy only adjusted to plural ("Kundenfahrzeuge").
const APPROVED_LUXURY_PHOTOS_BLOBS = Object.freeze({
  "src/routes/luxusfahrzeuge.tsx": "56a11cb7a8c521fa681599bc05ba5ba287dd00e4",
});

function sourceBlobId(source) {
  const bytes = Buffer.from(source.replace(/\r\n/g, "\n"), "utf8");
  return createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
}

const printer = ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed });
const normalize = (value) => value.replace(/\s+/gu, " ").trim();
const protectedProps = new Set([
  "aria-label", "aria-description", "label", "title", "lead", "kicker", "description",
  "placeholder", "hint", "note", "message", "emptyMessage", "caption", "lines", "crumbs",
]);
const linkProps = new Set(["to", "href", "hash", "params", "search", "id", "htmlFor"]);
const cosmeticProps = /^(className|style|ref|key|src|srcSet|sizes|width|height|loading|decoding|poster|shot|image|photo|icon|on[A-Z]|data-)/;
const cosmeticComponents = /^(Fragment|RevealLines|Icon[A-Z]|[A-Z].*Icon$)/;

export const protectedFiles = [
  "src/data/site.ts", "src/data/ratgeber.ts", "src/data/editorial-guides.json", "src/data/editorial-head.json", "src/data/local-proof.ts",
  "src/data/google-profile.ts", "src/data/review-links.json", "src/data/search-watchlist.ts", "src/data/sitemap-static.xml",
  "src/lib/seo.ts", "src/lib/seo-policy.ts", "src/lib/seo-intents.ts", "src/lib/city-seo.ts",
  "src/lib/city-copy.ts", "src/lib/city-logistics.ts", "src/lib/article-navigation.ts",
  "src/lib/sitemap.ts", "src/lib/sitemap.server.ts", "src/lib/local-proof.ts",
  "src/lib/studio-public.ts", "src/lib/studio-public.functions.ts", "src/lib/json-ld.ts",
  "src/routes/sitemap[.]xml.ts", "public/robots.txt", "public/llms.txt",
];

const bag = () => new Map();
function add(target, value) {
  const normalized = normalize(value);
  if (normalized) target.set(normalized, (target.get(normalized) ?? 0) + 1);
}
function missing(before, after) {
  return [...before].flatMap(([value, count]) => {
    const difference = count - (after.get(value) ?? 0);
    return difference > 0 ? [{ value, count: difference }] : [];
  });
}

export function extractContent(source, filename = "fixture.tsx") {
  const file = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const result = { text: bag(), headings: bag(), links: bag(), seo: bag(), components: bag(), copy: bag(), expressions: bag() };
  const declarations = new Map();
  const referencedCopy = new Set();
  const printed = (node) => normalize(printer.printNode(ts.EmitHint.Unspecified, node, file));
  const nameOf = (node) => node?.getText(file) ?? "";
  function index(node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      const existing = declarations.get(node.name.text) ?? [];
      existing.push(node.initializer);
      declarations.set(node.name.text, existing);
    }
    ts.forEachChild(node, index);
  }
  index(file);

  // Follow local constant data referenced by rendered expressions, including
  // package goals and the hero's default headline. Imported copy is protected
  // by the unchanged data/SEO files below.
  function collectCopy(identifier, seen = new Set()) {
    if (seen.has(identifier)) return;
    seen.add(identifier);
    for (const initializer of declarations.get(identifier) ?? []) {
      function walk(node) {
        if (ts.isStringLiteralLike(node) && /\p{L}/u.test(node.text) && /\s/u.test(node.text)) {
          referencedCopy.add(normalize(node.text));
        }
        if (ts.isIdentifier(node) && !ts.isPropertyAccessExpression(node.parent)) {
          collectCopy(node.text, seen);
        }
        ts.forEachChild(node, walk);
      }
      walk(initializer);
    }
  }
  function expressionText(node, target, follow = true) {
    if (ts.isJsxText(node)) add(target, node.text);
    else if (ts.isStringLiteralLike(node)) add(target, node.text);
    else if (ts.isTemplateExpression(node)) {
      add(target, node.head.text);
      for (const span of node.templateSpans) add(target, span.literal.text);
    }
    if (follow && ts.isIdentifier(node)) collectCopy(node.text);
    // JSX children are visited by the main walker, so do not double-count.
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node)) return;
    ts.forEachChild(node, (child) => expressionText(child, target, follow));
  }
  function headingContent(node) {
    const values = [];
    function walk(child) {
      if (ts.isJsxText(child)) values.push(normalize(child.text));
      else if (ts.isJsxExpression(child) && child.expression) {
        // Wrappers are layout; dynamic heading expressions remain semantic.
        if (ts.isJsxElement(child.expression) || ts.isJsxFragment(child.expression)) walk(child.expression);
        else values.push(printed(child.expression));
        return;
      } else if (ts.isJsxAttribute(child)) {
        if (protectedProps.has(nameOf(child.name)) && child.initializer) values.push(printed(child.initializer));
        return;
      }
      ts.forEachChild(child, walk);
    }
    for (const child of node.children) walk(child);
    return normalize(values.filter(Boolean).join(" "));
  }
  function containsJsx(node) {
    if (ts.isJsxElement(node) || ts.isJsxFragment(node) || ts.isJsxSelfClosingElement(node)) return true;
    return ts.forEachChild(node, containsJsx) ?? false;
  }
  function visit(node) {
    if (ts.isJsxText(node)) add(result.text, node.text);
    if (ts.isJsxExpression(node) && node.expression && !ts.isJsxAttribute(node.parent)) {
      expressionText(node.expression, result.text);
      if (!containsJsx(node.expression) && !ts.isStringLiteralLike(node.expression)) {
        add(result.expressions, printed(node.expression));
      }
    }
    if (ts.isJsxAttribute(node)) {
      const name = nameOf(node.name);
      if (linkProps.has(name) && node.initializer) add(result.links, `${name}=${printed(node.initializer)}`);
      if (protectedProps.has(name) && node.initializer) {
        expressionText(node.initializer, result.text);
        if (ts.isJsxExpression(node.initializer) && node.initializer.expression && !containsJsx(node.initializer.expression)) {
          add(result.expressions, `${name}=${printed(node.initializer.expression)}`);
        }
      }
      // Source image descriptions may legitimately change with new media;
      // meaningful alt text remains a rendered accessibility CI requirement.
      if (cosmeticProps.test(name) || name === "alt") return;
    }
    if (ts.isJsxElement(node)) {
      const name = nameOf(node.openingElement.tagName);
      if (/^h[1-6]$/.test(name)) add(result.headings, `${name}: ${headingContent(node)}`);
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const name = nameOf(node.tagName);
      if (/^[A-Z]/.test(name) && !cosmeticComponents.test(name)) add(result.components, name);
    }
    if (ts.isCallExpression(node)) {
      const name = nameOf(node.expression);
      // Request errors are rendered through state rather than JSX literals.
      // Preserve their literal/template copy as well as the visible controls.
      if (name === "setError")
        for (const argument of node.arguments) expressionText(argument, result.text, false);
      if (/^(pageHead|serializeJsonLd|localBusinessJsonLd|redirect|createFileRoute)$/.test(name)) {
        add(result.seo, `${name}(${node.arguments.map(printed).join(", ")})`);
      }
    }
    if (ts.isPropertyAssignment(node) && nameOf(node.name) === "meta") {
      add(result.seo, `meta:${printed(node.initializer)}`);
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  for (const value of referencedCopy) add(result.copy, value);
  return result;
}

function ctaTextNode(source, filename, className) {
  const file = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const matches = [];
  const literalAttribute = (node, name) => {
    const opening = ts.isJsxElement(node) ? node.openingElement : node;
    const attribute = opening.attributes.properties.find((property) =>
      ts.isJsxAttribute(property) && property.name.getText(file) === name,
    );
    return attribute?.initializer && ts.isStringLiteral(attribute.initializer) ? attribute.initializer.text : undefined;
  };
  function visit(node) {
    if ((ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node))
      && literalAttribute(node, "className")?.split(/\s+/u).includes(className)) matches.push(node);
    ts.forEachChild(node, visit);
  }
  visit(file);
  if (matches.length !== 1) return null;
  const target = matches[0];
  if (!ts.isJsxElement(target) || target.openingElement.tagName.getText(file) !== "Link"
    || literalAttribute(target, "to") !== "/" || literalAttribute(target, "hash") !== "buchung") return null;
  // Both approved controls use direct JSX text and an optional decorative arrow.
  // Extra nested copy cannot turn an otherwise valid label into another CTA.
  if (target.children.some((child) => !ts.isJsxText(child)
    && !(ts.isJsxSelfClosingElement(child) && child.tagName.getText(file) === "IconArrowRight"))) return null;
  const text = target.children.filter((child) => ts.isJsxText(child) && normalize(child.text));
  return text.length === 1 ? text[0] : null;
}

export function compareSource(before, after, filename, { approvedCtaLabels = false } = {}) {
  let expected = before;
  const failures = [];
  const approved = approvedCtaLabels ? APPROVED_CTA_LABELS[filename] : undefined;
  if (approved) {
    const originalLabel = ctaTextNode(before, filename, approved.className);
    const currentLabel = ctaTextNode(after, filename, approved.className);
    if (!originalLabel || normalize(originalLabel.text) !== approved.before) {
      failures.push({ file: filename, kind: "approved-cta", value: `Unique original ${approved.className} label: ${approved.before}`, count: 1 });
    } else {
      expected = before.slice(0, originalLabel.pos) + ` ${approved.after} ` + before.slice(originalLabel.end);
    }
    if (!currentLabel || normalize(currentLabel.text) !== approved.after) {
      failures.push({ file: filename, kind: "approved-cta", value: `Unique approved ${approved.className} label: ${approved.after}`, count: 1 });
    }
  }
  const original = extractContent(expected, filename);
  const changed = extractContent(after, filename);
  return failures.concat(Object.keys(original).flatMap((kind) =>
    missing(original[kind], changed[kind]).map((entry) => ({ file: filename, kind, ...entry })),
  ));
}

/**
 * Explicit semantic deltas authorized by the 15 November Rundum-Service task.
 * Each entry records the immutable current source and exact removed/required
 * added inventory, rather than exempting a form or route from the guard.
 * Unrelated copy, headings, links, package expressions and SEO still compare.
 */
export const APPROVED_RUNDUM_CONTENT = rundumContentApproval;
export function compareApprovedRundumContent(before, after, filename, approval) {
  if (!approval || sourceBlobId(before) !== approval.beforeBlob)
    return [{ file: filename, kind: "rundum-baseline", value: "Immutable approved source baseline differs", count: 1 }];
  const original = extractContent(before, filename), changed = extractContent(after, filename), failures = [];
  for (const kind of Object.keys(original)) {
    const expected = new Map(original[kind]);
    for (const { value, count } of approval.removed[kind] ?? []) {
      if (!Number.isSafeInteger(count) || count < 1 || (expected.get(value) ?? 0) < count) {
        failures.push({ file: filename, kind: "rundum-approval", value: "Invalid removal: " + value, count: 1 });
        continue;
      }
      expected.set(value, expected.get(value) - count);
    }
    for (const { value, count } of approval.added[kind] ?? []) {
      if (!Number.isSafeInteger(count) || count < 1) {
        failures.push({ file: filename, kind: "rundum-approval", value: "Invalid addition: " + value, count: 1 });
        continue;
      }
      expected.set(value, (expected.get(value) ?? 0) + count);
    }
    failures.push(...missing(expected, changed[kind]).map((entry) => ({ file: filename, kind, ...entry })));
  }
  return failures;
}

/** Allow one approved literal replacement; every other protected byte stays pinned. */
export function compareApprovedProtectedReplacement(before, after, filename, approval) {
  const failure = (kind, value) => [{ file: filename, kind, value, count: 1 }];
  if (!approval || sourceBlobId(before) !== approval.beforeBlob)
    return failure("rundum-baseline", "Immutable protected source baseline differs");
  if (!Array.isArray(approval.replacements) || approval.replacements.length !== 1)
    return failure("rundum-approval", "Exactly one protected copy replacement is approved");
  const { before: original, after: replacement } = approval.replacements[0];
  if (typeof original !== "string" || !original || typeof replacement !== "string" || !replacement
    || before.split(original).length !== 2)
    return failure("rundum-approval", "Approved protected literal must occur exactly once");
  const expected = before.replace(original, replacement);
  return after === expected ? [] : failure("protected-source", "Protected source differs beyond the exact approved contact-copy replacement");
}

export function inspectDesignContent({
  base = DESIGN_BASE,
  cwd = process.cwd(),
  sourceBaselines,
  approvedSeoBlobs,
  approvedRundumContent,
  approvedHomeBlobs,
} = {}) {
  const git = (args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 16 * 1024 * 1024 });
  // Resolve once to reject unknown revisions before inspecting any content.
  const commit = git(["rev-parse", "--verify", `${base}^{commit}`]).trim();
  const names = git(["ls-tree", "-r", "--name-only", commit]).split("\n").filter(Boolean);
  const sources = names.filter((name) =>
    /^(src\/components\/.*|src\/routes\/(?!admin(?:\.|\/)|api\.|login\.).*)\.tsx$/.test(name)
    && !/\.test\./.test(name),
  );
  // Custom fixture/repository bases remain self-contained. Only the actual
  // redesign base selects the repository's explicit approved source pins.
  const overrides = sourceBaselines === undefined
    ? (commit === DESIGN_BASE ? APPROVED_SOURCE_BASELINES : {})
    : sourceBaselines;
  if (!overrides || typeof overrides !== "object" || Array.isArray(overrides))
    throw new Error("sourceBaselines must be a map of public source files to immutable commits.");
  const actualSourceBaselines = Object.fromEntries(sources.map((name) => [name, { commit }]));
  for (const [name, baseline] of Object.entries(overrides)) {
    if (!sources.includes(name) || protectedFiles.includes(name))
      throw new Error(`Source baseline must name an unprotected public TSX source: ${name}`);
    if (!baseline || !/^[a-f0-9]{40}$/.test(baseline.commit))
      throw new Error(`Source baseline must use an immutable full commit SHA: ${name}`);
    let resolved;
    try { resolved = git(["rev-parse", "--verify", `${baseline.commit}^{commit}`]).trim(); }
    catch { throw new Error(`Source baseline unavailable for ${name}: ${baseline.commit}. Fetch this exact commit before running the guard.`); }
    actualSourceBaselines[name] = {
      commit: resolved,
      ...(baseline.pullRequest === undefined ? {} : { pullRequest: baseline.pullRequest }),
      ...(baseline.pullRequestUrl === undefined ? {} : { pullRequestUrl: baseline.pullRequestUrl }),
    };
  }
  const protectedPresent = protectedFiles.filter((name) => names.includes(name)
    || (commit === DESIGN_BASE && ["src/data/editorial-guides.json", "src/data/editorial-head.json", "src/data/review-links.json"].includes(name)));
  const seoBlobs = approvedSeoBlobs ?? (commit === DESIGN_BASE ? APPROVED_SEO_BLOBS : {});
  for (const [name, blobId] of Object.entries(seoBlobs)) {
    if ((!sources.includes(name) && !protectedPresent.includes(name)) || !/^[a-f0-9]{40}$/.test(blobId)) {
      throw new Error(`Invalid approved SEO Git blob for ${name}`);
    }
  }
  const rundum = approvedRundumContent ?? (commit === DESIGN_BASE ? APPROVED_RUNDUM_CONTENT : { files: {} });
  for (const name of Object.keys(rundum.files ?? {})) {
    if (!sources.includes(name) || !/^[a-f0-9]{40}$/.test(rundum.commit ?? ""))
      throw new Error(`Invalid approved Rundum content source: ${name}`);
  }
  for (const name of Object.keys(rundum.protectedFiles ?? {})) {
    if (!protectedPresent.includes(name) || !/^[a-f0-9]{40}$/.test(rundum.commit ?? ""))
      throw new Error(`Invalid approved protected Rundum source: ${name}`);
  }
  const homeBlobs = approvedHomeBlobs ?? (commit === DESIGN_BASE
    ? { ...APPROVED_HOME_BLOBS, ...APPROVED_SITE_AUDIT_BLOBS, ...APPROVED_SUBPAGE_BLOBS, ...APPROVED_PARTNER_SERVICES_BLOBS, ...APPROVED_LOSSBURG_BLOBS, ...APPROVED_HEADING_SPACE_BLOBS, ...APPROVED_GESAMTPRUEFUNG_BLOBS, ...APPROVED_LUXURY_PHOTOS_BLOBS }
    : {});
  const failures = [];
  for (const [name, blobId] of Object.entries(homeBlobs)) {
    const publicContent = /^(?:src\/components\/(?:dark\/)?[\w-]+\.tsx|src\/data\/[\w-]+\.ts)$/.test(name);
    if ((!sources.includes(name) && !protectedPresent.includes(name) && !publicContent)
      || rundum.files?.[name]?.deleted || !/^[a-f0-9]{40}$/.test(blobId))
      throw new Error(`Invalid approved homepage source: ${name}`);
    let current;
    try { current = readFileSync(resolve(cwd, name), "utf8"); } catch { current = null; }
    if (current === null || sourceBlobId(current) !== blobId)
      failures.push({ file: name, kind: "home-source", value: "Source differs from the reviewed homepage and regional update", count: 1 });
  }
  const verifySeoBlob = (name, source) => {
    if (source && sourceBlobId(source) === seoBlobs[name]) return;
    failures.push({ file: name, kind: "seo-source", value: "Source differs from the approved SEO update", count: 1 });
  };
  let textEntries = 0;
  let headingEntries = 0;
  let linkEntries = 0;
  let seoEntries = 0;
  for (const name of sources) {
    const taskApproval = rundum.files?.[name];
    const sourceCommit = taskApproval ? rundum.commit : actualSourceBaselines[name].commit;
    let before;
    try { before = git(["show", `${sourceCommit}:${name}`]); }
    catch { throw new Error(`Source baseline file unavailable: ${sourceCommit}:${name}`); }
    let after;
    try {
      after = readFileSync(resolve(cwd, name), "utf8");
      if (taskApproval?.deleted) failures.push({ file: name, kind: "rundum-file", value: "Approved obsolete public upload component must remain removed", count: 1 });
    }
    catch {
      if (taskApproval?.deleted) after = "";
      else { failures.push({ file: name, kind: "file", value: "Existing source file removed", count: 1 }); continue; }
    }
    const inventory = extractContent(before, name);
    const total = (kind) => [...inventory[kind].values()].reduce((sum, count) => sum + count, 0);
    textEntries += total("text") + total("copy");
    headingEntries += total("headings");
    linkEntries += total("links");
    seoEntries += total("seo");
    if (Object.hasOwn(homeBlobs, name)) continue; // Already compared byte for byte.
    if (taskApproval) failures.push(...compareApprovedRundumContent(before, after, name, taskApproval));
    else if (Object.hasOwn(seoBlobs, name)) verifySeoBlob(name, after);
    else failures.push(...compareSource(before, after, name, { approvedCtaLabels: commit === DESIGN_BASE }));
  }
  for (const name of protectedPresent) {
    if (Object.hasOwn(homeBlobs, name)) continue;
    let current;
    try { current = readFileSync(resolve(cwd, name), "utf8"); } catch { current = null; }
    const approvedReplacement = rundum.protectedFiles?.[name];
    if (approvedReplacement) {
      const before = git(["show", `${rundum.commit}:${name}`]);
      failures.push(...compareApprovedProtectedReplacement(before, current, name, approvedReplacement));
    } else if (Object.hasOwn(seoBlobs, name)) verifySeoBlob(name, current);
    else if (current !== git(["show", `${commit}:${name}`])) {
      failures.push({ file: name, kind: "protected-source", value: "Content/SEO source differs from baseline", count: 1 });
    }
  }
  const priorPins = (entries) => Object.fromEntries(Object.entries(entries).filter(([name]) => !Object.hasOwn(homeBlobs, name)));
  return { base: commit, sourceBaselines: actualSourceBaselines, protectedBase: commit, approvedSeoBlobs: priorPins(seoBlobs),
    approvedCtaLabels: commit === DESIGN_BASE ? priorPins(APPROVED_CTA_LABELS) : {},
    approvedRundumContent: rundum, approvedHomeBlobs: homeBlobs,
    sourceFiles: sources.length, protectedFiles: protectedPresent.length,
    textEntries, headingEntries, linkEntries, seoEntries, failures, passed: failures.length === 0 };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const baseIndex = args.indexOf("--base");
  const base = baseIndex < 0 ? DESIGN_BASE : args[baseIndex + 1];
  if (!base || args.some((arg, index) => arg !== "--base" && !(baseIndex >= 0 && index === baseIndex + 1) && arg !== "--json")) {
    console.error("Usage: node scripts/check-design-content.mjs [--base COMMIT] [--json]");
    process.exitCode = 2;
  } else {
    try {
      const result = inspectDesignContent({ base });
      if (args.includes("--json")) console.log(JSON.stringify(result, null, 2));
      else {
        console.log(`Design content guard: ${result.passed ? "PASS" : "FAIL"} against ${result.base}`);
        for (const [file, baseline] of Object.entries(result.sourceBaselines)) {
          if (baseline.commit === result.base && baseline.pullRequest === undefined) continue;
          console.log(`Source baseline: ${file} -> ${baseline.commit}${baseline.pullRequest === undefined ? "" : ` (approved PR #${baseline.pullRequest}: ${baseline.pullRequestUrl})`}`);
        }
        console.log(`Protected data/SEO baseline: ${result.protectedBase}`);
        for (const [file, blobId] of Object.entries(result.approvedSeoBlobs))
          console.log(`Approved SEO source: ${file} -> ${blobId}`);
        for (const [file, blobId] of Object.entries(result.approvedHomeBlobs))
          console.log(`Reviewed homepage source: ${file} -> ${blobId}`);
        for (const [file, label] of Object.entries(result.approvedCtaLabels)) {
          console.log(`Approved CTA label: ${file} .${label.className}: ${JSON.stringify(label.before)} -> ${JSON.stringify(label.after)} (exactly one)`);
        }
        console.log(`${result.sourceFiles} source files, ${result.protectedFiles} protected data/SEO files; ${result.textEntries} text entries, ${result.headingEntries} headings, ${result.linkEntries} links/anchors, ${result.seoEntries} SEO definitions.`);
        for (const failure of result.failures) console.error(`${failure.file} [${failure.kind}] missing ${failure.count} × ${failure.value}`);
      }
      process.exitCode = result.passed ? 0 : 1;
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 2;
    }
  }
}
