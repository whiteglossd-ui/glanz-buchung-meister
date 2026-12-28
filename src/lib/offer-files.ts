import { originalLogoHref } from "../data/media-src.ts";
import { ceramicWheels, surfaceNotice } from "../data/prices.ts";
import {
  site,
  aktivePakete,
  express,
  extraIncluded,
  packages,
  services,
  vehicleClasses,
  cities,
  cityPickupFromText,
  classPriceLine,
  vanStarkHinweis,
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
import { money } from "./utils.ts";
import { panelInhalte } from "../data/panel-inhalte.ts";
import { holidayNotice, workshopCopy } from "../data/workshop-hours.ts";

/**
 * Text für `/llms.txt` und `/llms-full.txt`. Der Build schreibt daraus die festen Dateien
 * (`scripts/write-offers.mjs`); mit veröffentlichten Panel-Preisen baut der Server ihn neu.
 */
export function offerFiles(stand = "24.12.2026"): [short: string, full: string] {
  const ceramic =
    packages.find((p) => p.id === "keramik") ??
    (() => {
      throw Error("Ceramic fehlt");
    })();
  const highEnd = packages.find((p) => p.id === "highend")!;
  function link(label: string, path: string) {
    return `- [${label}](${site.origin}${path})`;
  }
  const serviceLinks = services
    .filter((s) => s.slug !== "smart-repair")
    .map((s) => {
      const item = link(s.nav, "/leistungen/" + s.slug);
      if (s.slug === "leasingrueckgabe") return item + " · " + leasingText;
      if (s.slug !== "keramikversiegelung") return item;
      return `${item} · ${ceramic.name} ab ${money(ceramic.price)} € ${site.vatNote} für die Klasse Kompakt. Politur vor der Versiegelung inklusive.
  - Zuerst die Lackdicke messen, dann mehrstufige Politur und Lackkorrektur, erst danach Keramikversiegelung, Standzeit bis zu 1 Jahr.
  - ${highEnd.name} ab ${money(highEnd.price)} €: Standzeit 3 bis 4 Jahre, Felgen und Scheiben werden mit versiegelt.${highEnd.garantie ? ` ${highEnd.garantie}` : ""}`;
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
    `[Preise](${site.origin}/preise) für die Klasse Kompakt ${site.vatNote}`,
    `[Preis-Konfigurator](${site.origin}/konfigurator): Preis nach Fahrzeug, Zustand und Wünschen berechnen, ohne Anmeldung.`,
    ...aktivePakete.map(
      (p) =>
        `- [${p.name} ab ${money(p.price)} €](${site.origin}${packagePath(p.id)})${p.id === "keramik" ? " " + polishText : ""}`,
    ),
    ...vehicleClasses.map((v) => `- ${v.label}: ${classPriceLine(v)}`),
    `- ${vanStarkHinweis()}`,
    "",
    ...(express.length
      ? [
          "## Express",
          "",
          "Kurze Reinigung bei normalem Zustand, spontan in freien Lücken. Anfrage per WhatsApp, ohne Termingarantie. Du bringst dein Auto selbst.",
          link("Express-Reinigung", "/express"),
          ...express.map((x) => `- ${x.label}: Kompakt ${money(x.preise.kompakt)} €, SUV-Limousine ${money(x.preise.suv)} €, Van-Transporter ${money(x.preise.transporter)} €`),
          "",
        ]
      : []),
    "## Zusatzleistungen",
    "",
    ...selectableExtras.map((e) => `- ${e.name} ab ${e.price} €`),
    `Bei Ceramic High End enthalten: ${selectableExtras.filter((e) => extraIncluded("highend", e.id)).map((e) => e.name).join(", ")}. ${ceramicWheels}`,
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
        `- [Fahrzeugaufbereitung in ${c.name}](${site.origin}/abholservice/${c.slug}) · ${cityPickupFromText(c)}`,
    ),
    "",
    "## Ratgeber",
    "",
    link("Was kostet eine Fahrzeugaufbereitung?", "/ratgeber/fahrzeugaufbereitung-kosten"),
    link("Was kostet eine Keramikversiegelung?", "/ratgeber/keramikversiegelung-kosten"),
    link("Keramikversiegelung richtig pflegen", "/ratgeber/keramikversiegelung-pflege"),
    link("Checkliste für die Leasingrückgabe", "/ratgeber/leasingrueckgabe-checkliste"),
    link("Auto vor dem Verkauf aufbereiten", "/ratgeber/auto-vor-dem-verkauf-aufbereiten"),
    link("Hundehaare aus dem Auto entfernen", "/ratgeber/hundehaare-aus-dem-auto-entfernen"),
    link("Hagelschaden: was tun?", "/ratgeber/hagelschaden-was-tun"),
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
  for (const pack of aktivePakete)
    full.push("### " + pack.name, "", ...pack.items.map((item) => "- " + item), ...(pack.garantie ? ["", pack.garantie] : []), "");
  return [lines.join("\n"), full.join("\n")];
}
