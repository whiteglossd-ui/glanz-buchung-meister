import { originalLogoHref } from "../data/media-src.ts";
import { ceramicWheels, surfaceNotice } from "../data/prices.ts";
import {
  site,
  packages,
  services,
  vehicleClasses,
  cities,
  cityPickupPriceText,
  classPriceLine,
  pickupTierSummary,
} from "../data/site.ts";
import {
  ratingText,
  packagePath,
  leasingText,
  selectableExtras,
  polishText,
} from "../data/offer-facts.ts";
import { lossburgAddressLabel, lossburgLocation } from "../data/home-location.ts";
import { panelInhalte } from "../data/panel-inhalte.ts";
import { holidayNotice, workshopCopy } from "../data/workshop-hours.ts";

/**
 * Text für `/llms.txt` und `/llms-full.txt`. Der Build schreibt daraus die festen Dateien
 * (`scripts/write-offers.mjs`); mit veröffentlichten Panel-Preisen baut der Server ihn neu.
 */
export function offerFiles(stand = "22.12.2026"): [short: string, full: string] {
  const ceramic =
    packages.find((p) => p.id === "keramik") ??
    (() => {
      throw Error("Ceramic fehlt");
    })();
  function link(label: string, path: string) {
    return `- [${label}](${site.origin}${path})`;
  }
  const serviceLinks = services
    .filter((s) => s.slug !== "smart-repair")
    .map((s) => {
      const item = link(s.nav, "/leistungen/" + s.slug);
      if (s.slug === "leasingrueckgabe") return item + " · " + leasingText;
      if (s.slug !== "keramikversiegelung") return item;
      return `${item} · ${ceramic.name} ab ${ceramic.price} € ${site.vatNote} für die Kompaktklasse. Politur vor der Versiegelung inklusive.
  - Zuerst die Lackdicke messen, dann mehrstufige Politur und Lackkorrektur, erst danach Keramikversiegelung.`;
    });
  const lines = [
    `# ${site.name}`,
    "",
    `Werkstatt Loßburg · Neueröffnung ${lossburgLocation.opening} · ${lossburgAddressLabel}. Das Büro bleibt in ${site.city}, ${site.street}, ${site.postalCode} ${site.city}.`,
    `Stand ${stand}`,
    "",
    `Fahrzeugannahme nach bestätigtem Termin in Horb und Loßburg möglich. Inhaber ${site.owner}.`,
    site.slogan,
    `★★★★★ ${ratingText}`,
    "",
    `- Telefon ${site.phoneDisplay} (${site.phoneHref.slice(4)}) · E-Mail ${site.email}`,
    `- ${workshopCopy.regular}`,
    `- ${workshopCopy.notice}`,
    ...[holidayNotice(panelInhalte().zeiten ? new Date() : new Date("2026-12-17"))].filter(Boolean).map((hinweis) => `- ${hinweis}`),
    ...(originalLogoHref ? [`- [Offizielles Logo von White-Gloss Detailing](${site.origin}${originalLogoHref})`] : []),
    `- [Startseite](${site.origin}/)`,
    `- [Kontakt](${site.origin}/kontakt)`,
    `- [Standort Loßburg / Freudenstadt](${site.origin}/freudenstadt-lossburg) · Neueröffnung ${lossburgLocation.opening}`,
    "",
    "## Pakete",
    "",
    `[Preise](${site.origin}/preise) für die Kompaktklasse ${site.vatNote}`,
    `[Preis-Konfigurator](${site.origin}/konfigurator): Preis nach Fahrzeug, Zustand und Wünschen berechnen, ohne Anmeldung.`,
    ...packages.map(
      (p) =>
        `- [${p.name} ab ${p.price} €](${site.origin}${packagePath(p.id)})${p.id === "keramik" ? " " + polishText : ""}`,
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
