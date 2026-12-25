import assert from "node:assert/strict";
import { test } from "node:test";
import { marken, erkenneFahrzeug, modelleVon } from "./fahrzeuge.ts";

const kurz = (marke: string, modell: string) => {
  const e = erkenneFahrzeug(marke, modell);
  return e.art === "erkannt" ? e.aufbau : e.art === "mehrdeutig" ? e.auswahl.join("/") : e.art;
};

test("Bekannte Autos: Größe steht fest, auch in anderer Schreibweise", () => {
  for (const [marke, modell, soll] of [
    ["VW", "Golf", "kompakt"], ["Volkswagen", "golf 7 GTI", "kompakt"], ["vw", "VW Golf", "kompakt"], ["VW Golf", "Golf", "kompakt"],
    ["VW", "Polo", "kleinwagen"], ["VW", "up!", "kleinwagen"], ["VW", "T-Roc", "suv"], ["VW", "troc", "suv"], ["VW", "Passat Variant", "mittelklasse"], ["VW", "T6.1", "van"], ["VW", "Bulli", "van"],
    ["BMW", "320d", "mittelklasse"], ["BMW", "118i", "kompakt"], ["BMW", "520 d Touring", "limousine"], ["BMW", "X 3", "suv"],
    ["Mercedes", "A 45 AMG", "kompakt"], ["Mercedes-Benz", "C 220 d T-Modell", "mittelklasse"], ["Mercedes", "GLC 300", "suv"], ["Mercedes", "Sprinter 316", "van"],
    ["Range Rover", "Evoque", "suv"], ["Land Rover", "Range Rover Sport", "suv"], ["Mini", "Cooper S", "kleinwagen"], ["Mini", "Mini Countryman", "suv"],
    ["Škoda", "Octavia", "kompakt"], ["Citroen", "C3", "kleinwagen"], ["Mazda", "CX5", "suv"], ["Audi", "RS 6", "limousine"], ["Porsche", "Cayenne", "suv"], ["Ford", "Focus ST", "kompakt"],
  ]) assert.equal(kurz(marke, modell), soll, `${marke} ${modell}`);
});

test("Kombi und Cabrio: Der Zusatz zählt", () => {
  for (const [marke, modell, soll] of [
    ["VW", "Golf Variant", "mittelklasse"], ["VW", "Golf Kombi", "mittelklasse"], ["Seat", "Leon ST", "mittelklasse"], ["Opel", "Astra Sports Tourer", "mittelklasse"], ["Peugeot", "308 SW", "mittelklasse"],
    ["VW", "Golf Cabrio", "cabrio"], ["Fiat", "500C", "cabrio"], ["Peugeot", "207 CC", "cabrio"], ["Mercedes", "E 200 Cabrio", "cabrio"], ["Mazda", "MX-5", "cabrio"], ["Skoda", "Fabia Combi", "kompakt/mittelklasse"],
  ]) assert.equal(kurz(marke, modell), soll, `${marke} ${modell}`);
});

test("Kleine Vans und Hochdachkombis: nicht raten, nachfragen", () => {
  for (const [marke, modell] of [["VW", "Sharan"], ["Opel", "Zafira"], ["Citroen", "Berlingo"], ["Ford", "Transit Connect"]]) assert.equal(kurz(marke, modell), "mittelklasse/van", modell);
  for (const [marke, modell] of [["Mercedes", "B-Klasse"], ["VW", "Golf Plus"], ["BMW", "2er Active Tourer"]]) assert.equal(kurz(marke, modell), "kompakt/mittelklasse/van", modell);
});

test("VW Touran und Caddy sind Vans, ohne Rückfrage (Lars, 24.12.2026)", () => {
  for (const [marke, modell] of [["VW", "Touran"], ["Volkswagen", "Touran 2.0 TDI"], ["VW", "Caddy"], ["VW", "Caddy Maxi"], ["VW Nutzfahrzeuge", "VW Caddy Kombi"]]) assert.equal(kurz(marke, modell), "van", modell);
});

test("Normale Sportwagen: Größe steht fest, normaler Preis (Lars, 24.12.2026)", () => {
  for (const [marke, modell, soll] of [
    ["Audi", "TT", "mittelklasse"], ["Audi", "TT Coupé", "mittelklasse"], ["Audi", "TT Roadster", "cabrio"], ["BMW", "Z4", "cabrio"], ["BMW", "Z4 Coupé", "mittelklasse"], ["Mercedes", "SLK 200", "cabrio"], ["Mercedes", "CLK 200 Cabrio", "cabrio"],
    ["Ford", "Mustang GT", "mittelklasse"], ["Ford", "Mustang Cabrio", "cabrio"], ["Toyota", "GR Supra", "mittelklasse"], ["Toyota", "GT86", "mittelklasse"], ["Nissan", "370Z", "mittelklasse"], ["Peugeot", "RCZ", "mittelklasse"], ["Alpine", "A110", "mittelklasse"], ["Subaru", "BRZ", "mittelklasse"],
  ]) assert.equal(kurz(marke, modell), soll, `${marke} ${modell}`);
});

test("Oberklasse und Luxus-Sportwagen: persönliche Begutachtung", () => {
  for (const [marke, modell] of [["Porsche", "911"], ["Mercedes", "S 500"], ["Mercedes-Benz", "S-Klasse"], ["BMW", "M8"], ["Audi", "R8"], ["Tesla", "Model S"], ["Porsche", "718 Cayman"], ["Mercedes", "AMG GT"], ["Mercedes", "SL 500"], ["BMW", "i8"], ["Nissan", "GT-R"], ["Chevrolet", "Corvette"], ["Jaguar", "F-Type"], ["Ford", "GT"]]) assert.equal(kurz(marke, modell), "begutachtung", modell);
  assert.equal(kurz("Ford", "Mustang Mach-E"), "suv");
});

test("Unbekannt: nie geraten, bei Tippfehlern ein Vorschlag", () => {
  const vorschlag = (marke: string, modell: string) => { const e = erkenneFahrzeug(marke, modell); return e.art === "unbekannt" ? e.vorschlag && `${e.vorschlag.marke} ${e.vorschlag.modell}` : e.art; };
  assert.equal(vorschlag("VW", "Glof"), "Volkswagen Golf");
  assert.equal(vorschlag("Folkswagen", "Golf"), "Volkswagen Golf");
  assert.equal(vorschlag("Opel", "Corsra 1.2"), "Opel Corsa 1.2");
  for (const [marke, modell] of [["Testmarke", "Modell"], ["VW", "A3"], ["Audi", "A35"], ["", "Golf"], ["VW", ""]]) assert.equal(vorschlag(marke, modell), null, `${marke} ${modell}`);
});

test("Einträge aus dem Panel gehen vor, der genauere gewinnt", () => {
  const liste = [
    { id: "a", marke: "VW", modell: "Sharan", aufbau: "van" as const },
    { id: "b", marke: "Audi", modell: "TT", aufbau: "cabrio" as const },
    { id: "c", marke: "VW", modell: "Golf R", aufbau: "begutachtung" as const },
    { id: "d", marke: "Neue Marke", modell: "Eins", aufbau: "suv" as const },
  ];
  assert.deepEqual(erkenneFahrzeug("Volkswagen", "sharan 1.6 TDI", liste), { art: "erkannt", aufbau: "van", name: "Sharan" });
  assert.deepEqual(erkenneFahrzeug("audi", "TT Coupé", liste), { art: "erkannt", aufbau: "cabrio", name: "TT" });
  assert.equal(erkenneFahrzeug("VW", "Golf R", liste).art, "begutachtung");
  assert.equal(erkenneFahrzeug("VW", "Golf GTI", liste).art, "erkannt");
  assert.deepEqual(erkenneFahrzeug("neue-marke", "Eins Plus", liste), { art: "erkannt", aufbau: "suv", name: "Eins" });
});

test("Vorschläge: Marken ohne Doppelte, jedes Modell wird auch erkannt", () => {
  assert.equal(new Set(marken()).size, marken().length);
  assert.ok(marken().includes("Volkswagen") && marken().includes("Ferrari") && modelleVon("vw").includes("Golf"));
  for (const marke of marken()) for (const modell of modelleVon(marke)) assert.notEqual(erkenneFahrzeug(marke, modell).art, "unbekannt", `${marke} ${modell}`);
});
