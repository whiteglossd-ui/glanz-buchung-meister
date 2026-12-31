/**
 * Abgleich mit dem Panel: liest den veröffentlichten Stand aus der öffentlichen Live-Seite (nur GET, kein Schlüssel nötig).
 *   node scripts/panel-stand.mjs           vergleicht den Notstand im Code mit der Live-Seite (Ende 1 bei Abweichung)
 *   node scripts/panel-stand.mjs --write   übernimmt den Live-Stand nach src/data/panel-stand.generated.ts
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import vm from "node:vm";

const ORIGIN = "https://white-gloss.de";
const FILE = new URL("../src/data/panel-stand.generated.ts", import.meta.url);

const get = async (path) => {
  const response = await fetch(ORIGIN + path, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(path + ": HTTP " + response.status);
  return response.text();
};

export async function liveStand() {
  const [html, llms] = await Promise.all([get("/konfigurator"), get("/llms.txt")]);
  const context = {};
  context.self = context;
  context.document = { currentScript: { remove() {} } };
  vm.createContext(context);
  for (const [, code] of html.matchAll(/<script[^>]*data-tsr-stream-part[^>]*>([\s\S]*?)<\/script>/g)) vm.runInContext(code, context, { timeout: 2_000 });
  const data = JSON.parse(vm.runInContext("JSON.stringify(self.$_TSR.router.matches.find((m) => m.l?.katalog).l)", context, { timeout: 2_000 }));
  if (!data.revision) throw new Error("Die Live-Seite zeigt gerade keine Panel-Fassung.");
  const datum = llms.match(/Stand (\d{2})\.(\d{2})\.(\d{4})/);
  if (!datum) throw new Error("Datum der Fassung fehlt in llms.txt.");
  return {
    liveRevision: data.revision,
    publishedAt: datum[3] + "-" + datum[2] + "-" + datum[1] + "T12:00:00.000Z",
    priceModel: data.katalog.preise,
    angebot: data.katalog.angebot,
    karten: Object.entries(data.inhalte).filter(([, inhalt]) => inhalt.text).map(([key, inhalt]) => ({ key, text: inhalt.text, foto: null })),
    texte: Object.entries(data.seite.texte).map(([key, text]) => ({ key, text })),
    faq: data.seite.faq,
  };
}

const live = await liveStand();
const lokal = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8").split("/* JSON */")[1].replace(/;\s*$/, "")) : null;
if (process.argv.includes("--write")) {
  writeFileSync(FILE, "// Erzeugt von scripts/panel-stand.mjs. Nicht von Hand ändern.\n// Letzter im Panel veröffentlichter Stand. Gilt nur, solange weder Panel noch Datenbank antworten.\nexport const PANEL_STAND: unknown = /* JSON */ " + JSON.stringify(live, null, 1) + ";\n");
  console.log("Übernommen: Fassung " + live.liveRevision + " vom " + live.publishedAt.slice(0, 10));
} else if (isDeepStrictEqual(live, lokal)) console.log("Gleich: Fassung " + live.liveRevision + " vom " + live.publishedAt.slice(0, 10));
else {
  const flat = (value, key = "", out = {}) => {
    if (value && typeof value === "object") for (const k in value) flat(value[k], key + "/" + k, out);
    else out[key] = value;
    return out;
  };
  const a = flat(live), b = flat(lokal ?? {});
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[key] !== b[key]) console.log(key + ": live " + JSON.stringify(a[key]) + ", Code " + JSON.stringify(b[key]));
  process.exitCode = 1;
}
