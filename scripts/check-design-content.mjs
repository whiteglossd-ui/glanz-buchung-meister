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
import { existsSync, readFileSync } from "node:fs";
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
// These exact Git blobs cover the November 14 SEO update. All other sources
// keep their original design or booking baselines. Hash the file locally so
// the check also works with a shallow GitHub checkout and squash merges.
export const APPROVED_SEO_BLOBS = Object.freeze({
  // November 18: public du address, one hero action, package numbering,
  // Horb distance copy and the external name White-Gloss Detailing.
  // Files also listed in the Rundum approval keep that semantic delta;
  // these pins cover every other reviewed public and SEO source.
  "src/components/booking-status.tsx": "3ea2dede5d2a7e56bf3f42e3e1f5d5e34d064e93",
  "src/components/city-landing.tsx": "8ea2ae42b5764bb0a9aaadff8125353ff5186fb0",
  "src/components/compare-slider.tsx": "c412455434d8330d4c86e40ee4f595ed653e98ee",
  "src/components/configurator.tsx": "e7793430f41caf5fa9813841b96a8ab5e0da6601",
  "src/components/consent-banner.tsx": "b955cd31f63130fb4cff7d5722e179920be24c2e",
  "src/components/customer-video-gallery.tsx": "cff3e9c9ca3d4414bc8655ae4e119d72256eb291",
  // November 26: owner-requested Google customer stories, with official share links.
  "src/components/google-reviews.tsx": "9a9d378e93ae53f4cc726aa1fe61e46ffdfccece",
  "src/components/lazy-google-reviews.tsx": "4985026e22a5c7bf81e5b9e196c0beed4b43cb06",
  "src/components/lazy-configurator.tsx": "cd9f22ef8f391c6ff116c17d1d342d47941a2b8d",
  "src/components/not-found.tsx": "aace3720e8a41a7ac61f6ae598cb26d2470243c5",
  "src/components/package-showcase.tsx": "570509fd2ee371cd498e838c4873b5b52bc82377",
  "src/components/photo-inquiry.tsx": "8c36e2c61c06a7c460f410f2aee5ae25c2b245c3",
  "src/components/scroll-film-hero.tsx": "087ed97dc1498b675e67b5cf406c48e54eb6654d",
  "src/components/site-chrome.tsx": "c9128bb53eb7ea6021e6af722d1083aa26a71c8e",
  "src/components/website-studio.tsx": "59c0b604d6f7b38c97208f9c36afe56cf0a69544",
  "src/components/whatsapp-photo-cta.tsx": "94655d4dfcb8e6db7b60611b73fa3ece7bc0c9f5",
  "src/components/workshop-map.tsx": "7f2ecb4c0d7ccb3c6acfcc916125642ad84f5d9f",
  // November 26: FAQ/editorial additions and owner-requested panel/partner explanations.
  "src/data/editorial-guides.json": "d08011c3cdb2659537f420f924323ce9d4f1c3d3",
  "src/data/review-links.json": "07399789ba5aac7f36e52ae45293fb83f7bfe2e7",
  "src/data/ratgeber.ts": "8980c307cc8d0792cc72732c815a53f66b9a4739",
  "src/data/site.ts": "41d7b3adb10ed87d80af37bd9d9456707df3c6f5",
  // 30.11.2026 OnPage follow-up (Lars: "Titel wie es am besten ist"): guide title no
  // longer competes with /leistungen/fahrzeugaufbereitung for "Autoaufbereitung".
  "src/lib/article-navigation.ts": "595c99d546f725d07905ece9328e913672f37efd",
  "src/lib/city-copy.ts": "7ab598c838722794401309656ea80bcc62898aae",
  "src/lib/city-logistics.ts": "aedcbd32e741f8a835cc4870e731826ff50f6809",
  "src/lib/seo-intents.ts": "f401b26afa1c3a21728429a8a3091ec69201febd",
  "src/lib/seo.ts": "8a6ddf2fef64340e44582c204c95d7f31d45d68b",
  "src/routes/abholservice.index.tsx": "0462d3e7bfce1efdbf0e76047edd54b185d91ada",
  "src/routes/agb.tsx": "bc262cad82a4b9fcb0e34e8b529313f51682cf90",
  "src/routes/auftragsstatus.tsx": "46547b111173ab04dc974a66a0c91efcb21a54f5",
  // Navigation targets and section labels only; wording and pageHead unchanged.
  "src/routes/b2b.tsx": "8ede9874eb4d01ad04f479faad865f7533884f17",
  "src/routes/barrierefreiheit.tsx": "730949864ab50a20eab5c8ba82b76495d3e51898",
  "src/routes/danke.tsx": "4c9357017fed3ded9576661cca066e3816fbe29e",
  "src/routes/datenloeschung.tsx": "42a6a8ed8c5fe3fa81c8c4c687d30f7f33d482b3",
  // Hostinger/privacy update inherited unchanged from origin/main (88b70c3).
  "src/routes/datenschutz.tsx": "ac3087fa1b214f6cd6f364ea63f7e9056b516b80",
  "src/routes/fahrzeug-zustand.tsx": "cbc29dfb619210f8c0d7ff27fe384bf3ee084bee",
  "src/routes/faq.tsx": "58da9f3e2849b7f0d10b790a3c31fc7090b0b7dd",
  "src/routes/galerie.tsx": "1b67b8ba645ed55b3f3af380c947fa0235678cbc",
  "src/routes/impressum.tsx": "e4a69b268521caadf36475145f6aeb065fa0c0cc",
  "src/routes/index.tsx": "ad6cecf8fd54ec042b3c61b2085a7067f51671b7",
  "src/routes/kontakt.tsx": "fdc5136f44afe99e9d8b9c8b5959f8457a85d63f",
  "src/routes/leistungen.$slug.$city.tsx": "67cc4fffa47538ee6c44cdda76b63d2d65a8f1cd",
  "src/routes/leistungen.$slug.index.tsx": "76595e6f0f61385bc0589f30ebc065a48a25a5fa",
  "src/routes/leistungen.index.tsx": "0ab40acbff1cb13b2f1ea08c6448686ff717eab8",
  "src/routes/luxusfahrzeuge.tsx": "439e1687974e595e050c1a320dde5cbb771f1b5e",
  "src/routes/preise.tsx": "8785dea1674ddfa3d34503e7d9323a48da7d8102",
  "src/routes/qualitaet.tsx": "01553fc27ec1fc42cf046ada585d290a394ac9d5",
  "src/routes/ratgeber.$slug.tsx": "ab0b578498d59e1de75e20c02ad835f96acceaf9",
  "src/routes/ratgeber.index.tsx": "437d528a6b58028e9ebc85c15362cf4633eb16c8",
  "src/routes/ueber-uns.tsx": "40f39f636a0b89f47ef66b140ad30f322f76d91f",
  "src/routes/widerruf.tsx": "58c36a01a2b121baebe7ef0bc72885e2d883a92b",
});

// Reviewed public sources for the November 22 homepage, regional entry and
// shared booking change; updated for the explicit November 23 owner request
// (docs/homepage-ux-2026-11-23.md). Exact bytes protect new files that were absent
// at the original redesign baseline. No additional Git history is needed.
// 12 December 2026: owner confirmed the Loßburg vehicle handover address and requested its publication.
// Pin only the nine reviewed files; all source verification remains active.
const APPROVED_LOSSBURG_HANDOVER_BLOBS = Object.freeze({
  "public/llms.txt": "daa7d9fd1ede5f696cc8363f7be09a86b0712695",
  "src/components/city-regional-service.tsx": "a92d754ddbac1bd314691e80def1f489bc2723b8",
  "src/components/dark/dark-chrome.tsx": "d2baa2be95643b9f8ca6a03f2844869c9f88bf52",
  "src/components/dark/dark-home.tsx": "f2e642475ccb0e5abaae02855298dd5a5d2bce8d",
  "src/components/regional-home-details.tsx": "b56ee2989a5bfeabbf189243e3c0dca947d42d1f",
  "src/data/home-location.ts": "c27eb34f10b88c3cfa16b0215cd87106c1b4c8db",
  "src/lib/seo.ts": "40a4451499082274e8c8faa9758d520b6d04650e",
  "src/routes/agb.tsx": "8ce4e6b7e10642aa3ca2f3e5c2a35419369b0ea4",
  "src/routes/kontakt.tsx": "777357b116395f1b49a1e6a874ba17c19bdda75b",
});

const APPROVED_HOME_BLOBS = Object.freeze({
  "src/components/deferred-package-photo.tsx": "d82763c73e2a8a4eaaa46687cb631cfcfbf0a571",
  "src/components/city-landing.tsx": "c18b3632e2f7979b78865a208766ae2094aee87f",
  "src/components/city-regional-service.tsx": "d944527eeb322fa0ad9181960876d1007cf98c34",
  "src/components/customer-video-gallery.tsx": "c351ec962b27e4fe2a3e18504c4c2fff99d959bb",
  "src/components/home-booking.tsx": "32e0a0d8591c554dbd6bfd315b288ab91e0ee9f3",
  "src/components/home-process.tsx": "ef2d188275880831c56d7cf9fa925ff103653cbf",
  "src/components/lazy-rundum-inquiry.tsx": "5d59095e9e985a6e1de6a2164e3c17c477f2bce1",
  "src/components/media-rail.tsx": "eea74893c74a9e60c4704df77d6eec2ee1ca0b3e",
  "src/components/package-showcase.tsx": "53b5f78114e8de746613fad8cfa1151ffb276384",
  "src/components/results-teaser.tsx": "9cfc89347decf120486ca49e69f854a7563b6850",
  "src/components/review-showcase.tsx": "4a328ab03630dde77c4ef8ca1b11b0ae39cb7588",
  // December 2 owner request: keep the Horb intro explicit and the regional fallback neutral.
  "src/components/scroll-film-hero.tsx": "14d90f5e72ef402733b896b1e3d882faf1072b84",
  // November 25 owner request: Dark-Edition template header, menu and footer;
  // phase 2 the same day wraps subpages in the template root (.wgt-page);
  // the wrapper element stays stable across routes so pages never remount.
  // See docs/homepage-dark-edition-2026-11-25.md.
  "src/components/site-chrome.tsx": "7952699100e8d1ee6b8eaef1efdc273dd42ff2d8",
  "src/components/website-studio.tsx": "33cc6b97e51f52e72ff891778811febf2d591dde",
  "src/data/home-copy.ts": "14597f54f23c6a812c5963b73a07e4f3aa5fcab7",
  "src/data/site.ts": "ceb058c938f7b805e2b5c3f86492ec003ddde865",
  "src/data/sitemap-static.xml": "1bccc405c21b6dcc79a9e5639a7ba1f33bf8ff97",
  "src/lib/city-copy.ts": "98f164cc518d27ce7cfdfff66eef96d62e842369",
  "src/lib/city-logistics.ts": "9f964c2dfb0d0822b583c761fce7550556219e0c",
  "src/routes/index.tsx": "7b87df2a86c7dac7b0f432e210d57f12ec64e3c2",
  "src/routes/leistungen.$slug.$city.tsx": "bb360ecb62e387d7fa8569e1259ece1ab9c19872",
  "src/lib/seo-intents.ts": "73799123a06bb026e009a30a40896ca35b3e3495",
  // November 25 owner request: homepage rebuilt on the Dark-Edition template.
  "src/components/home-page.tsx": "d37d849ef4ab0ca90afdf2ab8bf558a3473b853e",
  "src/data/home-location.ts": "22916b03c538e31757ef9dd4e42be8119b6ea982",
  "src/components/lazy-configurator.tsx": "2e1849b66392f02c2d985a1637d4f28dc26e8dfd",
});

// November 27: the operator requested corrections after a crawl of all public
// pages. The reviewed changes and evidence are documented in
// docs/site-audit-remediation-2026-11-27.md. Exact blobs keep the content guard
// active for these sources; every unrelated source retains its previous pin.
const APPROVED_SITE_AUDIT_BLOBS = Object.freeze({
  "src/components/city-landing.tsx": "f32c2d1da052313c9884ef99180aeda44192c0f3",
  "src/components/dark/dark-home.tsx": "d98f831481e6a19fbf2ce83ed93086ec6cbb667b",
  "src/components/home-page.tsx": "ff043387442e349d2450bfdaea481116f0c35c36",
  "src/components/regional-home-details.tsx": "9b09886729c0dd428e7398833b34198da08e29d9",
  "src/components/review-showcase.tsx": "26d2417351e911084682ed0132eb84756b7d735a",
  "src/components/reviews-spotlight.tsx": "6e09e3867ae99a35a7899a4de18686f00aaa66f9",
  "src/data/home-location.ts": "417224b91126a97fcf4018aacf536eeebee3c323",
  "src/data/site.ts": "8652484143fab7f221392573416f41f0ba23a98e",
});

// The requested subpage redesign moves existing copy into shared components.
// Each entry locks the reviewed implementation, including the four metadata
// fields split out of editorial-guides.json. See docs/unterseiten-2026-11-27.md.
const APPROVED_SUBPAGE_BLOBS = Object.freeze({
  "src/components/before-after-slider.tsx": "50fd54034216e8e6e4f8a61a7313084f8d75c1f6",
  "src/components/city-landing.tsx": "f8814b08ecf410de9ae140b7f702c639a1ae00e4",
  // Mount later steps on first use. All copy and the visited form match revision 1d605b6.
  "src/components/configurator.tsx": "9283755f25ee47b4948b6f693e673e9dbab67415",
  "src/components/customer-video-gallery.tsx": "8317df4f3c9e283a2078ce4d1e95275af6145a9a",
  "src/components/dark/dark-chrome.tsx": "fac06e546c9c3fc28af72a0c1547ab87543d7dd8",
  "src/components/full-service.tsx": "659be1c7fa84d81ab9cf207a3874131103b063d7",
  "src/components/home-page.tsx": "636d425218ec331c55c3be09a34918d029023a74",
  "src/components/legal-document.tsx": "c627515179afda0c91fea634784e8c01123db47a",
  "src/components/not-found.tsx": "d51d876dacc59d458fdf2352e227fc3012e9ae07",
  "src/components/page-hero.tsx": "9717fc09fa3c3d6e6edd2aa02c231c93f4c11428",
  "src/components/photo-inquiry.tsx": "7725bca81ff7014ceb9c59e5045c5b5862dc98ee",
  "src/components/regional-home-details.tsx": "618c2352a0d0ce96750503465588bfeb8eefcdbf",
  "src/components/results-teaser.tsx": "faea1f6d24bbd4e1286a9d48fc3c197d6cd05d1c",
  "src/components/rundum-service-form.tsx": "b4df4e86dbbed968f068e5c89bde7777c8d8132d",
  "src/components/service-sections.tsx": "b9fef29a5aca35cea9b971bca63501e80d88a764",
  "src/data/customer-videos.ts": "da0f25cfa4912298b1aa2384ca76bddc4498b625",
  "src/data/editorial-guides.json": "3b0ebad6f04c2f2904d4542775d08105426d8d66",
  "src/data/editorial-head.json": "b3aae66745e99c8cc978fcbe8b1a5c7d57b07a7c",
  "src/lib/seo.ts": "882a7d26be88cb2ec765676a7c232384f97ac957",
  "src/routes/__root.tsx": "2659725a9a043d38c2405662be1a798dda73f727",
  "src/routes/abholservice.$city.tsx": "ff730ef5b5733cd3f6b44a128338a861d36be387",
  "src/routes/abholservice.index.tsx": "8759e690fb97667711fd9054de1aa25e37b618ba",
  "src/routes/agb.tsx": "b7c8e3d55a45ed6bb3998c28aeb07550841524eb",
  "src/routes/auftragsstatus.tsx": "0a156a04e81fa47a3988dc3926c05c29c964c341",
  "src/routes/b2b.tsx": "e2e9bfecc1bb149bb4093068a7bc926e66dc0fe5",
  "src/routes/barrierefreiheit.tsx": "4b55056195f54ada1eb43c3700be72e58d44d57b",
  "src/routes/datenloeschung.tsx": "5d7ed089ce2e5261bce7d65ea2dddfd897f3999b",
  "src/routes/faq.tsx": "19b0fa0b661e7ec427863275ead43812dc1543ca",
  "src/routes/galerie.tsx": "129220813436cf33593022f724a4df3fdb5e6f62",
  "src/routes/impressum.tsx": "f1b104d7c3dcce02d762abe2b608f740d4aef354",
  "src/routes/kontakt.tsx": "1124ade5dd428e5ada0a9c980b1b819375f09891",
  "src/routes/leistungen.$slug.$city.tsx": "939d2560355ebfc59bc296b2cd3fa3873c51a834",
  "src/routes/leistungen.$slug.index.tsx": "8165b2d7ef44b723e87abeb2ea0b97b03425541b",
  "src/routes/leistungen.index.tsx": "0ee57cb429238aa894842d5df0611ae5687f04fd",
  "src/routes/luxusfahrzeuge.tsx": "51880e4a74a718475f03c7e050187b2dd49181a9",
  "src/routes/preise.tsx": "74b1715153ac56ccbdd288e8bf4e95305d16749b",
  "src/routes/qualitaet.tsx": "d65673bb27492812e30b3359b51f5f9a0a743e69",
  "src/routes/ratgeber.$slug.tsx": "7a2eaa90af03c3d47bfd3123a27a874244f24207",
  "src/routes/ratgeber.index.tsx": "a09da9b74b16e61e8bda7c1acd4ace06815b5f39",
  "src/routes/ueber-uns.tsx": "aa7dd2433a0a71cebf90624dea371b1667fb5333",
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
  "src/components/dark/dark-chrome.tsx": "8693eaa63d289419138921842d12abbc0c19fbcf",
  "src/components/dark/dark-home.tsx": "3f95606289cb44557520b39bc12d44e7c70f44fd",
  "src/components/full-service.tsx": "594b5d8668735332cf15c8f5df35d976a1cd55b3",
  "src/data/sitemap-static.xml": "dea2fb6ebf56d25d410ee1f4c4b0ebe27a3bedad",
  "src/lib/seo-intents.ts": "1556e6f24ffc420424241638dd5767c79d3ae41a",
  "src/routes/leistungen.index.tsx": "80861dbf872a770f73dd48e55fe9cc2d5a366081",
  "public/llms.txt": "a4fc563e86a8b9ffa094cf637770f01170bc2170",
  "src/data/editorial-guides.json": "94b535fb2dfcb73a2cdbe14b759c6bfb5c133d01",
  "src/routes/leistungen.$slug.$city.tsx": "b4e52ec90d79896a586dee94cb9f5d84a04607a2",
  "src/routes/leistungen.$slug.index.tsx": "2b7df5429bbc7d1bb87be147a416b3797becf628",
  "src/routes/ratgeber.$slug.tsx": "3780c2776ed81c57692d915a392b7c46e29b2758",
  "src/routes/ueber-uns.tsx": "e313103f342724e06af9b3327d3c2cf6c428bc6b",
  "src/lib/seo-policy.ts": "4a26dce0475b49b5b54ae549034909b6e0d8d9ef",
  "src/routes/dellen-hagelschaden.tsx": "c023db13858ba444fe446ecd3ae66ef884fff8b1",
  "src/routes/luxusfahrzeuge.tsx": "baa8da7c2319f5fcf13ea7a515a7210771075dbb",
  "src/components/city-landing.tsx": "1730e7c8420dd52ada7c7085c332063cb7b4d798",
  "src/components/city-regional-service.tsx": "f3490447fd670158fd68e596985b386d25365166",
});

// November 28 owner request: Loßburg as second full location (opening mid-January
// 2027, address follows), smooth anchor jumps below the fixed header and dark text on
// light buttons. Facts confirmed by the owner; see docs/lossburg-standort-2026-11-28.md.
const APPROVED_LOSSBURG_BLOBS = Object.freeze({
  "src/components/city-regional-service.tsx": "6f8ab9607e3c49ba854eff2d89ae4b5c78749d90",
  "src/data/site.ts": "0c1ef3d0b995a5d6da478cf10b9db21632078c67",
  "src/lib/city-copy.ts": "72c4f3d0cf380403fffaec1d33d55cd94f324ef3",
  "src/lib/seo-intents.ts": "964be1db92ce0f4872fbeb28efd40c55c8adf8fe",
  "src/components/home-page.tsx": "da6660f8d875f443f4c5194e761508389e86c788",
  "src/data/home-location.ts": "1a5c9213f197d2b08e4f786d947c5f8a581ff7a7",
  "src/components/dark/dark-home.tsx": "9a5a8e8c76f6e5a04f7ea069df88a697b22550cf",
  "src/components/regional-home-details.tsx": "71d15dfdf8dbb6aad21e9a7c7fa62e8123b0e547",
  "src/components/configurator.tsx": "ae3f4c3623237e906ace0a0ac4d706bf2e632f4f",
  "src/components/dark/dark-chrome.tsx": "4983775a27ac052645b99c4002291e667acc2928",
  "src/components/full-service.tsx": "4055c88b9ef15615ae74e394aea0e8575895c61d",
  "src/components/rundum-service-form.tsx": "810867c323805ae5e5e379d2107cd15505d30e7b",
  "src/data/editorial-guides.json": "0f7a73327fcdd0571fdb66a8d4cee5ae9f328cb7",
  "src/lib/seo.ts": "3f87375f60311facfdc5399e7ceda7bf5db308f9",
  "src/routes/__root.tsx": "df3d24593d9dac530ff6c8118e3e1d84d8a9a647",
  "src/routes/leistungen.$slug.index.tsx": "34457f14c9de7f8b152c03d9ca4e24ee0adec099",
  "src/routes/preise.tsx": "c11eb5fc30fc78b93dc7e45d405b7067aadab992",
  "public/llms.txt": "39f889f87711ae0c6c28d834635fdd681e826d78",
});

// November 29 owner-requested site check, approved 30.11.2026: mobile CSS hides
// <br> in headings, so a space now precedes each break ("inLoßburg" -> "in Loßburg").
// Wording is unchanged.
const APPROVED_HEADING_SPACE_BLOBS = Object.freeze({
  "src/components/dark/dark-home.tsx": "8fee74fd10143a5d4467bccadda8b303da9736ec",
  "src/components/regional-home-details.tsx": "a2377e1628c06789755592991047c802190a0c9c",
});

// November 30 owner request: full website review and correction (30-point order).
// Copy, price formatting and Loßburg status from one central value; decisions and the
// change log are in docs/gesamtpruefung-2026-11-30.md.
const APPROVED_GESAMTPRUEFUNG_BLOBS = Object.freeze({
  "src/components/city-landing.tsx": "668dd536011c2d09b8abedbf900b467299e57adc",
  "src/components/city-regional-service.tsx": "2d94950d54467c065c1f637f76b81e91bc8d0a98",
  "src/components/review-showcase.tsx": "724fa4e9b460a614370d335bf7acfe2098950159",
  "src/data/site.ts": "fc172c8f316338303e831c9aebe9832080141b4b",
  "src/lib/city-copy.ts": "d66c8ccb3ade386458eff31a1a72831ee630af7c",
  "src/lib/city-logistics.ts": "cc8c8062b074b9979b99a39a00efe6c9a9534a9b",
  "src/components/dark/dark-home.tsx": "4139ff1b8f5ccda9f3e6c2fe1debf570d239abc8",
  "src/components/configurator.tsx": "0ae4ab51bc485846db76b6287c5727f6411616ff",
  "src/components/dark/dark-chrome.tsx": "550f83ddbe3724587ca91584299d89e068ecca9f",
  "src/components/rundum-service-form.tsx": "818bbe4c808c435455a439ce20ad75f62239a618",
  "src/routes/kontakt.tsx": "5751a5cefaedbfe0ebd07637dbe2d7a7c47e86f5",
  "src/routes/leistungen.$slug.index.tsx": "986f65a9e71bd718cf78a28ed4138802ceab3e61",
  "src/routes/leistungen.index.tsx": "dea3b4242431384d825245c10737886bc3906ffb",
  "src/routes/preise.tsx": "b18f66db736cb2d29ec69e06bcec86e083d24d5c",
  "src/components/whatsapp-photo-cta.tsx": "3704cf1c778940e396cbf4fb5da6de766c724b1e",
});

// November 30 owner request (Lars approved in the project thread): /luxusfahrzeuge
// shows the professional customer photos from the homepage gallery
// (public/media/dark/customer-selection) instead of the older S-Class coupé edits.
// Copy only adjusted to plural ("Kundenfahrzeuge").
const APPROVED_LUXURY_PHOTOS_BLOBS = Object.freeze({
  "src/routes/luxusfahrzeuge.tsx": "ba09497c1e75e1debf0834e575b9f99c1832ef55",
});

// November 30 owner request: OnPage audit of /leistungen/fahrzeugaufbereitung
// (Lars chose "implement and publish" and the SEO version of H1 and intro).
// Title, description, H1, intro, package overview, three service FAQs, internal
// links and Service offers in JSON-LD; docs/onpage-fahrzeugaufbereitung-2026-11-30.md.
const APPROVED_ONPAGE_FAHRZEUGAUFBEREITUNG_BLOBS = Object.freeze({
  // Follow-up the same day: owner-supplied customer photo as hero, new alt text.
  "src/data/site.ts": "c854f1973460d644ca0230ff0e5d7d55ef22f3f0",
  "src/components/page-hero.tsx": "86b3854d6541596da54b4faa5afbe582bfe1c1d2",
  "src/routes/leistungen.$slug.index.tsx": "edf80027dffa7617c3038242c839a005cd4fc08d",
  // Same PR, no copy change: the booking mode switch pins its picker in the
  // viewport while the swapped panel mounts (booking-ui at 1440 px since #46).
  "src/components/dark/dark-home.tsx": "2d1a86938fc7f82a52ea4a74d1e756c27321a624",
});

// December 2 owner request: targeted partner inquiries, location roles and crawl policy.
// Pin only the changed, previously guarded sources from PR #54; all checks still run.
const LOCAL_INQUIRY_CONTENT_BLOBS = Object.freeze({
  "public/robots.txt": "92c32fbd686c58d58eefff8110eedc4a8a6309fb",
  "src/components/consent-banner.tsx": "f2d70e6cd8033dab8fc27ebe42b0bdb82b4dc950",
  "src/components/city-regional-service.tsx": "9c3c4dd3cf29efe78f0e92ddd760bf7ebd57e41d",
  "src/components/configurator.tsx": "6ba039b72e68dfdf182476da7050a13950da085d",
  "src/components/dark/dark-chrome.tsx": "6686a93f9d685af93f28b49d875f39cfebbf87e7",
  "src/components/dark/dark-home.tsx": "42db717ea6cc4bd91d2c2f218694ed88271d30bc",
  "src/components/lazy-rundum-inquiry.tsx": "d726dcdba25dd2b84a9b64e86318e36f70327b5f",
  "src/components/photo-inquiry.tsx": "eaa12762d26a7038d462c3875c26a1b75aedae8f",
  "src/components/regional-home-details.tsx": "724a63f9edeb46235ca2586847c57873521fb57b",
  "src/components/rundum-service-form.tsx": "b3a22df62a596c669cb5e1b2cd51a15484e899dc",
  "src/data/editorial-guides.json": "76edc310c0ae670ab3b1c9d4da691811ade01397",
  "src/data/home-location.ts": "24936843c79cde4ae85122bf8286cbef12b342bd",
  "src/data/site.ts": "695ceabb0994635b8e7c9cd94d3c5e8d363c6386",
  "src/lib/city-copy.ts": "ebed83f2fc5b3df920204a9dd6a7ab5de0f10cb0",
  "src/lib/seo-intents.ts": "1b48ea7de2a255a55d87c50b2af4dabae262781e",
  "src/lib/seo-policy.ts": "96db7019964705a7614532afc31453da3a3e5e3c",
  "src/lib/seo.ts": "96ba33f5f641f9a0f0f8c74fccbb31628a9e42e2",
  "src/routes/leistungen.$slug.index.tsx": "854a2aeee4e0e317f046234201f5860ec40320ef",
});

// December 2: the owner moved the process and booking sections below the homepage gallery.
// The same homepage now contains native disclosures for pickup areas, guides and service links.
const GALLERY_BOOKING_BLOBS = Object.freeze({
  "src/components/dark/dark-home.tsx": "b9b099cd730ccb1e28dbbc558d77c79d4eb13620",
  "src/components/review-showcase.tsx": "83e30edb8525b8a6a2be66a577aa99395f160b78",
});

// December 2 owner request: targeted inquiry and local copy on existing pages.
const LOCAL_SERVICE_CLARITY_BLOBS = Object.freeze({
  "src/components/partner-landing.tsx": "ad0073be6a492076c9b8d376952089967f46ebdf",
  "src/data/site.ts": "93198264553d99036bffec4bfb5d299bb8dec37f",
  "src/routes/galerie.tsx": "c80a7a1ef78f9f46d3aef4e45e73a651bacbab4b",
  "src/routes/preise.tsx": "badd830fa15015963e940d23e53d2a40c3f35b22",
});

// December 2 owner request: correct the page-specific Horb JSON-LD only.
// Keep the two reviewed sources pinned; other protection baselines are unchanged.
const HORB_HOMEPAGE_SCHEMA_BLOBS = Object.freeze({
  "src/components/home-page.tsx": "8830caca061095abab19bd0d44cd9ba94ed39c50",
  "src/lib/seo.ts": "3432348a1afd9f7abc3479711ccdfcc04c5bc162",
});

// December 3 owner publication approval for PR #53 (reviewed copy at 6f39a54).
// Paint thickness measurement is included with every polishing service, without
// a separate price or booking. Pin only the five changed public sources.
const APPROVED_LACKDICKENMESSUNG_BLOBS = Object.freeze({
  "src/data/site.ts": "e5cccefbc527758430c9f47ddf9c97fd1e760f6b",
  "src/data/sitemap-static.xml": "71b566f8c143ab3febdcbdad257fb4aa7ac3e11e",
  "src/data/search-watchlist.ts": "6d87b7e7f88a30ec2ace8aa3bb153664e370da42",
  "src/routes/leistungen.$slug.index.tsx": "4a0adfab1096905a22ec40f74554fd420bc7cd63",
  "src/lib/seo-policy.ts": "7c3d4de138aa9f9ea0dee8530bd4fe223bcf743d",
});

// Owner-requested SEO check. Pin the two changed public components exactly.
const HOME_SEOCHECK_BLOBS = Object.freeze({
  "src/components/dark/dark-home.tsx": "3f56d88dd7790f0289fcaa89cb447163c238c1cc",
  "src/components/review-showcase.tsx": "a40bf9e57ee87927ba0b59f1be0571b6fa3abbcb",
});

// December 4: operator-requested Seobility copy, metadata and decorative media edits.
const SEOBILITY_DECEMBER_BLOBS = Object.freeze({
  "src/components/city-landing.tsx": "f287d8618ffc388befe3d9a4fd85a6c89a60cd3b",
  "src/components/dark/dark-chrome.tsx": "04ac476871765aca4d7500970a9d92859dd406a2",
  "src/components/dark/dark-home.tsx": "0504192cac0b6a392aed4b68f0e2cd9f2d432082",
  "src/components/partner-landing.tsx": "ab297a1edde2a164fee4d3a1d9381a6da15e4e0b",
  "src/components/whatsapp-photo-cta.tsx": "dc57ce0f68c7181cecf6ecc0c8e3a80b8dce870f",
  "src/data/editorial-guides.json": "d8f0c8ae4e3ae6f102d6b0ea2cdb58e3123b8e78",
  "src/data/home-location.ts": "169e1204bc9e4b6f36288bcadfef66c4ba8451ae",
  "src/data/ratgeber.ts": "f885199477f9dc16b5f12a39f1a044bf51e083bf",
  "src/data/site.ts": "a13a77ccb568dd9ef4572f663baf0754c199a714",
  "src/lib/article-navigation.ts": "0d9422670cb173563d3cc973699d843d7dae288f",
  "src/lib/city-copy.ts": "6f83436807de29c5bd6b937eeb87d2c43c151ead",
  "src/routes/abholservice.index.tsx": "f5c03bde1443b0eaaec98cbc3dc8a18004c4a632",
  "src/routes/b2b.tsx": "442b01b0ccf4cc40fead26aaf2f3b945b484fc68",
  "src/routes/fahrzeug-zustand.tsx": "c8fe149c41e327550cc722cecb6f9a00f98a6de4",
  "src/routes/galerie.tsx": "c76c1b0b6cac1ef80872f1507351d89ee303894d",
  "src/routes/kontakt.tsx": "6f5aff7f260e715cd5860600340525db6e205155",
  "src/routes/luxusfahrzeuge.tsx": "c5fd3c406a435c8fbd6b70a5b5780d96637ea30a",
  "src/routes/preise.tsx": "915d81df724e440c7f7a63aecb7cc1b7630ff6c2",
  "src/routes/qualitaet.tsx": "84ddb38e7ca5885752dec940cbbcffdb8cd65194",
  "src/routes/ratgeber.index.tsx": "a736beba48692468e6e0764760d0f86d7e795dd8",
  "src/lib/city-logistics.ts": "2f84977daa783432d0924bf3338c9e022559895c",
});

// Reviewed follow-up to the December 4 live audit (crawl 16394529).
const SEOBILITY_FOLLOWUP_BLOBS = Object.freeze({
  "src/components/customer-video-gallery.tsx": "8bf9427250e477578d2868e0f4681a4890051bb9",
  "src/components/dark/dark-home.tsx": "435db0085f1c85169de4f95d9a6e2cecb9fd94bb",
  "src/components/full-service.tsx": "b4c753330bccc39b2cabef1b7c935eb80df51eff",
  "src/components/partner-landing.tsx": "47bf84079fa794d2183917cfce5008f1dccaed0d",
  "src/components/regional-home-details.tsx": "8579b197146a5826889aeee877c95918f1212c00",
  "src/components/review-showcase.tsx": "a869569f4fdc596a99220f9fde177535432c8d77",
  "src/components/service-sections.tsx": "c612e458fcbf4c4c348b4a7556abbffbdcfe6da9",
  "src/data/customer-videos.ts": "93aaf49eaf2d7d1408a99dfcf606632ac60adc25",
  // December 4: pickup handover, interior package costs and the BMW polishing guide (PR #72).
  "src/data/editorial-guides.json": "5be3510d5afcdb2616bb3f144b01f8bdd079f1fe",
  "src/data/ratgeber.ts": "df13fc223db191a219183938b8c27ae74dc92b0e",
  "src/routes/b2b.tsx": "ce45c44121d1a879e19ccf7405710e0aaadd7e74",
  "src/routes/fahrzeug-zustand.tsx": "27fe78e27db21ead56499dec335e4ffd54083b89",
  "src/routes/galerie.tsx": "a9167dd1d7250f65289516b41032f1c31d788b9c",
  "src/routes/kontakt.tsx": "bf4915231d0658686c10ed2f270ec8033984c0ac",
  "src/routes/leistungen.$slug.index.tsx": "a46c9d55682ddd6cbdb07d8209ec88462f0f4f66",
  "src/routes/qualitaet.tsx": "361e931820a3b922169114f3f8d08242dc3d1534",
  "src/routes/ratgeber.$slug.tsx": "28e1500166cbf3da676df1cd8cb7de195b3736e1",
  "src/components/city-regional-service.tsx": "f67fe07f621e51d249573ac3ae073845753b5cc1",
  "src/components/whatsapp-photo-cta.tsx": "237b9f7fdd230bea07ae68c8918034a96f56d5af",
});

// Owner-requested Google profile inquiry flow (December 8, draft PR #73).
// Pin only the two reviewed public source files. All other content checks remain in force.
const GOOGLE_PROFILE_INQUIRY_BLOBS = Object.freeze({
  "src/components/dark/dark-home.tsx": "e68006e3a9c04e36dd272bba5346abb56d9b8d0f",
  "src/components/regional-home-details.tsx": "284e31c6470fa4f1984b548aa565660faa5eb3cb",
});

// Owner-approved PR #74: Loßburg workshop opening on 1 January 2027 and separate pickup copy.
const APPROVED_LOSSBURG_JANUARY_FIRST_BLOBS = Object.freeze({
  "src/components/dark/dark-chrome.tsx": "85d7ceaba734177ce374c5f9dee33d4b6cefc59b",
  "public/llms.txt": "bb6f15a5e8c0e93078909099226b256b1feb074c",
  "src/data/editorial-guides.json": "61a6544104f2b99da453e40ec71622c28e75de4a",
  "src/data/home-location.ts": "6d60b85f3272a2acc201971c9ac7e48763cbce81",
  "src/lib/city-copy.ts": "7f38b15722b28502682cd660f8997f3bdb5262ee",
  "src/lib/seo-intents.ts": "647b3d552b752acf79544243876b1c76c0d07a72",
});

// December 10 owner request: Studiofahrt hero video with scroll scrubbing, SEO,
// visual hierarchy, unified "Wir" copy, /preise example prices & pickup table,
// and unique /freudenstadt-lossburg local details + FAQ schema.
const APPROVED_HERO_VIDEO_SEO_OPTIK_BLOBS = Object.freeze({
  "src/components/dark/dark-home.tsx": "dcd775780efe26d9ec0dd38eff1b75d09f3896c7",
  "src/components/lazy-configurator.tsx": "6a0d08bf1f215464d15ceeb1436f36c644ba9a70",
  "src/components/regional-home-details.tsx": "620527977cccba058160bae67025336541aa5500",
  "src/data/home-location.ts": "2aa37c072eac6191209889ce18c8c7864bcff4b2",
  "src/data/site.ts": "2391b7543e27c96b7e0a55203ee9a453614930b7",
  "src/lib/seo.ts": "386f14858b9b590f4c26ecab4834ac23d1f5b0b3",
  "src/routes/preise.tsx": "21740cf5617ad0b9598438615a755a4ff8658544",
});

// December launch: exact reviewed versions; later content edits still fail the guard.
const DECEMBER_CONTACT_BLOBS = Object.freeze({
  "src/components/dark/dark-home.tsx": "850762d85bf50f82322319590c8f268b663b79cc",
  "src/components/dark/dark-chrome.tsx": "563a7b523a7d0087f041ee235ced1c793dc0ab47",
  "src/components/lazy-configurator.tsx": "933436477482a56f47432dff3afc7a817d900c4e",
  "src/components/lazy-rundum-inquiry.tsx": "c75b387c9ee336e9701fb70af5a9cb8f89dc8e19",
  "src/components/christmas-voucher.tsx": "c82044c16b58acc8f12d3a7b9c75b7c548522033",
  "src/components/inquiry-load-boundary.tsx": "fd01af6ee32ec64567a154e275234a401994c197",
  "src/components/whatsapp-float.tsx": "703074c225571b56d9b8e2c7c0ce7d834745da8e",
  "src/data/home-location.ts": "1fef5f42b5fd10f0c121f4fbe9e12d42345f50b4",
});

const DECEMBER_MERGED_BLOBS = Object.freeze({
  "src/components/dark/dark-home.tsx": "9dc6ecd19af18df733389794a3b12d2939740702",
  "src/components/lazy-configurator.tsx": "a0372b90beb8771d19fb368759bf47fa540c489d",
  "src/data/home-location.ts": "48c0498d7f430b7c97c5e5156cc1856a10b5f864",
});

// December 10 technical audit: gallery/hero-gloss image dimensions, ratgeber seoExcerpt
// fix, JSON-LD on /qualitaet, /fahrzeug-zustand, /b2b, and canonical GBP hasMap URL.
const APPROVED_DEC10_AUDIT_BLOBS = Object.freeze({
  "src/components/dark/dark-chrome.tsx": "e8b0827f5d7947eb6d312f3282c8721ed6a59942",
  "src/components/dark/dark-home.tsx": "2b77a16fa6ae7aa7556d5ec1f4a624ebb94c116b",
  "src/components/page-hero.tsx": "08480f6932e99d1f657ef6f80a6b51315692754e",
  "src/components/whatsapp-float.tsx": "2482b70d526eb4ea610f538f752598701812d18c",
  "src/lib/seo.ts": "5875bab4bacc0e9c0ef5c805bfebf0bc86d613dd",
  "src/routes/b2b.tsx": "3d78c431ce6eb8d2963321ae775ed0bde9ae6da1",
  "src/routes/fahrzeug-zustand.tsx": "5473f8c11149b9b90d485e4e0c94d82f61c1d96f",
  "src/routes/qualitaet.tsx": "068ec8e3de9baef8f14b5d5cd0aa3da5d11e53cc",
  "src/routes/ratgeber.$slug.tsx": "fdc99f7d56f3691e2086d81d9d61b640fc79ad04",
});

// 11.12.2026 – Werkstattzeiten, Terminabsprache und Hol- und Bringservice.
// Die gemeinsame Textquelle und die Daten der Visitenkarte sind ebenfalls geschützt.
const WORKSHOP_HOURS_BLOBS = Object.freeze({
  "public/llms.txt": "5462d8711fbc314270e8ac009836f04cf709cba9",
  "src/components/city-landing.tsx": "7ec9389d787321359189b1e969e46f4ea3abbc45",
  "src/components/configurator.tsx": "7c30535618075b5199cc8b2343902861fe32c065",
  "src/components/dark/dark-chrome.tsx": "0a6ca47e4b0a967c9c92c834ec3c0c2bfb636181",
  "src/components/dark/dark-home.tsx": "1f1672b068a88dde795e7da6f080d586d744a9b5",
  "src/components/regional-home-details.tsx": "7aacd04d16fb95aed8fca3067f7ff13996e323bd",
  "src/components/site-chrome.tsx": "042304d50d6518e241adef7970f1bd1c875adcf1",
  "src/data/contact-card.ts": "00b892bdc44ebd7cab6e9f633dc378ae222409c8",
  "src/data/google-profile.ts": "a03ad267dc5a6b2ce11693a3f8b24f008f61a1b8",
  "src/data/home-location.ts": "db78f6dc486b9e5b0dfd69b6bf0fa85812493e04",
  "src/data/ratgeber.ts": "89a4079994e1ef06ffd2a5118ef6d847bb665355",
  "src/data/site.ts": "ff40a0dff6abf161bd9c82bc379acd9e8e91ff30",
  "src/data/workshop-hours.ts": "ecd266c0a30c6b4170a098cbba35358617405b4e",
  "src/lib/city-seo.ts": "7ed239345f95365c4a8776eb1ffe74340a256530",
  "src/routes/abholservice.index.tsx": "31ddefb94c68531e9968bfeb273dd64ed3810364",
  "src/routes/impressum.tsx": "a0c88137c75a562ebec9412356891c5936805c16",
  "src/routes/kontakt.tsx": "2f793ace0f47f5c908827bf200aa9f03b97fb94a",
  "src/routes/leistungen.$slug.$city.tsx": "fb46d1db1029eacef09cbd4ca3eef5ffa3fe3434",
  "src/routes/preise.tsx": "62c238b8dce99fc3c9320590f3dbb5b05110f084",
});

// 12.12.2026 – Freigegebene Vorschau mit nativem Scrollen und einem Kundenfilm.
const APPROVED_SHOWCASE_BLOBS = Object.freeze({
  "src/components/dark/dark-chrome.tsx": "808339ce8820df63c88814eb90aa1a147304d55e",
  "src/components/dark/dark-home.tsx": "28a78c011355468a9335259e2fa4328a7dd84bcd",
});

// 12.12.2026 – Werkstattdaten, FAQ, Faktenblock und unveränderte Seiten-Metadaten.
const APPROVED_SEO_WORKSHOP_BLOBS = Object.freeze({
  "public/llms.txt": "80025da152c80bed0ee71cf151a0bf8637e761bf",
  "src/components/city-regional-service.tsx": "56c90cb44972b54619694ca68222bddad49d90b3",
  "src/components/dark/dark-chrome.tsx": "506959198fbe887035b84cd30c6dc060fa527199",
  "src/components/dark/dark-home.tsx": "e09e40a4bb4390f8ac96839ad7440b831bd6a6c0",
  "src/components/partner-landing.tsx": "1ac6d0c24bc85097976bea2e085d2d0db8e7ef85",
  "src/components/site-chrome.tsx": "9bc7caed4b3dcc140304d38ea387b4ee6670ac2c",
  "src/components/workshop-facts.tsx": "ca705052f97a892967d0aa46d63f0b7ca1db6541",
  "src/data/editorial-guides.json": "240435f4c9ef42ea4509b79709079f5e7c0ad2c1",
  "src/data/google-profile.ts": "37903bfe4920005a1857d7f53dcfe47888615bec",
  "src/data/site.ts": "4afadf4e8df7349df7c2ee8b698e08c40f0a6e83",
  "src/data/workshop-hours.ts": "676d91030a077ff83f83c9f5e41977086a01a57b",
  "src/lib/city-seo.ts": "6808dd09422c3d075bff157f20900e70c5bc7e91",
  "src/lib/seo.ts": "adfef8c499d36c714774a5798b935e41d055a578",
  "src/routes/fahrzeug-zustand.tsx": "88eb9e10f2d95387c15cf6cb173067d7c62dacad",
  "src/routes/faq.tsx": "0d6183408d1f298e9d9006285cb6a9e99ea637a3",
  "src/routes/kontakt.tsx": "024bd4203ccdd6c64e6df22951b89edf60d81a6f",
  "src/routes/luxusfahrzeuge.tsx": "af7512ce3fea74808f111d094e45e6a191d596d5",
  "src/routes/preise.tsx": "f7465cb260ba416b7abc73b8f8376a55c6913b6e",
  "src/routes/qualitaet.tsx": "150ae3532d98d6d887151cf0d7f3da2bf30407ab",
});

// 12.12.2026 – Bewertungszeile 4,9/21 oben im Hero (Inhaberfreigabe).
const APPROVED_RATING_BLOBS = Object.freeze({
  "src/components/dark/dark-home.tsx": "8a654a3d8323abccce6387cffc68547587a45988",
});

// 12.12.2026 – Kompakte Terminwahl, Hero-Link, Datenschutzfeld und Eröffnung am 1. Januar 2027.
const APPROVED_QUICK_BOOKING_BLOBS = Object.freeze({
  "public/llms.txt": "e674fca7280bf9395c1b88286909014e7f6168d8",
  "src/components/before-after-slider.tsx": "68dc45da4a75aac47136dafeaf1a74a7f8a19d94",
  "src/components/configurator.tsx": "357558860a43cc90ce1b7e367156a180decc2a59",
  "src/components/dark/dark-home.tsx": "51a80e8b4fa0f8a49c07e8ed175f65da5e57262a",
  "src/components/photo-inquiry.tsx": "a19c7cf91dd3dfac0dfc294597f588ad6e2110ee",
  "src/components/regional-home-details.tsx": "40948da83f42b52cdfd6c5bc39b3532dace61233",
  "src/components/whatsapp-float.tsx": "e8d8b3ff03723e7a7ef448f2898a1d4125dd37ef",
  "src/data/home-location.ts": "8b5183ef2de7e35247d02e4c394b475ae6588899",
  "src/lib/seo-intents.ts": "1b48ea7de2a255a55d87c50b2af4dabae262781e",
  "src/lib/seo.ts": "50627db16eed0e216b1fb9a5c1deafd82146d876",
  "src/routes/preise.tsx": "52cc0b210de0656a1b7e7153112e14e7e9ba353e",
});

// 12.12.2026 – bestätigten Eröffnungstermin 1. Januar exakt wiederherstellen.
const APPROVED_LOSSBURG_RESTORED_DATE_BLOBS = Object.freeze({
  "public/llms.txt": "daa7d9fd1ede5f696cc8363f7be09a86b0712695",
  "src/components/regional-home-details.tsx": "b56ee2989a5bfeabbf189243e3c0dca947d42d1f",
  "src/data/home-location.ts": "5d94ee5aafd1451712516a23c7b913572aea7785",
  "src/lib/seo-intents.ts": "195081f88005664a9ea817bf62bae74da7a4fbc2",
  "src/lib/seo.ts": "40a4451499082274e8c8faa9758d520b6d04650e",
});

// 13.12.2026 – Text, Navigation, Beratung und regionale Angaben. Die neuen
// Inhalte einschließlich ausgelagerter Detailtexte bleiben bytegenau geschützt.
const DECEMBER_SITE_REVIEW_BLOBS = Object.freeze({
  "public/llms.txt": "432fa67b55d446aac599a8c937f623746593ce78",
  "src/components/city-landing.tsx": "23b1659b04d807f609e3e60c5e374feb47789abb",
  "src/components/city-questions.tsx": "a35c06697a2027271fbf987bb0b6635de393931e",
  "src/components/city-regional-service.tsx": "9adeda098dc7837a0d656a8e5a8bcf40d4835873",
  "src/components/configurator.tsx": "a2150d9692d98af02ae933a9052614bf0249fcce",
  "src/components/consent-banner.tsx": "7554faff4103046f2be740ab3a1e7a66a90554f5",
  "src/components/consultation-label.tsx": "28afb881001fa9d9b1c1e60957f5f62ed492bbf3",
  "src/components/customer-photo-gallery.tsx": "757800d59880e0abcf0cd8ba55a2b4532f1d3df6",
  "src/components/dark/dark-chrome.tsx": "c8649354e3a8ef1bf05bd4de815e86f75fbf2a9e",
  "src/components/dark/dark-home.tsx": "7f28c62bcd8a6e2526df0e857265464bbefac175",
  "src/components/full-service.tsx": "8157e070018a46c8038a84d949be3c4bbd886ebf",
  "src/components/guide-sections.tsx": "fe5c7de6e83c766534d766358f4cde462f0ee1f5",
  "src/components/lazy-configurator.tsx": "5d228b76234b0e87a2208dbb4841e08ff603a647",
  "src/components/partner-landing.tsx": "bf3adbe929268174bd89a56890172aa633bc5e9e",
  "src/components/photo-inquiry.tsx": "52751047209a7b3df1eafc207e9e76510c48281c",
  "src/components/regional-home-details.tsx": "2a6db0684f354004bcf778b8d60c919541beb8ae",
  "src/components/rundum-service-form.tsx": "4bafc2289f0d31f7786745cdd7bb99e18f32fef3",
  "src/components/service-detail.tsx": "949b4b1d3a70a0dc522bbe228a8e226d8d19e037",
  "src/components/service-price-note.tsx": "5a621fd194954d46d454aec68c47cd0b2884513e",
  "src/components/site-chrome.tsx": "3f315bdedd8b7da41f5f27726ceba93816edce8e",
  "src/components/whatsapp-float.tsx": "7bb21b93003641b6366e33b0a21c9a3d42bb1ff5",
  "src/components/whatsapp-photo-cta.tsx": "65cfa6acc17aa788457cde4573af1e5f75701047",
  "src/components/withdrawal-notice.tsx": "73386b12280a5a853e1837174d81e1e233159cc7",
  "src/components/workshop-facts.tsx": "2a3a202382b8cf6007751a31162da4f1929974f0",
  "src/data/editorial-guides.json": "4a481982326d5932f597537d5d257556ac088ad4",
  "src/data/home-copy.ts": "2251f47f61c4c4470edb7be839bce426c51f9ffe",
  "src/data/home-location.ts": "735d7b0da0147c59c88aac3860e2546235302b13",
  "src/data/ratgeber.ts": "cb8f2fbf8cdb80b5577a58b440865d6c494200a0",
  "src/data/service-directory.ts": "33197f2903ac5c66eb1759b1ad3d027b2177c775",
  "src/data/service-page-copy.ts": "2a7b383be7fe7168b191fe99e1a0079081a297d3",
  "src/data/site.ts": "d0c4753a943459de3d84aaf8960a8e5d5170d086",
  "src/lib/city-logistics.ts": "b7155bffbd689de0a6a941c4941eee64a1602ab8",
  "src/lib/seo-intents.ts": "e7a188405845365f4e9368aee809328dd87da5fe",
  "src/lib/seo.ts": "942e07eff51fd462afda45f26113cf27f9497db7",
  "src/routes/__root.tsx": "ed18a9325749fac4e0488a15033a25fdd15e3a1d",
  "src/routes/abholservice.index.tsx": "b024f44e47ed3ca024803439d3594921e8159e58",
  "src/routes/b2b.tsx": "da4cf18108d7dbe9ce8cf8d38284c833e5c266ef",
  "src/routes/barrierefreiheit.tsx": "95a76c044baece1de252b89b20ac560cc4432e4f",
  "src/routes/danke.tsx": "a71211b167e12431a79ee96059c8068cfed33168",
  "src/routes/datenschutz.tsx": "a931c98ed806258cab96340979701c5b71bd2b47",
  "src/routes/faq.tsx": "7392c89a98dad070fa82e124c88cfdf465f41a33",
  "src/routes/galerie.tsx": "6cc85c8c1857fce2109fc9918b8a40d39b043f2c",
  "src/routes/kontakt.tsx": "3a74e022227c38c765ea008a99e152bacdfdf9ec",
  "src/routes/leistungen.$slug.$city.tsx": "7441892190820e17a77042901d7dd6e24183877c",
  "src/routes/leistungen.$slug.index.tsx": "e9546fad9d2e2d8e30f75e77e3a24bf828f11dfe",
  "src/routes/leistungen.index.tsx": "e8107c5256984f48635387353dbb991ebe01aba5",
  "src/routes/luxusfahrzeuge.tsx": "7debabb38fc3199be60c2d907d60a29c06448f7e",
  "src/routes/preise.tsx": "ffa315b0201f58d0d3a211212af34bec5ee2b836",
  "src/routes/qualitaet.tsx": "79505e49fe5d0cca3e737a2fb65a98fe32b0795c",
  "src/routes/ratgeber.$slug.tsx": "3be4a5119f4692cacbb274944509786f4ab38966",
  "src/routes/ratgeber.index.tsx": "e28b2e22daa9ad16b688520153647a1d44f2f13b",
  "src/routes/widerruf.tsx": "426b16a94ee672eff6c5d217661085dae8fa75eb",
});

// 13.12.2026 – Inhaberfreigabe Paket 1+2: Meta-Descriptions der Hauptseiten
// (Loßburg ab 1.1.2027, Hol- und Bringservice, Pakete ab 149 €, 4,9 Sterne)
// und GA4-Kontakt-Schlüsselereignisse phone_click/whatsapp_click/email_click
// im zentralen Link-Handler. Sichtbare Texte und Design bleiben unverändert.
const DECEMBER_META_TRACKING_BLOBS = Object.freeze({
  "src/components/site-chrome.tsx": "f96ae7ec31b6b6188b197e5124fc5c2f39d9e5a8",
  "src/data/home-location.ts": "cb0ef4e6974739b8fb326d1a141ac28c6eea7510",
  "src/data/site.ts": "c537e01575799146b28cd3e08b01f0dfc9eed862",
  "src/lib/seo.ts": "e042c69c953b8eaaeaf065b4f121ec7d0de308d1",
  "src/routes/index.tsx": "695a03c81084f94813a173aa6085c396a0de6382",
  "src/routes/kontakt.tsx": "850e63d67f89a36717a0bb0efa1ee0fb89243065",
  "src/routes/leistungen.index.tsx": "02ffae1960ebfd17ac5c5aec8c1eb96cd9eb9786",
  "src/routes/preise.tsx": "2b04000a5fff0aeaba49cc5fca0ca64128b34fa6",
});

// Bei der Integration der aktuellen Meta-Texte in die geprüften Paket-
// und Zahlungshinweise ändern sich die gemeinsamen Dateiprüfsummen.
const DECEMBER_COMBINED_BLOBS = Object.freeze({
  "src/data/site.ts": "04cc3c32fc48a0a62c9cc862db8da7c14c896279",
  "src/routes/preise.tsx": "97b277c20d60523100aaf525fbe2cb3af8d2a186",
});

// 13.12.2026 – Ortspauschalen in §4 und Fotowege im Datenschutz,
// deutsche Trennstellen und Abgleich der Leistungstexte mit den Ortsseiten.
const DECEMBER_CORRECTION_BLOBS = Object.freeze({
  "src/components/christmas-voucher.tsx": "75fe7465b935168ab93720b2e7c2410a943d2266",
  "src/components/customer-photo-gallery.tsx": "dbee0d65d05e0fb1343790481c22861269bd8d4e",
  "src/components/customer-video-gallery.tsx": "dcb29e7fcb4b2a88533d476e440d9f8c773726c1",
  "src/components/dark/dark-home.tsx": "ff1e8af28d406ad3783c33458e63aa3466935a01",
  "src/components/hero-text.tsx": "5630d2deb78f5c05408bfe6203a1c97cf08bde3f",
  "src/components/page-hero.tsx": "656fbf64663fe789e49a1c0be749f6828f0b3ef0",
  "src/components/service-detail.tsx": "4df470534a58aa201e99eb5c56eafb9758e8f5e9",
  "src/components/whatsapp-photo-cta.tsx": "1ff0907bfa936299192806cb6c519c9033007015",
  "src/data/service-page-copy.ts": "66902ea60974fac7cb4b409d2bb5e86867f9cfe9",
  "src/data/site.ts": "664cfe24929f09d8c2b004ae06d7f3d84a78d0c7",
  "src/lib/city-seo.ts": "c0836ef6744e71c0a08d4acc9c8853093b2a3ac6",
  "src/routes/agb.tsx": "a1d507c51dbeb2129bd01861247f313ae8156b6b",
  "src/routes/datenschutz.tsx": "3dd2deb61f31d46719824c70df1e6cc71bf3c52c",
  "src/routes/faq.tsx": "685544653f5a0fcf99feafe8aa1c2405f32bd911",
  "src/routes/galerie.tsx": "47ba213fabc1a0f66cc66104fac856364f9e4876",
  "src/routes/impressum.tsx": "9baeae29f88cdcc40dd485b018dd16a28071f16d",
  "src/routes/leistungen.$slug.$city.tsx": "31269929036ed9a7e4ecf8cf34cf2aa349f6a167",
  "src/routes/leistungen.index.tsx": "e0927a783c390963abb99ad18c09b304b056539b",
  "src/routes/preise.tsx": "8040fb49656dc6adc02b9d9c91678f635d53de82",
});

// Freigabe vom 13.12.2026 für Standortdaten, Bewertungen, Slogan und Terminlinks.
const DECEMBER_SEO_CONVERSION_BLOBS = Object.freeze({
  "public/llms.txt": "067503b438e82d2dbed566b00d4d139cb74683f9",
  "src/components/dark/dark-home.tsx": "3cb461187749f24e9e3e7607edfaf0c4e0967eaf",
  "src/components/google-rating.tsx": "f4bd014f77b3d8776fbc9fdbe8fd7ebb8c7d72dc",
  "src/components/home-page.tsx": "eab91f9328c188ecd607718c4ed582b19c657b87",
  "src/components/page-hero.tsx": "75ed4b2118e614ad7b9fc91ff2b1c5067798fa41",
  "src/components/workshop-facts.tsx": "b771efca7a2e7b4d3cc726de8d027ecacd3d8fa5",
  "src/data/google-profile.ts": "7e7d8f9fc8c4ff1e9190a2f7e596a1219d7ff13f",
  "src/data/home-copy.ts": "fd5358f7b2e4b31e9a6c91ee675542910c966978",
  "src/data/home-location.ts": "0e04a1cd28cfaf062972997e203ded64d9516455",
  "src/lib/seo-policy.ts": "439d7fbd2c65f4e779831cd14662e1ee594aa772",
  "src/lib/seo.ts": "4d6221e7bee82d16300da3635fe96f71e692a9ce",
  "src/routes/kontakt.tsx": "b116b873ba5bbeb511d7189fcd13e2fdca4c5900",
  "src/routes/leistungen.$slug.index.tsx": "f152e81f08c88665dd945d9c92844b6730f47416",
  "src/routes/leistungen.index.tsx": "ce2eb64eef4bce4b500b4bc402bab8da55a9b2b2",
  "src/routes/preise.tsx": "fdac128eb76a73177d898c2735a5ea1e9cc70dce",
});

// Von Lars am 13.12.2026 beauftragt: White-Gloss Ceramic, Politur inklusive, Ablauf, FAQ, Standort und Preis ab 899 €.
const CERAMIC_CONTENT_BLOBS = Object.freeze({
  "public/llms.txt": "01bd3025144c25e442e1567cceca5fe271667141",
  "src/data/service-page-copy.ts": "50fac5ce53e50f5cad5b72a8d58cbd0571491f47",
  "src/data/site.ts": "9ab9072763bbba7e45dfa1e1c861b74c790ca3a6",
  "src/routes/leistungen.$slug.index.tsx": "9a0359a83ce49fae1c1b90ca5dfa400dd9c79ead",
});

// Von Lars am 14.12.2026 beauftragt: „Jetzt Termin anfragen“ als silberner Hauptbutton zum Panel-Formular.
const PANEL_REQUEST_BLOBS = Object.freeze({
  "src/components/dark/dark-home.tsx": "da14c39898f804cbcd01d0d09a18a229ed95364b",
});

// Von Lars am 14.12.2026 beauftragt: Rundum-Service unter den Paketen, „Brauche Beratung“ unter dem Terminbutton.
const RUNDUM_ADVICE_BLOBS = Object.freeze({
  "src/components/configurator.tsx": "c8d0242391dc478979146511da59ecb0750c223f",
  "src/components/consultation-label.tsx": "81d7d723e9e8ac0a272c50562d8b504a8a2f3396",
  "src/components/dark/dark-home.tsx": "09687295d6f7bf1f737ff049bbe697888b8a7da0",
});

// 14.12.2026 · Private Leasingrückgabe, Ceramic, Standorte, Abholpreise und Suchmaschinen.
const LEASING_SEO_BLOBS = Object.freeze({
  "public/llms.txt": "7538c44da3fee5e644d15ba90e8bfadcfe40d2cf",
  "public/robots.txt": "0bae22670678f6c946cc13fc8bf4e43dba6d58d4",
  "src/components/city-regional-service.tsx": "f9d31ed141ed5dff58371e6df31f2ff23f8e7fbd",
  "src/components/dark/dark-home.tsx": "e3cce949a2525fe03547bf76d479bd4cc429d197",
  "src/components/partner-landing.tsx": "4b5d6064eac2865dbaa061d55ecc74dac85b1f55",
  "src/components/service-sections.tsx": "e88c0b863cf48f09e75c30a94bc76a16775aa308",
  "src/data/service-page-copy.ts": "219bb91d23bf339ffa53f3051d4d8cdd4bcf1025",
  "src/data/site.ts": "3edd7f28784eafa2a84a3441318a6e42cf116b9d",
  "src/data/sitemap-static.xml": "1186138dea5fc95b90d6040893d70ed8846256cf",
  "src/lib/seo.ts": "ec7cab31c8f99bfcc7c038e269fb2243478872ef",
  "src/routes/abholservice.index.tsx": "3d9cef663915117e76f713c0e7a224ea284dd7b5",
  "src/routes/kontakt.tsx": "2bf4cc5edee624def24c54949c8f8c4bb1119bb9",
  "src/routes/leistungen.$slug.index.tsx": "0423dde27610d45b748ef72728638ddb4d383dd4",
  "src/routes/leistungen.index.tsx": "8e0e2c4c1ac212ca3a8262340c78d80137617fe0",
  "src/routes/preise.tsx": "585249698e7e85069fdca09d5e7a3178853c81ee",
  "src/routes/ratgeber.$slug.tsx": "d126b3e6ff2e187209be64599c1b3a2234a87912",
});

// 16.12.2026 – Inhaberauftrag Webseiten-Korrekturen v2: Feiertagshinweis bei den
// Werkstattzeiten und im Footer, Startseiten-H1 mit Keyword und Ort (Spruch als
// Unterzeile), einheitliches Titel-Suffix „| White-Gloss Detailing“ und
// 301-Ziele für /ergebnisse und /arbeitsweise.
// Preise, bestehende Links und übrige Texte bleiben unverändert; nur diese Quellen sind neu gepinnt.
const KORREKTUREN_V2_BLOBS = Object.freeze({
  "src/components/dark/dark-chrome.tsx": "60853b6dc65259c7cccdb66fea09b0d29218343e",
  "src/components/dark/dark-home.tsx": "c28c00fa91eeec35e0b3cbc4aa62c99fbbd2b667",
  "src/components/regional-home-details.tsx": "974ea35453370147c958dce1f1b18c11ea187aae",
  "src/data/home-copy.ts": "9e0fe58b422bb05d0651ffe1f7ac4748f6273b65",
  "src/data/workshop-hours.ts": "24f16ca7cf00bde4f612dff58634add60144f3b4",
  "src/lib/seo-policy.ts": "d9a061ab8256cd2e75e95ddf742eecd99c0c4566",
  "src/lib/seo.ts": "9d06a44f5d8488592a77c0748becf262e5f9bfa7",
  "src/routes/kontakt.tsx": "0f39c3cc442829cd4890dbd92ea4c9d4982b8325",
});

// 14.12.2026 – Inhaberauftrag Sandbox Edition: Optik des freigegebenen
// Sandbox-Nachbaus (Wortmarke statt Bildlogo, neue Darstellungsebene).
// Texte, Links und SEO bleiben unverändert; nur diese Quellen sind neu gepinnt.
const SANDBOX_EDITION_BLOBS = Object.freeze({
  "src/components/dark/dark-chrome.tsx": "e5d2c800e5a7a022f1baed48220e8dc4b37ebcdc",
  "src/routes/__root.tsx": "755412bf3ef6b4a15c842c5742fd60b2f1a55017",
});

// 15.12.2026 – Inhaberauftrag Sandbox-Aufbau: Startseite und Unterseiten
// übernehmen Gliederung und Reihenfolge des freigegebenen Sandbox-Prototyps
// (Standbild-Hero, Statement, Ablauf, Ergebnisse, Pakete, Standorte, Termin am Ende).
// Funktionen, Anker, Preise und SEO-Daten bleiben erhalten; nur diese Quellen sind neu gepinnt.
const SANDBOX_LAYOUT_BLOBS = Object.freeze({
  "src/components/customer-project-story.tsx": "e7602ac66dade498a48104af1cefe040bdd057fb",
  "src/components/dark/dark-chrome.tsx": "609af2859168feefc447f14169b13de5f0cd1d82",
  "src/components/dark/dark-home.tsx": "527beb6643e429eb36f035d4b71257cfcc282f2c",
  "src/components/full-service.tsx": "a3b2838fdacfa81b743cd7160e8eceb293ce1d6c",
  "src/components/guide-sections.tsx": "5e467382d48d59e6b8fa394fdae02bce13df1671",
  "src/components/page-hero.tsx": "0639b77db812ebf0384ef289d97bed28a12cccba",
  "src/components/photo-inquiry.tsx": "cb328187e282172117999c6d22e6788d1cfe9f33",
  "src/components/site-chrome.tsx": "90e3ac38fdd3f8f5e70f8fa0df570f8996e825bf",
  "src/components/whatsapp-photo-cta.tsx": "185fc9c68a8d7c495e20c50059504b7e16fbb335",
  "src/components/workshop-facts.tsx": "51d80efe84c332b5dd00c393471b145c4b64b0e4",
  "src/routes/__root.tsx": "26978cd4e7455bfb8f3de1c197232c12fae4cb06",
  "src/routes/abholservice.$city.tsx": "9e6e4cf1d29ac2558edaf90235657f46715af5e9",
  "src/routes/abholservice.index.tsx": "86cf85412a208faad0e747473696aa74b4fdf36b",
  "src/routes/b2b.tsx": "e702a17c06bcb3ae728c51151c3b4de34a22e605",
  "src/routes/fahrzeug-zustand.tsx": "bab6064593c9c9aa6a15a9c6abdb4f4b8e15f4bc",
  "src/routes/faq.tsx": "b0d2bacc175cd765c8377272b77adcc10761389c",
  "src/routes/galerie.tsx": "98c3f5329c2684a6673d339721fe7b9e06faf001",
  "src/routes/index.tsx": "17460b9ceba18181a48d4142055dfc386c6c2cfc",
  "src/routes/kontakt.tsx": "a3d564d0933e0c602a281d997034b9e38c826b84",
  "src/routes/leistungen.$slug.index.tsx": "02b22f4924377622f4f8c24d7a1ad847b71ddd7c",
  "src/routes/leistungen.index.tsx": "8d138204ff678ab78c5a4466a98e08c63f9fa450",
  "src/routes/luxusfahrzeuge.tsx": "6d8c08bb0a668568433f04eceebd5552196d0e7d",
  "src/routes/preise.tsx": "b879debffb109d166392ded4b3fe35ae643a5bb6",
  "src/routes/qualitaet.tsx": "22fa1e124b72c38ea724e0a205fe7fe7573cc304",
  "src/routes/ratgeber.index.tsx": "5852d5d7b10ab301c804225d7d0d6b0939067b73",
  "src/routes/ueber-uns.tsx": "82f764931083c2f3cb61e40fc7589b92a2ddd31d",
});

// 16.12.2026 – Beauftragte Ortsseiten; siehe docs/ortsseiten-2026-12-16.md.
const CITY_AREA_BLOBS = Object.freeze({
  "public/llms.txt": "c6e746a5f5f139fc372eb2dd8a3858d246cd7286",
  "src/components/city-landing.tsx": "b7dc2c7bee92d0ebe2ef6391ee2c92c074ed057e",
  "src/data/site.ts": "c2dac02172b3579f93d31ded427d79507aaea506",
  "src/data/sitemap-static.xml": "1e941c53902c9ccdb840a572cdbf76c68c26b45d",
  "src/lib/city-copy.ts": "fdd8925645f84e3dcc97ec70ea6928950e327978",
});

// 26.12.2026 – Von Lars beauftragt: 18 kostenlose Abholorte ab Signature,
// weitere Adressen nach Entfernung ab Horb, Ortsseiten aus PR 116, Werkstatt,
// Feiertage, 22 Bewertungen, Leistungs- und SEO-Texte, Schriftband und Anzeigenziele.
// Owner decision 26.12.2026: exactly 18 free pickup cities from Signature.
const APPROVED_18_CITY_PICKUP_BLOBS = Object.freeze({
  "src/data/site.ts": "28841c8cc44b6f666783370fc3239eb13b43b996",
  "src/lib/city-logistics.ts": "9c35755bb34fe757a58e8e6e6a2f100431c08005",
  "src/data/editorial-guides.json": "9ae30d35295a07e6170ad336f94845b615c55622",
  "src/routes/abholservice.index.tsx": "fe71dfccdefe22767145b3ae8a7c545e7c54d927",
  "public/llms.txt": "64b62bf6dafaaee53bae41970d7ea3c02b55ffc1",
  "src/data/sitemap-static.xml": "aa4c6dc36c28dfcf658bafaec2ce676b20bfcae5",
  "src/lib/city-copy.ts": "ae5e91610ca7ee248f75287b6b36c2d38df42339",
});

// 28.12.2026 – Von Lars auf der Entscheidungskarte freigegeben („Ja, live stellen“): offener SEO-Auftrag vom 26.12.,
// Express-Seite, Paketlinks „Paketdetails“, Ortstext Freudenstadt, FAQ ohne Zeitangabe, Firmenseite, Ratgeber in llms.txt.
const SEO_AUFTRAG_BLOBS = Object.freeze({
  "src/components/city-landing.tsx": "491cef81522fb874b88471a9105ded99b766d29b",
  "src/components/city-regional-service.tsx": "53d2fb05910b4d5d9ac8d270ad1aeb5e67800b92",
  "src/data/sitemap-static.xml": "6da3e9271e19ddb168f82d33101917b7883d2fff",
  "src/lib/seo-intents.ts": "b92154c0fa9d45442a9f2c2b2065f1c5a4bfa99c",
  "src/components/dark/dark-home.tsx": "123aeee774a2f276e7f2757e0b13b420856a7900",
  "src/components/dark/dark-chrome.tsx": "22e4ab3cfc6adb2652bf5337d9aeeeb7a177d1f8",
  "src/data/editorial-guides.json": "999aab1bc86d4741a8368588fce7e6fa56a21e07",
  "src/routes/b2b.tsx": "95f0323d53e41b5eede24166948d04f178a46681",
  "src/routes/faq.tsx": "e66b93c4db2a6f1e6933974ac0737abcd59b6b14",
  "src/routes/preise.tsx": "664436f89c1fb3659b8cd33cd089652ab35cd95b",
  "public/llms.txt": "ca712a92e4bc9e415c1499a3b4f667d339664e44",
  "src/data/city-area-pages.ts": "41fb75a7d55a453f6b816ff3e8aa24c26087a5e7",
});

// 28.12.2026 - Faktenkorrektur Hol-/Bringservice (18 Orte, ab Signature). Abnahme durch Lars erfolgt mit dem Merge des PR.
const PICKUP_FACT_FIX_BLOBS = Object.freeze({
  "src/components/partner-landing.tsx": "051ebe9f84190b4670f67a05c0201d5c918ebbb8",
  "src/data/site.ts": "80c93dbb3ae67c6c0b49ad2cafbb378f764eebf7",
  "src/routes/leistungen.index.tsx": "b8edb7982e364f22210f6b70ada90ba809fcc052",
});

// 30.12.2026 – Lars wählt die rote Fassung mit allen Unterseiten. Die Prüfung bleibt an.
// Gepinnt sind nur die Dateien, deren freigegebener Stand sich durch diese Fassung ändert.
const RED_VERSION_BLOBS = Object.freeze({
  "src/data/home-copy.ts": "4d6c570bb956bb50aded8ed44e8d55471784a8f6",
  "src/components/dark/dark-home.tsx": "0f21d0d0643a346447dcd616696702b55b88dc9b",
  "src/components/page-hero.tsx": "5b8773ddc4d001772f02b90717c7be8d0e89db4d",
  "src/routes/__root.tsx": "21e65473a93c903798374bb1dfbece088a906821",
  "src/routes/abholservice.index.tsx": "b20d71a197925a3bfce7ac0da329ce75abd02038",
  "src/routes/b2b.tsx": "87bf60d2e561c4b783caf7308b75cc49f1c2b95e",
  "src/routes/leistungen.$slug.index.tsx": "4d178bee8e26d03dfe580191bf90303ec01da4f3",
  "src/routes/preise.tsx": "4c45317f1a48ad28a724831c7fd94e320a7eaf8b",
  "src/routes/qualitaet.tsx": "07a484c370dedf347fabe63001268ce744b9d3eb",
  "public/llms.txt": "503bae3ea4781fea126363045a73498891bf7c51",
});

const APPROVED_LOCAL_PICKUP_BLOBS = Object.freeze({
  "public/llms.txt": "b7973978e620519161446d92cc6ad3bbed11eb39",
  "src/components/city-area-guide.tsx": "d3ef24c1c6a84523134f51a5dc66cc8bc311ada1",
  "src/components/city-landing.tsx": "eb3dc7cf2510c4a1bde37a8216cd7a595ca5aa3d",
  "src/components/city-regional-service.tsx": "3dcb2da62465e72c0e4215a939e5d2c835c56601",
  "src/components/compare-slider.tsx": "fbdf21b205a0e83ee6eb0558b512527b3df0b88b",
  "src/components/configurator.tsx": "285699516e90fde38a92a2ba746d37b8c69ef74b",
  "src/components/customer-video-gallery.tsx": "5671b444feba132be72f48c3ca6a162f62ab63e5",
  "src/components/dark/dark-chrome.tsx": "ae6a85cbda66d01f3d1ec444d2d03f04627f849c",
  "src/components/dark/dark-home.tsx": "1a338235578b46eeab16e39dc890111a23b338be",
  "src/components/media.tsx": "d5682843e64c87e67413bd61fd03524b7b285654",
  "src/components/page-hero.tsx": "6bb052792845cec6e66bc55d04776a8efbc8fde9",
  "src/components/regional-home-details.tsx": "7a3fcd0ad960272c38f85c6c1f7864f4acfd5fd0",
  "src/components/service-price-note.tsx": "e183e0a72b7d7c3998136e420c92d5c206af942a",
  "src/components/site-chrome.tsx": "85eaae16537ffa739e87aa7e68ae7f81411471fa",
  "src/components/workshop-facts.tsx": "c5d829d8cea06f31028a5c1c2ebf566afc08c83e",
  "src/components/workshop-map.tsx": "c440a2a6358ee3abc4ceacf5c3bbfa2ddba4e4c4",
  "src/data/city-area-pages.ts": "6f141ef155db087ade14011c9d79c6c1acbf0217",
  "src/data/editorial-guides.json": "00e0cd3b85eac9fdd657624b1c377f4c69715b3b",
  "src/data/google-profile.ts": "f412fcf8a96a554e48c2243ce29d32da94ecad59",
  "src/data/home-copy.ts": "4be3e4a6b19c38cf43578ecf65a0c6c2f79342d2",
  "src/data/home-location.ts": "21280ed9323ba9941aebbd987a1217c46cfc52bf",
  "src/data/ratgeber.ts": "553e82697a34b4a7e62d4d5210798a9ccfe48532",
  "src/data/service-page-copy.ts": "a4c28299a96b48796c202e7ac12b405ea6a987a9",
  "src/data/site.ts": "cc9afcdc49e79f7fc935df0f2c566369b2163afc",
  "src/data/sitemap-static.xml": "a7f05ad8ce31ca761779b92389e71116dd3c61eb",
  "src/lib/city-copy.ts": "e4903b6a7e49c9abb242e5a6d401028499334c24",
  "src/lib/city-logistics.ts": "f2b498a56f024459e273afddb917fe8cac498c11",
  "src/lib/city-seo.ts": "b403d77481deed5920a51f6ead794b6cd7424669",
  "src/lib/seo-intents.ts": "32e35d3c9bb2b99a1ee11666df2408c54b0fef5f",
  "src/lib/seo-policy.ts": "20ba50fac6577341b9ea50d0bfc7eb8643e509aa",
  "src/lib/seo.ts": "f813ead207428a7f37dfbf9931592822299dfd19",
  "src/routes/abholservice.index.tsx": "eba1d6230cc0a2fd720430bf71f564b97a96922b",
  "src/routes/agb.tsx": "93854e71b6503889982f49bbaa7743cb6ebfed44",
  "src/routes/barrierefreiheit.tsx": "2051d3fa3de142e357e313ee386a40c866b293ca",
  "src/routes/danke.tsx": "53c1f501be1acee13f049cccfb3a232378d83a2f",
  "src/routes/datenloeschung.tsx": "acaedb38468805528b1b093790f5a343be5b0246",
  "src/routes/datenschutz.tsx": "5bc659d5214276e0aeb6880e73edfb086f838252",
  "src/routes/fahrzeug-zustand.tsx": "b32ca9833f29a0d201956c969454426ad7f44523",
  "src/routes/faq.tsx": "e95ae087a7a83003092dfb0d90dfd57563021fc2",
  "src/routes/galerie.tsx": "72ff4f3495ed96db532edac217caa77c630bc0bd",
  "src/routes/impressum.tsx": "cc9f44dda5ffe985906a8c4f64c853ceaa9c1dd3",
  "src/routes/index.tsx": "a929a4cab1b6600b9aa0d92bdeb9e7cca7b963ab",
  "src/routes/kontakt.tsx": "ed97442a7494a581d0f8b827c20c0f78cce5e73e",
  "src/routes/leistungen.$slug.$city.tsx": "1f98aade94a93c854c1827849746d0169e842f86",
  "src/routes/leistungen.$slug.index.tsx": "120d05fe6d9d666810f3618db1b98d147dac206c",
  "src/routes/leistungen.index.tsx": "603f4de5139c3418ce359b05c9a10d09c41ae9b4",
  "src/routes/preise.tsx": "16131f89c6e2e5083e1c5996245c487be42515da",
  "src/routes/qualitaet.tsx": "57e51b2f8f5cbf50e7688b06ed3b0fbb69b54b40",
  "src/routes/ueber-uns.tsx": "65db8f2c61c469b2ecbe83ae37051cd29e14f262",
  "src/routes/widerruf.tsx": "98750566addf03d0c4a144b4fe795afce596cdbd",
});

// 17.12.2026 – Paket- und Ortsseiten. Nur die beauftragten Inhaltsänderungen
// im Arbeitsbranch festhalten. Keine Freigabe zur Veröffentlichung.
const PACKAGE_PAGE_BLOBS = Object.freeze({
  "public/llms.txt": "ef49cb5080803aff20800ff623857c241f226f03",
  "public/robots.txt": "4afdb8ed5513b9c7a1a91ab7f4e3adeba00f88bd",
  "src/components/city-landing.tsx": "9abf424896be1923f4d238b1a4739b9137a68579",
  "src/components/city-regional-service.tsx": "cb5c060b1b753e1ed1029d26e8dc14902317b060",
  "src/components/configurator.tsx": "0962618fbc1cefccbc25a28235e5c99e5efad0ef",
  "src/components/dark/dark-chrome.tsx": "04424ce89122793243784f350e9d602b61d552bd",
  "src/components/dark/dark-home.tsx": "0204450c49936014e51ba5f079f540dfaeabb24e",
  "src/components/dark/slogan-marquee.tsx": "8cb0567b42880aa9b4e018e3f5d808ff66532d54",
  "src/components/home-booking.tsx": "a111a9d62a1188540ef5e7d6c8418b96b40e935a",
  "src/components/home-process.tsx": "2f62cb548facbbe28a7c50e96b44690c8da11682",
  "src/components/offer-facts.tsx": "01fed5838468c776b52146fc8d18ad99d380796e",
  "src/components/package-showcase.tsx": "42a087bbbbbe4ab9c9e807ea91874b3af2700774",
  "src/components/sandbox-page-end.tsx": "f3d8338e032711b7154c16dfe44daa7c58ab279a",
  "src/components/scroll-film-hero.tsx": "155281b934c26801449c85dfea0073cc505c2701",
  "src/components/workshop-facts.tsx": "c190ca83008fce7bd3cf74a5483ef58bda2ab6fd",
  "src/data/editorial-head.json": "5cd80fb69eac783fd63e0d9c7df8c126fa08016e",
  "src/data/home-copy.ts": "cfbf5a2cf1f2f81ce22962fd7fd110d4c5e42f1e",
  "src/data/home-location.ts": "384a4396d9de2e8b11fc2f5396c84aecd4880f82",
  "src/data/offer-facts.ts": "9ed9ff8acd082ef1681ba303f22bd0edc3ce8307",
  "src/data/ratgeber.ts": "ff979b0c466837084b1ec817054f63b57a9c8eb4",
  "src/data/site.ts": "211c06f9de99bd5b10de039fa83cdafb716da998",
  "src/data/sitemap-static.xml": "b34f5c96705934f0447a528ed510aefe91eaf784",
  "src/lib/article-navigation.ts": "dd39326289775732a49eb35cfca1c4d20cc6fbba",
  "src/lib/city-copy.ts": "c874189d885503b4f0ff391d211743db40b9c8dc",
  "src/lib/seo-intents.ts": "720a3cb6b46ed3add1663c8ccfcefacb59059380",
  "src/lib/seo.ts": "cbccadca7d7425e586ea0463e6223aa7efe1ae26",
  "src/routes/abholservice.$city.tsx": "fc84090f878b6d5ca38c9e47e748ebcf078e9fd8",
  "src/routes/abholservice.index.tsx": "9fccbf5403d7f68d641c531005a46501c907511c",
  "src/routes/faq.tsx": "c4dc942ad3be27c4fbaab87ae511aa55de0461ba",
  "src/routes/index.tsx": "d8f2cf526f5c73044607e065399c2db3fb3571dc",
  "src/routes/leistungen.$slug.index.tsx": "660b32bb27d92c5919233acb6d5b1678fcf70e1b",
  "src/routes/leistungen.index.tsx": "5d310d33ae195cf12f345a1993c80b31f8da52a2",
  "src/routes/preise.tsx": "98d36afa1b38e14b178bec0ba3169f6e31205f64",
  "src/routes/ratgeber.$slug.tsx": "eaad2ed9887951d402fa4961a6637b88ae8d0cce",
  "src/routes/kontakt.tsx": "530af976512afa17a266ebb9f09c537a4e79b193",
  "src/data/service-page-copy.ts": "c8c2e00032e127b594488f0b28ffd02415965631",
  "src/data/editorial-guides.json": "45c6890027df5453b4e1a31bafc74c9221e36d86",
});

// Public content and design reviewed for the QR business card and accessibility updates.
const QR_REVIEW_BLOBS = Object.freeze({
  "src/components/configurator.tsx": "b5934abe20f3b7ff760f5eb6d6514aebdb82da2b",
  "src/components/dark/dark-chrome.tsx": "d9677c4b88fb78a82db9bd41b0845499ab2bf8a9",
  "src/components/dark/dark-home.tsx": "5c79d5d62d052cf5de734b221d6e936ec08e2a3c",
  "src/components/dark/slogan-marquee.tsx": "98744b832b348688c9058ec75392f1d591cb8c42",
  "src/components/full-service.tsx": "9a1e4b3d0b059167c99da72101803cd39200689a",
  "src/components/home-process.tsx": "9c80e26e57020f4c2ed5c903970813bae6c96870",
  "src/components/media.tsx": "f6a8e1cd1de48f217615f666ed856f3bbdcca4ca",
  "src/components/package-showcase.tsx": "5ff78a6139465edb28d3c6db5c4086706b50758d",
  "src/components/page-hero.tsx": "9c40e6606d6f1cd5f95be8c7a4b99e9b6eda4b8e",
  "src/components/partner-landing.tsx": "7b9e216d111ea4840dbc923f8956848ca6a1a8a6",
  "src/components/sandbox-page-end.tsx": "c7fd110472bb54c6aa5c9c9fc1bf0d975c75ab08",
  "src/components/slogan-band.tsx": "257d15ff58b3df050da61a9e7fdf01c70a06d621",
  "src/data/contact-card.ts": "7f9093dba7351581fc7831d9e4a945099a9cbef4",
  "src/data/google-profile.ts": "33867b9d7f8fd102a7afc6dcf442e0d2b0c570ba",
  "src/lib/seo.ts": "9f9da11811dadc9b256f0d04f49de1c74bbee43a",
  "src/routes/index.tsx": "f8ac25fb421c1c95fb483676fbeaa30231a09633",
  "src/routes/leistungen.$slug.index.tsx": "324a3a966a03ecc7736629f7eb0173865772a688",
  "src/routes/preise.tsx": "e89e12562f9ef15522330411942a9be528585db1",
});

// Wochenendzusagen streichen, Logo-Import und Paketkarten ohne Titel-Link.
// 22.12.2026 – Lars beauftragt (O-3/4-2, Etappe 7): Sitemap hängt Pfade aus der Live-Fassung des Panels an
// (heute nur /konfigurator). Ohne Live-Fassung (V10-Gate zu) bleibt die Sitemap-Antwort byte-gleich; nur diese Quelle ist neu gepinnt.
const FASSUNG_SITEMAP_BLOBS = Object.freeze({
  "src/routes/sitemap[.]xml.ts": "659b16e91c014c3ad505ee8a4897c49f95f1cd2c",
});

// 22.12.2026 – Lars-Entscheidung Meta (PR #128): Meta-Pixel erst nach Einwilligung. Banner und Datenschutz
// nennen das Pixel (Abschnitt 6b), Anfrage-Formulare melden Lead, der Seitenrahmen meldet Contact und entlädt das Pixel vor Login/Admin.
// Konfigurator und Seitenrahmen pausieren das Pixel vor /danke, /auftragsstatus, /login, /admin (Vorgangsnummer nie an Meta).
const META_PIXEL_BLOBS = Object.freeze({
  "src/components/consent-banner.tsx": "2d642e0eee51266348af190b2eb1c3490f0145c0",
  "src/components/configurator.tsx": "765297d73b3ebdb498ec54ba95e1766a22f65a25",
  "src/components/photo-inquiry.tsx": "cfc33f45194040737af150213e2f43ab24c0befb",
  "src/components/rundum-service-form.tsx": "866703a188e0fddd12b4a3bd42c3098e54687166",
  "src/components/site-chrome.tsx": "7e96fe0aa218fce9ab19dad52a3de5b9aab7a9c8",
  "src/routes/datenschutz.tsx": "a6363cff5449bd187114d0f981f4e769bcc37422",
});

// 22.12.2026 – Freigabe von Lars („Live gehen“): Preissystem V10 überall (169/379/899/349, Extras ohne Klassenaufschlag,
// volle Euro mit Endziffer 9), Preis-Konfigurator im Menü, auf /preise und in der Sitemap.
const V10_LIVE_BLOBS = Object.freeze({
  "public/llms.txt": "deed881375a813e1bcd7d9c08ffb563311f5e7d7",
  "src/components/city-area-guide.tsx": "77c76a8aa60c13eab9604d2e4bb5174588616b30",
  "src/components/configurator.tsx": "206febbd4c14ac9aedd554e790038ea521955ea3",
  "src/components/dark/dark-chrome.tsx": "467ea3b3ac6ad003a9539ab5a66b47160ef560a8",
  "src/components/dark/dark-home.tsx": "d8c0d991620b685d1a965a3e03d2053c0f30cd23",
  "src/components/package-showcase.tsx": "3e13656ab6376d7002026094246e23966f587ce6",
  "src/components/service-price-note.tsx": "0d12313572c87f4bd7706381889dcd951e3a534d",
  "src/components/workshop-map.tsx": "e50b7b4b344375e294eee5427fa1e7bb39e1052e",
  "src/data/ratgeber.ts": "bb0618c83eb1860497835cc61b469de5dc91080f",
  "src/data/service-page-copy.ts": "ed75fec266409ff7d829adeff837e7b1c43a4fdb",
  "src/data/site.ts": "2e9a171d96123760df122f786b39f316129cd37d",
  "src/data/sitemap-static.xml": "c5127afb9cd8f7e6b3c966ea904de06f1d9dd723",
  "src/lib/seo-intents.ts": "5bdc23d4d5b473a0b78d00187618c8726de63710",
  "src/routes/preise.tsx": "b36b0b57dea9bd51ccfa6baded90ca786d204fb7",
  "src/routes/sitemap[.]xml.ts": "1997bcfaa1a2ca7778e6bb8d88f04b5ebaa28dbf",
});

const WEEKEND_LOGO_CARD_BLOBS = Object.freeze({
  "public/llms.txt": "e5af4974e3c472f6b5baa4c4fa2b2fa669e78bde",
  "src/components/city-regional-service.tsx": "90c9574b1f3a5ee3bd787513fb7c88239af6c2cb",
  "src/components/configurator.tsx": "b5934abe20f3b7ff760f5eb6d6514aebdb82da2b",
  "src/data/home-copy.ts": "379092590d6ff43535e933d449cad79fdb09a526",
  "src/data/site.ts": "86bbff89742fcacd7add1370506377a70846a231",
  "src/data/workshop-hours.ts": "60e4fa3473fa3539873d501c00866f48c1946db2",
});

// 22.12.2026, Lars: „3 ja“ (Webseite an die Panel-Preise anschließen, gleiches Aussehen, gleiche Preise).
// Kein Text geändert: Preislisten und Preistexte bauen sich bei einer Veröffentlichung im Panel neu (`priced`),
// die Wurzel gibt dem Browser abweichende Preise mit. `src/lib/webseite-live.test.ts` prüft beides.
// 23.12.2026, Lars zu den Google-Titeln über 60 Zeichen: „Mach das wenn nichts schlechter wird“. Nur `<title>`, keine sichtbaren Texte.
const PANEL_PREISE_BLOBS = Object.freeze({
  "src/lib/city-logistics.ts": "e07f02ce0368717d786745345917800e3f7517bf",
  "src/lib/city-copy.ts": "84bf9cf601f8564686767270d76518af5ffa2442",
  "src/routes/index.tsx": "a7957b41f44e410311e0319b83dbdb5d28d86c67",
  "src/data/site.ts": "d4c434ff47a8202df3c9b7f95575751607b46e7a",
  "src/data/home-location.ts": "d6c0d296bf780a601aff6861db6273e7eadae65a",
  "src/lib/seo.ts": "b2f6561d8d92493019d08f3b9969549382e92f98",
  "src/routes/__root.tsx": "f88afd924d5af7056aa244afbe2a55b4f7e0a63a",
  "src/routes/preise.tsx": "6bec0133309ecfbc135179a48f8e265b684c6d98",
  "src/routes/ratgeber.index.tsx": "374db181811d1c348dae683f033974376759a7bb",
  "src/data/ratgeber.ts": "6d0effc5a5e6dc81460d5e1239f6d766df1e5e06",
  "src/data/service-directory.ts": "64b2dcf963868ec5f69201e0dabdad1bf9d770d3",
  "src/data/service-page-copy.ts": "dbd61c5802b496b3c8624f1b3b42cd34600843eb",
  "src/data/offer-facts.ts": "13e951f5a58cb843bf886627e3bc7822c4b423f2",
  "src/components/before-after-slider.tsx": "da170ec47dba7e9fcd7f0b8e3241dd5c29ff192d",
  "src/components/customer-photo-gallery.tsx": "174bf3fa945b1ea22098fd29ba3a3fb5bee42167",
  "src/components/offer-facts.tsx": "15c5605cf58cd1792690c1f1b54c962cb51613fc",
  "src/components/dark/dark-chrome.tsx": "867411e953be63e18de205e8a9c9b1eae302635d",
  "public/llms.txt": "d924858058dfbbcdc2420f56fba41a74bd42ba7a",
  "src/components/city-landing.tsx": "ce6821b168062330da7da34e0f2ba4c6460be128",
  "src/components/city-regional-service.tsx": "1549fbb8d5efc2201f8db838fc38761bd5f6dedb",
  "src/components/package-showcase.tsx": "5f51d5802e8f6209d8bbcfa74b905ffb06c1a832",
  "src/routes/leistungen.$slug.$city.tsx": "f684a89ad3f57592b0251b93cc62cf19d34b7e49",
  "src/lib/seo-intents.ts": "55821911c8be222c5bc3762277d6a33e4e8127b1",
  "src/components/dark/dark-home.tsx": "f4997259c72454c17dc38a1243b7c566a99549b4",
  "src/components/configurator.tsx": "09b4d1190c580e6ed76e71413de811622f4b13f6",
  "src/data/editorial-guides.json": "112da313a8bbb87e583be27ea89be7eebf8a8221",
  "src/routes/leistungen.$slug.index.tsx": "dc00d25fd2af3b5601ac95e2a71926f4debaa2fa",
  "src/routes/leistungen.index.tsx": "d1c5df0283e5c00baf28975c6a8bffba4607be06",
  "src/data/contact-card.ts": "5f1bbb8968f0de4ce4c679614f4002ea12601e0e",
  "src/components/city-area-guide.tsx": "1972253b23e204588fcd3703de3761d99508d76e",
  "src/data/city-area-pages.ts": "a82ee02943c1e2a2497621abe59f4b5e352070e3",
  "src/components/dark/slogan-marquee.tsx": "01f311930cd1fddeaa1cdb7186f263ca998f0662",
  // Inhalte aus dem Panel (Vertrag v3): Großauftrag von Lars, 23.12.2026. Ohne Panel-Änderung bleibt jeder Text gleich.
  "src/data/home-copy.ts": "18ed0096ead72c43b2304dc94c88244982662054",
  "src/components/page-hero.tsx": "d44c0fd98e28d337e238fac1d720862309ec0e00",
  "src/components/rundum-service-form.tsx": "2409ea07c48943126adecbf4ed0859261568f341",
  "src/routes/abholservice.index.tsx": "f43abb0dd70ff8ff0c60eec72491f3f89fce601d",
  "src/routes/faq.tsx": "31c76f2ca4f17c8da45c5e7b94ca07d79a8d3e3d",
  "src/components/partner-landing.tsx": "43d33c135f62dbffd00f35f0735862089d4c0847",
  "src/data/workshop-hours.ts": "4b3334e996a428612c1723c81e4b81dd8d698cc9",
  "src/routes/sitemap[.]xml.ts": "0f017e67faa1007787c666c06f95b34aec36619d",
  // Acht Website-Punkte von Lars, 24.12.2026: Orte in H1, Links und Preise für Loßburg, Freudenstadt und Oberndorf, Adressen sichtbar, lastmod.
  "src/data/sitemap-static.xml": "0709990d4c6f826b0e70844780ff0aa0feab5ca5",
  "src/components/regional-home-details.tsx": "36c660c66fbac30898c5ecb628c11a1d2bd7f0e2",
  "src/components/workshop-map.tsx": "c6fb679a6e63c208df603c0f2c523a16e368e572",
  "src/routes/kontakt.tsx": "b33449520772daca7378e89b6b6a2ab6f376fc3e",
});

// 24.12.2026, 17:11 Uhr – Audit-Punkte von Lars: Klassennamen überall „Kompakt“, „SUV-Limousine“, „Van-Transporter“, Festpreis für
// Van-Transporter bei leicht und mittel, 18 Abholorte einzeln und Partnerleistungen auf /preise, Horb = „Büro/Annahme“,
// Oldtimer auf /luxusfahrzeuge, Bildtext der Leasing-Seite.
const AUDIT_WEIHNACHTEN_BLOBS = Object.freeze({
  "public/llms.txt": "e21632be34ede1cff7105f6bfad9f8dcdf1e5cee",
  "src/components/city-area-guide.tsx": "96995cf09924724b6b56691402452a7badd7af37",
  "src/components/city-landing.tsx": "cf7665c3736abc71a1e9ed8683250008990f2daf",
  "src/components/city-regional-service.tsx": "884d7ed206ef1cae69015d227eeebcecd8b168ea",
  "src/components/dark/dark-home.tsx": "dfed55374d6f262526bb312e1f85392214d69b14",
  "src/components/offer-facts.tsx": "dcbfb354b9673bae7f35f81e95b0092834a84d72",
  "src/components/page-hero.tsx": "d75097de84c720205d9a8b0ce396a0e5e9c46131",
  "src/components/service-price-note.tsx": "eb7c58f2afda7b60a9c061541587a247653fe55b",
  "src/data/editorial-guides.json": "e4dc1ea7e6a65e7bafda8541153f3af013e5c609",
  "src/data/offer-facts.ts": "8a4b43082fe70f16569fd71cde1ef954f70bccde",
  "src/data/ratgeber.ts": "4257b77b4ed16fe453b665567843d89a1a944f7f",
  "src/data/service-page-copy.ts": "c41f2cbcc61a3ca1fbb26a95873e7c323faca88a",
  "src/data/site.ts": "28f3bbef98eab2b2e53412ab6d8dc12356da158b",
  "src/routes/leistungen.index.tsx": "f47211aa1b5c59d0f66787d12739df8742c17778",
  "src/routes/luxusfahrzeuge.tsx": "0eb5f1b59d24b7b548aaa286ce72d81df05a061c",
  "src/routes/preise.tsx": "d2eb529e57e58ddc6387a85d77628a2bf1a217ec",
  "src/routes/ratgeber.$slug.tsx": "e9a3e76c7b7e8cddf40c763e51b2180d126f6e98",
});

// 24.12.2026 – KI-Masterplan von Lars, Schritt 3 (Hilfe auf /faq). Kein Text geändert: Die Fragenliste zog wörtlich von
// `faq.tsx` nach `src/data/faq-gruppen.ts` um, damit Seite und Hilfe dieselben Antworten nutzen. Beide Dateien sind gepinnt.
const KI_HILFE_BLOBS = Object.freeze({
  "src/data/faq-gruppen.ts": "a28712dc337ae9ebc2bc3997f20895b7748c66e9",
  "src/routes/faq.tsx": "bbee5cf016d04398f310bdd7b107f1c6b6c30c24",
});

// 25.12.2026 – Lars: Paketbuchung komplett durch den Konfigurator ersetzen. Alle Knöpfe führen nach /konfigurator, die
// früheren Buchungsformulare sind gelöscht und dürfen nicht zurückkommen. Kopfzeile, Menü und Fußzeile ohne doppelte Ziele.
const KONFIGURATOR_WEG_BLOBS = Object.freeze({
  "src/components/city-area-guide.tsx": "57dcb17e81d19109bf6db621a1b9f707c91cab54",
  "src/components/city-landing.tsx": "e02d8143329d192590724d7fdb5ec7b41ceecc97",
  "src/components/city-regional-service.tsx": "179e0d38eca51a7bf61c012b97daa913c18c87f4",
  "src/components/dark/dark-chrome.tsx": "05180bb6348bba601bf4cc1d46df0ea203b2a8df",
  "src/components/dark/dark-home.tsx": "4ec449b10dfde472641338443d3e3e2e8ff89aeb",
  "src/components/full-service.tsx": "f8c6fad640766d9aa0f6cdd948e0daf63dd4f906",
  "src/components/home-page.tsx": "ea0f6a61703a180b9a01f21a5e3d25555599feb3",
  "src/components/not-found.tsx": "fbc4d281d53ec4c56504cdb168f045059c3ef71a",
  "src/components/offer-facts.tsx": "d7cdaf8e01cccf4daefd856eadeee9797a1f98d4",
  "src/components/partner-landing.tsx": "e95644c5dabe62c3d70e8ff15e5e21909502f2f0",
  "src/components/regional-home-details.tsx": "aec05d0522e8ec50fe76c6507dc1c1d7ca1255cc",
  "src/components/sandbox-page-end.tsx": "36cf1d06d915509fe369d943ead340eb164142e5",
  "src/components/site-chrome.tsx": "312699a90ce82e4fa68b916d266d44fbad327399",
  "src/components/whatsapp-float.tsx": "a1feab27da751d6689d0a7d5a434e78a8e06a926",
  "src/data/offer-facts.ts": "c3982d080fd68dccff2032e0077b07e11d27fcb0",
  "src/data/site.ts": "9feefc289e84f6716bed48701a2a9293140f9647",
  "src/routes/abholservice.index.tsx": "0803fbe57574bfe51b4524be8f2b029a97341685",
  "src/routes/fahrzeug-zustand.tsx": "5f571e86263cbbe140fbdd1d8193f17a772b781f",
  "src/routes/faq.tsx": "9d3ee41227958dddbb2d7c2dfcb6eab2f54a4037",
  "src/routes/galerie.tsx": "15bd870a46fbc936cbc3d71eba292998ea5a640c",
  "src/routes/index.tsx": "fe96c144eb62a786fb668ba1d82cc7aaaf478384",
  "src/routes/kontakt.tsx": "aa9d98860e1fcf0832a19d210209fd204a5dc676",
  "src/routes/leistungen.$slug.$city.tsx": "4f9b88aeeda5dd707e73858fb419b1d6330029ad",
  "src/routes/leistungen.$slug.index.tsx": "347cb0e67322be0c41600db4ac26200530d52b38",
  "src/routes/leistungen.index.tsx": "12301f17e3568ddbf77cd3582fe775529ad587f9",
  "src/routes/preise.tsx": "6bd21fe115ae8e2e7332fb015f246f1d23f3e698",
  "src/routes/qualitaet.tsx": "70b52d17e5974f34ecac7ed00d977eb70130b34a",
  "src/routes/ratgeber.$slug.tsx": "5d76a6b171f5e01a0c44d2f3020a12ba3d80e58b",
  "src/routes/ratgeber.index.tsx": "ed60e7817ec0ad2c2d68d4439699e66a296c2c1e",
  "src/routes/ueber-uns.tsx": "decc2844f89effc8c48a1554f171f5f6a2a072cb",
});

// 25.12.2026, 19:24 Uhr – Lars: Begutachtung ab rund 100.000 € statt 80.000 €. Nur die Zahl ist geändert, auch in der Beschreibung von /luxusfahrzeuge.
const LUXUS_GRENZE_BLOBS = Object.freeze({
  "src/routes/leistungen.index.tsx": "ff36de4d2553105717a2e98cc7b3f44ac2408bb8",
  "src/routes/luxusfahrzeuge.tsx": "7fc93723291e01eb50ee5acb9b5325de70beb90a",
});
// 25.12.2026 – Lars: Datenschutztext an die echten Datenflüsse angepasst (eigene Fahrzeugliste, Hilfe, Fotoerkennung, n8n).
const DATENSCHUTZ_FLUESSE_BLOBS = Object.freeze({
  "src/routes/datenschutz.tsx": "22fd26a8fdc6807c284eee96d102c3aabe1480c7",
});
// 31.12.2026 (Lars, "2 ja"): Abholtexte auf Start- und Ortsseiten seltener wiederholt.
const ABHOLTEXT_WIEDERHOLUNG_BLOBS = Object.freeze({
  "src/data/home-copy.ts": "fdeda37728ad6784372345a85e11989a179c9a6a",
  "src/data/site.ts": "3f53420e4c34287d86249dd70765e27ed3473176",
  "src/lib/city-logistics.ts": "3da0f7d2932cb6b01596e3d6f598916c9ee713a3",
  "src/components/workshop-facts.tsx": "3dd6d0af30167834f7b6090b79f069abf94d9c8c",
  "src/components/offer-facts.tsx": "3ad229c48fdf30a614a0e15eecf15f6d94cf61d8",
});

// 31.12.2026 – Lars gibt die Vorlage frei (Bildschirmvideo, Vorbild Forge): Knöpfe heißen „Preis berechnen“, drei Sätze der
// vier Schritte sind kürzer, das Auto lässt sich auf der Startseite eintippen, der Faktenblock ist einklappbar.
// Links, Überschriften und SEO-Texte sind unverändert vorhanden.
const VORLAGE_SILVESTER_BLOBS = Object.freeze({
  "src/components/dark/dark-home.tsx": "f35a9e67090fd2529235081d82f7b0c6e9d56797",
  "src/components/dark/dark-chrome.tsx": "6b02f22348b9ff447deff6bd72c675cd31306743",
  "src/routes/preise.tsx": "dedb1022bd3c4f76d20cae5ea46a13cd87069f6e",
  "src/components/whatsapp-float.tsx": "1165ade68ddfab87149b24f9440a8fcb6c197464",
  "src/components/offer-facts.tsx": "dd62930f3cd9ee4192fb164f49576276d09f9f18",
  "src/components/sandbox-page-end.tsx": "6a7b85cdf2884f6590e4535a035267f934d169a1",
  "src/components/dark/slogan-marquee.tsx": "7c579bab166d75dbc65fbd7d6a085084511803ce",
  "src/routes/index.tsx": "b43acc72f8c309e97819d6913d1795393074bb0a",
});

// 01.01.2027 (Lars): Express enthält nur die Nasswachs-Versiegelung aus dem Shampoo.
const EXPRESS_VERSIEGELUNG_BLOBS = Object.freeze({
  "src/routes/preise.tsx": "2c8aed57ba6af97964d70be8a8039224e3415e8a",
});

// 01.01.2027 – Lars: unsaubere Fotos ersetzen. Das unscharfe Videostandbild entfällt als Startbild; Pakete und
// Konfigurator bekommen scharfe Stimmungsbilder, der Folienpflege-Ratgeber ein eigenes Werkstattfoto. Kein Fließtext geändert.
const HERO_FOTOS_BLOBS = Object.freeze({
  "src/components/page-hero.tsx": "5590725d0b7b62d5454d7f4a17b80e43c2a54912",
  "src/data/editorial-guides.json": "49fad067e03e29c4654462ebc41150870e39090d",
});

// 01.01.2027 – Lars: Seiten für Loßburg und Freudenstadt stärken (Pull Request, Veröffentlichung entscheidet Lars).
// Neuer Ortstext Loßburg, Beschreibungen mit „Autoaufbereitung“, zwei Loßburg-Fragen ohne „geplant“ und „vor dem“.
const LOSSBURG_ORTSSEITE_BLOBS = Object.freeze({
  "src/data/city-area-pages.ts": "938c4c14375a9c7338e15fcd1fdac35a34369845",
  "src/data/home-location.ts": "bf386b4a3f9e2163bc895a55442a6d98eb9ad7b8",
  "src/lib/city-copy.ts": "9922f25d495edc186ec7b456ff25a836078e3817",
});

export const REMOVED_BOOKING_FILES = Object.freeze([
  "src/components/configurator.tsx",
  "src/components/home-booking.tsx",
  "src/components/inquiry-load-boundary.tsx",
  "src/components/lazy-configurator.tsx",
  "src/components/lazy-rundum-inquiry.tsx",
  "src/components/rundum-service-form.tsx",
]);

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
    ? { ...APPROVED_HOME_BLOBS, ...APPROVED_SITE_AUDIT_BLOBS, ...APPROVED_SUBPAGE_BLOBS, ...APPROVED_PARTNER_SERVICES_BLOBS, ...APPROVED_LOSSBURG_BLOBS, ...APPROVED_HEADING_SPACE_BLOBS, ...APPROVED_GESAMTPRUEFUNG_BLOBS, ...APPROVED_LUXURY_PHOTOS_BLOBS, ...APPROVED_ONPAGE_FAHRZEUGAUFBEREITUNG_BLOBS, ...LOCAL_INQUIRY_CONTENT_BLOBS, ...GALLERY_BOOKING_BLOBS, ...LOCAL_SERVICE_CLARITY_BLOBS, ...HORB_HOMEPAGE_SCHEMA_BLOBS, ...APPROVED_LACKDICKENMESSUNG_BLOBS, ...HOME_SEOCHECK_BLOBS, ...SEOBILITY_DECEMBER_BLOBS, ...SEOBILITY_FOLLOWUP_BLOBS, ...GOOGLE_PROFILE_INQUIRY_BLOBS, ...APPROVED_LOSSBURG_JANUARY_FIRST_BLOBS, ...APPROVED_HERO_VIDEO_SEO_OPTIK_BLOBS, ...DECEMBER_CONTACT_BLOBS, ...DECEMBER_MERGED_BLOBS, ...APPROVED_DEC10_AUDIT_BLOBS, ...WORKSHOP_HOURS_BLOBS, ...APPROVED_SHOWCASE_BLOBS, ...APPROVED_SEO_WORKSHOP_BLOBS, ...APPROVED_LOSSBURG_HANDOVER_BLOBS, ...APPROVED_RATING_BLOBS, ...APPROVED_QUICK_BOOKING_BLOBS, ...APPROVED_LOSSBURG_RESTORED_DATE_BLOBS, ...DECEMBER_SITE_REVIEW_BLOBS, ...DECEMBER_META_TRACKING_BLOBS, ...DECEMBER_COMBINED_BLOBS, ...DECEMBER_CORRECTION_BLOBS, ...DECEMBER_SEO_CONVERSION_BLOBS, ...CERAMIC_CONTENT_BLOBS, ...PANEL_REQUEST_BLOBS, ...RUNDUM_ADVICE_BLOBS, ...LEASING_SEO_BLOBS, ...SANDBOX_EDITION_BLOBS, ...SANDBOX_LAYOUT_BLOBS, ...KORREKTUREN_V2_BLOBS, ...CITY_AREA_BLOBS, ...APPROVED_LOCAL_PICKUP_BLOBS, ...PACKAGE_PAGE_BLOBS, ...QR_REVIEW_BLOBS, ...WEEKEND_LOGO_CARD_BLOBS, ...FASSUNG_SITEMAP_BLOBS, ...META_PIXEL_BLOBS, ...V10_LIVE_BLOBS, ...PANEL_PREISE_BLOBS, ...AUDIT_WEIHNACHTEN_BLOBS, ...KI_HILFE_BLOBS, ...KONFIGURATOR_WEG_BLOBS, ...LUXUS_GRENZE_BLOBS, ...DATENSCHUTZ_FLUESSE_BLOBS, ...APPROVED_18_CITY_PICKUP_BLOBS, ...SEO_AUFTRAG_BLOBS, ...PICKUP_FACT_FIX_BLOBS, ...RED_VERSION_BLOBS, ...VORLAGE_SILVESTER_BLOBS, ...ABHOLTEXT_WIEDERHOLUNG_BLOBS, ...EXPRESS_VERSIEGELUNG_BLOBS, ...HERO_FOTOS_BLOBS, ...LOSSBURG_ORTSSEITE_BLOBS }
    : {});
  const failures = [];
  const removedFiles = commit === DESIGN_BASE && !approvedHomeBlobs ? REMOVED_BOOKING_FILES : [];
  for (const name of removedFiles) {
    delete homeBlobs[name];
    if (existsSync(resolve(cwd, name))) failures.push({ file: name, kind: "removed-booking", value: "The former booking form must remain removed", count: 1 });
  }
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
    if (removedFiles.includes(name)) continue;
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
