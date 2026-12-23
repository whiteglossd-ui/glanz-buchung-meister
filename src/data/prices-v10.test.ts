import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PRICE_MODEL_V10, quoteV10, roundToNine } from "../lib/price-engine-v10.mjs";
import { aufNeun, klassenPreis, prices, vehicleFactors } from "./prices.ts";
import { classPriceLine, leasingFromPrice, packages, quoteTotal, vehicleClasses } from "./site.ts";

// Freigabe Lars, 22.12.2026: Preise 169/379/899/349 überall. Die Zahlen stehen in `prices.ts` (kleines Bündel für jede Seite),
// die Engine bleibt der Maßstab. Dieser Test hält beide gleich.
const { packages: v10, vehicleClasses: klassen, extras } = PRICE_MODEL_V10;

test("Paketpreise, Leasing und Klassen sind dieselben Zahlen wie in der Preis-Engine", () => {
  assert.deepEqual([prices.basis, prices.premium, prices.keramik, prices.leasing], [169, 379, 899, 349]);
  assert.deepEqual(
    [prices.basis, prices.premium, prices.keramik, prices.leasing],
    [v10.classic, v10.signature, v10.ceramic, v10.leasing].map((p) => p.basePriceEur),
  );
  assert.equal(leasingFromPrice, 349, "Leasing ist ein eigener Wert und hängt nicht an Signature");
  assert.deepEqual(
    [vehicleFactors.kompakt, vehicleFactors.suv, vehicleFactors.transporter],
    [klassen.kompakt, klassen.mittelklasse, klassen.van_transporter].map((k) => k.factorPercent! / 100),
  );
});

test("Extras: günstigster Aufpreis der Engine, bei Stufen als „ab“", () => {
  const abPreis = (key: string) => extras[key].priceEur ?? Math.min(...Object.values(extras[key].stages!).filter((n) => n > 0));
  assert.deepEqual(
    { tierhaar: prices.tierhaar, ozon: prices.ozon, dachhimmel: prices.dachhimmel, leder: prices.leder, alcantara: prices.alcantara, felgen: prices.felgen },
    { tierhaar: abPreis("tierhaare"), ozon: abPreis("geruch"), dachhimmel: abPreis("dachhimmel"), leder: abPreis("lederpflege"), alcantara: abPreis("alcantara"), felgen: abPreis("felgen_ceramic") },
  );
});

test("aufNeun rundet wie die Engine: nächste 9, Gleichstand nach oben", () => {
  for (let cents = 0; cents <= 250_000; cents += 7) assert.equal(aufNeun(cents / 100), roundToNine(cents), `${cents} Cent`);
  assert.deepEqual([aufNeun(214), aufNeun(213.99), aufNeun(169), aufNeun(0)], [219, 209, 169, 9]);
});

test("Klassenpreise ohne Cent: 169/209/259, 379/469/589, 899/1.119/1.389", () => {
  const tabelle = packages.map((p) => vehicleClasses.map((k) => klassenPreis(p.price, k.factor)));
  assert.deepEqual(tabelle, [[169, 209, 259], [379, 469, 589], [899, 1119, 1389]]);
  assert.equal(classPriceLine(vehicleClasses[1]), "Classic ab 209\u00a0€, Signature ab 469\u00a0€, Ceramic ab 1.119\u00a0€");
});

test("Alter Rechner und Preis-Engine ergeben für jede gemeinsame Auswahl denselben Endpreis", () => {
  const paket = { basis: "classic", premium: "signature", keramik: "ceramic" } as const;
  const klasse = { kompakt: "kompakt", suv: "mittelklasse", transporter: "van_transporter" } as const;
  const gemeinsam = [["tierhaar", "tierhaare", "leicht"], ["ozon", "geruch", "deutlich"], ["dachhimmel", "dachhimmel", "flecken"], ["leder", "lederpflege", true], ["alcantara", "alcantara", true]] as const;
  let geprueft = 0;
  for (const packageId of ["basis", "premium", "keramik"] as const)
    for (const classId of ["kompakt", "suv", "transporter"] as const)
      for (let maske = 0; maske < 2 ** gemeinsam.length; maske += 1) {
        const wahl = gemeinsam.filter((_, i) => maske & (2 ** i));
        const alt = quoteTotal({ packageId, classId, extraIds: wahl.map(([id]) => id) });
        const neu = quoteV10({ package: paket[packageId], vehicleClass: klasse[classId], extras: Object.fromEntries(wahl.map(([, key, wert]) => [key, wert])) });
        assert.equal(alt.total, neu.totalEur, `${packageId} ${classId} ${wahl.map(([id]) => id).join("+")}`);
        assert.equal(alt.maximum, neu.maxAmount);
        geprueft += 1;
      }
  assert.equal(geprueft, 288);
});

test("Kundentexte nennen keine Faktoren und keine alten Paketpreise", () => {
  const dateien = ["llms.txt", "llms-full.txt"].map((name) => readFileSync(new URL(`../../public/${name}`, import.meta.url), "utf8"));
  for (const text of dateien) {
    assert.doesNotMatch(text, /Faktor|×\s?1,/);
    assert.doesNotMatch(text, /(?:Classic|Basis)[^\n]{0,40}149|Signature[^\n]{0,40}349/);
    assert.match(text, /SUV \/ Limousine: Classic ab 209\u00a0€, Signature ab 469\u00a0€, Ceramic ab 1\.119\u00a0€/);
  }
});
