import { priced } from "./prices.ts";
import { extras } from "./site.ts";
import type { PartnerInquiry } from "../lib/rundum-service.ts";

type PartnerPage = Exclude<PartnerInquiry, "scheinwerferpruefung">;

/** Shared by the service overview and each partner page's related links. */
export const partnerPages = [
  {
    id: "folierung",
    to: "/folierung",
    label: "Autofolierung",
    teaser: "Wähle die Farbe für das ganze Fahrzeug oder einzelne Teile wie Dach und Spiegel.",
  },
  {
    id: "lackierarbeiten",
    to: "/lackierarbeiten",
    label: "Lackierarbeiten",
    teaser: "Ein Fachbetrieb beurteilt tiefe Kratzer, Steinschläge und beschädigte Bauteile.",
  },
  {
    id: "dellen-druecken",
    to: "/dellen-druecken",
    label: "Dellen und Hagelschäden",
    teaser: "Bei intaktem Lack prüft der Meisterbetrieb, ob sich das Blech ohne Lackieren richten lässt.",
  },
  {
    id: "smart-repair",
    to: "/smart-repair",
    label: "Smart Repair und Felgenreparatur",
    teaser: "Kleine Schäden an Lack, Kunststoff und Polstern oder oberflächliche Schrammen am Felgenrand lassen sich oft punktuell ausbessern.",
  },
] as const satisfies readonly {
  id: PartnerPage;
  to: `/${PartnerPage}`;
  label: string;
  teaser: string;
}[];

// These three extras already have their own linked service cards.
export const extraPages = {
  leder: "lederpflege",
  "leder-repair": "lederreparatur",
  ozon: "geruchsneutralisation",
};

export const supplemental = priced(() => extras.filter(
  (extra) => extra.requestable !== false && !extra.retired && !Object.hasOwn(extraPages, extra.id),
));

// Freigegebenes Kundenfoto, dokumentiert in docs/onpage-fahrzeugaufbereitung-2026-11-30.md, § 6.
const sClass = "/media/dark/customer-selection/own-11";
export const luxuryPhoto = {
  src: `${sClass}-full.webp`,
  preload: `${sClass}-800.webp`,
  srcSet: `${sClass}-480.webp 480w, ${sClass}-800.webp 800w, ${sClass}-full.webp 1064w`,
};
