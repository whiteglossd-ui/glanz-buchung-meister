import { quoteV10 } from "./price-engine-v10.mjs";
import { feiertag } from "./feiertage.mjs";
import { priced } from "../data/prices.ts";
import { cities, cityPickupFee, leasingLimit, pickupAddressNote } from "../data/site.ts";
import { lossburgAddressLabel, lossburgLocation } from "../data/home-location.ts";
import type { PriceModelV10 as PriceModel } from "./price-engine-v10.mjs";

/**
 * Etappe 4: Preis-Konfigurator. Reine Logik ohne React, im Browser und auf dem Server gleich.
 * Preise kommen nur aus der V10-Engine (byte-gleich mit dem Panel), nie aus eigenen Zahlen.
 */
export type Stufe = "leicht" | "mittel" | "stark";
/** „unsicher“: Der Kunde kann den Lack nicht einschätzen. Wir rechnen ohne Aufschlag und nennen den Preis als Richtwert. */
export type LackWahl = Stufe | "unsicher";
export type PaketKey = "classic" | "signature" | "ceramic" | "leasing";
export type AufbauKey = "kleinwagen" | "kompakt" | "mittelklasse" | "limousine" | "suv" | "cabrio" | "van" | "oldtimer";
export type PartnerKey = "dellen" | "folierung" | "lackierung" | "smart-repair";
export type AnnahmeKey = "horb" | "lossburg";
export type Auswahl = {
  /** Aufbau wie in der Vorlage (acht Karten); der Preis rechnet nur mit der V10-Klasse in `fahrzeug`. */
  aufbau: AufbauKey;
  fahrzeug: string;
  marke: string;
  modell: string;
  innen: Stufe;
  /** Sitzflecken: zählt wie die Vorlage über die höhere Stufe aus Innenraum und Sitzen, nie doppelt. */
  sitze: Stufe;
  aussen: Stufe;
  /** Felgen: zählen über die höhere Stufe aus Außenwäsche und Felgen, nie doppelt. */
  felgen: Stufe;
  lack: LackWahl;
  paket: PaketKey | null;
  extras: Record<string, string | boolean>;
  abholung: string;
  /** Nur bei „Selbst bringen“ (abholung leer): wo wir das Auto annehmen. */
  annahme: AnnahmeKey;
  /** Partnerleistungen auf Anfrage (Meisterbetriebe), ohne Preis im Konfigurator. */
  partner: PartnerKey[];
};
export type KarteFoto = { src: string; srcSet?: string; alt: string; width: number; height: number };
/** Etappe 7: Erklärung und Foto aus der veröffentlichten Panel-Fassung, je Kennung wie im Editor (z. B. „paket:signature“). */
export type Inhalte = Record<string, { text: string | null; foto: KarteFoto | null }>;
export type Karte = { key: string; titel: string; erklaerung: string; tipp: string; preisText: string; zeitText?: string; foto?: KarteFoto };

/** Text und Foto aus der Fassung, wo vorhanden. Ohne Inhalt bleibt die Karte unverändert (eins zu eins). */
function mitInhalt<T extends Karte>(karte: T, inhalt: Inhalte[string] | undefined): T {
  if (!inhalt) return karte;
  return { ...karte, ...(inhalt.text ? { erklaerung: inhalt.text } : {}), ...(inhalt.foto ? { foto: inhalt.foto } : {}) };
}

/** Ablauf aus Lars' Vorlage (preview.zip): drei Schritte, Kontakt erst in der Übersicht. */
export const KONFIGURATOR_SCHRITTE = [
  { key: "zustand", titel: "Zustand" },
  { key: "leistungen", titel: "Leistungen" },
  { key: "uebersicht", titel: "Übersicht" },
] as const;

export const AUFBAUTEN: { key: AufbauKey; titel: string; beispiel: string; klasse: string }[] = [
  { key: "kleinwagen", titel: "Kleinwagen", beispiel: "z. B. Fiat 500", klasse: "kleinwagen" },
  { key: "kompakt", titel: "Kompaktklasse", beispiel: "z. B. VW Golf", klasse: "kompakt" },
  { key: "mittelklasse", titel: "Mittelklasse", beispiel: "auch Kombis", klasse: "mittelklasse" },
  { key: "limousine", titel: "Limousine", beispiel: "z. B. BMW 5er", klasse: "mittelklasse" },
  { key: "suv", titel: "SUV / Geländewagen", beispiel: "z. B. VW Tiguan", klasse: "mittelklasse" },
  { key: "cabrio", titel: "Cabrio", beispiel: "Stoff- oder Klappdach", klasse: "mittelklasse" },
  { key: "van", titel: "Van / Transporter", beispiel: "z. B. VW Bus", klasse: "van_transporter" },
  { key: "oldtimer", titel: "Oldtimer", beispiel: "Preis nach Prüfung", klasse: "oldtimer" },
];

/** V10-Klasse zum Aufbau; der Luxus-Schalter führt immer zu „Preis nach Prüfung“. */
export function klasseFuer(aufbau: AufbauKey, luxus: boolean) {
  if (luxus) return "luxus";
  return AUFBAUTEN.find((x) => x.key === aufbau)?.klasse ?? "kompakt";
}

/** Annahme bei „Selbst bringen“ (Fakten aus `src/data/site.ts`: Horb, Werkstatt Loßburg ab 1. Januar 2027). */
export const ANNAHME_ORTE: { key: AnnahmeKey; titel: string; text: string }[] = [
  { key: "horb", titel: "Horb am Neckar", text: "Arnistal 27, 72160 Horb am Neckar · nach Termin" },
  // Vollständige Adresse aus `src/data/home-location.ts` (Gegenprüfung 22.12.2026).
  { key: "lossburg", titel: "Loßburg", text: `${lossburgAddressLabel} · ${lossburgLocation.handover} · ab ${lossburgLocation.opening} · nach Termin` },
];

export const STARTAUSWAHL: Auswahl = {
  aufbau: "kompakt",
  fahrzeug: "kompakt",
  marke: "",
  modell: "",
  innen: "leicht",
  sitze: "leicht",
  aussen: "leicht",
  felgen: "leicht",
  lack: "leicht",
  paket: null,
  extras: {},
  abholung: "",
  annahme: "horb",
  partner: [],
};

/** Kernleistungen und Partnerleistungen bleiben getrennt: Diese Arbeiten führen Meister-Partner aus, den Preis gibt es nach der Prüfung. */
export const PARTNER_LEISTUNGEN: { key: PartnerKey; titel: string; to: "/dellen-druecken" | "/folierung" | "/lackierarbeiten" | "/smart-repair" }[] = [
  { key: "dellen", titel: "Dellenentfernung", to: "/dellen-druecken" },
  { key: "folierung", titel: "Autofolierung", to: "/folierung" },
  { key: "lackierung", titel: "Lackierarbeiten", to: "/lackierarbeiten" },
  { key: "smart-repair", titel: "Smart Repair", to: "/smart-repair" },
];

const STUFEN: Stufe[] = ["leicht", "mittel", "stark"];
const PAKETE: PaketKey[] = ["classic", "signature", "ceramic", "leasing"];
const rang = (s: Stufe) => STUFEN.indexOf(s);
const hoeher = (x: Stufe, y: Stufe) => (rang(y) > rang(x) ? y : x);
/** Innenraum für die Engine: höhere Stufe aus Verschmutzung und Sitzflecken (Vorlage), Preis bleibt V10. */
export const innenWirksam = (a: Pick<Auswahl, "innen" | "sitze">) => hoeher(a.innen, a.sitze);

/** Außen für die Engine: höhere Stufe aus Außenwäsche und Felgen (Vorlage), Preis bleibt V10. */
export const aussenWirksam = (a: Pick<Auswahl, "aussen" | "felgen">) => hoeher(a.aussen, a.felgen);

export const FAHRZEUG_TEXT: Record<string, { erklaerung: string; tipp: string }> = {
  kleinwagen: { erklaerung: "Kurze Fahrzeuge mit kleinem Innenraum.", tipp: "Unsicher zwischen zwei Klassen? Wähle die größere, wir prüfen vor Ort." },
  kompakt: { erklaerung: "Kompaktklasse, die Grundlage aller Paketpreise.", tipp: "Die Paketpreise auf der Preisseite gelten für diese Klasse." },
  mittelklasse: { erklaerung: "Limousinen, Kombis, SUV und Cabrios mit mehr Fläche.", tipp: "Mehr Innenraum und Lackfläche heißt mehr Arbeitszeit." },
  van_transporter: { erklaerung: "Vans, Busse und Transporter mit großem Innenraum.", tipp: "Bei Ceramic und starker Verschmutzung nennen wir den Preis nach Prüfung." },
  luxus: { erklaerung: "Hochwertige und seltene Fahrzeuge.", tipp: "Wir sehen uns dein Fahrzeug an und nennen dir dann den Preis." },
  oldtimer: { erklaerung: "Historische Fahrzeuge mit besonderem Lack und Material.", tipp: "Preis und Vorgehen stimmen wir nach einer Prüfung mit dir ab." },
};

const STUFEN_TEXT: Record<"innen" | "aussen" | "lack", Record<Stufe, { titel: string; erklaerung: string; tipp: string }>> = {
  innen: {
    leicht: { titel: "Leicht", erklaerung: "Alltagsspuren, etwas Staub und Krümel.", tipp: "Lose Gegenstände vorher ausräumen spart Zeit." },
    mittel: { titel: "Mittel", erklaerung: "Sichtbare Flecken, Sand in Teppichen, deutliche Gebrauchsspuren.", tipp: "Flecken auf den Sitzen zählen zu dieser Stufe." },
    stark: { titel: "Stark", erklaerung: "Starke Verschmutzung, viele Flecken, lange nicht gereinigt.", tipp: "Richtwert: Den Endpreis nennen wir nach der Prüfung." },
  },
  aussen: {
    leicht: { titel: "Leicht", erklaerung: "Normaler Straßenschmutz.", tipp: "Regelmäßiges Waschen hält dein Auto in dieser Stufe." },
    mittel: { titel: "Mittel", erklaerung: "Insekten, Baumharz oder hartnäckiger Schmutz.", tipp: "Insekten und Harz am besten früh entfernen lassen." },
    stark: { titel: "Stark", erklaerung: "Starke Ablagerungen wie Teer oder Flugrost.", tipp: "Richtwert: Den Endpreis nennen wir nach der Prüfung." },
  },
  lack: {
    leicht: { titel: "Leicht", erklaerung: "Der Lack glänzt, kaum Kratzer.", tipp: "Der Lackzustand zählt nur bei Signature und Ceramic." },
    mittel: { titel: "Mittel", erklaerung: "Matter Lack, feine Kratzer und Waschspuren.", tipp: "Eine Politur bringt hier meist sichtbar mehr Glanz." },
    stark: { titel: "Stark", erklaerung: "Deutliche Kratzer, verwitterter Lack.", tipp: "Richtwert: Wie viel Korrektur möglich ist, sehen wir vor Ort." },
  },
};

/** „Was ist dabei?“ je Paket, nach den Paketbeschreibungen in `src/data/site.ts`. */
export const PAKET_PUNKTE: Record<PaketKey, string[]> = {
  classic: ["Handwäsche", "Innenraum", "Felgen, Reifen und Scheiben", "Sprühversiegelung", "Ohne Lackpolitur"],
  signature: ["Alles aus Classic", "Gründliche Lackreinigung", "Einstufige Politur", "Tiefenreinigung von Innenraum und Textilien", "Wachs"],
  ceramic: ["Lackdickenmessung", "Mehrstufige Politur und Lackkorrektur, inklusive", "Keramikversiegelung", "Glas- und Felgenversiegelung", "Lederpflege"],
  leasing: ["Prüfung vor der privaten Rückgabe", "Reinigung innen und außen", "Gemeinsam besprechen, welche Arbeiten helfen"],
};

const PAKET_TEXT: Record<PaketKey, { erklaerung: string; tipp: string }> = {
  classic: {
    erklaerung: "Handwäsche, Innenraum, Felgen, Reifen und Scheiben, Sprühversiegelung. Ohne Lackpolitur.",
    tipp: "Für ein gepflegtes Alltagsauto.",
  },
  signature: {
    erklaerung: "Alles aus Classic plus Lackreinigung, einstufige Politur, Tiefenreinigung von Innenraum und Textilien, Wachs.",
    tipp: "Wenn Lack und Innenraum mehr Zuwendung brauchen.",
  },
  ceramic: {
    erklaerung: "Lackdickenmessung, mehrstufige Politur und Lackkorrektur, Keramikversiegelung, Glas- und Felgenversiegelung, Lederpflege.",
    tipp: "Die Politur vor der Versiegelung ist im Preis enthalten.",
  },
  leasing: {
    // Keine Nachzahlungsgarantie (Gegenprüfung 22.12.2026): gleicher Hinweis wie auf der Webseite (`leasingLimit`).
    erklaerung: `Vor der privaten Rückgabe prüfen wir dein Auto und besprechen, welche Arbeiten sinnvoll sind. ${leasingLimit}`,
    tipp: "Früh vor dem Rückgabetermin anfragen, dann bleibt Zeit für alles Nötige.",
  },
};

const EXTRA_TEXT: Record<string, { erklaerung: string; tipp: string }> = {
  tierhaare: { erklaerung: "Tierhaare aus Polstern, Teppichen und Kofferraum entfernen.", tipp: "Wähle die Stufe nach der Menge der Haare." },
  geruch: { erklaerung: "Behandlung von Gerüchen im Innenraum.", tipp: "Leichte Gerüche sind ohne Aufpreis enthalten." },
  dachhimmel: { erklaerung: "Reinigung des Dachhimmels.", tipp: "Zusammen mit Alcantara zählt der Höchstbetrag, nicht beides doppelt." },
  lederpflege: { erklaerung: "Reinigung und Pflege von Lederflächen.", tipp: "Im Ceramic-Paket bereits enthalten." },
  alcantara: { erklaerung: "Schonende Reinigung von Alcantara-Flächen.", tipp: "Zusammen mit Dachhimmel zählt der Höchstbetrag." },
  felgen_ceramic: {
    erklaerung: "Felgen abnehmen und innen wie außen tief reinigen.",
    tipp: "Felgenreinigung und Felgenversiegelung sind im Ceramic-Paket schon enthalten.",
  },
  politur_dreistufig: { erklaerung: "Dreistufige statt mehrstufiger Standard-Politur vor der Versiegelung.", tipp: "Für stärker beanspruchten Lack." },
  polymer: { erklaerung: "Polymer-Schutz statt des Standardschutzes im Paket.", tipp: "Tauscht den Schutz, die Reinigung bleibt gleich." },
};

const STUFEN_NAMEN: Record<string, string> = { leicht: "Leicht", mittel: "Mittel", stark: "Stark", deutlich: "Deutlich", flecken: "Flecken" };

/** Extras, die schon im Schritt „Zustand“ abgefragt werden (Vorlage). Preise nur aus V10. */
export const ZUSTAND_EXTRAS = ["tierhaare", "geruch", "dachhimmel"] as const;
export type ZustandZeile = {
  key: "innen" | "sitze" | "aussen" | "felgen" | "lack" | (typeof ZUSTAND_EXTRAS)[number];
  titel: string;
  gruppe: "innen" | "aussen";
  art: "stufe" | "extra";
  /** Muss der Kunde selbst einschätzen: Die Frage steht da, bis eine Stufe gewählt ist. Ohne Frage ist die erste Stufe vorgewählt. */
  frage?: string;
  /** Beispielbilder je Stufe unter `/media/konfigurator/`. */
  bilder?: true;
  optionen: { key: string; titel: string; erklaerung: string }[];
};
const stufenOptionen = (bereich: "innen" | "aussen" | "lack", titel?: Record<Stufe, string>) =>
  STUFEN.map((stufe) => ({ key: stufe, titel: titel?.[stufe] ?? STUFEN_TEXT[bereich][stufe].titel, erklaerung: STUFEN_TEXT[bereich][stufe].erklaerung }));

export const ZUSTAND_ZEILEN: ZustandZeile[] = [
  { key: "innen", titel: "Innenraum", gruppe: "innen", art: "stufe", bilder: true, frage: "Liegen nur ein paar Krümel auf der Matte oder sitzt der Schmutz schon im Teppich?", optionen: stufenOptionen("innen") },
  {
    key: "sitze", titel: "Sitzflecken", gruppe: "innen", art: "stufe", bilder: true, optionen: [
      { key: "leicht", titel: "Keine", erklaerung: "Gebrauchsspuren, aber keine Flecken auf den Sitzen." },
      { key: "mittel", titel: "Einzelne Flecken", erklaerung: "Einzelne Flecken, zum Beispiel Kaffee auf dem Beifahrersitz." },
      { key: "stark", titel: "Starke Flecken", erklaerung: "Mehrere tief eingezogene Flecken. Richtwert: Den Endpreis nennen wir nach der Prüfung." },
    ],
  },
  {
    key: "tierhaare", titel: "Tierhaare", gruppe: "innen", art: "extra", bilder: true, optionen: [
      { key: "", titel: "Keine", erklaerung: "Du siehst keine Tierhaare im Auto." },
      { key: "leicht", titel: "Wenige", erklaerung: "Einzelne Haare auf Sitzen oder im Kofferraum." },
      { key: "mittel", titel: "Mittel", erklaerung: "Haare sitzen in Polstern und Teppichen." },
      { key: "stark", titel: "Stark", erklaerung: "Viele fest sitzende Haare im ganzen Auto. Richtwert nach Prüfung." },
    ],
  },
  {
    key: "geruch", titel: "Geruch", gruppe: "innen", art: "extra", optionen: [
      { key: "", titel: "Keiner", erklaerung: "Im Auto riecht es neutral." },
      { key: "leicht", titel: "Leicht", erklaerung: "Leichter Geruch, der beim Lüften verfliegt. Ohne Aufpreis." },
      { key: "deutlich", titel: "Deutlich", erklaerung: "Der Geruch kommt nach dem Lüften zurück." },
      { key: "stark", titel: "Stark", erklaerung: "Starker Geruch, zum Beispiel nach Rauch. Richtwert nach Prüfung." },
    ],
  },
  {
    key: "dachhimmel", titel: "Dachhimmel", gruppe: "innen", art: "extra", bilder: true, optionen: [
      { key: "", titel: "Sauber", erklaerung: "Der Dachhimmel braucht keine eigene Reinigung." },
      { key: "leicht", titel: "Leicht", erklaerung: "Leichte Verschmutzung am Dachhimmel." },
      { key: "flecken", titel: "Flecken", erklaerung: "Einzelne Flecken am Dachhimmel." },
      { key: "stark", titel: "Stark", erklaerung: "Die ganze Fläche ist verschmutzt. Wir sehen sie uns vor Ort an." },
    ],
  },
  { key: "aussen", titel: "Außenwäsche", gruppe: "aussen", art: "stufe", bilder: true, frage: "Schau auf die Türen und den Bereich hinter den Rädern.", optionen: stufenOptionen("aussen") },
  {
    key: "lack", titel: "Lack", gruppe: "aussen", art: "stufe", bilder: true, frage: "Achte auf Glanz und sichtbare Kratzer.", optionen: [
      ...stufenOptionen("lack", { leicht: "Gut erhalten", mittel: "Waschspuren", stark: "Stark beansprucht" }),
      { key: "unsicher", titel: "Unsicher", erklaerung: "Wir sehen uns den Lack mit dir an und klären den Aufwand vorab." },
    ],
  },
  {
    key: "felgen", titel: "Felgen", gruppe: "aussen", art: "stufe", bilder: true, frage: "Wie fest sitzt der Bremsstaub?", optionen: [
      { key: "leicht", titel: "Leicht", erklaerung: "Leichter Staub auf den Felgen." },
      { key: "mittel", titel: "Mittel", erklaerung: "Sichtbarer Bremsstaub an den Speichen." },
      { key: "stark", titel: "Stark", erklaerung: "Eingebrannter Bremsstaub und feste Ablagerungen. Richtwert: Den Endpreis nennen wir nach der Prüfung." },
    ],
  },
];

/** Diese Bereiche muss der Kunde selbst einschätzen, bevor es zu den Leistungen geht. */
export const PFLICHT_ZEILEN = ZUSTAND_ZEILEN.filter((z) => z.frage).map((z) => z.key);
/** Beispielbild einer Stufe oder null. Für „Keine“, „Sauber“ und „Unsicher“ gibt es keins. */
export const beispielBild = (zeile: ZustandZeile, option: string) =>
  zeile.bilder && option && option !== "unsicher" ? `/media/konfigurator/${zeile.key}-${option}.webp` : null;

/** Zustandszeile ↔ Eintrag im Panel-Editor. Sitzflecken zählen wie der Innenraum, Felgen wie die Außenwäsche: beide ohne eigenen Eintrag. */
const ZEILEN_INHALT: Record<ZustandZeile["key"], string | null> = {
  innen: "aufschlag:innen",
  sitze: null,
  aussen: "aufschlag:aussen",
  felgen: null,
  lack: "aufschlag:lack",
  tierhaare: "extra:tierhaare",
  geruch: "extra:geruch",
  dachhimmel: "extra:dachhimmel",
};
export function zeilenInhalt(key: ZustandZeile["key"], inhalte: Inhalte) {
  const kennung = ZEILEN_INHALT[key];
  return (kennung && inhalte[kennung]) || null;
}

/**
 * Was die Seite fest braucht: vier Pakete, die Klassen aller Aufbauten samt Luxus und jede Stufe der Zustandsfragen.
 * Ergebnis: Kennungen der fehlenden Einträge, leer = passt. Alle anderen Extras dürfen fehlen oder dazukommen,
 * aber nur ohne Stufen: Die Leistungskarten kennen nur an oder aus, für Stufen fehlt dort die Frage.
 */
export function fehltImKonfigurator(model: PriceModel): string[] {
  const klassen = new Set([...AUFBAUTEN.map((x) => x.klasse), "luxus"]);
  const stufen = (key: ZustandZeile["key"]) => (model.extras[key as keyof PriceModel["extras"]] as { stages?: object } | undefined)?.stages ?? {};
  return [
    ...PAKETE.filter((key) => !Object.hasOwn(model.packages, key)).map((key) => `paket:${key}`),
    ...[...klassen].filter((key) => !Object.hasOwn(model.vehicleClasses, key)).map((key) => `klasse:${key}`),
    ...ZUSTAND_ZEILEN.filter((z) => z.art === "extra").flatMap((z) =>
      z.optionen.filter((o) => o.key && !Object.hasOwn(stufen(z.key), o.key)).map((o) => `extra:${z.key}:${o.key}`),
    ),
    ...Object.entries(model.extras)
      .filter(([key, extra]) => (extra as { stages?: object }).stages && !ZUSTAND_ZEILEN.some((z) => z.art === "extra" && z.key === key))
      .map(([key]) => `frage:${key}`),
  ];
}

/** Aufpreis-Text einer Zustands-Option, direkt aus dem V10-Modell. */
export function zustandPreisText(zeile: ZustandZeile, option: string, model: PriceModel) {
  if (zeile.art === "stufe" || !option) return "";
  const extra = model.extras[zeile.key as keyof PriceModel["extras"]] as { stages?: Record<string, number>; fromStages?: string[]; guideStages?: string[] } | undefined;
  const eur = extra?.stages?.[option];
  if (eur === undefined) return "";
  if (eur === 0) return "ohne Aufpreis";
  return `${extra?.guideStages?.includes(option) ? "Richtwert " : ""}${extra?.fromStages?.includes(option) ? "ab " : ""}+${euro(eur)}`;
}

/** Orte mit kostenlosem Hol- und Bringservice (aus `src/data/site.ts`). */
export const ABHOL_ORTE = priced(() => cities
  .filter((city) => cityPickupFee(city) === 0)
  .map((city) => ({ slug: city.slug, name: city.name, kostenlos: true as const })));
export const ABHOL_HINWEIS = pickupAddressNote;

const euro = (n: number) => `${n.toLocaleString("de-DE")} €`;

function lackZaehlt(model: PriceModel, paket: PaketKey) {
  return model.packages[paket].lackSurcharge === true;
}

export const ZEIT_NACH_PRUEFUNG = "nach Prüfung";
export const ZEIT_MIT_TERMIN = "nennen wir dir mit dem Termin";

/**
 * Zeit aus dem Preismodell (`durations` je Paket und Zustand, im Panel beim Paket gepflegt). Nie schätzen: Fehlt ein Wert,
 * steht dort, wann wir die Zeit nennen. Es zählt der stärkste Bereich, beim Polieren auch der Lack.
 */
export function zeitText(a: Auswahl, model: PriceModel): string {
  const paket = a.paket ?? "classic";
  if (quoteV10(engineEingabe({ ...a, extras: {} }, model, paket), model).status !== "price") return ZEIT_NACH_PRUEFUNG;
  const lack = lackZaehlt(model, paket) ? a.lack : "leicht";
  if (lack === "unsicher") return ZEIT_NACH_PRUEFUNG;
  const stufe = hoeher(hoeher(innenWirksam(a), aussenWirksam(a)), lack);
  return model.packages[paket].durations?.[stufe] ?? (stufe === "stark" ? ZEIT_NACH_PRUEFUNG : ZEIT_MIT_TERMIN);
}

function engineEingabe(a: Auswahl, model: PriceModel, paket: PaketKey) {
  return {
    package: paket,
    vehicleClass: a.fahrzeug,
    innen: innenWirksam(a),
    aussen: aussenWirksam(a),
    lack: lackZaehlt(model, paket) && a.lack !== "unsicher" ? a.lack : "leicht",
    extras: a.extras,
  };
}

type Quote = ReturnType<typeof quoteV10>;
function preisText(q: Quote, richtwert: boolean) {
  if (q.status !== "price" || q.totalEur === null) return "Preis nach Prüfung";
  if (richtwert) return `Richtwert ${euro(q.totalEur)}`;
  return `${q.fromPrice ? "ab " : ""}${euro(q.totalEur)}`;
}

export type Zusammenfassung = {
  paket: PaketKey;
  preisEur: number | null;
  preisText: string;
  zeitText: string;
  zeilen: { label: string; betrag: string }[];
  hinweise: string[];
};

/** Laufender Preis und Zeit (Entscheidung Lars, 23.12.2026: Ergebnis mit Preis und Zeit). Ohne Paketwahl zeigt der Konfigurator Classic als Einstieg („ab“). */
export function zusammenfassung(a: Auswahl, model: PriceModel): Zusammenfassung {
  const paket = a.paket ?? "classic";
  // Zustands-Extras (Tierhaare, Geruch, Dachhimmel) zählen schon vor der Paketwahl mit, wie in der Vorlage.
  const extras = gueltigeExtras(a.extras, model, paket);
  const q = quoteV10(engineEingabe({ ...a, extras }, model, paket), model);
  const hinweise = [...q.notes];
  if (!lackZaehlt(model, paket) && a.lack !== "leicht")
    hinweise.push(`Lackzustand fließt bei ${model.packages[paket].label} nicht in den Preis ein, denn das Paket enthält keine Politur.`);
  // Gegenprüfung Grok 22.12.2026: Starker Lack bleibt auch ohne Politur ein Richtwert, denn den Aufwand sehen wir erst am Auto.
  const lackRichtwert = q.status === "price" && !lackZaehlt(model, paket) && a.lack === "stark";
  if (lackRichtwert && !q.guideValue) hinweise.push("Richtwert: Bei starkem Lackzustand nennen wir den Endpreis nach der Prüfung.");
  const lackUnsicher = q.status === "price" && lackZaehlt(model, paket) && a.lack === "unsicher";
  if (lackUnsicher) hinweise.push("Richtwert: Deinen Lack sehen wir uns gemeinsam an und klären den Aufwand vorab.");
  const richtwert = q.guideValue || lackRichtwert || lackUnsicher;
  const text = preisText(q, richtwert);
  return {
    paket,
    preisEur: q.status === "price" ? q.totalEur : null,
    // Ohne Paketwahl ist Classic der Einstieg („ab“). Bei „stark“ bleibt es ein Richtwert (Gegenprüfung 22.12.2026).
    preisText: a.paket || q.status !== "price" || richtwert ? text : `ab ${euro(q.totalEur ?? 0)}`,
    zeitText: zeitText(a, model),
    zeilen: q.lines.map((l: Quote["lines"][number]) => ({
      label: l.label,
      betrag: l.included ? "inklusive" : l.maxAmount ? "im Höchstbetrag enthalten" : l.withFactor ? "im Paketpreis" : l.amountCents === 0 ? "ohne Aufpreis" : `+${euro(l.amountCents / 100)}`,
    })),
    hinweise,
  };
}

/** Entfernt Extras, die es beim gewählten Paket nicht gibt (z. B. nach Paketwechsel). */
export function gueltigeExtras(extras: Auswahl["extras"], model: PriceModel, paket: PaketKey) {
  const out: Auswahl["extras"] = {};
  for (const [key, value] of Object.entries(extras)) {
    const extra = model.extras[key as keyof PriceModel["extras"]] as { onlyFor?: string[] } | undefined;
    if (!extra || value === false) continue;
    if (extra.onlyFor && !extra.onlyFor.includes(paket)) continue;
    out[key] = value;
  }
  return out;
}

export type Empfehlung = {
  paket: PaketKey;
  titel: string;
  /** Preis des größeren Pakets für dasselbe Auto und denselben Zustand, ohne die Extras aus `fehlt`. */
  preisText: string;
  dabei: string[];
  /** Gewählte Extras, die auch im größeren Paket extra kosten. */
  fehlt: string[];
  /** Preis des größeren Pakets mit allen gewählten Extras, nur wenn `fehlt` nicht leer ist. */
  preisMitExtras: string | null;
};

/**
 * Empfehlung bei Überhang (Zielbild Lars): Kostet die eigene Auswahl mindestens so viel wie ein größeres Paket,
 * nennen wir dieses Paket. Was dort nicht enthalten ist, steht offen dabei, damit der Vergleich ehrlich bleibt.
 * Leasing ist ein eigener Anlass und nimmt nicht teil. Preise nur aus der Engine.
 */
export function empfehlung(a: Auswahl, model: PriceModel): Empfehlung | null {
  const reihe: PaketKey[] = ["classic", "signature", "ceramic"];
  const start = a.paket ? reihe.indexOf(a.paket) : -1;
  if (start < 0) return null;
  const jetzt = zusammenfassung(a, model).preisEur;
  if (jetzt === null) return null;
  const gewaehlt = Object.entries(gueltigeExtras(a.extras, model, reihe[start]));
  for (const paket of reihe.slice(start + 1).reverse()) {
    const zustand = gewaehlt.filter(([key]) => (ZUSTAND_EXTRAS as readonly string[]).includes(key));
    const fehlt = gewaehlt
      .filter(([key]) => !(ZUSTAND_EXTRAS as readonly string[]).includes(key))
      .map(([key]) => model.extras[key as keyof PriceModel["extras"]] as { label: string; includedIn?: string[]; kind?: string; onlyFor?: string[] })
      // Enthaltene Extras fehlen nicht. Ein Schutzwechsel, den es dort nicht gibt, ist durch den Schutz des Pakets ersetzt.
      .filter((extra) => !extra.includedIn?.includes(paket) && !(extra.kind === "schutzwechsel" && extra.onlyFor && !extra.onlyFor.includes(paket)))
      .map((extra) => extra.label);
    const ohne = zusammenfassung({ ...a, paket, extras: Object.fromEntries(zustand) }, model);
    if (ohne.preisEur === null || jetzt < ohne.preisEur) continue;
    return {
      paket,
      titel: model.packages[paket].label,
      preisText: ohne.preisText,
      dabei: PAKET_PUNKTE[paket].filter((punkt) => !punkt.startsWith("Alles aus")),
      fehlt,
      preisMitExtras: fehlt.length ? zusammenfassung({ ...a, paket }, model).preisText : null,
    };
  }
  return null;
}

export function fahrzeugKarten(a: Auswahl, model: PriceModel): Karte[] {
  return Object.entries(model.vehicleClasses).map(([key, v]) => {
    const s = zusammenfassung({ ...a, fahrzeug: key }, model);
    return { key, titel: v.label, ...FAHRZEUG_TEXT[key], preisText: s.preisText };
  });
}

export function stufenKarten(bereich: "innen" | "aussen" | "lack", a: Auswahl, model: PriceModel): Karte[] {
  return STUFEN.map((stufe) => {
    const s = zusammenfassung({ ...a, [bereich]: stufe }, model);
    return { key: stufe, ...STUFEN_TEXT[bereich][stufe], preisText: s.preisText };
  });
}

export function paketKarten(a: Auswahl, model: PriceModel, inhalte: Inhalte = {}): Karte[] {
  return PAKETE.map((paket) => {
    const s = zusammenfassung({ ...a, paket }, model);
    return mitInhalt(
      { key: paket, titel: model.packages[paket].label, ...PAKET_TEXT[paket], preisText: s.preisText, zeitText: s.zeitText },
      inhalte[`paket:${paket}`],
    );
  });
}

export type ExtraKarte = Karte & { stufen: { key: string; titel: string; preisText: string }[] | null };

export function extraKarten(a: Auswahl, model: PriceModel, inhalte: Inhalte = {}): ExtraKarte[] {
  const paket = a.paket ?? "classic";
  const karten: ExtraKarte[] = [];
  for (const [key, raw] of Object.entries(model.extras)) {
    const extra = raw as { label: string; onlyFor?: string[]; includedIn?: string[]; stages?: Record<string, number>; fromStages?: string[]; priceEur?: number; from?: boolean };
    if (extra.onlyFor && !extra.onlyFor.includes(paket)) continue;
    const text = EXTRA_TEXT[key] ?? { erklaerung: extra.label, tipp: "Sprich uns gern darauf an." };
    if (extra.includedIn?.includes(paket)) {
      karten.push({ key, titel: extra.label, ...text, preisText: "inklusive", stufen: null });
      continue;
    }
    if (extra.stages) {
      const stufen = Object.entries(extra.stages).map(([stufe, eur]) => ({
        key: stufe,
        titel: STUFEN_NAMEN[stufe] ?? stufe,
        preisText: eur === 0 ? "ohne Aufpreis" : `${extra.fromStages?.includes(stufe) ? "ab " : ""}+${euro(eur)}`,
      }));
      const bezahlt = Object.values(extra.stages).filter((eur) => eur > 0);
      karten.push({ key, titel: extra.label, ...text, preisText: bezahlt.length ? `ab +${euro(Math.min(...bezahlt))}` : "ohne Aufpreis", stufen });
      continue;
    }
    karten.push({ key, titel: extra.label, ...text, preisText: extra.priceEur ? `${extra.from ? "ab " : ""}+${euro(extra.priceEur)}` : "ohne Aufpreis", stufen: null });
  }
  return karten.map((karte) => mitInhalt(karte, inhalte[`extra:${karte.key}`]));
}

/* ---------- Anfrage: Der Server prüft alles selbst und rechnet den Preis neu. ---------- */

export type Kontakt = { name: string; email: string; telefon: string; nachricht: string; wunschtag: string; datenschutz: boolean };
/** `kennung`: zufällige ID je Anfrage, damit Doppelklick und Wiederholung dieselbe Anfrage bleiben. `website`: Spam-Falle, bleibt leer. */
export type KonfiguratorAnfrage = { kennung: string; website: string; auswahl: Auswahl; kontakt: Kontakt };

function need(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}
const keys = (v: unknown, list: string[]) =>
  Boolean(v) && typeof v === "object" && !Array.isArray(v) && Object.keys(v as object).sort().join() === [...list].sort().join();
const kurz = (v: unknown, max: number) => typeof v === "string" && v.length <= max;

/** Heutiges Datum in Deutschland (Europe/Berlin), nicht in UTC: Nach Mitternacht ist sonst in UTC noch gestern. */
export function heuteInDeutschland(jetzt = new Date()) {
  const teile = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(jetzt);
  const wert = (typ: string) => teile.find((t) => t.type === typ)?.value ?? "";
  return `${wert("year")}-${wert("month")}-${wert("day")}`;
}

/** Werktag (Mo–Fr), kein Feiertag oder geschlossener Tag, frühestens morgen (deutsche Zeit), höchstens ein Jahr voraus. */
export function istWunschtagErlaubt(tag: string, heute = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tag)) return false;
  const d = new Date(`${tag}T12:00:00.000Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== tag) return false;
  if (feiertag(tag)) return false;
  const start = new Date(`${heuteInDeutschland(heute)}T12:00:00.000Z`);
  const tage = Math.round((d.getTime() - start.getTime()) / 86_400_000);
  const wochentag = d.getUTCDay();
  return tage >= 1 && tage <= 366 && wochentag >= 1 && wochentag <= 5;
}

/** Annahmeort, zu dem der Kunde sein Auto selbst bringt. Bei Abholung zählt der Annahmeort nicht. */
export const bringtNach = (a: Auswahl): AnnahmeKey | null => (a.abholung === "" ? a.annahme : null);

/**
 * Erster Fehler in den Kontaktangaben oder null. Browser und Server prüfen gleich, die Grenzen passen zur Annahme im Panel.
 * Loßburg: Vor der Eröffnung gibt es dort keine Übergabe, also auch keinen Wunschtag.
 */
export function kontaktFehler(k: Kontakt, heute = new Date(), annahme: AnnahmeKey | null = null): { feld: keyof Kontakt; text: string } | null {
  const name = k.name.trim();
  const email = k.email.trim();
  const telefon = k.telefon.trim();
  if (name.length < 2 || name.length > 120) return { feld: "name", text: "Bitte gib deinen Namen mit 2 bis 120 Zeichen an." };
  if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { feld: "email", text: "Bitte gib eine gültige E-Mail-Adresse an." };
  if (telefon && !/^\+?[\d ()/.-]{6,40}$/.test(telefon))
    return { feld: "telefon", text: "Bitte gib deine Telefonnummer mit 6 bis 40 Zeichen an oder lass das Feld leer." };
  if (k.wunschtag !== "" && !istWunschtagErlaubt(k.wunschtag, heute))
    return { feld: "wunschtag", text: "Wunschtermine gibt es nur Montag bis Freitag, frühestens ab morgen. An Feiertagen sowie am 24. und 31. Dezember ist geschlossen." };
  if (k.wunschtag !== "" && annahme === "lossburg" && k.wunschtag < lossburgLocation.openingIso)
    return { feld: "wunschtag", text: `Die Werkstatt in Loßburg öffnet am ${lossburgLocation.opening}. Bitte wähle einen späteren Tag oder die Übergabe in Horb.` };
  if (k.datenschutz !== true) return { feld: "datenschutz", text: "Bitte bestätige den Datenschutz-Hinweis." };
  return null;
}

/** Alles, was der Betreiber für den Auftrag wissen muss, in lesbaren Zeilen (höchstens 2600 Zeichen, Grenze im Panel). */
function anfrageText(a: Auswahl & { paket: PaketKey }, k: Kontakt, model: PriceModel, s: Zusammenfassung, ortName: string | undefined) {
  const zustand = ZUSTAND_ZEILEN.map((z) => {
    const wert = z.art === "stufe" ? a[z.key as "innen" | "sitze" | "aussen" | "felgen" | "lack"] : ((a.extras[z.key] as string | undefined) ?? "");
    return `${z.titel} ${(z.optionen.find((o) => o.key === wert) ?? z.optionen[0]).titel}`;
  });
  const weitere = Object.keys(gueltigeExtras(a.extras, model, a.paket))
    .filter((key) => !(ZUSTAND_EXTRAS as readonly string[]).includes(key))
    .map((key) => model.extras[key].label);
  return [
    "Anfrage aus dem Preis-Konfigurator",
    `Fahrzeug: ${AUFBAUTEN.find((x) => x.key === a.aufbau)?.titel}${a.fahrzeug === "luxus" ? " (Luxusfahrzeug)" : ""}`,
    `Zustand: ${zustand.join(", ")}`,
    `Paket: ${model.packages[a.paket].label}`,
    weitere.length ? `Weitere Leistungen: ${weitere.join(", ")}` : "",
    a.partner.length ? `Partnerleistungen auf Anfrage: ${PARTNER_LEISTUNGEN.filter((x) => a.partner.includes(x.key)).map((x) => x.titel).join(", ")}` : "",
    `Preis laut Konfigurator: ${s.preisText}`,
    `Zeit laut Konfigurator: ${s.zeitText}`,
    s.zeilen.length ? `Preis im Einzelnen: ${s.zeilen.map((z) => `${z.label} ${z.betrag}`).join("; ")}` : "",
    a.abholung === "andere"
      ? "Hol- und Bringservice: anderer Ort, Preis nach Entfernung"
      : ortName
        ? `Hol- und Bringservice: ${ortName} (kostenlos)`
        : `Selbst bringen: ${ANNAHME_ORTE.find((o) => o.key === a.annahme)?.titel}`,
    k.nachricht.trim() ? `Nachricht: ${k.nachricht.trim()}` : "",
  ].filter(Boolean).join("\n");
}

export function pruefeAnfrage(raw: unknown, model: PriceModel, heute = new Date()) {
  need(keys(raw, ["auswahl", "kennung", "kontakt", "website"]), "Unbekannter Aufbau.");
  const { auswahl: a, kennung, kontakt: k, website } = raw as KonfiguratorAnfrage;
  need(kurz(website, 200) && website.trim() === "", "Anfrage abgelehnt.");
  need(kurz(kennung, 36) && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(kennung), "Anfragekennung fehlt.");
  need(keys(a, Object.keys(STARTAUSWAHL)), "Unbekannte Auswahl.");
  need(Object.hasOwn(model.vehicleClasses, a.fahrzeug), "Unbekannte Fahrzeugklasse.");
  need(AUFBAUTEN.some((x) => x.key === a.aufbau), "Unbekannter Aufbau.");
  need(a.fahrzeug === "luxus" || a.fahrzeug === klasseFuer(a.aufbau, false), "Aufbau und Fahrzeugklasse passen nicht zusammen.");
  need(ANNAHME_ORTE.some((o) => o.key === a.annahme), "Unbekannter Annahmeort.");
  need(kurz(a.marke, 60) && kurz(a.modell, 60), "Marke oder Modell zu lang.");
  for (const s of [a.innen, a.sitze, a.aussen, a.felgen]) need(STUFEN.includes(s), "Unbekannte Zustandsstufe.");
  need(a.lack === "unsicher" || STUFEN.includes(a.lack), "Unbekannte Zustandsstufe.");
  need(
    Array.isArray(a.partner) && new Set(a.partner).size === a.partner.length && a.partner.every((key) => PARTNER_LEISTUNGEN.some((x) => x.key === key)),
    "Unbekannte Partnerleistung.",
  );
  const paket = a.paket;
  need(paket !== null && PAKETE.includes(paket), "Paket fehlt.");
  need(a.extras && typeof a.extras === "object" && !Array.isArray(a.extras), "Extras fehlen.");
  need(a.abholung === "" || a.abholung === "andere" || ABHOL_ORTE.some((o) => o.slug === a.abholung), "Unbekannter Abholort.");
  need(keys(k, ["name", "email", "telefon", "nachricht", "wunschtag", "datenschutz"]), "Unbekannte Kontaktangaben.");
  need(kurz(k.name, 200) && kurz(k.email, 200) && kurz(k.telefon, 60) && kurz(k.nachricht, 1500) && kurz(k.wunschtag, 10), "Angabe zu lang.");
  const fehler = kontaktFehler(k, heute, bringtNach(a));
  need(!fehler, fehler?.text ?? "");
  // Die Engine wirft bei unbekannten Extras, falschen Stufen oder Extras, die es beim Paket nicht gibt.
  const q = quoteV10(engineEingabe(a, model, paket), model);
  const s = zusammenfassung(a, model);
  const ort = ABHOL_ORTE.find((o) => o.slug === a.abholung);
  const extras = gueltigeExtras(a.extras, model, paket);
  return {
    kennung,
    preisEur: q.status === "price" ? q.totalEur : null,
    zusammenfassung: s,
    /** Nur die Angaben des Kunden, ohne Preis: Eine Wiederholung nach einer Preisänderung bleibt dieselbe Anfrage. */
    angaben: {
      auswahl: { ...a, partner: [...a.partner].sort(), extras: Object.fromEntries(Object.entries(extras).sort(([x], [y]) => (x < y ? -1 : 1))) },
      kontakt: { name: k.name.trim(), email: k.email.trim(), telefon: k.telefon.trim(), nachricht: k.nachricht.trim(), wunschtag: k.wunschtag },
    },
    inquiry: {
      customer_name: k.name.trim(),
      email: k.email.trim(),
      phone: k.telefon.trim(),
      vehicle_make: a.marke.trim(),
      vehicle_model: a.modell.trim(),
      package_id: paket,
      class_id: a.fahrzeug,
      extra_ids: Object.keys(extras),
      city_slug: ort?.slug ?? "",
      note: anfrageText({ ...a, paket }, k, model, s, ort?.name),
      total_cents: q.status === "price" && q.totalEur !== null ? q.totalEur * 100 : 0,
      preferred_date: k.wunschtag,
      pickup_requested: a.abholung !== "",
    },
  };
}
export type GepruefteAnfrage = ReturnType<typeof pruefeAnfrage>;
