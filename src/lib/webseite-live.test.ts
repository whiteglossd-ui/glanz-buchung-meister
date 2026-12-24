import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { withLiveLlms } from "../../server/live-llms.ts";
import { builtInPrices, checkPriceOverrides, priceOverrides, prices, setPrices } from "../data/prices.ts";
import type { Sql } from "./db.ts";
import {
  LIVE_PROTOCOL,
  createLiveReader,
  fetchLiveFromPanel,
  loadLive,
  saveLive,
  verifyLive,
  type LiveFassung,
  type SignedText,
} from "./webseite-live.server.ts";

const SECRET = "synthetic-shared-server-token-00000000";
const sign = (raw: string, secret = SECRET): SignedText => ({
  raw,
  signature: createHmac("sha256", secret).update(raw).digest("hex"),
});
const fassung = (revision: number, preise: Record<string, unknown>) =>
  sign(JSON.stringify({
    protocol: LIVE_PROTOCOL,
    issuedAt: "2026-12-22T21:00:00.000Z",
    live: { revision, publishedAt: "2026-12-22T21:00:00.000Z", preise },
  }));
const leer = sign(JSON.stringify({ protocol: LIVE_PROTOCOL, issuedAt: "2026-12-22T21:00:00.000Z", live: null }));

// Lädt alle Daten der öffentlichen Seiten in einem eigenen Prozess und gibt sie als Text aus.
function seitendaten(start: string, danach = "") {
  const module = [
    "data/site", "data/offer-facts", "data/ratgeber", "data/service-page-copy", "data/home-location",
    "data/service-directory", "lib/seo", "lib/seo-intents", "lib/konfigurator.model", "lib/offer-files",
  ];
  const code = `
    import { registerHooks } from "node:module";
    import { existsSync } from "node:fs";
    // "@/…" steht im Webseiten-Code für den Ordner src.
    registerHooks({ resolve(name, context, next) {
      if (!name.startsWith("@/")) return next(name, context);
      const datei = new URL("src/" + name.slice(2), "file://" + process.cwd() + "/");
      const endung = ["", ".ts", ".tsx"].find((e) => /\\.\\w+$/.test(datei.href + e) && existsSync(new URL(datei.href + e)));
      return next(datei.href + endung, context);
    } });
    ${start}
    const module = await Promise.all(${JSON.stringify(module)}.map((name) => import("./src/" + name + ".ts")));
    const preise = await import("./src/data/prices.ts");
    ${danach}
    const daten = module.map((m) => Object.fromEntries(Object.entries(m).filter(([, v]) => typeof v !== "function")));
    const seo = module[6];
    daten.push(seo.localBusinessJsonLd("horb"), seo.localBusinessJsonLd("lossburg"), module[9].offerFiles(), preise.ceramicWheels);
    process.stdout.write(JSON.stringify(daten));`;
  return execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", code], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
}
/** Kurze Meldung an der ersten Abweichung statt zweier Texte mit je 170.000 Zeichen. */
function gleich(ist: string, soll: string, meldung: string) {
  if (ist === soll) return;
  const stelle = [...ist].findIndex((zeichen, index) => zeichen !== soll[index]);
  const um = (text: string) => text.slice(Math.max(0, stelle - 80), stelle + 80);
  assert.fail(`${meldung}\n  ist:  ${um(ist)}\n  soll: ${um(soll)}`);
}
// Lauter Beträge, die es heute nirgends gibt.
const NEU = Object.fromEntries(Object.keys(builtInPrices).map((key, index) => [key, 1201 + index * 7]));

test("neue Preise erreichen jeden Text, kein alter Preis bleibt stehen", () => {
  const heute = seitendaten("");
  const abStart = seitendaten(`globalThis.__WG_PREISE__=${JSON.stringify(NEU)};`);
  const spaeter = seitendaten("", `preise.setPrices(${JSON.stringify(NEU)});`);
  const zurueck = seitendaten("", `preise.setPrices(${JSON.stringify(NEU)});preise.setPrices({});`);
  gleich(spaeter, abStart, "Server (Änderung im Betrieb) und Browser (Preise beim Laden) müssen gleich rechnen");
  gleich(zurueck, heute, "Ohne Abweichung bleibt alles wie eingebaut");
  assert.ok(spaeter !== heute);
  const alt = [...new Set(Object.values(builtInPrices))].join("|");
  // Express hat eigene Preise aus dem Angebot im Panel, nicht aus dieser Liste.
  const reste = spaeter.replace(/Express[^"\\]*?: Kompaktklasse [^"\\]*|(?:Außen waschen|Innen-Schnellreinigung): Kompaktklasse [^"\\]*/g, "").match(new RegExp(`.{40}(?<![\\d.,])(?:${alt})(?:,00)?\\s?€.{20}`, "g"));
  assert.equal(reste, null, `Alter Preis im Text: ${reste?.slice(0, 3).join(" … ")}`);
});

test("nur bekannte Preise in ganzen Euro gelten", () => {
  assert.deepEqual(checkPriceOverrides({ basis: 159 }), { basis: 159 });
  assert.deepEqual(checkPriceOverrides({ ozon: 0 }), { ozon: 0 }, "Ein kostenloses Extra gilt auf Seite und im Rechner gleich");
  for (const value of [null, [], "x", { basis: 0 }, { faktorSuv: 0 }, { ozon: -1 }, { basis: 149.5 }, { basis: "159" }, { basis: 20_001 }, { fremd: 10 }, { toString: 5 }])
    assert.equal(checkPriceOverrides(value), null);
  try {
    assert.equal(setPrices({ basis: 159 }), true);
    assert.equal(setPrices({ basis: 159 }), false);
    assert.equal(prices.basis, 159);
    assert.deepEqual(priceOverrides(), { basis: 159 });
  } finally {
    setPrices({});
  }
  assert.deepEqual(priceOverrides(), {});
});

test("Fassung gilt nur mit passender Signatur und gültigem Aufbau", () => {
  assert.deepEqual(verifyLive(fassung(3, { basis: 159 }), SECRET)?.preise, { basis: 159 });
  assert.equal(verifyLive(leer, SECRET), null);
  const gut = fassung(1, { basis: 159 });
  const faelle: [SignedText, string][] = [
    [{ ...gut, raw: gut.raw.replace("159", "1") }, SECRET],
    [{ ...gut, signature: "" }, SECRET],
    [gut, "anderer-schluessel-00000000000000000000"],
    [gut, "kurz"],
    [fassung(0, {}), SECRET],
    [fassung(1, { basis: 1.5 }), SECRET],
    [fassung(1, { unbekannt: 5 }), SECRET],
    [sign(JSON.stringify({ protocol: "anderes/v1", live: null })), SECRET],
    [sign("{"), SECRET],
    [sign("x".repeat(256 * 1024 + 1)), SECRET],
  ];
  for (const [text, secret] of faelle) assert.throws(() => verifyLive(text, secret));
});

test("Ausfall, falsche Antwort und leeres Panel lassen den letzten gültigen Stand stehen", async () => {
  let antwort: () => SignedText = () => leer;
  const stand: LiveFassung[] = [], gemeldet: number[] = [], gespeichert: SignedText[] = [];
  const reader = createLiveReader({
    secret: SECRET,
    fetchSigned: async (revision) => { gemeldet.push(revision); return antwort(); },
    save: async (text) => { gespeichert.push(text); throw new Error("Datenbank weg"); },
    apply: (live) => stand.push(live),
  });
  await reader.start();
  assert.equal(reader.current(), null);
  antwort = () => fassung(1, { basis: 159 });
  await Promise.all([reader.refresh(), reader.refresh()]);
  assert.equal(reader.current()?.revision, 1);
  assert.deepEqual(gemeldet, [0, 0, 1], "Nach der Übernahme erfährt das Panel sofort die gezeigte Fassung");
  const ausfall = (): SignedText => { throw new Error("Panel aus"); };
  for (const kaputt of [ausfall, () => leer, () => fassung(2, { basis: -5 })]) {
    antwort = kaputt;
    await reader.refresh();
    assert.equal(reader.current()?.preise.basis, 159);
  }
  assert.equal(stand.length, 1);
  assert.equal(gespeichert.length, 1);
});

test("nach einem Neustart ohne Panel gilt die gespeicherte Fassung aus der Datenbank", async (t) => {
  const pg = new PGlite({ parsers: { 20: Number } });
  t.after(() => pg.close());
  for (const name of (await readdir("migrations")).filter((n) => n.endsWith(".sql")).sort())
    await pg.exec(await readFile(`migrations/${name}`, "utf8"));
  const sql = (async (strings: TemplateStringsArray, ...args: unknown[]) =>
    (await pg.query(strings.reduce((s, p, i) => s + (i ? "$" + i : "") + p, ""), args)).rows) as Sql;
  assert.equal(await loadLive(sql), null);
  await saveLive(sql, fassung(1, { basis: 159 }));
  await saveLive(sql, fassung(2, { basis: 169 }));
  await sql`insert into automation_events(area,event,context) values('mail','anderes','{}')`;
  const stand: LiveFassung[] = [];
  const reader = createLiveReader({
    secret: SECRET,
    fetchSigned: async () => { throw new Error("Panel aus"); },
    load: () => loadLive(sql),
    apply: (live) => stand.push(live),
  });
  await reader.start();
  assert.equal(reader.current()?.revision, 2);
  assert.deepEqual(stand.map((s) => s.preise), [{ basis: 169 }]);
});

test("Abruf nennt Schlüssel und gezeigte Fassung nur dem Panel", async (t) => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  const text = fassung(4, { basis: 159 });
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    const headers = new Headers(init.headers);
    assert.equal(url, "https://panel.white-gloss.de/api/website/live");
    assert.equal(init.redirect, "error");
    assert.equal(headers.get("authorization"), `Bearer ${SECRET}`);
    assert.equal(headers.get("x-white-gloss-revision"), "3");
    return new Response(text.raw, { headers: { "x-white-gloss-signatur": text.signature } });
  }) as typeof fetch;
  assert.deepEqual(await fetchLiveFromPanel(SECRET, 3), text);
  globalThis.fetch = (async () => new Response("", { status: 503 })) as typeof fetch;
  await assert.rejects(fetchLiveFromPanel(SECRET, 3));
});

test("KI-Textdateien: feste Datei ohne Abweichung, sonst der aktuelle Text", async () => {
  let live = false;
  const handler = withLiveLlms((request) => {
    const url = new URL(request.url);
    if (url.pathname !== "/api/ki-uebersicht") return new Response("fest " + url.pathname);
    return live ? new Response("neu" + url.search) : new Response(null, { status: 204 });
  });
  const text = async (path: string) => (await handler(new Request("https://white-gloss.de" + path))).text();
  assert.equal(await text("/llms.txt"), "fest /llms.txt");
  live = true;
  assert.equal(await text("/llms.txt"), "neu");
  assert.equal(await text("/llms-full.txt"), "neu?voll");
  assert.equal(await text("/preise"), "fest /preise");
});
