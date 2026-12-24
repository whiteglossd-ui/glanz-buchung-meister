import { BAUSTEINE, empfehle, ergaenze, passtZumMaterial, rechne, type Baustein, type BausteinErgebnis } from "./konfigurator-bausteine.mjs";
import { feiertag } from "./feiertage.mjs";
import { priced } from "../data/prices.ts";
import { cities, cityPickupFee, leasingLimit, pickupAddressNote } from "../data/site.ts";
import { lossburgAddressLabel, lossburgLocation } from "../data/home-location.ts";
import { roundToNine, type PriceModelV10 as PriceModel } from "./price-engine-v10.mjs";

/**
 * Preis-Konfigurator als Gutachter (Lars, 23.12.2026): erst Auto und Zustand, daraus der Grundpreis, dann Ziel und Bausteine.
 * Reine Logik ohne React, im Browser und auf dem Server gleich. Preise rechnet nur `konfigurator-bausteine.mjs`
 * (byte-gleich mit dem Panel, darunter die V10-Engine), nie diese Datei. Arbeitszeiten nennt der Konfigurator nirgends.
 */
export type Stufe = "leicht" | "mittel" | "stark";
/** „unsicher“: Der Kunde kann den Lack nicht einschätzen. Wir rechnen ohne Aufschlag und nennen den Preis als Richtwert. */
export type LackWahl = Stufe | "unsicher";
export type PaketKey = "classic" | "signature" | "ceramic" | "leasing";
export type AufbauKey = "kleinwagen" | "kompakt" | "mittelklasse" | "limousine" | "suv" | "cabrio" | "van" | "oldtimer";
export type PartnerKey = "dellen" | "folierung" | "lackierung" | "smart-repair" | "scheinwerfer";
export type AnnahmeKey = "horb" | "lossburg";
export type ZielKey = "alltag" | "wie_neu" | "lackglanz" | "schutz" | "leasing" | "verkauf";
export type Bausteine = readonly Baustein[];
export type Auswahl = {
  /** Aufbau wie in der Vorlage (acht Karten); der Preis rechnet nur mit der V10-Klasse in `fahrzeug`. */
  aufbau: AufbauKey;
  fahrzeug: string;
  marke: string;
  modell: string;
  innen: Stufe;
  /** Sitzbezug: ändert den Preis nicht, schlägt aber die passende Pflege vor. */
  material: "" | "stoff" | "leder" | "alcantara";
  /** Sitzflecken: zählt über die höhere Stufe aus Innenraum und Sitzen, nie doppelt. */
  sitze: Stufe;
  tierhaare: "" | Stufe;
  geruch: "" | "deutlich" | "stark";
  dachhimmel: "" | "leicht" | "flecken" | "stark";
  aussen: Stufe;
  /** Felgen: zählen über die höhere Stufe aus Außenwäsche und Felgen, nie doppelt. */
  felgen: Stufe;
  lack: LackWahl;
  versiegelung: "unbekannt" | "keine" | "wachs" | "keramik";
  leasing: "" | "nein" | "ja";
  ziel: ZielKey | null;
  /** Gewählte Arbeitsschritte, Kennungen aus der Baustein-Liste. */
  bausteine: string[];
  abholung: string;
  /** Nur bei „Selbst bringen“ (abholung leer): wo wir das Auto annehmen. */
  annahme: AnnahmeKey;
  /** Partnerleistungen auf Anfrage (Meisterbetriebe), ohne Preis im Konfigurator. */
  partner: PartnerKey[];
};
export type KarteFoto = { src: string; srcSet?: string; alt: string; width: number; height: number };
/** Erklärung und Foto aus der veröffentlichten Panel-Fassung, je Kennung wie im Editor (z. B. „aufschlag:innen“). */
export type Inhalte = Record<string, { text: string | null; foto: KarteFoto | null }>;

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

/** Grundpreis: Innen- und Außenreinigung nach Zustand. Beides lässt sich bei den Leistungen abwählen. */
export const GRUNDREINIGUNG = ["innenreinigung", "aussenwaesche"];

export const STARTAUSWAHL: Auswahl = {
  aufbau: "kompakt",
  fahrzeug: "kompakt",
  marke: "",
  modell: "",
  innen: "leicht",
  material: "",
  sitze: "leicht",
  tierhaare: "",
  geruch: "",
  dachhimmel: "",
  aussen: "leicht",
  felgen: "leicht",
  lack: "leicht",
  versiegelung: "unbekannt",
  leasing: "",
  ziel: null,
  bausteine: GRUNDREINIGUNG,
  abholung: "",
  annahme: "horb",
  partner: [],
};

/** Kernleistungen und Partnerleistungen bleiben getrennt: Diese Arbeiten führen Meister-Partner aus, den Preis gibt es nach der Prüfung. */
export const PARTNER_LEISTUNGEN: { key: PartnerKey; titel: string; to: "/dellen-druecken" | "/folierung" | "/lackierarbeiten" | "/smart-repair" | "/leistungen/scheinwerferaufbereitung" }[] = [
  { key: "dellen", titel: "Dellenentfernung", to: "/dellen-druecken" },
  { key: "folierung", titel: "Autofolierung", to: "/folierung" },
  { key: "lackierung", titel: "Lackierarbeiten", to: "/lackierarbeiten" },
  { key: "smart-repair", titel: "Smart Repair", to: "/smart-repair" },
  // Kein „aufbereiten“: Schleifen oder Polieren der Abdeckscheibe ist im Straßenverkehr nicht zulässig (siehe `scheinwerferaufbereitung` in site.ts).
  { key: "scheinwerfer", titel: "Scheinwerfer prüfen", to: "/leistungen/scheinwerferaufbereitung" },
];

/** Fragen zum Auto wie bei einer Begutachtung, je Bereich getrennt. */
export type ZustandKey = "innen" | "material" | "sitze" | "tierhaare" | "geruch" | "dachhimmel" | "aussen" | "felgen" | "lack" | "versiegelung" | "leasing";
export type ZustandZeile = {
  key: ZustandKey;
  titel: string;
  gruppe: "innen" | "aussen" | "vorhaben";
  /** Muss der Kunde selbst einschätzen: Die Frage steht da, bis eine Antwort gewählt ist. Ohne Frage ist die erste Antwort vorgewählt. */
  frage?: string;
  /** Beispielbilder je Stufe unter `/media/konfigurator/`. */
  bilder?: true;
  optionen: { key: string; titel: string; erklaerung: string }[];
};
const RICHTWERT = "Richtwert: Den Endpreis nennen wir nach der Prüfung.";

export const ZUSTAND_ZEILEN: ZustandZeile[] = [
  {
    key: "innen", titel: "Innenraum", gruppe: "innen", bilder: true, frage: "Liegen nur ein paar Krümel auf der Matte oder sitzt der Schmutz schon im Teppich?", optionen: [
      { key: "leicht", titel: "Leicht", erklaerung: "Alltagsspuren, etwas Staub und Krümel." },
      { key: "mittel", titel: "Mittel", erklaerung: "Sichtbare Flecken, Sand in Teppichen, deutliche Gebrauchsspuren." },
      { key: "stark", titel: "Stark", erklaerung: `Starke Verschmutzung, viele Flecken, lange nicht gereinigt. ${RICHTWERT}` },
    ],
  },
  {
    key: "material", titel: "Sitzbezug", gruppe: "innen", frage: "Woraus sind deine Sitze? Danach richtet sich die Pflege.", optionen: [
      { key: "stoff", titel: "Stoff", erklaerung: "Stoff reinigen wir mit dem Innenraum." },
      { key: "leder", titel: "Leder", erklaerung: "Leder reinigen wir mit dem Innenraum. Pflege und Farbauffrischung kannst du dazu wählen." },
      { key: "alcantara", titel: "Alcantara", erklaerung: "Alcantara reinigen wir faserschonend. Du findest das bei den Leistungen." },
    ],
  },
  {
    key: "sitze", titel: "Sitze", gruppe: "innen", bilder: true, frage: "Wie sehen deine Sitze aus?", optionen: [
      { key: "leicht", titel: "Ohne Flecken", erklaerung: "Gebrauchsspuren, aber keine Flecken auf den Sitzen." },
      { key: "mittel", titel: "Einzelne Flecken", erklaerung: "Einzelne Flecken, zum Beispiel Kaffee auf dem Beifahrersitz. Bei Leder: leicht abgegriffen." },
      { key: "stark", titel: "Starke Flecken", erklaerung: `Mehrere tief eingezogene Flecken, bei Leder auch abgeriebene Farbe. ${RICHTWERT}` },
    ],
  },
  {
    key: "tierhaare", titel: "Tierhaare", gruppe: "innen", bilder: true, optionen: [
      { key: "", titel: "Keine", erklaerung: "Du siehst keine Tierhaare im Auto." },
      { key: "leicht", titel: "Wenig", erklaerung: "Einzelne Haare auf Sitzen oder im Kofferraum." },
      { key: "mittel", titel: "Viel", erklaerung: "Haare sitzen in Polstern und Teppichen." },
      { key: "stark", titel: "Extrem", erklaerung: `Viele fest sitzende Haare im ganzen Auto. ${RICHTWERT}` },
    ],
  },
  {
    key: "geruch", titel: "Geruch", gruppe: "innen", optionen: [
      { key: "", titel: "Keiner", erklaerung: "Im Auto riecht es neutral oder der Geruch verfliegt beim Lüften." },
      { key: "deutlich", titel: "Leicht", erklaerung: "Der Geruch kommt nach dem Lüften zurück." },
      { key: "stark", titel: "Stark", erklaerung: `Starker Geruch, zum Beispiel nach Rauch. ${RICHTWERT}` },
    ],
  },
  {
    key: "dachhimmel", titel: "Dachhimmel", gruppe: "innen", bilder: true, optionen: [
      { key: "", titel: "Sauber", erklaerung: "Dachhimmel Standard inklusive: Wir reinigen ihn mit dem Innenraum." },
      { key: "leicht", titel: "Leicht", erklaerung: "Leichte Verschmutzung. Das ist in der Innenreinigung inklusive." },
      { key: "flecken", titel: "Flecken", erklaerung: "Einzelne Flecken am Dachhimmel brauchen mehr Aufwand." },
      { key: "stark", titel: "Stark", erklaerung: `Die ganze Fläche ist verschmutzt. ${RICHTWERT}` },
    ],
  },
  {
    key: "aussen", titel: "Außen", gruppe: "aussen", bilder: true, frage: "Schau auf die Türen und den Bereich hinter den Rädern.", optionen: [
      { key: "leicht", titel: "Leicht", erklaerung: "Normaler Straßenschmutz." },
      { key: "mittel", titel: "Mittel", erklaerung: "Insekten, Baumharz oder hartnäckiger Schmutz." },
      { key: "stark", titel: "Stark", erklaerung: `Starke Ablagerungen wie Teer oder Flugrost. ${RICHTWERT}` },
    ],
  },
  {
    key: "felgen", titel: "Felgen", gruppe: "aussen", bilder: true, frage: "Wie fest sitzt der Bremsstaub?", optionen: [
      { key: "leicht", titel: "Leicht", erklaerung: "Leichter Staub auf den Felgen." },
      { key: "mittel", titel: "Mittel", erklaerung: "Sichtbarer Bremsstaub an den Speichen." },
      { key: "stark", titel: "Stark", erklaerung: `Eingebrannter Bremsstaub und feste Ablagerungen. ${RICHTWERT}` },
    ],
  },
  {
    key: "lack", titel: "Lack", gruppe: "aussen", bilder: true, frage: "Achte in der Sonne auf Glanz, Kratzer und Schleier (Hologramme).", optionen: [
      { key: "leicht", titel: "Gut erhalten", erklaerung: "Der Lack glänzt, kaum Kratzer." },
      { key: "mittel", titel: "Waschspuren", erklaerung: "Matter Lack, feine Kratzer oder Hologramme, also Schleier im Gegenlicht." },
      { key: "stark", titel: "Stark beansprucht", erklaerung: "Deutliche Kratzer, verwitterter Lack. Richtwert: Wie viel Korrektur möglich ist, sehen wir vor Ort." },
      { key: "unsicher", titel: "Unsicher", erklaerung: "Wir sehen uns den Lack mit dir an und klären den Aufwand vorab." },
    ],
  },
  {
    key: "versiegelung", titel: "Vorhandener Schutz", gruppe: "aussen", optionen: [
      { key: "unbekannt", titel: "Weiß nicht", erklaerung: "Kein Problem, das sehen wir bei der Prüfung." },
      { key: "keine", titel: "Keiner", erklaerung: "Der Lack ist ungeschützt." },
      { key: "wachs", titel: "Wachs", erklaerung: "Wachs oder Sprühversiegelung ist auf dem Lack." },
      { key: "keramik", titel: "Keramik", erklaerung: "Eine Politur trägt die Versiegelung ab. Danach braucht der Lack neuen Schutz." },
    ],
  },
  {
    key: "leasing", titel: "Leasingrückgabe", gruppe: "vorhaben", frage: "Gibst du das Auto bald an den Leasinggeber zurück?", optionen: [
      { key: "nein", titel: "Nein", erklaerung: "Das Auto bleibt bei dir oder du verkaufst es." },
      { key: "ja", titel: "Ja", erklaerung: "Wir prüfen es vor der Rückgabe und schlagen dir die passenden Arbeiten vor." },
    ],
  },
];

/** Leder verschleißt anders als Stoff: Bei Ledersitzen fragt der Ratgeber nach dem Zustand des Leders statt nach Flecken. */
const LEDER_SITZE: Pick<ZustandZeile, "titel" | "frage" | "optionen"> = {
  titel: "Ledersitze", frage: "Ist das Leder gepflegt oder schon rissig und abgerieben?", optionen: [
    { key: "leicht", titel: "Gepflegt", erklaerung: "Das Leder ist glatt und nur leicht verschmutzt." },
    { key: "mittel", titel: "Gebrauchsspuren", erklaerung: "Das Leder ist trocken, speckig oder an den Wangen verfärbt." },
    { key: "stark", titel: "Stark beansprucht", erklaerung: `Risse, Abrieb oder verlorene Farbe. ${RICHTWERT}` },
  ],
};
/** Die Frage, wie sie zu den bisherigen Antworten passt. Die Stufen und ihre Preise bleiben gleich. */
export function zeileFuer(zeile: ZustandZeile, a: Pick<Auswahl, "material">): ZustandZeile {
  return zeile.key === "sitze" && a.material === "leder" ? { ...zeile, ...LEDER_SITZE, bilder: undefined } : zeile;
}

/** Diese Bereiche muss der Kunde selbst einschätzen, bevor es zu den Leistungen geht. */
export const PFLICHT_ZEILEN = ZUSTAND_ZEILEN.filter((z) => z.frage).map((z) => z.key);
/** Beispielbild einer Stufe oder null. Für „Keine“, „Sauber“ und „Unsicher“ gibt es keins. */
export const beispielBild = (zeile: ZustandZeile, option: string) =>
  zeile.bilder && option && option !== "unsicher" ? `/media/konfigurator/${zeile.key}-${option}.webp` : null;

/** Zustandszeile ↔ Eintrag im Panel-Editor. Sitzflecken zählen wie der Innenraum, Felgen wie die Außenwäsche: beide ohne eigenen Eintrag. */
const ZEILEN_INHALT: Partial<Record<ZustandKey, string>> = {
  innen: "aufschlag:innen",
  aussen: "aufschlag:aussen",
  lack: "aufschlag:lack",
  tierhaare: "extra:tierhaare",
  geruch: "extra:geruch",
  dachhimmel: "extra:dachhimmel",
};
export function zeilenInhalt(key: ZustandKey, inhalte: Inhalte) {
  const kennung = ZEILEN_INHALT[key];
  return (kennung && inhalte[kennung]) || null;
}

/** Diese Bausteine kommen aus der Begutachtung: Die Stufe steht im Zustand, bei den Leistungen lassen sie sich abwählen. */
export const ZUSTAND_BAUSTEINE = ["tierhaare", "geruch", "dachhimmel"] as const;
const istZustandBaustein = (key: string): key is (typeof ZUSTAND_BAUSTEINE)[number] => (ZUSTAND_BAUSTEINE as readonly string[]).includes(key);

/** Was der Kunde erreichen möchte. Das Ziel entscheidet mit dem Zustand, was der Ratgeber empfiehlt. */
export const ZIELE: { key: ZielKey; titel: string; text: string }[] = [
  { key: "alltag", titel: "Sauber für den Alltag", text: "Innen und außen gründlich sauber." },
  { key: "wie_neu", titel: "Wie neu", text: "Tiefenreinigung innen, Politur mit Versiegelung außen." },
  { key: "lackglanz", titel: "Mehr Lackglanz", text: "Lack gründlich reinigen, polieren und versiegeln." },
  { key: "schutz", titel: "Lack schützen", text: "Versiegelung für den Lack, auf Wunsch Keramik." },
  { key: "leasing", titel: "Leasingrückgabe", text: `Vorbereiten, damit möglichst wenig nachzuzahlen ist. ${leasingLimit}` },
  { key: "verkauf", titel: "Verkauf vorbereiten", text: "Innen tief gereinigt, Lack ohne Ablagerungen." },
];

/**
 * Ratgeber (Lars, 23.12.2026): empfiehlt aus Zustand und Ziel die passenden Bausteine, Baustein → Grund.
 * Regeln und Gründe stehen im Rechenmodul an den Bausteinen und sind im Panel änderbar.
 */
export function empfehlungen(a: Auswahl, liste: Bausteine = BAUSTEINE) {
  const { innen, sitze, material, tierhaare, geruch, dachhimmel, aussen, felgen, lack, versiegelung, leasing } = a;
  const zustand = { innen, sitze, material, tierhaare, geruch, dachhimmel, aussen, felgen, lack, versiegelung, leasing };
  const rat = empfehle({ ziele: a.ziel ? [a.ziel] : [], zustand }, liste);
  // Bringt eine Empfehlung die andere schon mit (Politur mit Versiegelung), zählt nur die größere.
  const bleibt = bereinige(rat.map(({ id }) => id), liste);
  return new Map(rat.filter(({ id }) => bleibt.includes(id)).map(({ id, weil }) => [id, `Empfohlen, weil ${weil}.`]));
}

/** Antwort eintragen. Ändert sie eine Empfehlung, folgt die Auswahl. Was der Kunde selbst an- oder abgewählt hat, bleibt. */
export function beantworte(a: Auswahl, key: ZustandKey, wert: string, liste: Bausteine = BAUSTEINE): Auswahl {
  const neu = { ...a, [key]: wert } as Auswahl;
  if (key === "leasing" && wert === "ja") return mitZiel(neu, "leasing", liste);
  if (key === "leasing" && a.ziel === "leasing") return mitZiel(neu, null, liste);
  const vorher = empfehlungen(a, liste);
  const jetzt = empfehlungen(neu, liste);
  // Passt ein Baustein nicht mehr zum Sitzbezug, fällt er hier weg.
  let bausteine = ergaenze(a.bausteine, { material: neu.material }, liste);
  for (const id of vorher.keys()) if (!jetzt.has(id)) bausteine = ergaenze(bausteine, { ohne: id, material: neu.material }, liste);
  for (const id of jetzt.keys()) if (!vorher.has(id)) bausteine = ergaenze(bausteine, { dazu: id, material: neu.material }, liste);
  return { ...neu, bausteine: bereinige(bausteine, liste) };
}

/**
 * Politur und Versiegelung, die ein gewählter Baustein schon mitbringt, stehen nicht noch einmal in der Auswahl:
 * Keramik ersetzt die Politur, jede Politur ersetzt die einzelne Versiegelung. Grundlagen wie „Außen intensiv“ bleiben.
 */
function bereinige(ids: string[], liste: Bausteine) {
  const gewaehlt = liste.filter((b) => ids.includes(b.id));
  return ids.filter((id) => {
    const b = gewaehlt.find((x) => x.id === id);
    return !b?.gruppe || !b.enthaltenIn.some((x) => ids.includes(x)) || gewaehlt.some((x) => x.braucht.includes(id));
  });
}

/** Ziel wählen: Die Empfehlungen dafür sind vorgewählt. */
export function mitZiel(a: Auswahl, ziel: ZielKey | null, liste: Bausteine = BAUSTEINE): Auswahl {
  const neu = { ...a, ziel };
  return { ...neu, bausteine: bereinige(ergaenze([...empfehlungen(neu, liste).keys()], { material: a.material }, liste), liste) };
}

/** Baustein an- oder abwählen. Was dafür nötig ist oder sich ausschließt, regelt das Rechenmodul. */
export function schalte(a: Auswahl, id: string, liste: Bausteine = BAUSTEINE): Auswahl {
  return { ...a, bausteine: bereinige(ergaenze(a.bausteine, { ...(a.bausteine.includes(id) ? { ohne: id } : { dazu: id }), material: a.material }, liste), liste) };
}

/** Nicht vorgewählt, passt aber zu einer Antwort. */
function passtAuch(a: Auswahl, id: string) {
  if (id === "lederpflege" && a.material === "leder") return "Leder-Pflege separat wählbar";
  if (id === "alcantara" && a.material === "alcantara") return "Passt zu deinen Alcantara-Sitzen";
  if (id === "politur_mehrstufig" && a.lack === "stark") return "Passt zu deinem Lack";
  if (id === "felgen_ceramic" && a.felgen === "stark") return "Passt zu deinen Felgen";
  return null;
}

const PAKETE: PaketKey[] = ["classic", "signature", "ceramic", "leasing"];

/**
 * Was die Seite fest braucht: vier Pakete, die Klassen aller Aufbauten samt Luxus und jede Stufe der Zustandsfragen.
 * Ergebnis: Kennungen der fehlenden Einträge, leer = passt.
 */
export function fehltImKonfigurator(model: PriceModel): string[] {
  const klassen = new Set([...AUFBAUTEN.map((x) => x.klasse), "luxus"]);
  const extras = model.extras as Record<string, { stages?: object }>;
  return [
    ...PAKETE.filter((key) => !Object.hasOwn(model.packages, key)).map((key) => `paket:${key}`),
    ...[...klassen].filter((key) => !Object.hasOwn(model.vehicleClasses, key)).map((key) => `klasse:${key}`),
    ...Object.entries(FESTE_STUFEN).flatMap(([key, stufen]) => stufen.filter((stufe) => !Object.hasOwn(extras[key]?.stages ?? {}, stufe)).map((stufe) => `extra:${key}:${stufe}`)),
    ...Object.entries(extras).filter(([key, extra]) => extra.stages && !istZustandBaustein(key)).map(([key]) => `frage:${key}`),
  ];
}
/** Stufen, die das Preismodell für die Zustandsfragen haben muss (gleiche Liste wie im Panel). */
const FESTE_STUFEN: Record<string, string[]> = {
  tierhaare: ["leicht", "mittel", "stark"],
  geruch: ["leicht", "deutlich", "stark"],
  dachhimmel: ["leicht", "flecken", "stark"],
};

/** Aufpreis-Text einer Antwort, direkt aus dem Preismodell. Innen wächst mit der Fahrzeuggröße, alles andere nicht. */
export function zustandPreisText(zeile: ZustandZeile, option: string, a: Auswahl, model: PriceModel) {
  const klasse = model.vehicleClasses[a.fahrzeug as keyof PriceModel["vehicleClasses"]] as { priceMode: string; factorPercent?: number } | undefined;
  if (klasse?.priceMode !== "price" || !option) return "";
  const richtwert = option === "stark" ? "Richtwert " : "";
  if (istZustandBaustein(zeile.key)) {
    const extra = model.extras[zeile.key] as { stages: Record<string, number>; fromStages?: string[] };
    const eur = extra.stages[option];
    return eur ? `${richtwert}${extra.fromStages?.includes(option) ? "ab " : ""}+${euro(eur)}` : "";
  }
  const bereich = ({ innen: "innen", sitze: "innen", aussen: "aussen", felgen: "aussen", lack: "lack" } as const)[zeile.key as "innen"];
  const wert = bereich && (model.surcharges[bereich] as Record<string, number>)[option];
  if (!wert) return "";
  const eur = bereich === "innen" ? Math.round((wert * (klasse.factorPercent ?? 100)) / 100) : wert;
  return `${richtwert}+${euro(eur)}${zeile.key === "lack" ? ", nur wenn wir den Lack polieren" : ""}`;
}

/** Orte mit kostenlosem Hol- und Bringservice (aus `src/data/site.ts`). */
export const ABHOL_ORTE = priced(() => cities
  .filter((city) => cityPickupFee(city) === 0)
  .map((city) => ({ slug: city.slug, name: city.name, kostenlos: true as const })));
export const ABHOL_HINWEIS = pickupAddressNote;

const euro = (n: number) => `${n.toLocaleString("de-DE")} €`;


export type PreisZeile = { key: string; label: string; betrag: string };
export type Zusammenfassung = {
  /** Kein Online-Preis: Wir rufen zurück und nennen den Preis nach der Prüfung. */
  rueckruf: boolean;
  preisEur: number | null;
  /** Nur Innenarbeiten gewählt, wichtig für die kostenlose Abholung. */
  nurInnen: boolean;
  preisText: string;
  grundpreisText: string;
  grundpreis: PreisZeile[];
  bausteine: PreisZeile[];
  /** Summe aller Zeilen, wenn sie nicht schon auf 9 endet. Die Anzeige erklärt damit den gerundeten Endpreis. */
  rundung: { zusammen: string; gerundet: string } | null;
  pruefung: PreisZeile[];
  hinweise: string[];
};

/**
 * Bringt eine Leistung mehrere Stufen einer Gruppe mit (Keramik: beide Polituren), zählt für den Kunden nur die höchste:
 * Kennung der höchsten enthaltenen Stufe, sonst die eigene.
 */
function hoechsteStufe(id: string, gewaehlt: readonly string[], liste: Bausteine) {
  const b = liste.find((x) => x.id === id);
  if (!b?.gruppe) return id;
  const bringt = b.enthaltenIn.filter((x) => gewaehlt.includes(x));
  return bringt.length ? ([...liste].reverse().find((x) => x.gruppe === b.gruppe && x.enthaltenIn.some((y) => bringt.includes(y)))?.id ?? id) : id;
}

const betrag = (eur: number) => (eur < 0 ? `−${euro(-eur)}` : `+${euro(eur)}`);

/** Laufender Preis: Grundpreis nach Zustand plus gewählte Bausteine, dazu alles, was noch eine Prüfung braucht. */
export function zusammenfassung(a: Auswahl, model: PriceModel, liste: Bausteine): Zusammenfassung {
  const r: BausteinErgebnis = rechne(a, model, liste);
  // Ohne Baustein mit Preis (nur Reparaturen) gibt es auch keinen Online-Preis.
  const rueckruf = r.status !== "price" || r.totalEur === null;
  const label = (id: string) => liste.find((b) => b.id === id)?.label ?? id;
  const summe = euro(r.totalEur ?? 0);
  return {
    rueckruf,
    preisEur: rueckruf ? null : r.totalEur,
    nurInnen: r.nurInnen,
    preisText: rueckruf ? "Preis nach Prüfung" : r.richtwert ? `Richtwert ${summe}` : `${r.ab ? "ab " : ""}${summe}`,
    grundpreisText: rueckruf ? "nach Prüfung" : r.grundpreis.eur ? euro(roundToNine(r.grundpreis.eur * 100)) : "inklusive",
    grundpreis: r.grundpreis.zeilen.map((z, i) => ({ key: z.key, label: z.label, betrag: z.inklusive ? "inklusive" : i ? betrag(z.eur) : euro(z.eur) })),
    bausteine: rueckruf
      ? a.bausteine.filter((id) => !r.pruefung.some((b) => b.id === id)).map((id) => ({ key: id, label: label(id), betrag: "nach Prüfung" }))
      : r.bausteine.filter((b) => !b.inklusive || passtZumMaterial(liste.find((x) => x.id === b.id)!, a.material)).map((b) => ({ key: b.id, label: b.label, betrag: b.inklusive ? "inklusive" : b.imHoechstbetrag ? "im Höchstbetrag" : betrag(b.eur) }))
        // Mitgebrachte Politur oder Versiegelung sichtbar machen, damit klar ist, dass sie nichts extra kostet.
        .concat(liste.filter((b) => b.gruppe && !a.bausteine.includes(b.id) && hoechsteStufe(b.id, a.bausteine, liste) === b.id &&
          b.enthaltenIn.some((id) => a.bausteine.includes(id) && liste.find((x) => x.id === id)?.gruppe !== b.gruppe)).map((b) => ({ key: b.id, label: b.label, betrag: "inklusive" }))),
    rundung: rueckruf || !r.rundungEur ? null : { zusammen: euro((r.totalEur ?? 0) - r.rundungEur), gerundet: summe },
    pruefung: [
      ...r.pruefung.map((b) => ({ key: b.id, label: b.label, betrag: `Richtwert ab ${euro(b.eur)}` })),
      ...PARTNER_LEISTUNGEN.filter((p) => a.partner.includes(p.key)).map((p) => ({ key: p.key, label: `${p.titel} (Meister-Partner)`, betrag: "auf Anfrage" })),
    ],
    hinweise: [...r.hinweise],
  };
}

export type BausteinKarte = Baustein & {
  an: boolean;
  preisText: string;
  /** In einem gewählten Baustein schon enthalten: Die Karte zeigt „inklusive“ und kostet nichts. */
  inklusive: boolean;
  /** „Empfohlen, weil …“ aus Zustand und Ziel. */
  rat: string | null;
  /** Hinweis ohne Vorwahl: passt zu einer Antwort. */
  passt: string | null;
  /** Was die Wahl automatisch mitbringt und noch nicht gewählt ist. */
  dazu: string[];
  /** Was mit dieser Wahl ersatzlos entfällt. */
  entfaellt: string[];
  /** Aus dieser Gruppe gilt nur eine Karte, die neue Wahl ersetzt die alte. */
  stufe: boolean;
};

/** Alle Bausteine mit dem Preis für genau dieses Auto. */
export function bausteinKarten(a: Auswahl, model: PriceModel, liste: Bausteine): BausteinKarte[] {
  const jetzt = rechne(a, model, liste);
  const rat = empfehlungen(a, liste);
  return liste
    // Partnerleistungen haben keinen Preis und stehen in ihrem eigenen Abschnitt.
    .filter((b) => b.bereich !== "partner" && hoechsteStufe(b.id, a.bausteine, liste) === b.id && (!istZustandBaustein(b.id) || (a[b.id] && kostet(b, a[b.id], model))) && passtZumMaterial(b, a.material))
    .map((b) => {
      const an = a.bausteine.includes(b.id);
      const danach = an ? a.bausteine : ergaenze(a.bausteine, { dazu: b.id, material: a.material }, liste);
      const stand = an ? jetzt : rechne({ ...a, bausteine: danach }, model, liste);
      const gewaehlt = (id: string) => a.bausteine.includes(id);
      const gruppe = (id: string) => liste.find((x) => x.id === id)?.gruppe ?? null;
      const name = (id: string) => liste.find((x) => x.id === id)?.label ?? id;
      // Eine Stufe derselben Gruppe bleibt wählbar, auch wenn die höhere sie enthält: So kommt der Kunde wieder zurück.
      const inklusive = jetzt.bausteine.some((x) => x.id === b.id && x.inklusive) ||
        (!an && b.enthaltenIn.some((id) => gewaehlt(id) && gruppe(id) !== b.gruppe));
      // Keramik ist ein Gesamtpreis: Die Karte zeigt denselben gerundeten Betrag wie der Endpreis (SUV 809 statt 811 €).
      const gesamt = b.regelPaket === "ceramic"
        ? rechne({ fahrzeug: a.fahrzeug, lack: a.lack, bausteine: ergaenze([], { dazu: b.id }, liste) }, model, liste).totalEur
        : null;
      return {
        ...b,
        an: an || inklusive,
        inklusive,
        rat: rat.get(b.id) ?? null,
        passt: passtAuch(a, b.id),
        dazu: an || inklusive ? [] : danach.filter((id) => id !== b.id && !gewaehlt(id) && !liste.find((x) => x.id === id)?.enthaltenIn.includes(b.id)).map(name),
        entfaellt: an || inklusive ? [] : a.bausteine.filter((id) => !danach.includes(id) && !danach.some((x) => gruppe(x) !== null && gruppe(x) === gruppe(id))).map(name),
        stufe: b.gruppe !== null && liste.some((x) => x.id !== b.id && x.gruppe === b.gruppe),
        preisText: inklusive ? "inklusive" : kartenText(b, stand, gesamt),
      };
    });
}
/** Dachhimmel Standard ist in der Innenreinigung dabei: ohne Aufschlag keine eigene Karte. */
const kostet = (b: Baustein, stufe: string, model: PriceModel) => (model.extras[b.preisQuelle as keyof PriceModel["extras"]] as { stages?: Record<string, number> })?.stages?.[stufe] !== 0;
const SITZE_NAME: Record<string, string> = { stoff: "Stoffsitzen", leder: "Ledersitzen", alcantara: "Alcantara-Sitzen" };
/** Arbeiten, die es nur bei anderen Sitzen gibt, als ein Satz je Material: „Nur bei Ledersitzen: Leder-Pflege, …“. */
export function andereSitze(a: Auswahl, liste: Bausteine, bereich: Baustein["bereich"]): string[] {
  const gruppen = new Map<string, string[]>();
  for (const b of liste) {
    if (b.bereich !== bereich || b.preisArt === "inklusive" || passtZumMaterial(b, a.material)) continue;
    const sitze = (b.nurMaterial ?? []).map((m) => SITZE_NAME[m]).join(" oder ");
    gruppen.set(sitze, [...(gruppen.get(sitze) ?? []), b.label]);
  }
  return [...gruppen].map(([sitze, namen]) => `Nur bei ${sitze} wählbar: ${namen.join(", ")}.`);
}
/** Preis auf der Karte: was dieser Baustein bei diesem Auto kostet, sein Zustands-Aufschlag ist schon dabei. */
function kartenText(b: Baustein, r: BausteinErgebnis, gesamtpreis: number | null) {
  const reparatur = r.pruefung.find((x) => x.id === b.id);
  if (reparatur) return `Richtwert ab ${euro(reparatur.eur)}`;
  if (r.status !== "price") return "nach Prüfung";
  const grund = r.grundpreis.zeilen;
  const zeile = r.bausteine.find((x) => x.id === b.id) ?? grund.find((x) => x.key === b.id);
  if (!zeile) return "";
  if (zeile.inklusive) return "inklusive";
  if (zeile.imHoechstbetrag) return "im Höchstbetrag";
  const zustand = b.zustand ? grund.find((x) => x.key === `zustand:${b.zustand}`) : undefined;
  return `${zeile.richtwert || zustand?.richtwert ? "Richtwert " : zeile.ab ? "ab " : ""}${euro(gesamtpreis ?? zeile.eur + (zustand?.eur ?? 0))}`;
}

/** Mindestwert für die kostenlose Abholung, nur bei reinen Innenarbeiten (Lars, 21. und 23.12.2026). */
export const ABHOLUNG_MINDESTWERT_EUR = 200;
export function abholungUnterMindestwert(a: Auswahl, s: Zusammenfassung) {
  return a.abholung !== "" && a.abholung !== "andere" && s.preisEur !== null && s.preisEur < ABHOLUNG_MINDESTWERT_EUR && s.nurInnen;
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
 * Loßburg: Vor der Eröffnung gibt es dort keine Übergabe, also auch keinen Wunschtag. Rückruf statt Festpreis: Die Telefonnummer ist Pflicht.
 */
export function kontaktFehler(k: Kontakt, heute = new Date(), annahme: AnnahmeKey | null = null, rueckruf = false): { feld: keyof Kontakt; text: string } | null {
  const name = k.name.trim();
  const email = k.email.trim();
  const telefon = k.telefon.trim();
  if (name.length < 2 || name.length > 120) return { feld: "name", text: "Bitte gib deinen Namen mit 2 bis 120 Zeichen an." };
  if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { feld: "email", text: "Bitte gib eine gültige E-Mail-Adresse an." };
  if (rueckruf && !telefon) return { feld: "telefon", text: "Bitte gib deine Telefonnummer an, damit wir dich zurückrufen können." };
  if (telefon && !/^\+?[\d ()/.-]{6,40}$/.test(telefon))
    return { feld: "telefon", text: "Bitte gib deine Telefonnummer mit 6 bis 40 Zeichen an oder lass das Feld leer." };
  if (k.wunschtag !== "" && !istWunschtagErlaubt(k.wunschtag, heute))
    return { feld: "wunschtag", text: "Wunschtermine gibt es nur Montag bis Freitag, frühestens ab morgen. An Feiertagen sowie am 24. und 31. Dezember ist geschlossen." };
  if (k.wunschtag !== "" && annahme === "lossburg" && k.wunschtag < lossburgLocation.openingIso)
    return { feld: "wunschtag", text: `Die Werkstatt in Loßburg öffnet am ${lossburgLocation.opening}. Bitte wähle einen späteren Tag oder die Übergabe in Horb.` };
  if (k.datenschutz !== true) return { feld: "datenschutz", text: "Bitte bestätige den Datenschutz-Hinweis." };
  return null;
}

/** Grenze im Panel für den Text einer Anfrage. */
const TEXT_MAX = 2600;
/** Alles, was der Betreiber für den Auftrag wissen muss, in lesbaren Zeilen. Wird es zu lang, entfallen die Einzelbeträge: Die Bausteine stehen auch als Kennungen in der Anfrage. */
function anfrageText(a: Auswahl, k: Kontakt, s: Zusammenfassung, ortName: string | undefined) {
  const text = anfrageZeilen(a, k, s, ortName, true);
  return text.length <= TEXT_MAX ? text : anfrageZeilen(a, k, s, ortName, false);
}
function anfrageZeilen(a: Auswahl, k: Kontakt, s: Zusammenfassung, ortName: string | undefined, einzeln: boolean) {
  const zustand = ZUSTAND_ZEILEN.map((zeile) => zeileFuer(zeile, a)).map((z) => `${z.titel} ${(z.optionen.find((o) => o.key === a[z.key]) ?? z.optionen[0]).titel}`);
  const zeilen = (liste: PreisZeile[]) => liste.map((z) => `${z.label} ${z.betrag}`).join("; ");
  // Was ein Baustein automatisch mitbringt, steht nicht noch einmal da.
  const gewaehlt = s.bausteine.filter((z) => a.bausteine.includes(z.key));
  const partner = PARTNER_LEISTUNGEN.filter((p) => a.partner.includes(p.key)).map((p) => p.titel);
  const pruefung = s.pruefung.filter((z) => a.bausteine.includes(z.key));
  return [
    "Anfrage aus dem Preis-Konfigurator",
    `Fahrzeug: ${AUFBAUTEN.find((x) => x.key === a.aufbau)?.titel}${a.fahrzeug === "luxus" ? " (Luxusfahrzeug)" : ""}`,
    `Zustand: ${zustand.join(", ")}`,
    a.ziel ? `Ziel: ${ZIELE.find((z) => z.key === a.ziel)?.titel}` : "",
    `Preis laut Konfigurator: ${s.preisText}`,
    s.rueckruf ? "Bitte zurückrufen und den Preis nach der Prüfung nennen." : `Grundpreis nach Zustand${einzeln ? `: ${zeilen(s.grundpreis)}` : ` ${s.grundpreisText}`}`,
    gewaehlt.length && einzeln ? `Bausteine: ${s.rueckruf ? gewaehlt.map((z) => z.label).join(", ") : zeilen(gewaehlt)}` : "",
    s.rundung ? `Einzelbeträge zusammen ${s.rundung.zusammen}, auf die nächste 9 gerundet: ${s.rundung.gerundet}` : "",
    pruefung.length ? `Braucht Prüfung: ${zeilen(pruefung).replaceAll("Richtwert ", "")}` : "",
    partner.length ? `Partnerleistungen auf Anfrage: ${partner.join(", ")}` : "",
    a.abholung === "andere"
      ? "Hol- und Bringservice: anderer Ort, Preis nach Entfernung"
      : ortName
        ? `Hol- und Bringservice: ${ortName} (${abholungUnterMindestwert(a, s) ? `reine Innenarbeit unter ${ABHOLUNG_MINDESTWERT_EUR} €, Abholung absprechen` : "kostenlos"})`
        : `Selbst bringen: ${ANNAHME_ORTE.find((o) => o.key === a.annahme)?.titel}`,
    k.nachricht.trim() ? `Nachricht: ${k.nachricht.trim()}` : "",
  ].filter(Boolean).join("\n");
}

export function pruefeAnfrage(raw: unknown, model: PriceModel, liste: Bausteine, heute = new Date()) {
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
  for (const z of ZUSTAND_ZEILEN) need(z.optionen.some((o) => o.key === a[z.key]), `Unbekannte Antwort bei ${z.titel}.`);
  need(a.ziel === null || ZIELE.some((z) => z.key === a.ziel), "Unbekanntes Ziel.");
  need(
    Array.isArray(a.partner) && new Set(a.partner).size === a.partner.length && a.partner.every((key) => PARTNER_LEISTUNGEN.some((x) => x.key === key)),
    "Unbekannte Partnerleistung.",
  );
  need(Array.isArray(a.bausteine) && a.bausteine.length > 0, "Bitte wähle mindestens eine Leistung.");
  need(new Set(a.bausteine).size === a.bausteine.length && a.bausteine.every((id) => liste.some((b) => b.id === id && b.bereich !== "partner")), "Unbekannte Leistung.");
  need(ZUSTAND_BAUSTEINE.every((id) => !a.bausteine.includes(id) || a[id]), "Leistung passt nicht zum Zustand.");
  need(ergaenze(a.bausteine, {}, liste).slice().sort().join() === [...a.bausteine].sort().join(), "Leistungen passen nicht zusammen.");
  need(a.abholung === "" || a.abholung === "andere" || ABHOL_ORTE.some((o) => o.slug === a.abholung), "Unbekannter Abholort.");
  need(keys(k, ["name", "email", "telefon", "nachricht", "wunschtag", "datenschutz"]), "Unbekannte Kontaktangaben.");
  need(kurz(k.name, 200) && kurz(k.email, 200) && kurz(k.telefon, 60) && kurz(k.nachricht, 1500) && kurz(k.wunschtag, 10), "Angabe zu lang.");
  const s = zusammenfassung(a, model, liste);
  const fehler = kontaktFehler(k, heute, bringtNach(a), s.rueckruf);
  need(!fehler, fehler?.text ?? "");
  const ort = ABHOL_ORTE.find((o) => o.slug === a.abholung);
  const bausteine = [...a.bausteine].sort();
  return {
    kennung,
    preisEur: s.preisEur,
    zusammenfassung: s,
    /** Nur die Angaben des Kunden, ohne Preis: Eine Wiederholung nach einer Preisänderung bleibt dieselbe Anfrage. */
    angaben: {
      auswahl: { ...a, partner: [...a.partner].sort(), bausteine },
      kontakt: { name: k.name.trim(), email: k.email.trim(), telefon: k.telefon.trim(), nachricht: k.nachricht.trim(), wunschtag: k.wunschtag },
    },
    inquiry: {
      customer_name: k.name.trim(),
      email: k.email.trim(),
      phone: k.telefon.trim(),
      vehicle_make: a.marke.trim(),
      vehicle_model: a.modell.trim(),
      package_id: EIGENE_ZUSAMMENSTELLUNG,
      class_id: a.fahrzeug,
      extra_ids: bausteine,
      // Das Panel versteht einen Ort als „kostenlos“. Unter dem Mindestwert bleibt er deshalb leer und steht nur im Text.
      city_slug: abholungUnterMindestwert(a, s) ? "" : (ort?.slug ?? ""),
      note: anfrageText(a, k, s, ort?.name),
      total_cents: (s.preisEur ?? 0) * 100,
      preferred_date: k.wunschtag,
      pickup_requested: a.abholung !== "",
    },
  };
}
/** Der Konfigurator kennt keine Pakete mehr, nur die persönliche Zusammenstellung (Lars, 23.12.2026). Das Panel zeigt dafür „Eigene Zusammenstellung“. */
export const EIGENE_ZUSAMMENSTELLUNG = "bausteine";
export type GepruefteAnfrage = ReturnType<typeof pruefeAnfrage>;
