import { PRICE_MODEL_V10, quoteV10, type CustomerLineV10, type QuoteV10 } from "./price-engine-v10.mjs";
import { feiertag } from "./feiertage.mjs";
import { priced } from "../data/prices.ts";
import { cities, cityPickupFee, freePickupWord, highEndGarantie, leasingLimit, pickupAddressNote, site } from "../data/site.ts";
import { lossburgAddressLabel, lossburgLocation } from "../data/home-location.ts";
import type { PriceModelV10 as PriceModel } from "./price-engine-v10.mjs";

/**
 * Preis-Konfigurator (Lars, 24.12.2026, 01:54 Uhr): erst das Auto bewerten, dann ein Paket empfehlen. Zusätze kommen aus den
 * Zustandsangaben, jeder mit Begründung und abwählbar. Reine Logik ohne React, im Browser und auf dem Server gleich.
 * Preise rechnet nur die V10-Engine (byte-gleich mit dem Panel), nie diese Datei. Arbeitszeiten nennt der Konfigurator nicht.
 * Welche Pakete, Zusätze, Express-Angebote und Empfehlungen es gibt, steht im Angebot aus dem Panel. `ANGEBOT` ist nur der eingebaute Stand.
 */
export type ExpressGroesse = "kompakt" | "suv" | "transporter";
/** Alles Pflegbare außer den Paketpreisen. Listen stehen in Anzeigereihenfolge und enthalten nur Aktives. */
export type Angebot = {
  pakete: { id: PaketKey; titel: string; text: string; enthalten: string[]; standzeit: string | null; garantie: string | null }[];
  express: { id: string; label: string; preise: Record<ExpressGroesse, number>; text: string }[];
  partner: { id: string; label: string; text: string; preisEur: number | null }[];
  extras: { id: string; titel: string; text: string }[];
  /** „Was ist dir wichtig?“ */
  ziele: { id: ZielKey; titel: string; text: string }[];
  /** Die erste passende Regel gewinnt. `wenn`: Alle genannten Felder müssen passen, leer passt immer. */
  empfehlungen: { id: string; paket: PaketKey; wenn: Record<string, string[]>; titel: string; text: string }[];
  begutachtung: { luxusMarken: string[]; oldtimerJahre: number };
  /** Bis zu diesem Aufpreis weisen wir auf das größere Paket hin. */
  upgradeBisEur: number;
  /** Pakete mit Hol- und Bringservice. */
  holBring: { pakete: PaketKey[]; text: string };
};
export type Katalog = { preise: PriceModel; angebot: Angebot };
export type Stufe = "leicht" | "mittel" | "stark";
/** „katastrophal“: Das schätzt niemand online ein. Immer persönliche Begutachtung, kein Preis. */
export type ZustandStufe = Stufe | "katastrophal";
/** „unsicher“: Der Kunde kann den Lack nicht einschätzen. Wir rechnen ohne Aufschlag und nennen den Preis als Richtwert. */
export type LackWahl = ZustandStufe | "unsicher";
export type PaketKey = "classic" | "signature" | "ceramic" | "high_end";
export type AufbauKey = "kleinwagen" | "kompakt" | "mittelklasse" | "limousine" | "suv" | "cabrio" | "van" | "oldtimer";
export type AnnahmeKey = "horb" | "lossburg";
export type ZielKey = "alltag" | "wie_neu" | "lackglanz" | "schutz" | "leasing" | "verkauf";
export type Auswahl = {
  /** Aufbau wie in der Vorlage (acht Karten); der Preis rechnet nur mit der V10-Klasse in `fahrzeug`. */
  aufbau: AufbauKey;
  /** Preisklasse, immer aus `fahrzeugKlasse` (Aufbau, Marke, Modell, Baujahr, Luxus-Schalter). */
  fahrzeug: string;
  marke: string;
  modell: string;
  baujahr: string;
  /** Vom Kunden als Luxusfahrzeug angegeben. */
  luxus: boolean;
  innen: ZustandStufe;
  /** Sitzbezug: ändert den Preis nicht, zeigt aber die passenden Sonderleistungen. */
  material: "" | "stoff" | "leder" | "alcantara";
  /** Sitzflecken: zählt über die höhere Stufe aus Innenraum und Sitzen, nie doppelt. */
  sitze: Stufe;
  tierhaare: "" | Stufe;
  geruch: "" | "deutlich" | "stark";
  dachhimmel: "" | "leicht" | "flecken" | "stark";
  aussen: ZustandStufe;
  lack: LackWahl;
  ziel: ZielKey | null;
  /** Selbst gewähltes Paket. `null`: Es gilt die Empfehlung. */
  paket: PaketKey | null;
  /** Entscheidung des Kunden je Zusatz: dazu (true oder gewählte Ausführung, z. B. „front“) oder abgewählt (false). Ohne Eintrag gilt, was der Zustand vorgibt. */
  extras: Record<string, boolean | string>;
  abholung: string;
  /** Nur bei „Selbst bringen“ (abholung leer): wo wir das Auto annehmen. */
  annahme: AnnahmeKey;
  /** Partnerleistungen auf Anfrage (Meisterbetriebe), ohne Preis im Konfigurator. */
  partner: string[];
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

/** Bekannte Luxusmarken (eingebauter Stand): Hier gibt es nie einen Festpreis im Netz, auch wenn der Schalter aus ist. */
const LUXUS_MARKEN = ["aston martin", "bentley", "bugatti", "ferrari", "koenigsegg", "lamborghini", "maserati", "maybach", "mclaren", "pagani", "rolls royce"];
export const MARKEN = ["Alfa Romeo", "Audi", "BMW", "Citroën", "Cupra", "Dacia", "Fiat", "Ford", "Honda", "Hyundai", "Jaguar", "Jeep", "Kia", "Land Rover", "Lexus", "Mazda", "Mercedes-Benz", "Mini", "Mitsubishi", "Nissan", "Opel", "Peugeot", "Porsche", "Renault", "Seat", "Skoda", "Smart", "Subaru", "Suzuki", "Tesla", "Toyota", "Volkswagen", "Volvo"];
const wort = (text: string) => text.trim().toLowerCase().replace(/[\s-]+/g, " ");

/** Warum es für dieses Auto keinen Festpreis gibt, oder null. Oldtimer: eingebaut ab 30 Jahren, wie beim H-Kennzeichen. */
export function begutachtung(a: Pick<Auswahl, "aufbau" | "marke" | "modell" | "baujahr" | "luxus">, { begutachtung: regeln }: Angebot, heute = new Date()): "oldtimer" | "luxus" | null {
  const jahr = Number(a.baujahr);
  if (a.aufbau === "oldtimer" || (jahr > 0 && Number(heuteInDeutschland(heute).slice(0, 4)) - jahr >= regeln.oldtimerJahre)) return "oldtimer";
  const marke = wort(a.marke);
  const sKlasse = marke.startsWith("mercedes") && /^s ?klasse|^maybach/.test(wort(a.modell));
  return a.luxus || sKlasse || regeln.luxusMarken.some((x) => marke === x || marke.startsWith(`${x} `)) ? "luxus" : null;
}
/** V10-Klasse des Autos. Luxus und Oldtimer führen immer zu „Preis nach Begutachtung“. */
export function fahrzeugKlasse(a: Pick<Auswahl, "aufbau" | "marke" | "modell" | "baujahr" | "luxus">, angebot: Angebot, heute = new Date()) {
  return begutachtung(a, angebot, heute) ?? AUFBAUTEN.find((x) => x.key === a.aufbau)?.klasse ?? "kompakt";
}
/** Fehler in den Angaben zum Auto oder null. */
export function fahrzeugFehler(a: Pick<Auswahl, "marke" | "modell" | "baujahr">, heute = new Date()): { feld: "marke" | "modell" | "baujahr"; text: string } | null {
  if (!a.marke.trim() || a.marke.length > 60) return { feld: "marke", text: "Bitte gib die Marke an." };
  if (!a.modell.trim() || a.modell.length > 60) return { feld: "modell", text: "Bitte gib das Modell an." };
  const jahr = Number(a.baujahr);
  if (!/^\d{4}$/.test(a.baujahr) || jahr < 1900 || jahr > Number(heuteInDeutschland(heute).slice(0, 4)) + 1) return { feld: "baujahr", text: "Bitte gib das Baujahr mit vier Ziffern an, zum Beispiel 2019." };
  return null;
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
  baujahr: "",
  luxus: false,
  innen: "leicht",
  material: "",
  sitze: "leicht",
  tierhaare: "",
  geruch: "",
  dachhimmel: "",
  aussen: "leicht",
  lack: "leicht",
  ziel: null,
  paket: null,
  extras: {},
  abholung: "",
  annahme: "horb",
  partner: [],
};

/** Seite mit mehr Infos zu einer Partnerleistung. */
export const PARTNER_SEITE: Record<string, "/dellen-druecken" | "/folierung" | "/lackierarbeiten" | "/smart-repair" | "/leistungen/scheinwerferaufbereitung"> = {
  dellen: "/dellen-druecken", folierung: "/folierung", lackierung: "/lackierarbeiten", "smart-repair": "/smart-repair", scheinwerfer: "/leistungen/scheinwerferaufbereitung",
};

/** Fragen zum Auto wie bei einer Begutachtung, je Bereich getrennt. */
export type ZustandKey = "innen" | "material" | "sitze" | "tierhaare" | "geruch" | "dachhimmel" | "aussen" | "lack";
export type ZustandZeile = {
  key: ZustandKey;
  titel: string;
  gruppe: "innen" | "aussen";
  /** Muss der Kunde selbst einschätzen: Die Frage steht da, bis eine Antwort gewählt ist. Ohne Frage ist die erste Antwort vorgewählt. */
  frage?: string;
  /** Beispielbilder je Stufe unter `/media/konfigurator/`. */
  bilder?: true;
  optionen: { key: string; titel: string; erklaerung: string }[];
};
const RICHTWERT = "Richtwert: Den Endpreis nennen wir nach der Prüfung.";
const KATASTROPHAL = { key: "katastrophal", titel: "Viel schlimmer", erklaerung: "Wir sehen uns dein Auto persönlich an und besprechen vorher, welche Spuren bleiben." };

export const ZUSTAND_ZEILEN: ZustandZeile[] = [
  {
    key: "innen", titel: "Innenraum", gruppe: "innen", bilder: true, frage: "Liegen nur ein paar Krümel auf der Matte oder sitzt der Schmutz schon im Teppich?", optionen: [
      { key: "leicht", titel: "Leicht", erklaerung: "Alltagsspuren, etwas Staub und Krümel." },
      { key: "mittel", titel: "Mittel", erklaerung: "Sichtbare Flecken, Sand in Teppichen, deutliche Gebrauchsspuren." },
      { key: "stark", titel: "Stark", erklaerung: `Starke Verschmutzung, viele Flecken, lange nicht gereinigt. ${RICHTWERT}` },
      KATASTROPHAL,
    ],
  },
  {
    key: "material", titel: "Sitzbezug", gruppe: "innen", frage: "Woraus sind deine Sitze? Danach richtet sich die Pflege.", optionen: [
      { key: "stoff", titel: "Stoff", erklaerung: "Stoff reinigen wir mit dem Innenraum." },
      { key: "leder", titel: "Leder", erklaerung: "Leder reinigen wir mit dem Innenraum. Pflege kannst du dazu wählen." },
      { key: "alcantara", titel: "Alcantara", erklaerung: "Alcantara reinigen wir faserschonend." },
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
      { key: "", titel: "Sauber", erklaerung: "Normales Abwischen ist in der Innenreinigung dabei." },
      { key: "leicht", titel: "Leicht", erklaerung: "Leichter Grauschleier, noch keine Flecken." },
      { key: "flecken", titel: "Flecken", erklaerung: "Einzelne Flecken am Dachhimmel brauchen mehr Aufwand." },
      { key: "stark", titel: "Stark", erklaerung: `Die ganze Fläche ist verschmutzt. ${RICHTWERT}` },
    ],
  },
  {
    key: "aussen", titel: "Außen", gruppe: "aussen", bilder: true, frage: "Schau auf die Türen und den Bereich hinter den Rädern.", optionen: [
      { key: "leicht", titel: "Leicht", erklaerung: "Normaler Straßenschmutz." },
      { key: "mittel", titel: "Mittel", erklaerung: "Insekten, Baumharz oder hartnäckiger Schmutz." },
      { key: "stark", titel: "Stark", erklaerung: `Starke Ablagerungen wie Teer oder Flugrost. ${RICHTWERT}` },
      KATASTROPHAL,
    ],
  },
  {
    key: "lack", titel: "Lack", gruppe: "aussen", bilder: true, frage: "Achte in der Sonne auf Glanz, Kratzer und Schleier (Hologramme).", optionen: [
      { key: "leicht", titel: "Gut erhalten", erklaerung: "Der Lack glänzt, kaum Kratzer." },
      { key: "mittel", titel: "Waschspuren", erklaerung: "Matter Lack, feine Kratzer oder Hologramme, also Schleier im Gegenlicht." },
      { key: "stark", titel: "Stark beansprucht", erklaerung: "Deutliche Kratzer, verwitterter Lack. Richtwert: Wie viel Korrektur möglich ist, sehen wir vor Ort." },
      { key: "unsicher", titel: "Unsicher", erklaerung: "Wir sehen uns den Lack mit dir an und klären den Aufwand vorab." },
      KATASTROPHAL,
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

/**
 * Geführter Ablauf (Lars, 24.12.2026): Schritt 1 zeigt immer nur eine Frage, ohne Preis. Danach folgt eine klare Empfehlung.
 * „ja“: Zeilen, die erst mit „Ja“ Stufen zeigen.
 */
export type FrageKey = "auto" | "aufbau" | "innen" | "sitze" | "besonderes" | "aussen" | "lack" | "ziel";
export type Frage = { key: FrageKey; titel: string; zeilen: ZustandKey[]; ja?: true };
export const FRAGEN: Frage[] = [
  { key: "auto", titel: "Welches Auto fährst du?", zeilen: [] },
  { key: "aufbau", titel: "Wie groß ist dein Auto?", zeilen: [] },
  { key: "innen", titel: "Wie sieht’s in deinem Auto aus?", zeilen: ["innen"] },
  { key: "sitze", titel: "Welche Sitze hat dein Auto?", zeilen: ["material", "sitze"] },
  { key: "besonderes", titel: "Trifft etwas davon zu?", zeilen: ["tierhaare", "geruch", "dachhimmel"], ja: true },
  { key: "aussen", titel: "Wie schmutzig ist es außen?", zeilen: ["aussen"] },
  { key: "lack", titel: "Wie sieht dein Lack aus?", zeilen: ["lack"] },
  { key: "ziel", titel: "Was möchtest du erreichen?", zeilen: [] },
];

/** Diese Bereiche muss der Kunde selbst einschätzen, bevor es zu den Leistungen geht. */
export const PFLICHT_ZEILEN = ZUSTAND_ZEILEN.filter((z) => z.frage).map((z) => z.key);
/** Beispielbild einer Stufe oder null. Für „Keine“, „Sauber“, „Unsicher“ und „Viel schlimmer“ gibt es keins. */
export const beispielBild = (zeile: ZustandZeile, option: string) =>
  zeile.bilder && option && option !== "unsicher" && option !== "katastrophal" ? `/media/konfigurator/${zeile.key}-${option}.webp` : null;

/** Zustandszeile ↔ Eintrag im Panel-Editor. Sitzflecken zählen wie der Innenraum und haben keinen eigenen Eintrag. */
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

/** Was der Kunde erreichen möchte. Das Ziel entscheidet mit dem Zustand, welches Paket wir empfehlen. */

/** Eingebauter Stand des Angebots. Umfang, Standzeiten, Garantie, Express und Leasing über Signature: Lars, 24.12.2026, 01:56 bis 02:12 Uhr. */
export const ANGEBOT = priced((): Angebot => ({
  pakete: [
    {
      id: "classic", titel: "Classic", text: "Gründliche Reinigung innen und außen für den Alltag.", standzeit: null, garantie: null,
      enthalten: ["Handwäsche", "Innenraum saugen und reinigen", "Felgen, Reifen und Scheiben reinigen", "Sprühversiegelung", "Ohne Politur: Kratzer und Spuren im Lack bleiben"],
    },
    {
      id: "signature", titel: "Signature", text: "Tiefenreinigung innen und eine Politur für den Lack.", standzeit: null, garantie: null,
      enthalten: ["Alles aus Classic", "Flugrost, Teer und Harz vom Lack lösen", "Einstufige Politur", "Tiefenreinigung von Innenraum und Textilien", "Kunststoffpflege", "Wachs"],
    },
    {
      id: "ceramic", titel: "Ceramic", text: "Politur und Keramikversiegelung für den Lack.", standzeit: "bis zu 1 Jahr", garantie: null,
      enthalten: ["Reinigung außen und innen", "Flugrost, Teer, Harz und alten Schutz vom Lack lösen", "Lackdicke messen", "Zweistufige Politur, soweit der Lack es zulässt", "Keramikversiegelung auf dem Lack"],
    },
    {
      id: "high_end", titel: "Ceramic High End", text: "Unser größtes Paket: starke Keramik, Räder, Glas und Innenraum in einem.", standzeit: "3 bis 4 Jahre", garantie: highEndGarantie,
      enthalten: [
        "Alles aus Ceramic, dein Zustand kostet nichts extra",
        "Keramik-Vollstufe",
        "Räder abnehmen, reinigen und Felgen versiegeln",
        "Scheiben versiegeln",
        "Leder oder Sitze intensiv reinigen und pflegen",
        "Kunststoffe pflegen",
        "Klavierlack im Innenraum polieren",
        "Tierhaare, Gerüche und Dachhimmel",
        "Oberflächen im Motorraum reinigen, beim Cabrio auch das Verdeck",
        "Nicht dabei: Reparaturen und Imprägnierung des Verdecks",
      ],
    },
  ],
  express: [
    { id: "aussen", label: "Außen waschen", preise: { kompakt: 39, suv: 49, transporter: 59 }, text: "Dein Auto kurz außen gewaschen." },
    { id: "innen", label: "Innen-Schnellreinigung", preise: { kompakt: 49, suv: 59, transporter: 69 }, text: "Kurze Reinigung innen, ohne Shampoonieren." },
    { id: "komplett", label: "Express komplett", preise: { kompakt: 79, suv: 99, transporter: 119 }, text: "Außen waschen und innen schnell reinigen." },
  ],
  // Diese Arbeiten führen Meister-Partner aus, den Preis gibt es nach der Prüfung.
  partner: [
    { id: "dellen", label: "Dellen und Hagelschäden", text: "", preisEur: null },
    { id: "folierung", label: "Autofolierung", text: "", preisEur: null },
    { id: "lackierung", label: "Lackierarbeiten", text: "", preisEur: null },
    { id: "smart-repair", label: "Smart Repair", text: "", preisEur: null },
    // Kein „aufbereiten“: Schleifen oder Polieren der Abdeckscheibe ist im Straßenverkehr nicht zulässig (siehe `scheinwerferaufbereitung` in site.ts).
    { id: "scheinwerfer", label: "Scheinwerfer prüfen", text: "", preisEur: null },
  ],
  extras: [
    { id: "tierhaare", titel: "Tierhaare entfernen", text: "Haare aus Polstern, Teppichen und Kofferraum holen." },
    { id: "geruch", titel: "Ozonbehandlung", text: "Behandlung gegen Gerüche im Innenraum." },
    { id: "dachhimmel", titel: "Dachhimmel reinigen", text: "Flecken und Grauschleier entfernen, soweit das Material es zulässt." },
    { id: "lederpflege", titel: "Lederpflege", text: "Leder tief reinigen und imprägnieren." },
    { id: "lederfarbe", titel: "Leder-Farbauffrischung", text: "Frischt die vorhandene Farbe auf. Kein neuer Farbton." },
    { id: "kunststoffpflege", titel: "Kunststoffpflege", text: "Kunststoffe im Innenraum pflegen." },
    { id: "alcantara", titel: "Alcantara reinigen", text: "Schonende Reinigung der Alcantara-Flächen." },
    { id: "glas", titel: "Scheiben versiegeln", text: "Regen perlt besser ab." },
    { id: "felgen_ceramic", titel: "Räder abnehmen, Felgen reinigen und versiegeln", text: "Felgen innen und außen tief reinigen, danach versiegeln." },
    { id: "motorraum", titel: "Motorraum reinigen", text: "Schonende Reinigung mit anschließender Kunststoffpflege." },
    { id: "lederreparatur", titel: "Lederreparatur", text: "Risse, Brandlöcher und kleine Löcher. Ob es geht, sehen wir am Auto." },
    { id: "textilreparatur", titel: "Textilreparatur", text: "Sitz, Teppich oder Dachhimmel, wenn das Gewebe geeignet ist." },
    { id: "klavierlack", titel: "Klavierlack innen polieren", text: "Feine Kratzer auf glänzenden Zierteilen. Den Preis nennen wir, wenn wir die Teile gesehen haben." },
    { id: "cabrio_reinigung", titel: "Verdeck reinigen", text: "Stoffverdeck schonend reinigen." },
    { id: "cabrio_impraegnierung", titel: "Verdeck imprägnieren", text: "Damit Regen vom Stoff abperlt. Vorher muss das Verdeck sauber sein." },
  ],
  ziele: [
    { id: "alltag", titel: "Sauber für den Alltag", text: "Innen und außen gründlich sauber." },
    { id: "lackglanz", titel: "Mehr Glanz", text: "Innen tief gereinigt, Lack poliert und mit Wachs geschützt." },
    { id: "schutz", titel: "Lack mit Keramik schützen", text: "Lack polieren und danach versiegeln." },
    { id: "wie_neu", titel: "Rundum wie neu", text: "Alles in einem: Keramik, Innenraum, Räder und Glas." },
    { id: "verkauf", titel: "Verkauf vorbereiten", text: "Ein gepflegter Eindruck für den Käufer." },
    { id: "leasing", titel: "Leasingrückgabe", text: `Wir prüfen dein Auto vor der Rückgabe. ${leasingLimit}` },
  ],
  empfehlungen: [
    { id: "leasing", paket: "signature", wenn: { ziel: ["leasing"] }, titel: "Empfehlung für deine Leasingrückgabe", text: `Tiefenreinigung, Politur und Wachs. Wir prüfen dein Auto vor der Rückgabe mit dir, damit du möglichst wenig nachzahlst. ${leasingLimit}` },
    { id: "alles", paket: "high_end", wenn: { ziel: ["wie_neu"] }, titel: "Unsere Empfehlung", text: "Weil du alles auf einmal willst. Hier kostet dein Zustand nichts extra." },
    { id: "keramik", paket: "ceramic", wenn: { ziel: ["schutz"] }, titel: "Unsere Empfehlung", text: "Weil wir deinen Lack erst polieren und dann mit Keramik versiegeln." },
    { id: "glanz-spuren", paket: "signature", wenn: { ziel: ["lackglanz"], lack: ["mittel", "stark"] }, titel: "Unsere Empfehlung", text: "Weil dein Lack Spuren hat und die Politur ihn wieder glänzen lässt." },
    { id: "glanz", paket: "signature", wenn: { ziel: ["lackglanz"] }, titel: "Unsere Empfehlung", text: "Weil die Politur deinem Lack mehr Glanz gibt." },
    { id: "verkauf-lack", paket: "signature", wenn: { ziel: ["verkauf"], lack: ["mittel", "stark"] }, titel: "Unsere Empfehlung", text: "Weil dein Lack Spuren hat, die ein Käufer sofort sieht." },
    { id: "verkauf-innen", paket: "signature", wenn: { ziel: ["verkauf"], innen: ["mittel", "stark"] }, titel: "Unsere Empfehlung", text: "Weil dein Innenraum eine Tiefenreinigung braucht, bevor ein Käufer einsteigt." },
    { id: "alltag", paket: "classic", wenn: {}, titel: "Unsere Empfehlung", text: "Weil eine gründliche Reinigung innen und außen für dein Ziel reicht." },
  ],
  begutachtung: { luxusMarken: LUXUS_MARKEN, oldtimerJahre: 30 },
  upgradeBisEur: 100,
  holBring: { pakete: ["signature", "ceramic", "high_end"], text: "Den Hol- und Bringservice gibt es ab Signature." },
}));
export const KATALOG: Katalog = { preise: PRICE_MODEL_V10 as PriceModel, angebot: ANGEBOT };

/** Zusätze, bei denen der Kunde die Ausführung wählt: je Ausführung eine Karte. */
const AUSFUEHRUNG: Record<string, Record<string, string>> = { glas: { front: "Frontscheibe versiegeln", alle: "Alle Scheiben versiegeln" } };
/** Nur für Angebote im Panel, nicht in der Preis-Matrix von Lars (24.12.2026, 02:04 Uhr). */
const NUR_PANEL = ["politur_dreistufig", "polymer"];
/** Zusätze, die es nur mit diesem Sitzbezug gibt. */
const NUR_MATERIAL: Record<string, Auswahl["material"]> = { lederpflege: "leder", lederfarbe: "leder", lederreparatur: "leder", alcantara: "alcantara" };

type Extra = PriceModel["extras"][string];
const extraVon = (model: PriceModel, key: string): Extra | undefined => (Object.hasOwn(model.extras, key) ? model.extras[key as keyof PriceModel["extras"]] as Extra : undefined);
/** Gibt es den Zusatz für dieses Paket und dieses Auto? */
const gibtEs = (key: string, extra: Extra, a: Auswahl, paket: PaketKey, angebot: Angebot) =>
  angebot.extras.some((x) => x.id === key) && !NUR_PANEL.includes(key) && (!extra.onlyFor || extra.onlyFor.includes(paket)) && (!NUR_MATERIAL[key] || NUR_MATERIAL[key] === a.material) && (!key.startsWith("cabrio_") || a.aufbau === "cabrio");

/** Zusätze aus den Zustandsangaben: Kennung, Grund und, wo es fachlich nicht anders geht, warum er dazugehört. */
export function zustandZusaetze(a: Auswahl): { key: string; weil: string; zwingend: string | null }[] {
  return [
    ...(a.tierhaare ? [{ key: "tierhaare", weil: "Wegen deiner Angabe: Tierhaare im Auto.", zwingend: a.tierhaare === "stark" ? "Gehört dazu: Erst wenn die Haare raus sind, können wir Polster und Teppiche reinigen." : null }] : []),
    ...(a.geruch ? [{ key: "geruch", weil: "Wegen deiner Angabe: Der Geruch bleibt nach dem Lüften.", zwingend: null }] : []),
    ...(a.dachhimmel
      ? [{
          key: "dachhimmel",
          weil: a.dachhimmel === "stark" ? "Wegen deiner Angabe: Der Dachhimmel ist stark verschmutzt." : a.dachhimmel === "flecken" ? "Wegen deiner Angabe: Flecken am Dachhimmel." : "Wegen deiner Angabe: Grauschleier am Dachhimmel.",
          zwingend: a.geruch === "stark" && a.extras.geruch !== false ? "Gehört dazu: Starker Geruch sitzt auch im Dachhimmel und kommt sonst zurück." : null,
        }]
      : []),
  ];
}
/** Sonderleistungen, die zu den Angaben passen. Nur ein Hinweis, nie automatisch in der Summe. */
function passtDazu(a: Auswahl, key: string): string | null {
  if (key === "lederpflege" && a.sitze !== "leicht") return "Passt zu deinen Angaben: Dein Leder hat Gebrauchsspuren.";
  if (key === "alcantara" && a.sitze !== "leicht") return "Passt zu deinen Angaben: Deine Alcantara-Sitze haben Flecken.";
  return null;
}
/** Stufe eines Zusatzes: aus dem Zustand oder vom Kunden gewählt, sonst null. */
function stufeVon(a: Auswahl, key: string, extra: Extra): string | null {
  if (!extra.stages) return null;
  const stufe = AUSFUEHRUNG[key] ? a.extras[key] : (a as unknown as Record<string, unknown>)[key];
  return typeof stufe === "string" && Object.hasOwn(extra.stages, stufe) ? stufe : null;
}
/** Aktive Zusätze für ein Paket: vom Zustand vorgegeben oder selbst gewählt. Was es für Paket oder Auto nicht gibt, fällt weg. */
function aktiveExtras(a: Auswahl, paket: PaketKey, kat: Katalog): Record<string, string | boolean> {
  const vorgabe = new Map(zustandZusaetze(a).map((z) => [z.key, z]));
  const aktiv: Record<string, string | boolean> = {};
  for (const { id: key } of kat.angebot.extras) {
    const extra = extraVon(kat.preise, key);
    if (!extra || !gibtEs(key, extra, a, paket, kat.angebot)) continue;
    const z = vorgabe.get(key);
    if (!(z?.zwingend || (a.extras[key] ?? Boolean(z)))) continue;
    const stufe = stufeVon(a, key, extra);
    if (extra.stages && !stufe) continue;
    aktiv[key] = stufe ?? true;
  }
  return aktiv;
}

const STUFEN: ZustandStufe[] = ["leicht", "mittel", "stark", "katastrophal"];
const hoeher = (x: ZustandStufe, y: ZustandStufe) => (STUFEN.indexOf(y) > STUFEN.indexOf(x) ? y : x);
/** Preis eines Pakets für dieses Auto. Innenraum und Sitze sind ein Arbeitsgang: Es zählt die höhere Stufe. */
function rechne(a: Auswahl, paket: PaketKey, kat: Katalog, extras = aktiveExtras(a, paket, kat)): QuoteV10 {
  const model = kat.preise;
  return quoteV10({
    package: paket,
    vehicleClass: a.fahrzeug,
    innen: hoeher(a.innen, a.sitze),
    aussen: a.aussen,
    lack: a.lack === "katastrophal" || (model.packages[paket].lackSurcharge && a.lack !== "unsicher") ? a.lack : "leicht",
    extras,
  }, model);
}

const paketTitel = (paket: PaketKey, kat: Katalog) => kat.angebot.pakete.find((p) => p.id === paket)?.titel ?? kat.preise.packages[paket].label;

/** Eine klare Empfehlung aus Ziel und Zustand, mit Grund. Regeln aus dem Panel. Gewählte Sonderleistungen ändern sie nicht, dafür gibt es `upgrade`. */
export function empfehlung(a: Auswahl, { angebot }: Katalog): { paket: PaketKey; titel: string; grund: string } {
  // Innenraum und Sitze sind ein Arbeitsgang, es zählt die höhere Stufe.
  const angaben = { ...a, innen: hoeher(a.innen, a.sitze) } as unknown as Record<string, unknown>;
  const regel = angebot.empfehlungen.find(
    (x) => angebot.pakete.some((p) => p.id === x.paket) && Object.entries(x.wenn).every(([feld, werte]) => werte.includes(String(angaben[feld] || "keine"))),
  );
  return regel ? { paket: regel.paket, titel: regel.titel, grund: regel.text } : { paket: angebot.pakete[0].id, titel: "Unsere Empfehlung", grund: "" };
}
/** Das geltende Paket: selbst gewählt, sonst empfohlen. */
export const paketVon = (a: Auswahl, kat: Katalog): PaketKey => (kat.angebot.pakete.some((p) => p.id === a.paket) ? a.paket! : empfehlung(a, kat).paket);

/** Lohnt sich ein größeres Paket? Viele Zusätze stapeln wir nicht still, sondern sagen es. */
export function upgrade(a: Auswahl, kat: Katalog): { paket: PaketKey; titel: string; text: string } | null {
  const jetzt = rechne(a, paketVon(a, kat), kat).totalEur;
  const basis = (id: PaketKey) => kat.preise.packages[id].basePriceEur;
  if (jetzt === null) return null;
  const groesser = kat.angebot.pakete.filter((p) => basis(p.id) > basis(paketVon(a, kat))).sort((x, y) => basis(y.id) - basis(x.id));
  for (const p of groesser) {
    const dort = rechne(a, p.id, kat).totalEur;
    if (dort === null || dort - jetzt > kat.angebot.upgradeBisEur) continue;
    const mehr = dort - jetzt;
    return { paket: p.id, titel: p.titel, text: `${p.titel} kostet für dein Auto ${euro(dort)}, ${mehr > 0 ? `nur ${euro(mehr)} mehr` : mehr < 0 ? `${euro(-mehr)} weniger` : "genauso viel"}. ${p.text}` };
  }
  return null;
}

/** Hol- und Bringservice gibt es nur für die Pakete aus dem Panel (Lars, 24.12.2026: ab Signature). */
export const mitAbholung = (a: Auswahl, kat: Katalog) => kat.angebot.holBring.pakete.includes(paketVon(a, kat));
/** Gewählter Abholort. Passt das Paket nicht dazu, bringt der Kunde sein Auto selbst. */
export const abholungVon = (a: Auswahl, kat: Katalog) => (mitAbholung(a, kat) ? a.abholung : "");

const EXPRESS_GROESSE: Record<string, ExpressGroesse> = { kleinwagen: "kompakt", kompakt: "kompakt", mittelklasse: "suv", van_transporter: "transporter" };
export type ExpressKarte = { id: string; titel: string; text: string; preisText: string; whatsapp: string };
/** Express füllt spontan freie Lücken und passt nur bei normalem Zustand. Sonst bleibt es bei den Paketen. */
export function expressKarten(a: Auswahl, { angebot }: Katalog): ExpressKarte[] {
  const groesse = EXPRESS_GROESSE[a.fahrzeug];
  const normal = a.innen === "leicht" && a.sitze === "leicht" && a.aussen === "leicht" && !a.tierhaare && !a.geruch && !a.dachhimmel && a.lack !== "stark" && a.lack !== "katastrophal";
  if (!groesse || !normal) return [];
  return angebot.express.map((x) => ({
    id: x.id, titel: x.label, text: x.text, preisText: euro(x.preise[groesse]),
    whatsapp: `${site.whatsappHref}&text=${encodeURIComponent(`Hallo White-Gloss, ich hätte gern „${x.label}“ für ${euro(x.preise[groesse])}. Mein Auto: ${a.marke.trim()} ${a.modell.trim()}, Baujahr ${a.baujahr}. Wann habt ihr spontan eine freie Lücke?`)}`,
  }));
}

/** Zusatz an- oder abwählen. Bei einer Ausführung hat der Schlüssel die Form „glas:front“. */
export function schalte(a: Auswahl, key: string, an: boolean): Auswahl {
  const [id, ausfuehrung] = key.split(":");
  return { ...a, extras: { ...a.extras, [id]: an && ausfuehrung ? ausfuehrung : an } };
}
/** Antwort eintragen. Eine neue Angabe zum selben Zusatz hebt die alte Entscheidung auf. */
export function beantworte(a: Auswahl, key: ZustandKey, wert: string): Auswahl {
  const extras = { ...a.extras };
  if (a[key] !== wert) for (const id of key === "material" || key === "sitze" ? Object.keys(NUR_MATERIAL) : [key]) delete extras[id];
  return { ...a, [key]: wert, extras } as Auswahl;
}

/**
 * Was die Seite fest braucht: alle Pakete, die Klassen aller Aufbauten samt Luxus und jede Stufe der Zustandsfragen.
 * Ergebnis: Kennungen der fehlenden Einträge, leer = passt. Weitere Zusätze gehen nur ohne Stufen, dafür fehlt sonst die Frage.
 */
export function fehltImKonfigurator(model: PriceModel): string[] {
  const klassen = new Set([...AUFBAUTEN.map((x) => x.klasse), "luxus"]);
  return [
    ...ANGEBOT.pakete.map((p) => p.id).filter((key) => !Object.hasOwn(model.packages, key)).map((key) => `paket:${key}`),
    ...[...klassen].filter((key) => !Object.hasOwn(model.vehicleClasses, key)).map((key) => `klasse:${key}`),
    ...Object.entries(FESTE_STUFEN).flatMap(([key, stufen]) => stufen.filter((stufe) => !Object.hasOwn(extraVon(model, key)?.stages ?? {}, stufe)).map((stufe) => `extra:${key}:${stufe}`)),
    ...Object.keys(model.extras).filter((key) => !NUR_PANEL.includes(key) && extraVon(model, key)?.stages && !Object.hasOwn(FESTE_STUFEN, key)).map((key) => `frage:${key}`),
  ];
}
/** Stufen, die das Preismodell für die Zustandsfragen haben muss (gleiche Liste wie im Panel). */
const FESTE_STUFEN: Record<string, string[]> = {
  tierhaare: ["leicht", "mittel", "stark"],
  geruch: ["leicht", "deutlich", "stark"],
  dachhimmel: ["leicht", "flecken", "stark"],
  glas: ["front", "alle"],
};

/** Orte mit kostenlosem Hol- und Bringservice (aus `src/data/site.ts`). */
export const ABHOL_ORTE = priced(() => cities
  .filter((city) => cityPickupFee(city) === 0)
  .map((city) => ({ slug: city.slug, name: city.name, kostenlos: true as const })));
export const ABHOL_HINWEIS = pickupAddressNote;


/** Fehler im Angebot aus dem Panel: Verweise, die das Preismodell oder die Seite nicht kennt. Leer = passt. */
export function fehltImAngebot(angebot: Angebot, model: PriceModel): string[] {
  const bekannt = new Set<string>(ANGEBOT.pakete.map((p) => p.id));
  const pakete = [...angebot.pakete.map((p) => p.id), ...angebot.holBring.pakete, ...angebot.empfehlungen.map((x) => x.paket)];
  return [
    ...(angebot.pakete.length ? [] : ["paket"]),
    ...(angebot.ziele.length ? [] : ["ziel"]),
    ...angebot.ziele.filter((z) => !ANGEBOT.ziele.some((x) => x.id === z.id)).map((z) => `ziel:${z.id}`),
    ...pakete.filter((id) => !bekannt.has(id) || !Object.hasOwn(model.packages, id)).map((id) => `paket:${id}`),
    ...angebot.extras.filter((x) => !Object.hasOwn(model.extras, x.id)).map((x) => `extra:${x.id}`),
  ];
}

const euro = (n: number): string => `${n.toLocaleString("de-DE")} €`;
export const NACH_BEGUTACHTUNG = "Preis nach Begutachtung";

/** Betrag einer Zeile. Dieselbe Funktion füllt Karte und Preisbox, deshalb steht überall derselbe Text. */
const zeilenText = (z: CustomerLineV10) =>
  z.included ? "inklusive" : z.onRequest ? "nach Prüfung" : z.eur < 0 ? `−${euro(-z.eur)}` : z.maxAmount ? "im Höchstbetrag" : z.eur === 0 ? "ohne Aufpreis" : `${z.guide ? "Richtwert " : z.from ? "ab " : ""}${euro(z.eur)}`;
/** Den Lack sehen wir erst am Auto: „unsicher“ und stark bleiben ein Richtwert, wenn wir ihn im Paket polieren. */
const istRichtwert = (a: Auswahl, paket: PaketKey, kat: Katalog, q: QuoteV10) =>
  q.guideValue || (kat.preise.packages[paket].lackSurcharge && (a.lack === "unsicher" || a.lack === "stark"));
const gesamtText = (a: Auswahl, paket: PaketKey, kat: Katalog, q: QuoteV10) =>
  q.totalEur === null ? NACH_BEGUTACHTUNG : `${istRichtwert(a, paket, kat, q) ? "Richtwert " : q.fromPrice ? "ab " : ""}${euro(q.totalEur)}`;
const ZUSTAND_NAME: Record<string, string> = {
  "innen:mittel": "Innen sichtbar verschmutzt", "innen:stark": "Innen stark verschmutzt",
  "aussen:mittel": "Außen hartnäckiger Schmutz", "aussen:stark": "Außen starke Ablagerungen",
  "lack:mittel": "Lack mit Waschspuren", "lack:stark": "Lack stark beansprucht",
};

/** Partnerleistungen kosten nach Prüfung, außer im Panel steht ein Ab-Preis. Sie zählen nie in der Summe. */
export const partnerPreis = (p: Angebot["partner"][number]) => (p.preisEur === null ? "auf Anfrage" : `ab ${euro(p.preisEur)}, auf Anfrage`);
const zusatzTitel = (key: string, kat: Katalog) => kat.angebot.extras.find((x) => x.id === key)?.titel ?? extraVon(kat.preise, key)?.label ?? key;

export type PreisZeile = { key: string; label: string; betrag: string };
export type Zusammenfassung = {
  paket: PaketKey;
  /** Kein Festpreis: Wir sehen uns das Auto an und nennen dann den Preis. */
  rueckruf: boolean;
  preisEur: number | null;
  preisText: string;
  /** Zeilen der Preisbox. Jeder Betrag ist derselbe wie auf der Karte, alle zusammen ergeben genau den Endpreis. */
  posten: PreisZeile[];
  /** Partnerleistungen, nicht in der Summe. */
  anfrage: PreisZeile[];
  /** Kennungen der gewählten Zusätze. */
  extras: string[];
  hinweise: string[];
};

export function zusammenfassung(a: Auswahl, kat: Katalog): Zusammenfassung {
  const paket = paketVon(a, kat);
  const extras = aktiveExtras(a, paket, kat);
  const q = rechne(a, paket, kat, extras);
  const rueckruf = q.status !== "price" || q.totalEur === null;
  const pkg = kat.preise.packages[paket];
  const lackSpuren = a.lack === "mittel" || a.lack === "stark";
  const name = (key: string) => {
    const stufe = key === "innen" ? hoeher(a.innen, a.sitze) : a[key as "aussen" | "lack"];
    return ZUSTAND_NAME[`${key}:${stufe}`] ?? AUSFUEHRUNG[key]?.[String(extras[key])] ?? zusatzTitel(key, kat);
  };
  return {
    paket,
    rueckruf,
    preisEur: rueckruf ? null : q.totalEur,
    preisText: gesamtText(a, paket, kat, q),
    posten: rueckruf
      ? [{ key: "paket", label: paketTitel(paket, kat), betrag: "nach Begutachtung" }, ...Object.keys(extras).map((key) => ({ key, label: name(key), betrag: "nach Begutachtung" }))]
      : q.customerLines.map((z) => ({ key: z.key, label: z.key === "paket" ? paketTitel(paket, kat) : z.key.startsWith("hoechstbetrag_") ? z.label : name(z.key), betrag: zeilenText(z) })),
    anfrage: kat.angebot.partner.filter((p) => a.partner.includes(p.id)).map((p) => ({ key: p.id, label: `${p.label} (Meister-Partner)`, betrag: partnerPreis(p) })),
    extras: Object.keys(extras),
    hinweise: rueckruf
      ? [
          "Wir sehen uns dein Auto persönlich an und nennen dir danach den Preis.",
          ...([a.innen, a.aussen, a.lack].includes("katastrophal") ? ["Wir holen das Beste heraus, aber es wird kein Neuwagen. Welche Spuren bleiben, besprechen wir vorher mit dir."] : []),
        ]
      : [
          ...(istRichtwert(a, paket, kat, q) ? ["Richtwert: Den verbindlichen Preis nennen wir nach der Prüfung deines Autos."] : []),
          ...(q.maxAmount ? ["Alcantara und Dachhimmel betreffen dieselbe Fläche. Du zahlst nur den höheren Betrag."] : []),
          ...(q.customerLines.some((z) => z.onRequest) ? ["„Nach Prüfung“ steht nicht in der Summe. Den Preis nennen wir dir vorher."] : []),
          ...(lackSpuren && paket === "classic" ? ["Classic enthält keine Politur. Spuren im Lack bleiben."] : []),
          ...(a.ziel === "leasing" ? [leasingLimit] : []),
          ...(a.lack === "stark" && pkg.lackSurcharge ? ["Tiefe Kratzer, Steinschläge und Lackschäden lassen sich nicht wegpolieren. Ist der Lack zu dünn, polieren wir nur schonend."] : []),
        ],
  };
}

export type PaketKarte = { key: PaketKey; titel: string; text: string; punkte: string[]; garantie: string | null; preisText: string; zusammensetzung: string; empfohlen: boolean; marke: string; grund: string | null; gewaehlt: boolean };
/** Woraus der Preis auf der Karte besteht, in einem Satz. */
function zusammensetzung(q: QuoteV10): string {
  if (q.totalEur === null) return "";
  const paket = q.customerLines[0].eur;
  const dazu = q.totalEur - paket;
  if (dazu > 0) return `Paket ${euro(paket)} plus ${euro(dazu)} für Zustand und Zusätze`;
  return q.customerLines.some((z) => z.included) ? "Dein Zustand ist im Preis enthalten" : "";
}
/** Alle Pakete mit dem Gesamtpreis für genau dieses Auto samt Zustand und Zusätzen, gleich gerechnet wie die Preisbox. */
export function paketKarten(a: Auswahl, kat: Katalog, inhalte: Inhalte = {}): PaketKarte[] {
  const rat = empfehlung(a, kat);
  const gewaehlt = paketVon(a, kat);
  return kat.angebot.pakete.map(({ id: key, titel, text, enthalten, standzeit, garantie }) => {
    const q = rechne(a, key, kat);
    return {
      key,
      titel,
      text: inhalte[`paket:${key}`]?.text ?? text,
      punkte: [
        ...enthalten,
        ...(standzeit ? [`Standzeit der Keramik: ${standzeit}`] : []),
        ...(kat.angebot.holBring.pakete.includes(key) ? [`Hol- und Bringservice: in ${freePickupWord} Orten kostenlos, sonst Preis nach Entfernung`] : []),
      ],
      garantie,
      preisText: gesamtText(a, key, kat, q),
      zusammensetzung: zusammensetzung(q),
      empfohlen: rat.paket === key,
      marke: rat.paket === key ? rat.titel : "Deine Wahl",
      grund: rat.paket === key && rat.grund ? rat.grund : null,
      gewaehlt: gewaehlt === key,
    };
  });
}

export type ZusatzKarte = {
  /** Kennung des Zusatzes, bei einer Ausführung „glas:front“. */
  key: string;
  titel: string;
  text: string;
  preisText: string;
  an: boolean;
  /** Grund aus den Zustandsangaben, sonst null. */
  weil: string | null;
  /** Fachlich nötig: nicht abwählbar, mit Begründung. */
  zwingend: string | null;
  /** Freiwillig, passt aber zu den Angaben. */
  passt: string | null;
  inklusive: boolean;
};
/** Zusätze für das geltende Paket. `weil` gesetzt: aus dem Zustand, steht oben. Die übrigen sind freiwillig, Passendes zuerst. */
export function zusatzKarten(a: Auswahl, kat: Katalog, inhalte: Inhalte = {}): ZusatzKarte[] {
  const paket = paketVon(a, kat);
  const aktiv = aktiveExtras(a, paket, kat);
  const vorgabe = new Map(zustandZusaetze(a).map((z) => [z.key, z]));
  const karten = kat.angebot.extras.flatMap(({ id, titel, text }) => {
    const extra = extraVon(kat.preise, id);
    if (!extra || !gibtEs(id, extra, a, paket, kat.angebot)) return [];
    const z = vorgabe.get(id);
    const inklusive = extra.includedIn?.includes(paket) === true;
    const gewaehlt = AUSFUEHRUNG[id] ? Object.keys(AUSFUEHRUNG[id]) : [stufeVon(a, id, extra)];
    // Zustands-Zusätze mit Stufen gibt es nur, wenn der Kunde eine angegeben hat.
    if (extra.stages && !AUSFUEHRUNG[id] && !z) return [];
    return (inklusive ? gewaehlt.slice(-1) : gewaehlt).map((stufe): ZusatzKarte => {
      const zeile = rechne(a, paket, kat, { ...aktiv, [id]: stufe ?? true }).customerLines.find((x) => x.key === id);
      return {
        key: AUSFUEHRUNG[id] ? `${id}:${stufe}` : id,
        titel: AUSFUEHRUNG[id]?.[stufe!] ?? titel,
        text: inhalte[`extra:${id}`]?.text ?? text,
        preisText: inklusive ? "inklusive" : zeile ? zeilenText(zeile) : "nach Begutachtung",
        an: AUSFUEHRUNG[id] ? aktiv[id] === stufe : Object.hasOwn(aktiv, id),
        weil: z?.weil ?? null,
        zwingend: z?.zwingend ?? null,
        passt: passtDazu(a, id),
        inklusive,
      };
    });
  });
  return karten.sort((x, y) => Number(Boolean(y.passt)) - Number(Boolean(x.passt)));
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
export const bringtNach = (a: Pick<Auswahl, "abholung" | "annahme">): AnnahmeKey | null => (a.abholung === "" ? a.annahme : null);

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

/** Alles, was der Betreiber für den Auftrag wissen muss, in lesbaren Zeilen (Grenze im Panel: 2600 Zeichen, die Nachricht hat höchstens 1500). */
function anfrageText(a: Auswahl, k: Kontakt, s: Zusammenfassung, kat: Katalog, ortName: string | undefined, heute: Date) {
  const zustand = ZUSTAND_ZEILEN.map((zeile) => zeileFuer(zeile, a)).map((z) => `${z.titel} ${(z.optionen.find((o) => o.key === a[z.key]) ?? z.optionen[0]).titel}`);
  const rat = empfehlung(a, kat).paket;
  const abgewaehlt = zustandZusaetze(a).filter((z) => !s.extras.includes(z.key) && kat.angebot.extras.some((x) => x.id === z.key)).map((z) => zusatzTitel(z.key, kat));
  const grund = begutachtung(a, kat.angebot, heute);
  const abholung = abholungVon(a, kat);
  return [
    "Anfrage aus dem Preis-Konfigurator",
    `Fahrzeug: ${a.marke.trim()} ${a.modell.trim()}, Baujahr ${a.baujahr}, ${AUFBAUTEN.find((x) => x.key === a.aufbau)?.titel}${grund === "luxus" ? " (Luxusfahrzeug)" : grund === "oldtimer" && a.aufbau !== "oldtimer" ? " (Oldtimer)" : ""}`,
    `Zustand: ${zustand.join(", ")}`,
    `Ziel: ${kat.angebot.ziele.find((z) => z.id === a.ziel)?.titel}`,
    `Paket: ${paketTitel(s.paket, kat)}${rat === s.paket ? " (empfohlen)" : ` (empfohlen war ${paketTitel(rat, kat)})`}`,
    `Preis laut Konfigurator: ${s.preisText}`,
    s.rueckruf ? "Bitte zurückrufen und den Preis nach der Begutachtung nennen." : "",
    `Leistungen: ${s.posten.map((z) => (s.rueckruf ? z.label : `${z.label} ${z.betrag}`)).join("; ")}`,
    abgewaehlt.length ? `Vom Kunden abgewählt: ${abgewaehlt.join(", ")}` : "",
    s.anfrage.length ? `Partnerleistungen auf Anfrage: ${kat.angebot.partner.filter((p) => a.partner.includes(p.id)).map((p) => p.label).join(", ")}` : "",
    abholung === "andere"
      ? "Hol- und Bringservice: anderer Ort, Preis nach Entfernung"
      : ortName
        ? `Hol- und Bringservice: ${ortName} (kostenlos)`
        : `Selbst bringen: ${ANNAHME_ORTE.find((o) => o.key === a.annahme)?.titel}`,
    k.nachricht.trim() ? `Nachricht: ${k.nachricht.trim()}` : "",
  ].filter(Boolean).join("\n");
}

export function pruefeAnfrage(raw: unknown, kat: Katalog, heute = new Date()) {
  need(keys(raw, ["auswahl", "kennung", "kontakt", "website"]), "Unbekannter Aufbau.");
  const { auswahl: roh, kennung, kontakt: k, website } = raw as KonfiguratorAnfrage;
  need(kurz(website, 200) && website.trim() === "", "Anfrage abgelehnt.");
  need(kurz(kennung, 36) && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(kennung), "Anfragekennung fehlt.");
  need(keys(roh, Object.keys(STARTAUSWAHL)), "Unbekannte Auswahl.");
  need(AUFBAUTEN.some((x) => x.key === roh.aufbau), "Unbekannter Aufbau.");
  need([roh.marke, roh.modell, roh.baujahr].every((x) => typeof x === "string") && typeof roh.luxus === "boolean", "Angaben zum Auto fehlen.");
  const autoFehler = fahrzeugFehler(roh, heute);
  need(!autoFehler, autoFehler?.text ?? "");
  // Die Preisklasse bestimmt immer der Server, nie der Browser.
  const a: Auswahl = { ...roh, fahrzeug: fahrzeugKlasse(roh, kat.angebot, heute) };
  need(ANNAHME_ORTE.some((o) => o.key === a.annahme), "Unbekannter Annahmeort.");
  for (const z of ZUSTAND_ZEILEN) need(z.optionen.some((o) => o.key === a[z.key]), `Unbekannte Antwort bei ${z.titel}.`);
  need(kat.angebot.ziele.some((z) => z.id === a.ziel), "Ziel fehlt.");
  need(a.paket === null || kat.angebot.pakete.some((p) => p.id === a.paket), "Unbekanntes Paket.");
  need(
    a.extras && typeof a.extras === "object" && !Array.isArray(a.extras) && Object.entries(a.extras).every(([key, an]) => Object.hasOwn(kat.preise.extras, key) && (typeof an === "boolean" || (typeof an === "string" && Object.hasOwn(AUSFUEHRUNG[key] ?? {}, an)))),
    "Unbekannte Leistung.",
  );
  need(
    Array.isArray(a.partner) && new Set(a.partner).size === a.partner.length && a.partner.every((key) => kat.angebot.partner.some((x) => x.id === key)),
    "Unbekannte Partnerleistung.",
  );
  need(a.abholung === "" || a.abholung === "andere" || ABHOL_ORTE.some((o) => o.slug === a.abholung), "Unbekannter Abholort.");
  need(keys(k, ["name", "email", "telefon", "nachricht", "wunschtag", "datenschutz"]), "Unbekannte Kontaktangaben.");
  need(kurz(k.name, 200) && kurz(k.email, 200) && kurz(k.telefon, 60) && kurz(k.nachricht, 1500) && kurz(k.wunschtag, 10), "Angabe zu lang.");
  const s = zusammenfassung(a, kat);
  const abholung = abholungVon(a, kat);
  const fehler = kontaktFehler(k, heute, bringtNach({ ...a, abholung }), s.rueckruf);
  need(!fehler, fehler?.text ?? "");
  const ort = ABHOL_ORTE.find((o) => o.slug === abholung);
  return {
    kennung,
    preisEur: s.preisEur,
    zusammenfassung: s,
    /** Nur die Angaben des Kunden, ohne Preis: Eine Wiederholung nach einer Preisänderung bleibt dieselbe Anfrage. */
    angaben: {
      auswahl: { ...a, abholung, partner: [...a.partner].sort(), paket: s.paket, extras: Object.fromEntries(Object.entries(a.extras).sort(([x], [y]) => (x < y ? -1 : 1))) },
      kontakt: { name: k.name.trim(), email: k.email.trim(), telefon: k.telefon.trim(), nachricht: k.nachricht.trim(), wunschtag: k.wunschtag },
    },
    inquiry: {
      customer_name: k.name.trim(),
      email: k.email.trim(),
      phone: k.telefon.trim(),
      vehicle_make: a.marke.trim(),
      vehicle_model: a.modell.trim(),
      package_id: s.paket,
      class_id: a.fahrzeug,
      extra_ids: s.extras,
      city_slug: ort?.slug ?? "",
      note: anfrageText(a, k, s, kat, ort?.name, heute),
      total_cents: (s.preisEur ?? 0) * 100,
      preferred_date: k.wunschtag,
      pickup_requested: abholung !== "",
    },
  };
}
export type GepruefteAnfrage = ReturnType<typeof pruefeAnfrage>;
