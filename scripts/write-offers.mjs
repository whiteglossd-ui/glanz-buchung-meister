import { fileURLToPath } from "node:url";
import { writeFileSync } from "node:fs";
import { setPrices } from "../src/data/prices.ts";
import { setPanelInhalte } from "../src/data/panel-inhalte.ts";
import { offerFiles } from "../src/lib/offer-files.ts";
import { modellPreise } from "../src/lib/modell-preise.ts";
import { panelInhalteAus } from "../src/lib/panel-inhalte.server.ts";
import { panelNotstand } from "../src/lib/panel-stand.server.ts";

export { offerFiles };

/** Build-Dateien folgen dem letzten Panel-Stand, nicht den älteren eingebauten Preisen. */
export function panelOfferFiles() {
  const stand = panelNotstand();
  if (stand?.source === "fassung") {
    setPrices(modellPreise(stand.priceModel));
    setPanelInhalte(panelInhalteAus(stand));
    const datum = new Date(stand.publishedAt).toLocaleDateString("de-DE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "Europe/Berlin",
    });
    return offerFiles(datum);
  }
  return offerFiles();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [short, full] = panelOfferFiles();
  writeFileSync(new URL("../public/llms.txt", import.meta.url), short);
  writeFileSync(new URL("../public/llms-full.txt", import.meta.url), full);
}
