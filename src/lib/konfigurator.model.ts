import { quoteV10, type CustomerLineV10, type QuoteV10 } from "./price-engine-v10.mjs";
import { feiertag } from "./feiertage.mjs";
import { priced } from "../data/prices.ts";
import { cities, cityPickupFee, highEndGarantie, leasingLimit, pickupAddressNote } from "../data/site.ts";
import { lossburgAddressLabel, lossburgLocation } from "../data/home-location.ts";
import type { PriceModelV10 as PriceModel } from "./price-engine-v10.mjs";

/**
 * Preis-Konfigurator (Lars, 24.12.2026, 01:54 Uhr): erst das Auto bewerten, dann ein Paket empfehlen. Zusätze kommen aus den
 * Zustandsangaben, jeder mit Begründung und abwählbar. Reine Logik ohne React, im Browser und auf dem Server gleich.
 * Preise rechnet nur die V10-Engine (byte-gleich mit dem Panel), nie diese Datei. Arbeitszeiten nennt der Konfigurator nicht.
 */
export type Stufe = "leicht" | "mittel" | "stark";
/** „unsicher“: Der Kunde kann den Lack nicht einschätzen. Wir rechnen ohne Aufschlag und nennen den Preis als Richtwert. */
export type LackWahl = Stufe | "unsicher";
export type PaketKey = "classic" | "signature" | "ceramic" | "high_end" | "leasing";
export type AufbauKey = "kleinwagen" | "kompakt" | "mittelklasse" | "limousine" | "suv" | "cabrio" | "van" | "oldtimer";
export type PartnerKey = "dellen" | "folierung" | "lackierung" | "smart-repair" | "scheinwerfer";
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
  ziel: ZielKey | null;
  /** Selbst gewähltes Paket. `null`: Es gilt die Empfehlung. */
  paket: PaketKey | null;
  /** Entscheidung des Kunden je Zusatz: dazu (true) oder abgewählt (false). Ohne Eintrag gilt, was der Zustand vorgibt. */
  extras: Record<string, boolean>;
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

/** Bekannte Luxusmarken: Hier gibt es nie einen Festpreis im Netz, auch wenn der Schalter aus ist. */
const LUXUS_MARKEN = ["aston martin", "bentley", "bugatti", "ferrari", "koenigsegg", "lamborghini", "maserati", "maybach", "mclaren", "pagani", "rolls royce"];
export const MARKEN = ["Alfa Romeo", "Audi", "BMW", "Citroën", "Cupra", "Dacia", "Fiat", "Ford", "Honda", "Hyundai", "Jaguar", "Jeep", "Kia", "Land Rover", "Lexus", "Mazda", "Mercedes-Benz", "Mini", "Mitsubishi", "Nissan", "Opel", "Peugeot", "Porsche", "Renault", "Seat", "Skoda", "Smart", "Subaru", "Suzuki", "Tesla", "Toyota", "Volkswagen", "Volvo"];
const OLDTIMER_JAHRE = 30;
const wort = (text: string) => text.trim().toLowerCase().replace(/[\s-]+/g, " ");

/** Warum es für dieses Auto keinen Festpreis gibt, oder null. Oldtimer: ab 30 Jahren, wie beim H-Kennzeichen. */
export function begutachtung(a: Pick<Auswahl, "aufbau" | "marke" | "modell" | "baujahr" | "luxus">, heute = new Date()): "oldtimer" | "luxus" | null {
  const jahr = Number(a.baujahr);
  if (a.aufbau === "oldtimer" || (jahr > 0 && Number(heuteInDeutschland(heute).slice(0, 4)) - jahr >= OLDTIMER_JAHRE)) return "oldtimer";
  const marke = wort(a.marke);
  const sKlasse = marke.startsWith("mercedes") && /^s ?klasse|^maybach/.test(wort(a.modell));
  return a.luxus || sKlasse || LUXUS_MARKEN.some((x) => marke === x || marke.startsWith(`${x} `)) ? "luxus" : null;
}
/** V10-Klasse des Autos. Luxus und Oldtimer führen immer zu „Preis nach Begutachtung“. */
export function fahrzeugKlasse(a: Pick<Auswahl, "aufbau" | "marke" | "modell" | "baujahr" | "luxus">, heute = new Date()) {
  return begutachtung(a, heute) ?? AUFBAUTEN.find((x) => x.key === a.aufbau)?.klasse ?? "kompakt";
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
  felgen: "leicht",
  lack: "leicht",
  ziel: null,
  paket: null,
  extras: {},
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
export type ZustandKey = "innen" | "material" | "sitze" | "tierhaare" | "geruch" | "dachhimmel" | "aussen" | "felgen" | "lack";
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
      { key: "", titel: "Sauber", erklaerung: "Der Dachhimmel ist sauber." },
      { key: "leicht", titel: "Leicht", erklaerung: "Leichte Verschmutzung. Das ist in der Innenreinigung dabei." },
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
  { key: "aussen", titel: "Wie schmutzig ist es außen?", zeilen: ["aussen", "felgen"] },
  { key: "lack", titel: "Wie sieht dein Lack aus?", zeilen: ["lack"] },
  { key: "ziel", titel: "Was möchtest du erreichen?", zeilen: [] },
];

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

/** Was der Kunde erreichen möchte. Das Ziel entscheidet mit dem Zustand, welches Paket wir empfehlen. */
export const ZIELE: { key: ZielKey; titel: string; text: string }[] = [
  { key: "alltag", titel: "Sauber für den Alltag", text: "Innen und außen gründlich sauber." },
  { key: "lackglanz", titel: "Mehr Glanz", text: "Innen tief gereinigt, Lack poliert und mit Wachs geschützt." },
  { key: "schutz", titel: "Lack mit Keramik schützen", text: "Lack polieren und danach versiegeln." },
  { key: "wie_neu", titel: "Rundum wie neu", text: "Alles in einem: Keramik, Innenraum, Räder und Glas." },
  { key: "verkauf", titel: "Verkauf vorbereiten", text: "Ein gepflegter Eindruck für den Käufer." },
  { key: "leasing", titel: "Leasingrückgabe", text: `Wir prüfen dein Auto vor der Rückgabe. ${leasingLimit}` },
];

/** Garantie bei Ceramic High End, nur mit den Angaben von Lars (24.12.2026, 02:02 Uhr). Steht im Konfigurator und auf der Paketseite. */
export const HIGH_END_GARANTIE = highEndGarantie;

export const PAKETE: PaketKey[] = ["classic", "signature", "ceramic", "high_end", "leasing"];
/** „Was ist dabei?“ je Paket. Umfang, Standzeiten und Garantie von Ceramic und Ceramic High End: Lars, 24.12.2026, 01:56 bis 02:02 Uhr. */
export const PAKET_PUNKTE: Record<PaketKey, string[]> = {
  classic: ["Handwäsche", "Innenraum saugen und reinigen", "Felgen, Reifen und Scheiben reinigen", "Sprühversiegelung", "Ohne Lackpolitur"],
  signature: ["Alles aus Classic", "Flugrost, Teer und Harz vom Lack lösen", "Einstufige Politur", "Tiefenreinigung von Innenraum und Textilien", "Wachs"],
  ceramic: ["Reinigung außen und innen", "Flugrost, Teer und Harz vom Lack lösen", "Lackdicke messen", "Zweistufige Politur, soweit der Lack es zulässt", "Keramikversiegelung auf dem Lack, Standzeit bis zu 1 Jahr"],
  high_end: [
    "Alles aus Ceramic",
    "Keramik-Vollstufe mit 3 bis 4 Jahren Standzeit",
    "3 Jahre Garantie auf die Schutzleistung der Keramik",
    "Räder abnehmen, reinigen und Felgen versiegeln",
    "Scheiben versiegeln",
    "Leder oder Sitze intensiv reinigen und pflegen",
    "Kunststoffe pflegen",
    "Klavierlack im Innenraum polieren",
    "Geruchsbehandlung",
    "Dein Zustand ist im Preis schon enthalten",
  ],
  leasing: ["Prüfung vor der privaten Rückgabe", "Reinigung innen und außen", "Gemeinsam besprechen, welche Arbeiten helfen"],
};
const PAKET_TEXT: Record<PaketKey, string> = {
  classic: "Gründliche Reinigung innen und außen für den Alltag.",
  signature: "Tiefenreinigung innen und eine Politur für den Lack.",
  ceramic: "Politur und Keramikversiegelung für den Lack.",
  high_end: "Unser größtes Paket: starke Keramik, Räder, Glas und Innenraum in einem.",
  leasing: `Vor der privaten Rückgabe prüfen wir dein Auto und besprechen, welche Arbeiten sinnvoll sind. ${leasingLimit}`,
};
const ZUSATZ_TEXT: Record<string, { titel: string; text: string }> = {
  tierhaare: { titel: "Tierhaare entfernen", text: "Haare aus Polstern, Teppichen und Kofferraum holen." },
  geruch: { titel: "Ozonbehandlung", text: "Behandlung gegen Gerüche im Innenraum." },
  dachhimmel: { titel: "Dachhimmel reinigen", text: "Flecken und Grauschleier entfernen, soweit das Material es zulässt." },
  lederpflege: { titel: "Lederpflege", text: "Leder tief reinigen und imprägnieren." },
  lederfarbe: { titel: "Leder-Farbauffrischung", text: "Frischt die vorhandene Farbe auf. Kein neuer Farbton." },
  kunststoffpflege: { titel: "Kunststoffpflege", text: "Kunststoffe im Innenraum pflegen." },
  alcantara: { titel: "Alcantara reinigen", text: "Schonende Reinigung der Alcantara-Flächen." },
  glas: { titel: "Scheiben versiegeln", text: "Regen perlt auf Front- und Seitenscheiben besser ab." },
  felgen_ceramic: { titel: "Räder abnehmen und Felgen versiegeln", text: "Felgen innen und außen tief reinigen, danach versiegeln." },
  motorraum: { titel: "Motorraum reinigen", text: "Schonende Reinigung mit anschließender Kunststoffpflege." },
  lederreparatur: { titel: "Lederreparatur", text: "Risse, Brandlöcher und kleine Löcher. Ob es geht, sehen wir am Auto." },
  textilreparatur: { titel: "Textilreparatur", text: "Sitz, Teppich oder Dachhimmel, wenn das Gewebe geeignet ist." },
  politur_dreistufig: { titel: "Dreistufige Politur", text: "Für stark beanspruchten Lack, vor der Versiegelung." },
  polymer: { titel: "Polymer-Schutz", text: "Ersetzt den Standardschutz im Paket." },
};
/** Zusätze, die es nur mit diesem Sitzbezug gibt. */
const NUR_MATERIAL: Record<string, Auswahl["material"]> = { lederpflege: "leder", lederfarbe: "leder", lederreparatur: "leder", alcantara: "alcantara" };

type Extra = PriceModel["extras"][string];
const extraVon = (model: PriceModel, key: string): Extra | undefined => (Object.hasOwn(model.extras, key) ? model.extras[key as keyof PriceModel["extras"]] as Extra : undefined);
const passtZumSitz = (key: string, a: Auswahl) => !NUR_MATERIAL[key] || NUR_MATERIAL[key] === a.material;

/** Zusätze aus den Zustandsangaben: Kennung, Grund und, wo es fachlich nicht anders geht, warum er dazugehört. */
export function zustandZusaetze(a: Auswahl): { key: string; weil: string; zwingend: string | null }[] {
  const leder = a.material === "leder" && a.sitze !== "leicht";
  return [
    ...(a.tierhaare ? [{ key: "tierhaare", weil: "Wegen deiner Angabe: Tierhaare im Auto.", zwingend: a.tierhaare === "stark" ? "Gehört dazu: Erst wenn die Haare raus sind, können wir Polster und Teppiche reinigen." : null }] : []),
    ...(a.geruch ? [{ key: "geruch", weil: "Wegen deiner Angabe: Der Geruch bleibt nach dem Lüften.", zwingend: null }] : []),
    ...(a.dachhimmel === "flecken" || a.dachhimmel === "stark"
      ? [{
          key: "dachhimmel",
          weil: a.dachhimmel === "stark" ? "Wegen deiner Angabe: Der Dachhimmel ist stark verschmutzt." : "Wegen deiner Angabe: Flecken am Dachhimmel.",
          zwingend: a.geruch === "stark" && a.extras.geruch !== false ? "Gehört dazu: Starker Geruch sitzt auch im Dachhimmel und kommt sonst zurück." : null,
        }]
      : []),
    ...(leder ? [{ key: "lederpflege", weil: a.sitze === "stark" ? "Wegen deiner Angabe: Dein Leder ist stark beansprucht." : "Wegen deiner Angabe: Dein Leder hat Gebrauchsspuren.", zwingend: null }] : []),
    ...(a.material === "alcantara" && a.sitze !== "leicht" ? [{ key: "alcantara", weil: "Wegen deiner Angabe: Deine Alcantara-Sitze haben Flecken.", zwingend: null }] : []),
  ];
}
/** Stufe eines Zusatzes aus dem Zustand, sonst null. */
function stufeVon(a: Auswahl, key: string, extra: Extra): string | null {
  if (!extra.stages) return null;
  const stufe = (a as unknown as Record<string, unknown>)[key];
  return typeof stufe === "string" && Object.hasOwn(extra.stages, stufe) ? stufe : null;
}
/** Aktive Zusätze für ein Paket: vom Zustand vorgegeben oder selbst gewählt, was es beim Paket oder Sitzbezug nicht gibt, fällt weg. */
function aktiveExtras(a: Auswahl, paket: PaketKey, model: PriceModel): Record<string, string | boolean> {
  const vorgabe = new Map(zustandZusaetze(a).map((z) => [z.key, z]));
  const aktiv: Record<string, string | boolean> = {};
  for (const key of Object.keys(model.extras)) {
    const extra = extraVon(model, key)!;
    if ((extra.onlyFor && !extra.onlyFor.includes(paket)) || !passtZumSitz(key, a)) continue;
    const z = vorgabe.get(key);
    if (!(z?.zwingend || (a.extras[key] ?? Boolean(z)))) continue;
    const stufe = stufeVon(a, key, extra);
    if (extra.stages && !stufe) continue;
    aktiv[key] = stufe ?? true;
  }
  return aktiv;
}

const STUFEN: Stufe[] = ["leicht", "mittel", "stark"];
const hoeher = (x: Stufe, y: Stufe) => (STUFEN.indexOf(y) > STUFEN.indexOf(x) ? y : x);
/** Preis eines Pakets für dieses Auto. Innenraum und Sitze sowie Außen und Felgen zählen über die höhere Stufe, nie doppelt. */
function rechne(a: Auswahl, paket: PaketKey, model: PriceModel, extras = aktiveExtras(a, paket, model)): QuoteV10 {
  const pkg = model.packages[paket];
  const mitLack = pkg.lackSurcharge || pkg.conditionIncluded === true;
  return quoteV10({
    package: paket,
    vehicleClass: a.fahrzeug,
    innen: hoeher(a.innen, a.sitze),
    aussen: hoeher(a.aussen, a.felgen),
    lack: mitLack && a.lack !== "unsicher" ? a.lack : "leicht",
    extras,
  }, model);
}

/**
 * Eine klare Empfehlung aus Ziel und Zustand, mit Grund. Kostet die Auswahl so viel wie das nächstgrößere Paket,
 * empfehlen wir das größere: Dort ist für das gleiche Geld mehr dabei.
 */
export function empfehlung(a: Auswahl, model: PriceModel): { paket: PaketKey; grund: string } {
  const innen = hoeher(a.innen, a.sitze);
  const lack = a.lack === "mittel" || a.lack === "stark";
  if (a.ziel === "leasing") return { paket: "leasing", grund: "Weil du dein Auto zurückgibst und wir es vorher mit dir durchgehen." };
  if (a.ziel === "wie_neu") return { paket: "high_end", grund: "Weil du alles auf einmal willst. Hier kostet dein Zustand nichts extra." };
  let rat: { paket: PaketKey; grund: string } = { paket: "classic", grund: "Weil eine gründliche Reinigung innen und außen für dein Ziel reicht." };
  if (a.ziel === "schutz") rat = { paket: "ceramic", grund: "Weil wir deinen Lack erst polieren und dann mit Keramik versiegeln." };
  else if (a.ziel === "lackglanz") rat = { paket: "signature", grund: lack ? "Weil dein Lack Spuren hat und die Politur ihn wieder glänzen lässt." : "Weil die Politur deinem Lack mehr Glanz gibt." };
  else if (a.ziel === "verkauf" && (lack || innen !== "leicht"))
    rat = { paket: "signature", grund: lack ? "Weil dein Lack Spuren hat, die ein Käufer sofort sieht." : "Weil dein Innenraum eine Tiefenreinigung braucht, bevor ein Käufer einsteigt." };
  const reihe: PaketKey[] = ["classic", "signature", "ceramic", "high_end"];
  for (let i = reihe.indexOf(rat.paket); i < reihe.length - 1; i += 1) {
    const jetzt = rechne(a, reihe[i], model).totalEur;
    const naechstes = rechne(a, reihe[i + 1], model).totalEur;
    if (jetzt === null || naechstes === null || jetzt < naechstes) break;
    rat = { paket: reihe[i + 1], grund: `Weil ${model.packages[reihe[i]].label} mit deinen Zusätzen mindestens genauso viel kostet.` };
  }
  return rat;
}
/** Das geltende Paket: selbst gewählt, sonst empfohlen. */
export const paketVon = (a: Auswahl, model: PriceModel): PaketKey => a.paket ?? empfehlung(a, model).paket;

/** Zusatz an- oder abwählen. */
export function schalte(a: Auswahl, key: string, an: boolean): Auswahl {
  return { ...a, extras: { ...a.extras, [key]: an } };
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
    ...PAKETE.filter((key) => !Object.hasOwn(model.packages, key)).map((key) => `paket:${key}`),
    ...[...klassen].filter((key) => !Object.hasOwn(model.vehicleClasses, key)).map((key) => `klasse:${key}`),
    ...Object.entries(FESTE_STUFEN).flatMap(([key, stufen]) => stufen.filter((stufe) => !Object.hasOwn(extraVon(model, key)?.stages ?? {}, stufe)).map((stufe) => `extra:${key}:${stufe}`)),
    ...Object.keys(model.extras).filter((key) => extraVon(model, key)?.stages && !Object.hasOwn(FESTE_STUFEN, key)).map((key) => `frage:${key}`),
  ];
}
/** Stufen, die das Preismodell für die Zustandsfragen haben muss (gleiche Liste wie im Panel). */
const FESTE_STUFEN: Record<string, string[]> = {
  tierhaare: ["leicht", "mittel", "stark"],
  geruch: ["leicht", "deutlich", "stark"],
  dachhimmel: ["leicht", "flecken", "stark"],
};

/** Orte mit kostenlosem Hol- und Bringservice (aus `src/data/site.ts`). */
export const ABHOL_ORTE = priced(() => cities
  .filter((city) => cityPickupFee(city) === 0)
  .map((city) => ({ slug: city.slug, name: city.name, kostenlos: true as const })));
export const ABHOL_HINWEIS = pickupAddressNote;


const euro = (n: number) => `${n.toLocaleString("de-DE")} €`;
export const NACH_BEGUTACHTUNG = "Preis nach Begutachtung";

/** Betrag einer Zeile. Dieselbe Funktion füllt Karte und Preisbox, deshalb steht überall derselbe Text. */
const zeilenText = (z: CustomerLineV10, richtwert = z.guide) =>
  z.included ? "inklusive" : z.maxAmount ? "im Höchstbetrag" : z.eur === 0 ? "ohne Aufpreis" : `${richtwert ? "Richtwert " : z.from ? "ab " : ""}${euro(z.eur)}`;
/** Den Lack sehen wir erst am Auto: „unsicher“ und starker Lack ohne Politur im Paket bleiben ein Richtwert. */
const lackRichtwert = (a: Auswahl, paket: PaketKey, model: PriceModel) =>
  (a.lack === "unsicher" && model.packages[paket].lackSurcharge) || a.lack === "stark";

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

export function zusammenfassung(a: Auswahl, model: PriceModel): Zusammenfassung {
  const paket = paketVon(a, model);
  const extras = aktiveExtras(a, paket, model);
  const q = rechne(a, paket, model, extras);
  const rueckruf = q.status !== "price" || q.totalEur === null;
  const richtwert = q.guideValue || lackRichtwert(a, paket, model);
  const name = (key: string) => ZUSATZ_TEXT[key]?.titel ?? extraVon(model, key)?.label ?? key;
  return {
    paket,
    rueckruf,
    preisEur: rueckruf ? null : q.totalEur,
    preisText: rueckruf ? NACH_BEGUTACHTUNG : `${richtwert ? "Richtwert " : q.fromPrice ? "ab " : ""}${euro(q.totalEur!)}`,
    posten: rueckruf
      ? [{ key: "paket", label: model.packages[paket].label, betrag: "nach Begutachtung" }, ...Object.keys(extras).map((key) => ({ key, label: name(key), betrag: "nach Begutachtung" }))]
      : q.customerLines.map((z) => ({
          key: z.key,
          label: z.key === "paket" ? z.label : name(z.key),
          betrag: z.key === "paket" ? paketPreis(a, paket, model, q) : zeilenText(z),
        })),
    anfrage: PARTNER_LEISTUNGEN.filter((p) => a.partner.includes(p.key)).map((p) => ({ key: p.key, label: `${p.titel} (Meister-Partner)`, betrag: "auf Anfrage" })),
    extras: Object.keys(extras),
    hinweise: rueckruf
      ? ["Wir sehen uns dein Auto persönlich an und nennen dir danach den Preis."]
      : [
          ...(richtwert ? ["Richtwert: Den verbindlichen Preis nennen wir nach der Prüfung deines Autos."] : []),
          ...(q.maxAmount ? ["Alcantara und Dachhimmel betreffen dieselbe Fläche. Du zahlst nur den höheren Betrag."] : []),
        ],
  };
}

export type PaketKarte = { key: PaketKey; titel: string; text: string; punkte: string[]; preisText: string; empfohlen: boolean; grund: string | null; gewaehlt: boolean };
const paketPreis = (a: Auswahl, paket: PaketKey, model: PriceModel, q = rechne(a, paket, model, {})) =>
  q.status !== "price" ? NACH_BEGUTACHTUNG : zeilenText(q.customerLines[0], q.customerLines[0].guide || lackRichtwert(a, paket, model));
/** Alle Pakete mit dem Preis für genau dieses Auto. Der Zustand steckt im Paketpreis, die Zusätze stehen einzeln darunter. */
export function paketKarten(a: Auswahl, model: PriceModel, inhalte: Inhalte = {}): PaketKarte[] {
  const rat = empfehlung(a, model);
  const gewaehlt = paketVon(a, model);
  return PAKETE.map((key) => ({
    key,
    titel: model.packages[key].label,
    text: inhalte[`paket:${key}`]?.text ?? PAKET_TEXT[key],
    punkte: PAKET_PUNKTE[key],
    preisText: paketPreis(a, key, model),
    empfohlen: rat.paket === key,
    grund: rat.paket === key ? rat.grund : null,
    gewaehlt: gewaehlt === key,
  }));
}

export type ZusatzKarte = {
  key: string;
  titel: string;
  text: string;
  preisText: string;
  an: boolean;
  /** Grund aus den Zustandsangaben, sonst null. */
  weil: string | null;
  /** Fachlich nötig: nicht abwählbar, mit Begründung. */
  zwingend: string | null;
  inklusive: boolean;
};
/** Zusätze für das geltende Paket. `weil` gesetzt: aus dem Zustand, steht oben. Die übrigen sind freiwillig. */
export function zusatzKarten(a: Auswahl, model: PriceModel, inhalte: Inhalte = {}): ZusatzKarte[] {
  const paket = paketVon(a, model);
  const aktiv = aktiveExtras(a, paket, model);
  const vorgabe = new Map(zustandZusaetze(a).map((z) => [z.key, z]));
  return Object.keys(model.extras).flatMap((key) => {
    const extra = extraVon(model, key)!;
    const stufe = stufeVon(a, key, extra);
    const z = vorgabe.get(key);
    // Zusätze mit Stufen gibt es nur, wenn der Zustand eine nennt.
    if ((extra.onlyFor && !extra.onlyFor.includes(paket)) || !passtZumSitz(key, a) || (extra.stages && (!stufe || !z))) return [];
    const inklusive = extra.includedIn?.includes(paket) === true;
    // Was im Paket ohnehin dabei ist, steht in dessen Liste. Hier zählt nur, was der Zustand verlangt.
    if (inklusive && !z) return [];
    const q = rechne(a, paket, model, { ...aktiv, [key]: stufe ?? true });
    const zeile = q.customerLines.find((x) => x.key === key);
    return [{
      key,
      titel: ZUSATZ_TEXT[key]?.titel ?? extra.label,
      text: inhalte[`extra:${key}`]?.text ?? ZUSATZ_TEXT[key]?.text ?? "",
      preisText: zeile ? zeilenText(zeile) : "nach Begutachtung",
      an: Object.hasOwn(aktiv, key),
      weil: z?.weil ?? null,
      zwingend: z?.zwingend ?? null,
      inklusive,
    }];
  });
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

/** Alles, was der Betreiber für den Auftrag wissen muss, in lesbaren Zeilen (Grenze im Panel: 2600 Zeichen, die Nachricht hat höchstens 1500). */
function anfrageText(a: Auswahl, k: Kontakt, s: Zusammenfassung, model: PriceModel, ortName: string | undefined, heute: Date) {
  const zustand = ZUSTAND_ZEILEN.map((zeile) => zeileFuer(zeile, a)).map((z) => `${z.titel} ${(z.optionen.find((o) => o.key === a[z.key]) ?? z.optionen[0]).titel}`);
  const rat = empfehlung(a, model).paket;
  const abgewaehlt = zustandZusaetze(a).filter((z) => !s.extras.includes(z.key)).map((z) => ZUSATZ_TEXT[z.key].titel);
  const grund = begutachtung(a, heute);
  return [
    "Anfrage aus dem Preis-Konfigurator",
    `Fahrzeug: ${a.marke.trim()} ${a.modell.trim()}, Baujahr ${a.baujahr}, ${AUFBAUTEN.find((x) => x.key === a.aufbau)?.titel}${grund === "luxus" ? " (Luxusfahrzeug)" : grund === "oldtimer" && a.aufbau !== "oldtimer" ? " (Oldtimer)" : ""}`,
    `Zustand: ${zustand.join(", ")}`,
    `Ziel: ${ZIELE.find((z) => z.key === a.ziel)?.titel}`,
    `Paket: ${model.packages[s.paket].label}${rat === s.paket ? " (empfohlen)" : ` (empfohlen war ${model.packages[rat].label})`}`,
    `Preis laut Konfigurator: ${s.preisText}`,
    s.rueckruf ? "Bitte zurückrufen und den Preis nach der Begutachtung nennen." : "",
    `Leistungen: ${s.posten.map((z) => (s.rueckruf ? z.label : `${z.label} ${z.betrag}`)).join("; ")}`,
    abgewaehlt.length ? `Vom Kunden abgewählt: ${abgewaehlt.join(", ")}` : "",
    s.anfrage.length ? `Partnerleistungen auf Anfrage: ${PARTNER_LEISTUNGEN.filter((p) => a.partner.includes(p.key)).map((p) => p.titel).join(", ")}` : "",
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
  const { auswahl: roh, kennung, kontakt: k, website } = raw as KonfiguratorAnfrage;
  need(kurz(website, 200) && website.trim() === "", "Anfrage abgelehnt.");
  need(kurz(kennung, 36) && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(kennung), "Anfragekennung fehlt.");
  need(keys(roh, Object.keys(STARTAUSWAHL)), "Unbekannte Auswahl.");
  need(AUFBAUTEN.some((x) => x.key === roh.aufbau), "Unbekannter Aufbau.");
  need([roh.marke, roh.modell, roh.baujahr].every((x) => typeof x === "string") && typeof roh.luxus === "boolean", "Angaben zum Auto fehlen.");
  const autoFehler = fahrzeugFehler(roh, heute);
  need(!autoFehler, autoFehler?.text ?? "");
  // Die Preisklasse bestimmt immer der Server, nie der Browser.
  const a: Auswahl = { ...roh, fahrzeug: fahrzeugKlasse(roh, heute) };
  need(ANNAHME_ORTE.some((o) => o.key === a.annahme), "Unbekannter Annahmeort.");
  for (const z of ZUSTAND_ZEILEN) need(z.optionen.some((o) => o.key === a[z.key]), `Unbekannte Antwort bei ${z.titel}.`);
  need(ZIELE.some((z) => z.key === a.ziel), "Ziel fehlt.");
  need(a.paket === null || PAKETE.includes(a.paket), "Unbekanntes Paket.");
  need(
    a.extras && typeof a.extras === "object" && !Array.isArray(a.extras) && Object.entries(a.extras).every(([key, an]) => Object.hasOwn(model.extras, key) && typeof an === "boolean"),
    "Unbekannte Leistung.",
  );
  need(
    Array.isArray(a.partner) && new Set(a.partner).size === a.partner.length && a.partner.every((key) => PARTNER_LEISTUNGEN.some((x) => x.key === key)),
    "Unbekannte Partnerleistung.",
  );
  need(a.abholung === "" || a.abholung === "andere" || ABHOL_ORTE.some((o) => o.slug === a.abholung), "Unbekannter Abholort.");
  need(keys(k, ["name", "email", "telefon", "nachricht", "wunschtag", "datenschutz"]), "Unbekannte Kontaktangaben.");
  need(kurz(k.name, 200) && kurz(k.email, 200) && kurz(k.telefon, 60) && kurz(k.nachricht, 1500) && kurz(k.wunschtag, 10), "Angabe zu lang.");
  const s = zusammenfassung(a, model);
  const fehler = kontaktFehler(k, heute, bringtNach(a), s.rueckruf);
  need(!fehler, fehler?.text ?? "");
  const ort = ABHOL_ORTE.find((o) => o.slug === a.abholung);
  return {
    kennung,
    preisEur: s.preisEur,
    zusammenfassung: s,
    /** Nur die Angaben des Kunden, ohne Preis: Eine Wiederholung nach einer Preisänderung bleibt dieselbe Anfrage. */
    angaben: {
      auswahl: { ...a, partner: [...a.partner].sort(), paket: s.paket, extras: Object.fromEntries(Object.entries(a.extras).sort(([x], [y]) => (x < y ? -1 : 1))) },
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
      note: anfrageText(a, k, s, model, ort?.name, heute),
      total_cents: (s.preisEur ?? 0) * 100,
      preferred_date: k.wunschtag,
      pickup_requested: a.abholung !== "",
    },
  };
}
export type GepruefteAnfrage = ReturnType<typeof pruefeAnfrage>;
