import assert from "node:assert/strict";
import { test } from "node:test";
import editorial from "../data/editorial-guides.json" with { type: "json" };
import { existsSync, readFileSync } from "node:fs";
import { extraPages, luxuryPhoto, partnerPages, supplemental } from "../data/service-directory.ts";
import { servicePageCopy } from "../data/service-page-copy.ts";
import { partnerInquiries } from "./rundum-service.ts";
import { money } from "./utils.ts";
import { extras, faqs, highEndGarantie, packages, services, vehicleClasses } from "../data/site.ts";
import { seoIntents } from "./seo-intents.ts";

// OnPage audit of /leistungen/fahrzeugaufbereitung (30.11.2026): docs/onpage-fahrzeugaufbereitung-2026-11-30.md
const page = services.find((s) => s.slug === "fahrzeugaufbereitung")!;
const classic = packages.find((p) => p.id === "basis")!;

test("snippet leads with the search term, the town and the entry price", () => {
  assert.match(page.metaTitle, /^Autoaufbereitung Horb ab \d+\u00a0€ \| White-Gloss Detailing$/);
  assert.ok(page.metaTitle.length <= 60, `title has ${page.metaTitle.length} characters`);
  assert.ok(page.description.startsWith("Autoaufbereitung in Horb am Neckar"));
  assert.ok(page.description.length <= 155, `description has ${page.description.length} characters`);
  for (const text of [page.metaTitle, page.description, page.intro ?? ""]) {
    assert.ok(text.includes(`${classic.price}\u00a0€`), `price missing in: ${text}`);
  }
});

test("H1 carries the search term and the intro answers scope and price first", () => {
  assert.match(page.title, /^Autoaufbereitung in Horb/);
  const intro = page.intro ?? "";
  assert.ok(intro.startsWith("Autoaufbereitung"));
  assert.ok(intro.split(/\s+/).length <= 100, "intro must stay within the first 100 words");
});

test("package overview matches the package catalog", () => {
  const names = page.comparison?.items.map((item) => item.name) ?? [];
  for (const pack of packages) {
    assert.ok(names.some((name) => name.startsWith(pack.name) && name.includes(`${money(pack.price)}\u00a0€`)), pack.name);
  }
  for (const item of page.comparison?.items ?? []) assert.match(item.text, /[.!?]$/, item.name);
});

test("internal links point at indexable service pages and published guides", () => {
  for (const slug of page.relatedServices ?? []) {
    const target = services.find((s) => s.slug === slug);
    assert.ok(target && !target.pendingApproval, slug);
    assert.ok(seoIntents[`/leistungen/${slug}`], `${slug} is not indexable`);
  }
  for (const slug of page.guideSlugs ?? []) {
    assert.ok(editorial.blog.articles.some((article) => article.slug === slug), `guide ${slug} missing`);
    assert.ok(seoIntents[`/ratgeber/${slug}`], `guide ${slug} is not indexable`);
  }
});

test("service FAQs answer cost, difference and sale value", () => {
  const questions = faqs.filter((faq) => faq.group === page.seoNav);
  assert.equal(questions.length, 3);
  assert.ok(questions[0].a.includes(`${classic.price}\u00a0€`));
});

test("Lackkorrektur und Geruchsbehandlung verwenden eindeutige Leistungsangaben", () => {
  const photos = servicePageCopy.lackkorrektur?.questions?.find(({ q }) => q.includes("Kratzer"));
  assert.ok(photos);
  assert.match(photos.q, /euch .*Foto/);
  const ozone = services.find((s) => s.slug === "geruchsneutralisation");
  assert.ok(ozone?.fromPrice);
  assert.doesNotMatch(ozone.bullets.join(" "), /€/);
  const text = [...ozone.bullets, ...ozone.body].join(" ");
  assert.equal((text.match(/Ozon baut geruchsbildende Moleküle ab/g) ?? []).length, 1);
});

test("paint measurement copy distinguishes measurement, interpretation and advice", () => {
  const page = services.find((item) => item.slug === "lackdickenmessung");
  assert.ok(page);
  assert.match(page.title, /^Lackdickenmessung in Horb vor jeder Politur$/);
  assert.match(page.metaTitle, /^Lackdickenmessung Auto Horb/);
  assert.ok(page.metaTitle.length <= 60);
  assert.match(page.description, /Horb am Neckar/);
  assert.ok(page.description.length <= 155);
  assert.match(page.description, /Bei allen Polierarbeiten im Service enthalten/);
  assert.match(page.teaser, /Bei allen Polierarbeiten im Service enthalten/);
  assert.match(page.intro ?? "", /Bei allen Polierarbeiten gehört die Lackdickenmessung bei uns zum Service/);
  assert.match(page.body.join(" "), /Glanzpolitur oder mehrstufige Lackkorrektur/);
  assert.match(page.body.join(" "), /Gesamtschichtdicke/);
  assert.match(page.body.join(" "), /nicht, wie viel Klarlack/);
  assert.match(page.body.join(" "), /kein Beweis für eine Nachlackierung/);
  assert.match(page.body.join(" "), /Kunststoff.*andere Messtechnik/);
  assert.match(page.outcome ?? "", /kein Unfallgutachten/);
  assert.doesNotMatch(JSON.stringify(page), /(?:\d\s*€|Einzelmessung|Gebrauchtwagenkauf|Folierung)/);
  assert.ok(existsSync(new URL(`../../public${page.image}`, import.meta.url)));
  assert.match(page.imageAlt, /schwarzen BMW/);
  assert.equal(seoIntents["/leistungen/lackdickenmessung"].cluster, "lackdickenmessung horb");
  assert.ok(page.relatedServices?.every((slug) => seoIntents[`/leistungen/${slug}`]));
});

test("each active extra has exactly one service or price destination", () => {
  const routed = [...Object.keys(extraPages), ...supplemental.map((extra) => extra.id)].sort();
  const active = extras.filter((extra) => extra.requestable !== false && !extra.retired);
  assert.deepEqual(routed, active.map((extra) => extra.id).sort());
  for (const slug of Object.values(extraPages)) {
    assert.ok(services.some((service) => service.slug === slug && !service.pendingApproval));
    assert.ok(seoIntents[`/leistungen/${slug}`]);
  }
});

test("partner links target the dedicated pages and preserve the inspection request", () => {
  const ids = partnerPages.map((page) => page.id);
  assert.deepEqual([...ids, "scheinwerferpruefung"].sort(), Object.keys(partnerInquiries).sort());
  for (const partner of partnerPages) {
    assert.equal(partner.to, `/${partner.id}`);
    assert.ok(seoIntents[partner.to]);
  }
  const inspection = services.find((s) => s.slug === "scheinwerferaufbereitung");
  assert.ok(inspection?.pendingApproval);
  assert.equal(inspection.fromPrice, undefined);
  assert.equal(extras.find((extra) => extra.id === "scheinwerfer")?.requestable, false);
  assert.match(inspection.honestNote ?? "", /Ausstellungsobjekte ohne Teilnahme am öffentlichen Straßenverkehr/);
  assert.match(inspection.body.join(" "), /kein Schleifen, Polieren oder Versiegeln/);
  assert.equal(partnerInquiries.scheinwerferpruefung, "Scheinwerferprüfung durch Meisterpartner");
});

test("all approved responsive S-Class crops are available for the luxury hero", () => {
  assert.equal(luxuryPhoto.src, "/media/dark/customer-selection/own-11-full.webp");
  assert.ok(luxuryPhoto.srcSet.includes(luxuryPhoto.preload));
  for (const [width, descriptor] of [["480", "480w"], ["800", "800w"], ["full", "1064w"]]) {
    const crop = luxuryPhoto.src.replace("-full.webp", `-${width}.webp`);
    assert.ok(luxuryPhoto.srcSet.includes(`${crop} ${descriptor}`));
    assert.ok(existsSync(new URL(`../../public${crop}`, import.meta.url)), crop);
  }
});

test("White-Gloss Ceramic keeps the quoted starting price, treatment order and AI summary consistent", () => {
  const page = services.find((s) => s.slug === "keramikversiegelung");
  const pack = packages.find((p) => p.id === "keramik");
  assert.ok(page && pack);
  assert.equal(pack.name, "White-Gloss Ceramic");
  assert.equal(page.fromPrice, pack.price);
  assert.equal(pack.price, 599);
  // Entscheidung Lars, 22.12.2026: keine Arbeitszeiten nennen, der Zustand entscheidet.
  assert.ok(!("duration" in pack));
  assert.equal(page.title, "Keramikversiegelung in Horb und Loßburg");
  assert.equal(seoIntents["/leistungen/keramikversiegelung"].cluster, "keramikversiegelung horb");
  assert.equal(seoIntents["/"].cluster, "fahrzeugaufbereitung horb");
  assert.deepEqual(vehicleClasses.map((v) => v.factor), [1, 1.25, 1.55]);
  const copy = servicePageCopy[page.slug];
  const lead = copy?.intro ?? page.intro ?? "";
  const summary = readFileSync(new URL("../../public/llms.txt", import.meta.url), "utf8")
    .split("](https://white-gloss.de/leistungen/keramikversiegelung)")[1]?.split(/\n(?:-|#)/)[0] ?? "";
  for (const text of [lead, summary]) {
    assert.match(text, /ab 599\s€ inkl\. 19 % MwSt\./);
    assert.ok(text.includes("Kompaktklasse") && !/ca\. \d+ (Std|Tage)/.test(text));
    assert.doesNotMatch(text, /bis \d+\s*km/i);
  }
  assert.match(lead, /Politur vor der Versiegelung inklusive/);
  assert.match(summary, /Lackdicke messen.*mehrstufige Politur und Lackkorrektur.*erst danach Keramikversiegelung/);
  for (const text of [page.metaTitle, page.description]) {
    assert.match(text, /Keramikversiegelung.*Horb/);
    assert.match(text, /ab 599\s€/i);
    assert.match(text, /Politur inklusive|inkl\. Politur/i);
    assert.match(text, /Loßburg/);
  }
  assert.match(page.description, /Hol- und Bringservice/);
  assert.ok(page.description.length <= 155);
  const steps = copy?.steps ?? page.steps;
  assert.deepEqual(steps?.map((s) => s.title), [
    "Lackdicke messen",
    "Mehrstufige Politur und Lackkorrektur",
    "Keramikversiegelung",
    "Kontrolle unter Werkstattlicht",
    "Gemeinsame Übergabe",
  ]);
  assert.ok(steps?.some((s) => s.text === "So viel wie nötig. So schonend wie möglich."));
  const questions = copy?.questions ?? [];
  const answer = (q: string) => questions.find((item) => item.q === q)?.a ?? "";
  assert.equal(answer("Ist die Politur vor der Keramikversiegelung inklusive?"),
    "Ja, mehrstufige Politur und Lackkorrektur nach Lackdickenmessung sind im Ceramic-Paket ab 599 € enthalten, bei Ceramic High End ebenso.");
  assert.match(answer("Was kostet Keramikversiegelung bei White-Gloss?"),
    /ab 599\s€.*Kompaktklasse.*SUV\/Limousine.*ab 749\s€.*Transporter.*ab 929\s€.*Prüfung.*vor Arbeitsbeginn/);
  // Nur die eine Garantie für Ceramic High End und die beiden Standzeiten von Lars (24.12.2026, 02:02 Uhr) sind erlaubt.
  const rest = JSON.stringify({ page, copy, summary }).replaceAll(highEndGarantie, "").replace(/(?:bis zu 1 Jahr|3 bis 4 Jahren?)(?: Standzeit)?/g, "");
  assert.doesNotMatch(rest, /garantie|\d+\s*Jahr|(?:1[.\s]?800|3[.\s]?000)\s*€/i);
});

test("private leasing covers the return check, price, handover and limits on savings", () => {
  const page = services.find((s) => s.slug === "leasingrueckgabe");
  assert.ok(page);
  assert.equal(page.fromPrice, 379);
  for (const text of [page.intro ?? "", page.description]) {
    assert.match(text, /ab 379\s€/);
    if (text === page.description) assert.match(text, /Keine Garantie auf null Nachzahlung/);
    else assert.match(text, /unnötige Nachzahlungen vermeiden/);
    assert.match(text, /Hol- und Bringservice/);
  }
  const answers = servicePageCopy.leasingrueckgabe?.questions?.map((q) => q.a).join(" ") ?? "";
  assert.match(answers, /keine Garantie/);
  assert.match(answers, /Arnistal 27.*1\. Januar 2027.*Hauptstraße 45.*bestätigtem Termin.*Tiefgarage unter dem Kasino/);
});
