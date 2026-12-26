import { PRICE_MODEL_V10, quoteV10, type CustomerLineV10, type QuoteV10 } from "./price-engine-v10.mjs";
import { ANGEBOT_V10, empfehle, expressMoeglich, expressPreis, holBringMoeglich } from "./konfigurator-angebot.mjs";
import { ausfuehrungen, erkenneFahrzeug, normal, nenntCabrio, type Aufbau, type Ausfuehrungen, type Erkennung } from "./fahrzeugerkennung.mjs";
import { feiertag } from "./feiertage.mjs";
import { priced } from "../data/prices.ts";
import { cities, cityPickupFee, freePickupWord, leasingLimit, pickupAddressNote, site } from "../data/site.ts";
import { lossburgAddressLabel, lossburgLocation } from "../data/home-location.ts";
import type { AngebotFahrzeug } from "./konfigurator-angebot.mjs";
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
  begutachtung: { luxusMarken: string[]; oldtimerJahre: number; abEur?: number };
  /** Bis zu diesem Aufpreis weisen wir auf das größere Paket hin. */
  upgradeBisEur: number;
  /** Pakete mit Hol- und Bringservice. */
  holBring: { pakete: PaketKey[]; text: string };
  /**
   * Alle Fahrzeuge mit Größe und Baujahren, aus dem Panel oder der eingebauten Liste (`mitFahrzeugliste` auf dem Server).
   * Im eingebauten `ANGEBOT` ist sie leer, damit sie nicht im Startpaket jeder Seite liegt.
   */
  fahrzeuge?: readonly AngebotFahrzeug[];
};
export type Katalog = { preise: PriceModel; angebot: Angebot };
export type Stufe = "leicht" | "mittel" | "stark";
/** „katastrophal“: Das schätzt niemand online ein. Immer persönliche Begutachtung, kein Preis. */
export type ZustandStufe = Stufe | "katastrophal";
/** „unsicher“: Der Kunde kann den Lack nicht einschätzen. Wir rechnen ohne Aufschlag und nennen den Preis als Richtwert. */
export type LackWahl = ZustandStufe | "unsicher";
export type PaketKey = "classic" | "signature" | "ceramic" | "high_end";
/** „cabrio“ schicken nur noch Seiten, die vor dem 25.12.2026 geladen wurden. */
export type AufbauKey = Aufbau | "cabrio" | "oldtimer";
export type AnnahmeKey = "horb" | "lossburg";
export type ZielKey = "alltag" | "wie_neu" | "lackglanz" | "schutz" | "leasing" | "verkauf";
export type Auswahl = {
  /** Größe des Autos, aus Marke, Modell und Baujahr erkannt (`mitAuto`). Nur bei einem Auto, das nicht in der Liste steht, wählt sie der Kunde. */
  aufbau: AufbauKey;
  /** Preisklasse, immer aus `fahrzeugKlasse` (Aufbau, Marke, Modell, Baujahr, Luxus-Schalter). */
  fahrzeug: string;
  marke: string;
  modell: string;
  baujahr: string;
  /** Gewählte Ausführung, wenn der Modellname allein nicht reicht („Astra“ oder „Astra Sports Tourer“). Leer: nicht gefragt oder noch offen. */
  ausfuehrung: string;
  /** Vom Kunden als Luxusauto oder Luxus-Sportwagen angegeben. Zählt nur bei Autos, die wir nicht kennen. */
  luxus: boolean;
  innen: ZustandStufe;
  /** Sitzbezug: ändert den Preis nicht, zeigt aber die passenden Sonderleistungen. */
  material: "" | "stoff" | "leder" | "alcantara" | "gemischt" | "weiss_nicht";
  /** Sitzflecken: zählt über die höhere Stufe aus Innenraum und Sitzen, nie doppelt. */
  sitze: Stufe;
  tierhaare: "" | Stufe;
  geruch: "" | "leicht" | "deutlich" | "stark";
  dachhimmel: "" | "leicht" | "flecken" | "stark";
  aussen: ZustandStufe;
  lack: LackWahl;
  ziel: ZielKey | null;
  /** Selbst gewähltes Paket. `null`: Es gilt die Empfehlung. */
  paket: PaketKey | null;
  /** Entscheidung des Kunden je Zusatz: dazu (true oder gewählte Ausführung, z. B. „front“) oder abgewählt (false). Ohne Eintrag gilt, was der Zustand vorgibt. */
  extras: Record<string, boolean | string>;
  /** Hol- und Bringservice: „“ = Kunde bringt das Auto, „offen“ = gewünscht, aber noch kein Ort gewählt, sonst Ort oder „andere“. */
  abholung: string;
  /** PLZ und Ort, nur bei „andere“. */
  ort: string;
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

/** Der Titel ist immer der Name der Preisklasse: „Kompakt“, „SUV-Limousine“ oder „Van-Transporter“ (Lars, 24.12.2026, 17:11 Uhr). */
export const AUFBAUTEN: { key: AufbauKey; titel: string; beispiel: string; klasse: string }[] = [
  { key: "kleinwagen", titel: "Kompakt", beispiel: "z. B. Fiat 500", klasse: "kompakt" },
  { key: "kompakt", titel: "Kompakt", beispiel: "Kleinwagen und Kompaktwagen, z. B. VW Golf", klasse: "kompakt" },
  { key: "mittelklasse", titel: "SUV-Limousine", beispiel: "Mittelklasse, Kombi, SUV, z. B. VW Tiguan", klasse: "mittelklasse" },
  { key: "limousine", titel: "SUV-Limousine", beispiel: "z. B. BMW 5er", klasse: "mittelklasse" },
  { key: "suv", titel: "SUV-Limousine", beispiel: "Mittelklasse, Kombi, SUV, z. B. VW Tiguan", klasse: "mittelklasse" },
  { key: "cabrio", titel: "SUV-Limousine", beispiel: "Stoff- oder Klappdach", klasse: "mittelklasse" },
  { key: "van", titel: "Van-Transporter", beispiel: "z. B. VW Touran, Caddy, VW Bus", klasse: "van_transporter" },
  { key: "oldtimer", titel: "Oldtimer", beispiel: "Preis nach Prüfung", klasse: "oldtimer" },
];

const wort = (text: string) => text.trim().toLowerCase().replace(/[\s-]+/g, " ");
type AutoName = Pick<Auswahl, "marke" | "modell" | "baujahr"> & Partial<Pick<Auswahl, "ausfuehrung">>;
type AutoAngaben = AutoName & Pick<Auswahl, "aufbau" | "luxus">;
/**
 * Ausführungen zur Wahl (Lars, 25.12.2026, 23:19 Uhr): „Opel Astra 2023“ kann ein Schrägheck oder ein Kombi sein. Null heißt: Der Name reicht.
 * `gewaehlt` ist null, solange der Kunde noch wählen muss. Nennt schon das Modell die Ausführung, fragt die Seite nicht (`genannt`).
 */
export function ausfuehrung(a: AutoName, angebot: Angebot): (Ausfuehrungen & { genannt: boolean }) | null {
  const x = ausfuehrungen(angebot.fahrzeuge ?? [], a.marke, a.modell, { baujahr: a.baujahr, abEur: angebot.begutachtung.abEur });
  return x && { ...x, genannt: x.gewaehlt !== null, gewaehlt: x.gewaehlt ?? x.wahl.find((w) => w.modell === a.ausfuehrung)?.modell ?? null };
}
/** Modell so genau, wie wir es wissen: „Astra Sports Tourer“ statt „Astra“, „320d (3er Touring)“ statt „320d“. */
export function autoModell(a: AutoName, angebot: Angebot): string {
  const modell = a.modell.trim();
  const x = ausfuehrung(a, angebot);
  if (!x || x.genannt || x.gewaehlt === null || x.gewaehlt === x.modell) return modell;
  return normal(modell) === normal(x.modell) ? x.gewaehlt : `${modell} (${x.gewaehlt})`;
}
const erkenne = (a: AutoName, angebot: Angebot) => {
  const x = ausfuehrung(a, angebot);
  return erkenneFahrzeug(angebot.fahrzeuge ?? [], a.marke, x && !x.genannt && x.gewaehlt !== null ? x.gewaehlt : a.modell, { baujahr: a.baujahr, abEur: angebot.begutachtung.abEur });
};
const jahrHeute = (heute: Date) => Number(heuteInDeutschland(heute).slice(0, 4));

/** Warum es für dieses Auto keinen Festpreis gibt, oder null. Oldtimer: eingebaut ab 30 Jahren, wie beim H-Kennzeichen. */
export function begutachtung(a: AutoAngaben, angebot: Angebot, heute = new Date()): "oldtimer" | "luxus" | null {
  const { luxusMarken, oldtimerJahre } = angebot.begutachtung;
  const jahr = Number(a.baujahr);
  if (a.aufbau === "oldtimer" || (jahr > 0 && jahrHeute(heute) - jahr >= oldtimerJahre)) return "oldtimer";
  const marke = wort(a.marke);
  if (a.luxus || luxusMarken.some((x) => marke === x || marke.startsWith(`${x} `))) return "luxus";
  return erkenne(a, angebot).art === "begutachtung" ? "luxus" : null;
}
/** V10-Klasse des Autos. Luxus und Oldtimer führen immer zu „Preis nach Begutachtung“. */
export function fahrzeugKlasse(a: AutoAngaben, angebot: Angebot, heute = new Date()) {
  return begutachtung(a, angebot, heute) ?? AUFBAUTEN.find((x) => x.key === a.aufbau)?.klasse ?? "kompakt";
}
/** Nur bei unbekannten Autos wählt der Kunde eine der drei Fahrzeugarten. Oldtimer erkennen wir am Baujahr. */
const GROESSEN: AufbauKey[] = ["kompakt", "suv", "van"];
/**
 * Was wir über das Auto wissen (Lars, 25.12.2026): Die Größe kommt aus Marke, Modell und Baujahr. `nachfrage` nennt die Fahrzeugarten zur
 * Wahl. Ist sie null, fragt die Seite nicht: Das Auto steht in der Liste oder wir sehen es uns ohnehin persönlich an.
 */
export function autoLage(a: AutoAngaben, angebot: Angebot, heute = new Date()): { erkennung: Erkennung; nachfrage: AufbauKey[] | null } {
  const erkennung = erkenne(a, angebot);
  const persoenlich = begutachtung({ ...a, aufbau: "kompakt", luxus: false }, angebot, heute) !== null;
  return { erkennung, nachfrage: !persoenlich && erkennung.art === "unbekannt" ? GROESSEN : null };
}
/** Größe und Preisklasse nach jeder Angabe zum Auto. Was erkannt ist, gilt immer, egal was vorher gewählt war. */
export function mitAuto<T extends AutoAngaben>(a: T, angebot: Angebot, heute = new Date()): T & { fahrzeug: string } {
  const { erkennung, nachfrage } = autoLage(a, angebot, heute);
  const neu = { ...a, aufbau: erkennung.art === "erkannt" ? erkennung.aufbau : a.aufbau, luxus: a.luxus && erkennung.art === "unbekannt" && nachfrage !== null };
  return { ...neu, fahrzeug: fahrzeugKlasse(neu, angebot, heute) };
}
/** Größe in Worten. Ohne Festpreis steht dort keine geratene Größe. */
export function autoGroesse(a: AutoAngaben, angebot: Angebot, heute = new Date()): string {
  const grund = begutachtung(a, angebot, heute);
  return grund === "oldtimer" ? "Oldtimer" : grund === "luxus" ? "Luxusauto oder Luxus-Sportwagen" : AUFBAUTEN.find((x) => x.key === a.aufbau)!.titel;
}

/** Das erste Auto mit Verbrennungsmotor kam 1886. Ältere Jahre sind Tippfehler. */
const ERSTES_BAUJAHR = 1886;
/** Fehler in den Angaben zum Auto oder null. */
export function fahrzeugFehler(a: Pick<Auswahl, "marke" | "modell" | "baujahr">, heute = new Date()): { feld: "marke" | "modell" | "baujahr"; text: string } | null {
  if (!a.marke.trim()) return { feld: "marke", text: "Bitte gib die Marke an, zum Beispiel Volkswagen." };
  if (a.marke.length > 60) return { feld: "marke", text: "Bitte gib die Marke mit höchstens 60 Zeichen an." };
  if (!a.modell.trim()) return { feld: "modell", text: "Bitte gib das Modell an, zum Beispiel Golf." };
  if (a.modell.length > 60) return { feld: "modell", text: "Bitte gib das Modell mit höchstens 60 Zeichen an." };
  if (!/^\d{4}$/.test(a.baujahr)) return { feld: "baujahr", text: "Bitte gib das Baujahr mit vier Ziffern an, zum Beispiel 2019." };
  const jahr = Number(a.baujahr);
  const jetzt = jahrHeute(heute);
  if (jahr > jetzt) return { feld: "baujahr", text: `Das Baujahr ${jahr} liegt in der Zukunft. Bitte gib ein Jahr von ${ERSTES_BAUJAHR} bis ${jetzt} an.` };
  if (jahr < ERSTES_BAUJAHR) return { feld: "baujahr", text: `Das Baujahr ${jahr} kann nicht stimmen. Bitte gib ein Jahr von ${ERSTES_BAUJAHR} bis ${jetzt} an.` };
  return null;
}

/** Was in der ersten Frage noch fehlt: Marke, Modell, Baujahr und bei mehrdeutigen Modellen die Ausführung. */
export function autoFehler(a: AutoName, angebot: Angebot, heute = new Date()): { feld: "marke" | "modell" | "baujahr" | "ausfuehrung"; text: string } | null {
  return fahrzeugFehler(a, heute) ?? (ausfuehrung(a, angebot)?.gewaehlt === null ? { feld: "ausfuehrung", text: "Bitte wähle die Ausführung. Sie bestimmt deinen Grundpreis." } : null);
}

/** Annahme bei „Selbst bringen“ (Fakten aus `src/data/site.ts`: Horb, Werkstatt Loßburg ab 1. Januar 2027). */
/** `ab`: Dort gibt es erst ab diesem Tag Termine. */
export const ANNAHME_ORTE: { key: AnnahmeKey; titel: string; text: string; ab?: string }[] = [
  { key: "horb", titel: "Horb am Neckar", text: "Arnistal 27, 72160 Horb am Neckar · nach Termin" },
  // Vollständige Adresse aus `src/data/home-location.ts` (Gegenprüfung 22.12.2026).
  { key: "lossburg", titel: "Loßburg", text: `${lossburgAddressLabel} · ${lossburgLocation.handover} · nach Termin`, ab: lossburgLocation.opening },
];

export const STARTAUSWAHL: Auswahl = {
  aufbau: "kompakt",
  fahrzeug: "kompakt",
  marke: "",
  modell: "",
  baujahr: "",
  ausfuehrung: "",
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
  ort: "",
  annahme: "horb",
  partner: [],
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
  /** Fassung für einen bestimmten Sitzbezug: Texte aus dem Panel gelten nur für die normale Frage. */
  variante?: true;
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
      { key: "gemischt", titel: "Gemischt", erklaerung: "Zum Beispiel Stoff in der Mitte und Leder an den Seiten." },
      { key: "weiss_nicht", titel: "Weiß nicht", erklaerung: "Kein Problem. Wir sehen am Auto nach, was es ist." },
    ],
  },
  {
    key: "sitze", titel: "Sitze", gruppe: "innen", bilder: true, frage: "Wie sehen deine Sitze aus?", optionen: [
      { key: "leicht", titel: "Ohne Flecken", erklaerung: "Gebrauchsspuren, aber keine Flecken auf den Sitzen." },
      { key: "mittel", titel: "Einzelne Flecken", erklaerung: "Einzelne Flecken, zum Beispiel Kaffee auf dem Beifahrersitz." },
      { key: "stark", titel: "Starke Flecken", erklaerung: `Mehrere tief eingezogene Flecken. ${RICHTWERT}` },
    ],
  },
  {
    key: "tierhaare", titel: "Tierhaare", gruppe: "innen", bilder: true, optionen: [
      { key: "", titel: "Keine", erklaerung: "Du siehst keine Tierhaare im Auto." },
      { key: "leicht", titel: "Leicht", erklaerung: "Einzelne Haare auf Sitzen oder im Kofferraum." },
      { key: "mittel", titel: "Mittel", erklaerung: "Haare sitzen in Polstern und Teppichen." },
      { key: "stark", titel: "Stark", erklaerung: `Viele fest sitzende Haare im ganzen Auto. ${RICHTWERT}` },
    ],
  },
  {
    key: "geruch", titel: "Geruch", gruppe: "innen", optionen: [
      { key: "", titel: "Keiner", erklaerung: "Im Auto riecht es neutral." },
      { key: "leicht", titel: "Leicht", erklaerung: "Du riechst es kurz beim Einsteigen, nach dem Lüften ist es weg." },
      { key: "deutlich", titel: "Mittel", erklaerung: "Der Geruch kommt nach dem Lüften zurück." },
      { key: "stark", titel: "Stark", erklaerung: `Starker Geruch, zum Beispiel nach Rauch. ${RICHTWERT}` },
    ],
  },
  {
    key: "dachhimmel", titel: "Dachhimmel", gruppe: "innen", bilder: true, optionen: [
      { key: "", titel: "Sauber", erklaerung: "Normales Abwischen ist in der Innenreinigung dabei." },
      { key: "leicht", titel: "Leicht", erklaerung: "Leichter Grauschleier, noch keine Flecken." },
      { key: "flecken", titel: "Mittel", erklaerung: "Einzelne Flecken am Dachhimmel." },
      { key: "stark", titel: "Stark", erklaerung: `Die ganze Fläche ist verschmutzt. ${RICHTWERT}` },
    ],
  },
  {
    key: "aussen", titel: "Außen", gruppe: "aussen", bilder: true, frage: "Schau auf die Türen und den Bereich hinter den Rädern.", optionen: [
      { key: "leicht", titel: "Leicht", erklaerung: "Normaler Straßenschmutz." },
      { key: "mittel", titel: "Mittel", erklaerung: "Insekten, Baumharz oder festsitzender Schmutz, der nach der Wäsche bleibt." },
      { key: "stark", titel: "Stark", erklaerung: `Viele schwarze Teerpunkte oder Flugrost, das sind kleine orange Punkte im Lack. ${RICHTWERT}` },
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
/** Gemischt oder unbekannt: Beides steht dabei. Wer Stoff gewählt hat, liest nichts über Leder. */
const GEMISCHTE_SITZE: Pick<ZustandZeile, "optionen"> = {
  optionen: [
    { key: "leicht", titel: "Ohne Flecken", erklaerung: "Gebrauchsspuren, aber keine Flecken und kein Abrieb." },
    { key: "mittel", titel: "Einzelne Flecken", erklaerung: "Einzelne Flecken im Stoff oder leicht abgegriffenes Leder." },
    { key: "stark", titel: "Starke Flecken", erklaerung: `Mehrere tief eingezogene Flecken im Stoff oder abgeriebene Farbe am Leder. ${RICHTWERT}` },
  ],
};
/** Die Frage, wie sie zu den bisherigen Antworten passt. Die Stufen und ihre Preise bleiben gleich. */
export function zeileFuer(zeile: ZustandZeile, a: Pick<Auswahl, "material">): ZustandZeile {
  if (zeile.key !== "sitze") return zeile;
  if (a.material === "leder") return { ...zeile, ...LEDER_SITZE, bilder: undefined, variante: true };
  return a.material === "gemischt" || a.material === "weiss_nicht" ? { ...zeile, ...GEMISCHTE_SITZE, variante: true } : zeile;
}

/**
 * Geführter Ablauf (Lars, 24.12.2026): Schritt 1 zeigt immer nur eine Frage, ohne Preis. Danach folgt eine klare Empfehlung.
 * „ja“: Zeilen, die erst mit „Ja“ Stufen zeigen.
 */
export type FrageKey = "auto" | "aufbau" | "innen" | "sitze" | "besonderes" | "aussen" | "lack" | "ziel";
export type Frage = { key: FrageKey; titel: string; zeilen: ZustandKey[]; ja?: true };
export const FRAGEN: Frage[] = [
  { key: "auto", titel: "Welches Auto fährst du?", zeilen: [] },
  // Nur bei einem Auto, das nicht in der Liste steht (`autoLage`).
  { key: "aufbau", titel: "Welche Fahrzeugart passt zu deinem Auto?", zeilen: [] },
  { key: "innen", titel: "Wie sieht’s in deinem Auto aus?", zeilen: ["innen"] },
  { key: "sitze", titel: "Welche Sitze hat dein Auto?", zeilen: ["material", "sitze"] },
  { key: "besonderes", titel: "Trifft etwas davon zu?", zeilen: ["tierhaare", "geruch", "dachhimmel"], ja: true },
  { key: "aussen", titel: "Wie schmutzig ist es außen?", zeilen: ["aussen"] },
  { key: "lack", titel: "Wie sieht dein Lack aus?", zeilen: ["lack"] },
  { key: "ziel", titel: "Was möchtest du erreichen?", zeilen: [] },
];

/** Die Fragen für dieses Auto. Nach der Fahrzeugart fragen wir nur, wenn das Auto nicht in der Liste steht. */
export const fragenFuer = (a: AutoAngaben, angebot: Angebot) => (autoLage(a, angebot).nachfrage ? FRAGEN : FRAGEN.filter((f) => f.key !== "aufbau"));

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
export const ANGEBOT = ANGEBOT_V10 as Angebot;
export const KATALOG: Katalog = { preise: PRICE_MODEL_V10 as PriceModel, angebot: ANGEBOT };

/** Zusätze, bei denen der Kunde die Ausführung wählt: je Ausführung eine Karte. */
const AUSFUEHRUNG: Record<string, Record<string, string>> = { glas: { front: "Frontscheibe versiegeln", alle: "Alle Scheiben versiegeln" } };
/** Nur für Angebote im Panel, nicht in der Preis-Matrix von Lars (24.12.2026, 02:04 Uhr). */
const NUR_PANEL = ["politur_dreistufig", "polymer"];
/** Zusätze, die es nur mit diesem Sitzbezug gibt. */
const NUR_MATERIAL: Record<string, Auswahl["material"][]> = { lederpflege: ["leder", "gemischt"], lederfarbe: ["leder", "gemischt"], lederreparatur: ["leder", "gemischt"], alcantara: ["alcantara", "gemischt"] };

type Extra = PriceModel["extras"][string];
const extraVon = (model: PriceModel, key: string): Extra | undefined => (Object.hasOwn(model.extras, key) ? model.extras[key as keyof PriceModel["extras"]] as Extra : undefined);
/** Gibt es den Zusatz für dieses Paket und dieses Auto? */
/** Cabrio ist keine Preisklasse, es bekommt nur die Zusätze fürs Verdeck. Bei unbekannten Autos zählt, was im Modell steht. */
const hatVerdeck = (a: Auswahl, angebot: Angebot) => {
  const erkennung = erkenne(a, angebot);
  return erkennung.art === "unbekannt" ? a.aufbau === "cabrio" || nenntCabrio(a.modell) : erkennung.verdeck;
};
const gibtEs = (key: string, extra: Extra, a: Auswahl, paket: PaketKey, angebot: Angebot) =>
  angebot.extras.some((x) => x.id === key) && !NUR_PANEL.includes(key) && (!extra.onlyFor || extra.onlyFor.includes(paket)) && (!NUR_MATERIAL[key] || NUR_MATERIAL[key].includes(a.material)) && (!key.startsWith("cabrio_") || hatVerdeck(a, angebot));

/** Zusätze aus den Zustandsangaben: Kennung, Grund und, wo es fachlich nicht anders geht, warum er dazugehört. */
export function zustandZusaetze(a: Auswahl): { key: string; weil: string; zwingend: string | null }[] {
  return [
    ...(a.tierhaare ? [{ key: "tierhaare", weil: "Wegen deiner Angabe: Tierhaare im Auto.", zwingend: a.tierhaare === "stark" ? "Gehört dazu: Erst wenn die Haare raus sind, können wir Polster und Teppiche reinigen." : null }] : []),
    ...(a.geruch ? [{ key: "geruch", weil: a.geruch === "leicht" ? "Wegen deiner Angabe: leichter Geruch." : "Wegen deiner Angabe: Der Geruch bleibt nach dem Lüften.", zwingend: null }] : []),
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
  if (key === "lederpflege" && a.material === "leder" && a.sitze !== "leicht") return "Passt zu deinen Angaben: Dein Leder hat Gebrauchsspuren.";
  if (key === "alcantara" && a.material === "alcantara" && a.sitze !== "leicht") return "Passt zu deinen Angaben: Deine Alcantara-Sitze haben Flecken.";
  return null;
}
/** Stufe eines Zusatzes: aus dem Zustand oder vom Kunden gewählt, sonst null. */
function stufeVon(a: Auswahl, key: string, extra: Extra): string | null {
  if (!extra.stages) return null;
  const stufe = AUSFUEHRUNG[key] ? a.extras[key] : (a as unknown as Record<string, unknown>)[key];
  return typeof stufe === "string" && Object.hasOwn(extra.stages, stufe) ? stufe : null;
}
/**
 * Geringe Verschmutzung ist kein Zusatz (Lars, 24.12.2026, 08:52 Uhr): Kostet die Stufe im Panel nichts, ist sie keine Aufpreiszeile.
 * Die Zusammenfassung nennt sie unter „Ohne Aufpreis dabei“, damit sie niemand für vergessen hält (Lars, 24.12.2026, 13:57 Uhr).
 * Trägt Lars dort einen Betrag ein, ist sie wieder ein Zusatz mit Grund.
 */
const geringfuegig = (key: string, extra: Extra, stufe: string | null) => !AUSFUEHRUNG[key] && stufe !== null && extra.stages?.[stufe] === 0;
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
    if ((extra.stages && !stufe) || geringfuegig(key, extra, stufe)) continue;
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

/** Angaben, nach denen Empfehlung und Express fragen. Innenraum und Sitze sind ein Arbeitsgang, es zählt die höhere Stufe. */
const angabenVon = (a: Auswahl) => ({ ziel: a.ziel, innen: hoeher(a.innen, a.sitze), aussen: a.aussen, lack: a.lack, tierhaare: a.tierhaare, geruch: a.geruch, dachhimmel: a.dachhimmel });

/** Eine klare Empfehlung aus Ziel und Zustand, mit Grund. Regeln aus dem Panel. Gewählte Sonderleistungen ändern sie nicht, dafür gibt es `upgrade`. */
export function empfehlung(a: Auswahl, { angebot }: Katalog): { paket: PaketKey; titel: string; grund: string } {
  const angaben = angabenVon(a);
  const regel = empfehle({ ...angebot, empfehlungen: angebot.empfehlungen.filter((x) => angebot.pakete.some((p) => p.id === x.paket)) }, angaben) as Angebot["empfehlungen"][number] | null;
  return regel ? { paket: regel.paket, titel: regel.titel, grund: regel.text } : { paket: angebot.pakete[0].id, titel: "Unsere Empfehlung", grund: "" };
}
/** Das Ziel, das zum größten Paket führt, trägt auf seiner Karte die Überschrift dieser Empfehlung aus dem Panel („Unsere Empfehlung“). */
export function zielEmpfehlung(ziel: ZielKey, { angebot }: Katalog): string | null {
  const regel = angebot.empfehlungen.find((x) => x.paket === "high_end" && x.wenn.ziel?.includes(ziel));
  return regel && angebot.pakete.some((p) => p.id === regel.paket) ? regel.titel : null;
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
export const mitAbholung = (a: Auswahl, kat: Katalog) => holBringMoeglich(kat.angebot, paketVon(a, kat));
/** Gewählter Abholort. Passt das Paket nicht dazu, bringt der Kunde sein Auto selbst. */
export const abholungVon = (a: Auswahl, kat: Katalog) => (mitAbholung(a, kat) ? a.abholung : "");

/** Anfang der WhatsApp-Nachricht, im Panel änderbar. Angebot, Preis und Auto hängt die Seite an. */
export const EXPRESS_NACHRICHT = "Hallo White-Gloss, habt ihr spontan eine Lücke frei?";
export type ExpressKarte = { id: string; titel: string; text: string; preisText: string; whatsapp: string };
/** Express passt nicht zur Leasingrückgabe: Dort braucht es die Prüfung und Signature. Dann steht auch kein Hinweis auf Express da. */
export const zeigtExpress = (a: Auswahl, { angebot }: Katalog) => angebot.express.length > 0 && a.ziel !== "leasing";
/** Express füllt spontan freie Lücken und passt nur bei normalem Zustand. Sonst bleibt es bei den Paketen. */
export function expressKarten(a: Auswahl, kat: Katalog, nachricht = EXPRESS_NACHRICHT): ExpressKarte[] {
  const { angebot } = kat;
  if (!zeigtExpress(a, kat) || !expressMoeglich(angabenVon(a))) return [];
  return angebot.express.flatMap((x) => {
    const eur = expressPreis(x, a.fahrzeug);
    if (eur === null) return [];
    const text = `${nachricht.trim()} Ich hätte gern „${x.label}“ für ${euro(eur)}. Mein Auto: ${a.marke.trim()} ${autoModell(a, angebot)}, Baujahr ${a.baujahr}.`;
    return [{ id: x.id, titel: x.label, text: x.text, preisText: euro(eur), whatsapp: `${site.whatsappHref}&text=${encodeURIComponent(text)}` }];
  });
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
/** Antwort des Kunden in Worten, zum Beispiel „Außen: Stark“. So erkennt er in der Rechnung seine eigene Angabe wieder. */
function antwort(a: Auswahl, key: ZustandKey): string {
  const zeile = zeileFuer(ZUSTAND_ZEILEN.find((z) => z.key === key)!, a);
  return `${zeile.titel}: ${(zeile.optionen.find((o) => o.key === a[key]) ?? zeile.optionen[0]).titel}`;
}
/** Innenraum und Sitze sind ein Arbeitsgang: eine Zeile, die beide Angaben nennt. */
const innenAntwort = (a: Auswahl) => (["innen", "sitze"] as const).filter((key) => a[key] !== "leicht").map((key) => antwort(a, key)).join(", ") || antwort(a, "innen");

/** Warum diese Zeile kostet, was sie kostet. Alles kommt aus dem Preismodell und stimmt deshalb auch nach Änderungen im Panel. */
function zeilenGrund(z: CustomerLineV10, a: Auswahl, paket: PaketKey, kat: Katalog): string | null {
  const name = paketTitel(paket, kat);
  if (z.key === "paket") return `Paketpreis für die Klasse ${AUFBAUTEN.find((x) => x.key === a.aufbau)!.titel}.`;
  if (z.key.startsWith("hoechstbetrag_") || z.maxAmount) return null;
  if (z.included) return `In ${name} enthalten.`;
  if (z.key === "innen" || z.key === "aussen" || z.key === "lack") {
    const tabelle = (kat.preise.packages[paket].surcharges ?? kat.preise.surcharges)[z.key];
    const spuren = z.key === "lack" ? "Mehr Spuren heißen mehr Politur." : "Mehr Schmutz heißt mehr Arbeit.";
    return tabelle.mittel === 0 ? `${name} enthält die Arbeit bis zur mittleren Stufe. Für „Stark“ kommt etwas dazu.` : `${name} enthält die Arbeit für leichte Spuren. ${spuren}`;
  }
  const dabei = kat.angebot.pakete.filter((p) => p.id !== paket && extraVon(kat.preise, z.key)?.includedIn?.includes(p.id)).map((p) => p.titel);
  return `Nicht im Preis von ${name}${dabei.length ? `, aber in ${dabei.join(" und ")} enthalten` : " enthalten"}.`;
}

/** Partnerleistungen kosten nach Prüfung, außer im Panel steht ein Ab-Preis. Sie zählen nie in der Summe. */
export const partnerPreis = (p: Angebot["partner"][number]) => (p.preisEur === null ? "auf Anfrage" : `ab ${euro(p.preisEur)}, auf Anfrage`);
const zusatzTitel = (key: string, kat: Katalog) => kat.angebot.extras.find((x) => x.id === key)?.titel ?? extraVon(kat.preise, key)?.label ?? key;

export type PreisZeile = { key: string; label: string; betrag: string; /** Warum die Zeile dasteht. */ grund?: string | null };
export type Zusammenfassung = {
  paket: PaketKey;
  /** Kein Festpreis: Wir sehen uns das Auto an und nennen dann den Preis. */
  rueckruf: boolean;
  preisEur: number | null;
  preisText: string;
  /** Der Preis steht erst nach der Prüfung fest. */
  richtwert: boolean;
  /** Zeilen der Preisbox. Jeder Betrag ist derselbe wie auf der Karte, alle zusammen ergeben genau den Endpreis. */
  posten: PreisZeile[];
  /** Angaben des Kunden, die in diesem Paket nichts extra kosten. */
  dabei: PreisZeile[];
  /** Übergabe: selbst bringen oder Hol- und Bringservice mit Ort. */
  uebergabe: PreisZeile;
  /** Was zum Gesamtpreis noch dazukommt, weil wir es erst nach der Entfernung wissen. */
  zuzueglich: string | null;
  /** Partnerleistungen, nicht in der Summe. */
  anfrage: PreisZeile[];
  /** Kennungen der gewählten Zusätze. */
  extras: string[];
  hinweise: string[];
};

/** Rechnung für ein Paket: was kostet und was ohne Aufpreis dabei ist. Karte, Preisbox und Anfrage nutzen dieselben Zeilen. */
function rechnung(a: Auswahl, paket: PaketKey, kat: Katalog, extras: Record<string, string | boolean>, q: QuoteV10): { posten: PreisZeile[]; dabei: PreisZeile[] } {
  const name = (key: string) =>
    key === "innen" ? innenAntwort(a)
      : ZUSTAND_ZEILEN.some((z) => z.key === key) ? antwort(a, key as ZustandKey)
        : AUSFUEHRUNG[key]?.[String(extras[key])] ?? zusatzTitel(key, kat);
  // Leichte Stufen ohne Aufpreis: kein Zusatz, aber der Kunde sieht, dass wir seine Angabe kennen.
  const leicht = zustandZusaetze(a).flatMap(({ key }): PreisZeile[] => {
    const extra = extraVon(kat.preise, key);
    return extra && gibtEs(key, extra, a, paket, kat.angebot) && geringfuegig(key, extra, stufeVon(a, key, extra)) ? [{ key, label: name(key), betrag: "ohne Aufpreis" }] : [];
  });
  if (q.totalEur === null) {
    const offen = "nach Begutachtung";
    return { posten: [{ key: "paket", label: paketTitel(paket, kat), betrag: offen }, ...Object.keys(extras).map((key) => ({ key, label: name(key), betrag: offen }))], dabei: [] };
  }
  const zeilen = q.customerLines.map((z) => ({
    z,
    zeile: { key: z.key, label: z.key === "paket" ? paketTitel(paket, kat) : z.key.startsWith("hoechstbetrag_") ? z.label : name(z.key), betrag: zeilenText(z), grund: zeilenGrund(z, a, paket, kat) } as PreisZeile,
  }));
  const frei = ({ z }: { z: CustomerLineV10 }) => z.included || (z.eur === 0 && !z.onRequest && !z.maxAmount && z.key !== "paket");
  return { posten: zeilen.filter((x) => !frei(x)).map((x) => x.zeile), dabei: [...zeilen.filter(frei).map((x) => x.zeile), ...leicht] };
}
/** Übergabe als Zeile der Rechnung. */
function uebergabeZeile(a: Auswahl, kat: Katalog): PreisZeile {
  const abholung = abholungVon(a, kat);
  if (abholung === "") return { key: "uebergabe", label: `Selbst bringen, ${ANNAHME_ORTE.find((o) => o.key === a.annahme)?.titel}`, betrag: "nach Termin" };
  if (abholung === "offen") return { key: "uebergabe", label: "Hol- und Bringservice", betrag: "Ort wählen" };
  if (abholung === "andere") return { key: "uebergabe", label: `Hol- und Bringservice${a.ort.trim() ? `, ${a.ort.trim()}` : ""}`, betrag: "Preis nach Entfernung" };
  return { key: "uebergabe", label: `Hol- und Bringservice, ${ABHOL_ORTE.find((o) => o.slug === abholung)?.name}`, betrag: "kostenlos" };
}

export function zusammenfassung(a: Auswahl, kat: Katalog): Zusammenfassung {
  const paket = paketVon(a, kat);
  const extras = aktiveExtras(a, paket, kat);
  const q = rechne(a, paket, kat, extras);
  const rueckruf = q.status !== "price" || q.totalEur === null;
  const pkg = kat.preise.packages[paket];
  const lackSpuren = a.lack === "mittel" || a.lack === "stark";
  return {
    paket,
    rueckruf,
    preisEur: rueckruf ? null : q.totalEur,
    preisText: gesamtText(a, paket, kat, q),
    richtwert: !rueckruf && istRichtwert(a, paket, kat, q),
    ...rechnung(a, paket, kat, extras, q),
    uebergabe: uebergabeZeile(a, kat),
    zuzueglich: !rueckruf && abholungVon(a, kat) === "andere" ? `zzgl. Hol- und Bringservice nach ${a.ort.trim() || "Postleitzahl"}` : null,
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

export type PaketKarte = { key: PaketKey; titel: string; text: string; punkte: string[]; garantie: string | null; preisText: string; zusammensetzung: string; /** Aufpreise und Enthaltenes, je mit Grund. */ aufstellung: { posten: PreisZeile[]; dabei: PreisZeile[] }; empfohlen: boolean; marke: string; grund: string | null; gewaehlt: boolean };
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
    const extras = aktiveExtras(a, key, kat);
    const q = rechne(a, key, kat, extras);
    return {
      key,
      titel,
      text: inhalte[`paket:${key}`]?.text ?? text,
      punkte: [
        ...enthalten,
        ...(standzeit ? [standzeit] : []),
        ...(holBringMoeglich(kat.angebot, key) ? [`Hol- und Bringservice: in ${freePickupWord} Orten kostenlos, sonst Preis nach Entfernung`] : []),
      ],
      garantie,
      preisText: gesamtText(a, key, kat, q),
      zusammensetzung: zusammensetzung(q),
      aufstellung: q.totalEur === null ? { posten: [], dabei: [] } : rechnung(a, key, kat, extras, q),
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
    if (geringfuegig(id, extra, stufeVon(a, id, extra))) return [];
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

/** Fehler bei der Übergabe oder null: Beim Hol- und Bringservice brauchen wir den Ort. */
export function uebergabeFehler(a: Auswahl, kat: Katalog): { feld: "abholung" | "ort"; text: string } | null {
  const abholung = abholungVon(a, kat);
  if (abholung === "offen") return { feld: "abholung", text: "Bitte wähle, wo wir dein Auto abholen." };
  if (abholung === "andere" && !/^(?=.*(?<!\d)\d{5}(?!\d))(?=.*\p{L}{2})/u.test(a.ort)) return { feld: "ort", text: "Bitte gib Postleitzahl und Ort an, zum Beispiel 78628 Rottweil." };
  return null;
}
/** Erster möglicher Wunschtag für das Datumsfeld: morgen, in Loßburg frühestens zur Eröffnung. */
export function ersterWunschtag(annahme: AnnahmeKey | null, heute = new Date()) {
  const tag = new Date(`${heuteInDeutschland(heute)}T12:00:00.000Z`);
  const ab = annahme === "lossburg" ? lossburgLocation.openingIso : "";
  do tag.setUTCDate(tag.getUTCDate() + 1); while (tag.toISOString().slice(0, 10) < ab || !istWunschtagErlaubt(tag.toISOString().slice(0, 10), heute));
  return tag.toISOString().slice(0, 10);
}
/** Fehler beim Wunschtag oder null. Die Seite prüft ihn schon beim Auswählen. */
export function wunschtagFehler(tag: string, annahme: AnnahmeKey | null, heute = new Date()): string | null {
  if (tag === "") return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(tag) && tag <= heuteInDeutschland(heute)) return "Dieser Tag ist schon vorbei oder heute. Wunschtermine gibt es frühestens ab morgen.";
  if (annahme === "lossburg" && tag < lossburgLocation.openingIso) return `Die Werkstatt in Loßburg öffnet am ${lossburgLocation.opening}. Bitte wähle einen späteren Tag oder die Übergabe in Horb.`;
  return istWunschtagErlaubt(tag, heute) ? null : "Wunschtermine gibt es nur Montag bis Freitag, höchstens ein Jahr im Voraus. An Feiertagen sowie am 24. und 31. Dezember ist geschlossen.";
}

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
  const tagFehler = wunschtagFehler(k.wunschtag, annahme, heute);
  if (tagFehler) return { feld: "wunschtag", text: tagFehler };
  if (k.datenschutz !== true) return { feld: "datenschutz", text: "Bitte bestätige den Datenschutz-Hinweis." };
  return null;
}

/** Zeile „Ausführung“ für den Betreiber: was der Kunde gewählt hat, oder dass es noch offen ist. */
function ausfuehrungText(a: Auswahl, angebot: Angebot) {
  const x = ausfuehrung(a, angebot);
  if (!x || x.genannt) return "";
  if (x.gewaehlt === null) return `Ausführung: nicht angegeben (${x.wahl.map((w) => w.modell).join(" oder ")}), bitte nachfragen`;
  const hinweis = x.wahl.find((w) => w.modell === x.gewaehlt)?.hinweis;
  return `Ausführung: ${x.gewaehlt}${hinweis ? ` (${hinweis})` : ""}`;
}
/** Alles, was der Betreiber für den Auftrag wissen muss, in lesbaren Zeilen (Grenze im Panel: 2600 Zeichen, die Nachricht hat höchstens 1500). */
function anfrageText(a: Auswahl, k: Kontakt, s: Zusammenfassung, kat: Katalog, ortName: string | undefined, heute: Date) {
  const zustand = ZUSTAND_ZEILEN.map((zeile) => zeileFuer(zeile, a)).map((z) => `${z.titel} ${(z.optionen.find((o) => o.key === a[z.key]) ?? z.optionen[0]).titel}`);
  const rat = empfehlung(a, kat).paket;
  // Geringe Verschmutzung war nie ein Zusatz, also hat der Kunde sie auch nicht abgewählt.
  const abgewaehlt = zustandZusaetze(a).filter((z) => {
    const extra = extraVon(kat.preise, z.key);
    return !s.extras.includes(z.key) && kat.angebot.extras.some((x) => x.id === z.key) && !(extra && geringfuegig(z.key, extra, stufeVon(a, z.key, extra)));
  }).map((z) => zusatzTitel(z.key, kat));
  const abholung = abholungVon(a, kat);
  const text = (leistungen: string) => [
    "Anfrage aus dem Preis-Konfigurator",
    `Fahrzeug: ${a.marke.trim()} ${autoModell(a, kat.angebot)}, Baujahr ${a.baujahr}, ${autoGroesse(a, kat.angebot, heute)}`,
    ausfuehrungText(a, kat.angebot),
    `Zustand: ${zustand.join(", ")}`,
    `Ziel: ${kat.angebot.ziele.find((z) => z.id === a.ziel)?.titel}`,
    `Paket: ${paketTitel(s.paket, kat)}${rat === s.paket ? " (empfohlen)" : ` (empfohlen war ${paketTitel(rat, kat)})`}`,
    `Preis laut Konfigurator: ${s.preisText}`,
    s.rueckruf ? "Bitte zurückrufen und den Preis nach der Begutachtung nennen." : "",
    `Leistungen: ${leistungen}`,
    abgewaehlt.length ? `Vom Kunden abgewählt: ${abgewaehlt.join(", ")}` : "",
    s.anfrage.length ? `Partnerleistungen auf Anfrage: ${kat.angebot.partner.filter((p) => a.partner.includes(p.id)).map((p) => p.label).join(", ")}` : "",
    abholung === "andere"
      ? `Hol- und Bringservice: ${a.ort.trim()}, Preis nach Entfernung (nicht im Preis enthalten)`
      : ortName
        ? `Hol- und Bringservice: ${ortName} (kostenlos)`
        : `Selbst bringen: ${ANNAHME_ORTE.find((o) => o.key === a.annahme)?.titel}`,
    k.nachricht.trim() ? `Nachricht: ${k.nachricht.trim()}` : "",
  ].filter(Boolean).join("\n");
  // Bei sehr langer Nachricht und vielen Zusätzen wird nur die Aufzählung kürzer: erst ohne „inklusive“, zuletzt gekürzt. Alles andere bleibt vollständig.
  const zeile = (posten: typeof s.posten) => posten.map((z) => (s.rueckruf ? z.label : `${z.label} ${z.betrag}`)).join("; ");
  const fassungen = [zeile([...s.posten, ...s.dabei]), zeile(s.posten)];
  const passend = fassungen.find((x) => text(x).length <= MAX_ANFRAGE);
  return text(passend ?? `${fassungen[1].slice(0, Math.max(0, MAX_ANFRAGE - text("").length - 1))}…`);
}
/** Grenze des Panels für den Anfragetext. */
const MAX_ANFRAGE = 2600;

export function pruefeAnfrage(raw: unknown, kat: Katalog, heute = new Date()) {
  need(keys(raw, ["auswahl", "kennung", "kontakt", "website"]), "Unbekannter Aufbau.");
  const { auswahl, kennung, kontakt: k, website } = raw as KonfiguratorAnfrage;
  // Eine Seite, die vor den Feldern „ort“ und „ausfuehrung“ geladen wurde, schickt sie noch nicht mit.
  const roh: Auswahl = auswahl && typeof auswahl === "object" && !Array.isArray(auswahl) ? { ort: "", ausfuehrung: "", ...(auswahl as Partial<Auswahl>) } as Auswahl : auswahl;
  need(kurz(website, 200) && website.trim() === "", "Anfrage abgelehnt.");
  need(kurz(kennung, 36) && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(kennung), "Anfragekennung fehlt.");
  need(keys(roh, Object.keys(STARTAUSWAHL)), "Unbekannte Auswahl.");
  need(AUFBAUTEN.some((x) => x.key === roh.aufbau), "Unbekannter Aufbau.");
  need([roh.marke, roh.modell, roh.baujahr, roh.ausfuehrung].every((x) => typeof x === "string") && typeof roh.luxus === "boolean", "Angaben zum Auto fehlen.");
  const autoFehler = fahrzeugFehler(roh, heute);
  need(!autoFehler, autoFehler?.text ?? "");
  // Größe und Preisklasse bestimmt immer der Server, nie der Browser. Der Kunde entscheidet nur, wo die Größe offen ist.
  need(typeof roh.ort === "string", "Unbekannter Ort.");
  const { nachfrage } = autoLage(roh, kat.angebot, heute);
  // Es zählt die Preisklasse: Eine Seite von vor den drei Klassen schickt zum Beispiel noch „limousine“.
  const klasseVon = (key: AufbauKey) => AUFBAUTEN.find((x) => x.key === key)!.klasse;
  need(!nachfrage || nachfrage.some((key) => klasseVon(key) === klasseVon(roh.aufbau)), "Die Fahrzeugart fehlt.");
  // Es zählt nur eine Ausführung aus der Liste. Fehlt sie (alte Seite), steht das im Anfragetext und Lars fragt nach.
  const gewaehlt = ausfuehrung(roh, kat.angebot);
  const a: Auswahl = mitAuto({ ...roh, ausfuehrung: gewaehlt && !gewaehlt.genannt ? gewaehlt.gewaehlt ?? "" : "" }, kat.angebot, heute);
  need(kurz(a.ort, 80), "Unbekannter Ort.");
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
  need(a.abholung === "" || a.abholung === "andere" || a.abholung === "offen" || ABHOL_ORTE.some((o) => o.slug === a.abholung), "Unbekannter Abholort.");
  need(keys(k, ["name", "email", "telefon", "nachricht", "wunschtag", "datenschutz"]), "Unbekannte Kontaktangaben.");
  need(kurz(k.name, 200) && kurz(k.email, 200) && kurz(k.telefon, 60) && kurz(k.nachricht, 1500) && kurz(k.wunschtag, 10), "Angabe zu lang.");
  const s = zusammenfassung(a, kat);
  const abholung = abholungVon(a, kat);
  const fehler = uebergabeFehler(a, kat) ?? kontaktFehler(k, heute, bringtNach({ ...a, abholung }), s.rueckruf);
  need(!fehler, fehler?.text ?? "");
  const ort = ABHOL_ORTE.find((o) => o.slug === abholung);
  return {
    kennung,
    preisEur: s.preisEur,
    zusammenfassung: s,
    /** Nur die Angaben des Kunden, ohne Preis: Eine Wiederholung nach einer Preisänderung bleibt dieselbe Anfrage. */
    angaben: {
      auswahl: { ...a, abholung, ort: abholung === "andere" ? a.ort.trim() : "", partner: [...a.partner].sort(), paket: s.paket, extras: Object.fromEntries(Object.entries(a.extras).sort(([x], [y]) => (x < y ? -1 : 1))) },
      kontakt: { name: k.name.trim(), email: k.email.trim(), telefon: k.telefon.trim(), nachricht: k.nachricht.trim(), wunschtag: k.wunschtag },
    },
    inquiry: {
      customer_name: k.name.trim(),
      email: k.email.trim(),
      phone: k.telefon.trim(),
      vehicle_make: a.marke.trim(),
      // Grenze des Panels: 80 Zeichen.
      vehicle_model: autoModell(a, kat.angebot).slice(0, 80),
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

/** Kasten „So funktioniert der Preisrechner“: eingebauter Text. */
export const PREISRECHNER = {
  schritte: [
    ["Dein Auto.", "An Marke und Modell erkennen wir die Größe. Daraus ergibt sich der Grundpreis."],
    ["Der Zustand.", "Beantworte die Fragen ehrlich, dann passt auch der Preis."],
    ["Dein Paket.", "Wir empfehlen dir eins und fügen hinzu, was dein Auto braucht. Weitere Sonderleistungen kannst du selbst wählen."],
  ],
  hinweise: [
    "Oldtimer, Luxusautos und Luxus-Sportwagen sehen wir uns immer persönlich an. Dafür gibt es hier keinen Festpreis.",
    "Der Preis gilt, wenn deine Angaben stimmen. Weicht etwas ab, besprechen wir es vorher. Ohne deine Freigabe machen wir nichts.",
  ],
  grenzen: ["Was nicht geht:", "Tiefe Kratzer, Steinschläge und Lackschäden lassen sich nicht wegpolieren. Wir messen die Lackdicke. Ist der Lack zu dünn, polieren wir nur schonend. Bei einem sehr schlechten Zustand holen wir das Beste heraus, aber es wird kein Neuwagen. Welche Spuren bleiben, besprechen wir vorher."],
} as const;
/** Zeilen aus dem Panel, aber nur wenn Lars sie geändert hat. Der unveränderte Text behält Nummern und Hervorhebung. */
export function eigenerPreisrechnerText(texte: Record<string, string>): string[] {
  const zeilen = [texte["abschnitt:preisrechner:text"], texte["abschnitt:preisrechner:tipp"]].filter(Boolean).join("\n").split("\n").map((x) => x.trim()).filter(Boolean);
  const eingebaut = [...PREISRECHNER.schritte.map((x) => x.join(" ")), ...PREISRECHNER.hinweise, PREISRECHNER.grenzen.join(" ")];
  return zeilen.join("\n") === eingebaut.join("\n") ? [] : zeilen;
}
