import { originalLogoHref } from "../src/data/media-src.ts";
import { fileURLToPath } from "node:url";
import { ceramicWheels, surfaceNotice } from "../src/data/prices.ts";
import { writeFileSync } from "node:fs";
import {
  site,
  packages,
  services,
  vehicleClasses,
  cities,
  cityPickupPriceText,
  classPriceLine,
  pickupTierSummary,
} from "../src/data/site.ts";
import {
  ratingText,
  packagePath,
  leasingText,
  selectableExtras,
  polishText,
} from "../src/data/offer-facts.ts";
import { lossburgAddressLabel, lossburgLocation } from "../src/data/home-location.ts";
import { holidayNotice, workshopCopy } from "../src/data/workshop-hours.ts";

const file = new URL("../public/llms.txt", import.meta.url);
export function offerFiles() {
  const ceramic =
    packages.find((p) => p.id === "keramik") ??
    (() => {
      throw Error("Ceramic fehlt");
    })();
  /** @param {string} label @param {string} path */
  function link(label, path) {
    return `- [${label}](${site.origin}${path})`;
  }
  const serviceLinks = services
    .filter((s) => s.slug !== "smart-repair")
    .map((s) => {
      const item = link(s.nav, "/leistungen/" + s.slug);
      if (s.slug === "leasingrueckgabe") return item + " · " + leasingText;
      if (s.slug !== "keramikversiegelung") return item;
      return `${item} · ${ceramic.name} ab ${ceramic.price} € ${site.vatNote} für die Kompaktklasse. Dauer ${ceramic.duration}. Politur vor der Versiegelung inklusive.
  - Zuerst die Lackdicke messen, dann mehrstufige Politur und Lackkorrektur, erst danach Keramikversiegelung.`;
    });
  const lines = [
    `# ${site.name}`,
    "",
    `Werkstatt Loßburg · Neueröffnung ${lossburgLocation.opening} · ${lossburgAddressLabel}. Das Büro bleibt in ${site.city}, ${site.street}, ${site.postalCode} ${site.city}.`,
    "Stand 22.12.2026",
    "",
    `Fahrzeugannahme nach bestätigtem Termin in Horb und Loßburg möglich. Inhaber ${site.owner}.`,
    site.slogan,
    `★★★★★ ${ratingText}`,
    "",
    `- Telefon ${site.phoneDisplay} (${site.phoneHref.slice(4)}) · E-Mail ${site.email}`,
    `- ${workshopCopy.regular}`,
    `- ${workshopCopy.notice}`,
    `- ${holidayNotice(new Date("2026-12-17"))}`,
    ...(originalLogoHref ? [`- [Offizielles Logo von White-Gloss Detailing](${site.origin}${originalLogoHref})`] : []),
    `- [Startseite](${site.origin}/)`,
    `- [Kontakt](${site.origin}/kontakt)`,
    `- [Standort Loßburg / Freudenstadt](${site.origin}/freudenstadt-lossburg) · Neueröffnung ${lossburgLocation.opening}`,
    "",
    "## Pakete",
    "",
    `[Preise](${site.origin}/preise) für die Kompaktklasse ${site.vatNote}`,
    `[Preis-Konfigurator](${site.origin}/konfigurator): Preis und Dauer nach Fahrzeug, Zustand und Wünschen berechnen, ohne Anmeldung.`,
    ...packages.map(
      (p) =>
        `- [${p.name} ab ${p.price} € · ${p.duration}](${site.origin}${packagePath(p.id)})${p.id === "keramik" ? " " + polishText : ""}`,
    ),
    ...vehicleClasses.map((v) => `- ${v.label}: ${classPriceLine(v)}`),
    "",
    "## Zusatzleistungen",
    "",
    ...selectableExtras.map((e) => `- ${e.name} ab ${e.price} €`),
    "Bei Ceramic sind Lederpflege, Glas- und Felgenversiegelung enthalten. " + ceramicWheels,
    surfaceNotice,
    "",
    "## Leistungen",
    link("Leistungsübersicht", "/leistungen"),
    ...serviceLinks,
    link("Folierung", "/folierung"),
    link("Lackierarbeiten", "/lackierarbeiten"),
    link("Dellen drücken", "/dellen-druecken"),
    link("Smart Repair", "/smart-repair"),
    link("Partnerleistungen", "/folierung-smart-repair"),
    link("Luxusfahrzeuge", "/luxusfahrzeuge"),
    link("Geschäftskunden", "/b2b"),
    "",
    "## Hol- und Bringservice",
    "",
    `[Alle Abholorte](${site.origin}/abholservice) · ${pickupTierSummary()}. Kein Festpreis für andere Orte.`,
    `[Ablauf](${site.origin}/ratgeber/hol-und-bringservice)`,
    "",
    ...cities.map(
      (c) =>
        `- [Fahrzeugaufbereitung in ${c.name}](${site.origin}/abholservice/${c.slug}) · ${cityPickupPriceText(c)}`,
    ),
    "",
    "## Weitere Seiten",
    "",
    link("FAQ", "/faq"),
    link("Galerie", "/galerie"),
    link("Ratgeber", "/ratgeber"),
    link("Arbeitsweise", "/qualitaet"),
    link("Impressum", "/impressum"),
    link("Datenschutz", "/datenschutz"),
    link("Sitemap", "/sitemap.xml"),
    "",
  ];

  const full = [...lines, "## Leistungsumfang je Paket", ""];
  for (const pack of packages)
    full.push("### " + pack.name, "", ...pack.items.map((item) => "- " + item), "");
  return [lines.join("\n"), full.join("\n")];
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [short, full] = offerFiles();
  writeFileSync(file, short);
  writeFileSync(new URL("../public/llms-full.txt", import.meta.url), full);
}
