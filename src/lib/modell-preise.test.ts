import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { builtInPrices, setPrices } from "../data/prices.ts";
import { quoteTotal } from "../data/site.ts";
import { FASSUNG_PROTOCOL, createFassungReader, type FassungState } from "./fassung.server.ts";
import { modellPreise, seitenPreise } from "./modell-preise.ts";
import { PRICE_MODEL_V10, quoteV10, type PriceModelV10 } from "./price-engine-v10.mjs";

const SECRET = "synthetic-hub-secret-with-at-least-32-characters";
const modell = (change: (m: PriceModelV10) => void = () => {}) => {
  const model = structuredClone(PRICE_MODEL_V10) as PriceModelV10;
  change(model);
  return model;
};
const geaendert = modell((m) => {
  m.packages.classic.basePriceEur = 187;
  m.packages.high_end.basePriceEur = 1265;
  m.vehicleClasses.mittelklasse.factorPercent = 133;
  m.packages.signature.classPricesEur = { mittelklasse: 489 };
  m.packages.ceramic.classPricesEur = { mittelklasse: 764, van_transporter: 999 };
  m.extras.geruch.stages!.deutlich = 57;
  m.extras.dachhimmel.stages!.stark = 151;
});
const signiert = (live: object | null) => {
  const raw = JSON.stringify({ protocol: FASSUNG_PROTOCOL, issuedAt: "2026-12-23T09:00:00.000Z", gate: { open: true }, live });
  return { raw, signature: createHmac("sha256", SECRET).update(raw).digest("hex") };
};
const live = (revision: number, priceModel: PriceModelV10) =>
  signiert({ revision, payloadHash: "a".repeat(64), publishedAt: "2026-12-23T08:00:00.000Z", priceModel, karten: [] });

test("die Startwerte des Panels ergeben genau die eingebauten Preise", () => {
  const preise = modellPreise(modell());
  assert.equal(Object.keys(preise).length, 34);
  for (const [key, wert] of Object.entries(preise)) assert.equal(wert, builtInPrices[key as keyof typeof builtInPrices], key);
});

test("Seiten und Preis-Konfigurator rechnen nach einer Änderung im Panel gleich", (t) => {
  t.after(() => setPrices({}));
  setPrices(seitenPreise(geaendert, {}));
  const pakete = { basis: "classic", premium: "signature", keramik: "ceramic", highend: "high_end" } as const;
  const klassen = { kompakt: "kompakt", suv: "mittelklasse", transporter: "van_transporter" } as const;
  for (const [packageId, paket] of Object.entries(pakete))
    for (const [classId, klasse] of Object.entries(klassen)) {
      const seite = quoteTotal({ packageId: packageId as keyof typeof pakete, classId: classId as keyof typeof klassen, extraIds: ["ozon"] });
      const rechner = quoteV10({ package: paket, vehicleClass: klasse, extras: { geruch: "deutlich" } }, geaendert);
      assert.equal(seite.total, rechner.totalEur, `${paket} ${klasse}`);
    }
});

test("je Preis eine Quelle: Paketpreise nur aus dem Modell, Lederreparatur nur als Einzelpreis", () => {
  assert.deepEqual(seitenPreise(null, { basis: 111, naht: 169 }), { naht: 169 });
  const preise = seitenPreise(geaendert, { basis: 111, naht: 169 });
  assert.equal(preise.basis, 187);
  assert.equal(preise.naht, 169);
  const ohneFaktor = modell((m) => { m.vehicleClasses.van_transporter = { label: "Van", factorPercent: null, priceMode: "inspection" }; });
  assert.ok(!Object.hasOwn(modellPreise(ohneFaktor), "faktorTransporter"));
});

test("Leser meldet jeden neuen Stand einmal, speichert ihn und startet ohne Panel mit dem gespeicherten", async () => {
  let antwort = () => live(1, geaendert);
  const stand: FassungState[] = [], gespeichert: { raw: string; signature: string }[] = [];
  const leser = createFassungReader({
    secret: SECRET,
    fetchRaw: async () => antwort(),
    load: async () => null,
    save: async (text) => void gespeichert.push(text),
    onChange: (state) => void stand.push(state),
  });
  await leser.start();
  await leser.refresh();
  assert.equal(stand.length, 1);
  assert.equal(gespeichert.length, 1);
  antwort = () => { throw new Error("Panel aus"); };
  await leser.refresh();
  assert.equal(stand.length, 1);

  const nachNeustart: FassungState[] = [];
  const zweiter = createFassungReader({
    secret: SECRET,
    fetchRaw: async () => antwort(),
    load: async () => gespeichert[0],
    onChange: (state) => void nachNeustart.push(state),
  });
  await zweiter.start();
  assert.equal(nachNeustart.length, 1);
  const aktuell = zweiter.current();
  assert.equal(aktuell.source === "fassung" && aktuell.priceModel.packages.classic.basePriceEur, 187);

  antwort = () => signiert(null);
  await leser.refresh();
  assert.deepEqual(stand.at(-1), { source: "eingebaut" });
  assert.equal(gespeichert.length, 2, "auch das Zurücknehmen übersteht einen Neustart");
});
