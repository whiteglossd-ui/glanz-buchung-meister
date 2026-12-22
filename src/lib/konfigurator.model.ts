import { feiertag } from "./feiertage.mjs";
import { eur } from "./utils.ts";
import { ceramicWheels, surfaceNotice } from "../data/prices.ts";
import {
  cities,
  cityPickupFee,
  extraIncluded,
  extras,
  leasingFromPrice,
  leasingLimit,
  packages,
  pickupAddressNote,
  quoteTotal,
  vehicleClasses,
  type PackageId,
  type VehicleClass,
} from "../data/site.ts";
import { lossburgAddressLabel, lossburgLocation } from "../data/home-location.ts";

/**
 * Preis-Konfigurator: reine Logik ohne React, im Browser und auf dem Server gleich.
 * Er rechnet mit den heutigen Preisen der Webseite (`quoteTotal`), nie mit eigenen Zahlen. Für Zustandsstufen
 * gibt es heute keinen Preis: Die Auswahl geht mit der Anfrage mit, der Aufpreis steht als „nach Prüfung“ da.
 */
export type Stufe = "leicht" | "mittel" | "stark";
export type PaketKey = "classic" | "signature" | "ceramic" | "leasing";
export type AufbauKey = "kleinwagen" | "kompakt" | "mittelklasse" | "limousine" | "suv" | "cabrio" | "van" | "oldtimer";
export type AnnahmeKey = "horb" | "lossburg";
export type Auswahl = {
  aufbau: AufbauKey;
  /** Klassenkennung, die das Panel kennt. Den Faktor bestimmt `PREISKLASSE`. */
  fahrzeug: string;
  marke: string;
  modell: string;
  innen: Stufe;
  sitze: Stufe;
  aussen: Stufe;
  lack: Stufe;
  paket: PaketKey | null;
  /** Kennungen aus `extras` in `src/data/site.ts`. */
  extras: string[];
  abholung: string;
  /** Nur bei „Selbst bringen“ (abholung leer): wo wir das Auto annehmen. */
  annahme: AnnahmeKey;
};
export type Karte = { key: string; titel: string; erklaerung: string; tipp: string; preisText: string; dauerText?: string | null };

/** Ablauf: drei Schritte, Kontakt erst in der Übersicht. */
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

/** Panel-Kennung → heutige Preisklasse. `null` heißt: kein Online-Preis, Preis nach Prüfung. */
export const PREISKLASSE: Record<string, VehicleClass["id"] | null> = {
  kleinwagen: "kompakt",
  kompakt: "kompakt",
  mittelklasse: "suv",
  van_transporter: "transporter",
  luxus: null,
  oldtimer: null,
};

/** Klasse zum Aufbau; der Luxus-Schalter führt immer zu „Preis nach Prüfung“. */
export function klasseFuer(aufbau: AufbauKey, luxus: boolean) {
  if (luxus) return "luxus";
  return AUFBAUTEN.find((x) => x.key === aufbau)?.klasse ?? "kompakt";
}

/** Annahme bei „Selbst bringen“ (Fakten aus `src/data/site.ts`: Horb, Werkstatt Loßburg ab 1. Januar 2027). */
export const ANNAHME_ORTE: { key: AnnahmeKey; titel: string; text: string }[] = [
  { key: "horb", titel: "Horb am Neckar", text: "Arnistal 27, 72160 Horb am Neckar · nach Termin" },
  // Vollständige Adresse aus `src/data/home-location.ts`.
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
  lack: "leicht",
  paket: null,
  extras: [],
  abholung: "",
  annahme: "horb",
};

const STUFEN: Stufe[] = ["leicht", "mittel", "stark"];
const PAKETE: PaketKey[] = ["classic", "signature", "ceramic", "leasing"];

const STUFEN_TEXT: Record<"innen" | "aussen" | "lack", Record<Stufe, { titel: string; erklaerung: string; tipp: string }>> = {
  innen: {
    leicht: { titel: "Leicht", erklaerung: "Alltagsspuren, etwas Staub und Krümel.", tipp: "Lose Gegenstände vorher ausräumen spart Zeit." },
    mittel: { titel: "Mittel", erklaerung: "Sichtbare Flecken, Sand in Teppichen, deutliche Gebrauchsspuren.", tipp: "Beschreibe größere Flecken kurz im Textfeld." },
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

/** Heutiges Paket der Webseite. Leasing hat keinen eigenen Katalogeintrag, nur den Einstiegspreis `leasingFromPrice`. */
const KATALOG: Record<Exclude<PaketKey, "leasing">, PackageId> = { classic: "basis", signature: "premium", ceramic: "keramik" };
const katalogPaket = (paket: PaketKey) => (paket === "leasing" ? null : packages.find((p) => p.id === KATALOG[paket])!);
export const paketName = (paket: PaketKey) => katalogPaket(paket)?.name ?? "Leasingrückgabe";

/** „Was ist dabei?“ je Paket, direkt aus den Paketen der Webseite. */
export const paketPunkte = (paket: PaketKey): string[] =>
  katalogPaket(paket)?.items ?? ["Prüfung vor der privaten Rückgabe", "Reinigung innen und außen", "Gemeinsam besprechen, welche Arbeiten helfen"];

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
    // Keine Nachzahlungsgarantie: gleicher Hinweis wie auf der Webseite (`leasingLimit`).
    erklaerung: `Vor der privaten Rückgabe prüfen wir dein Auto und besprechen, welche Arbeiten sinnvoll sind. ${leasingLimit}`,
    tipp: "Früh vor dem Rückgabetermin anfragen, dann bleibt Zeit für alles Nötige.",
  },
};

const EXTRA_TIPP: Record<string, string> = {
  felgen: "Sinnvoll, wenn Bremsstaub auch innen in den Felgen sitzt.",
  motor: "Sag uns vorher, wenn am Motor etwas undicht oder defekt ist.",
  leder: "Im Ceramic-Paket bereits enthalten.",
  alcantara: "Zusammen mit dem Dachhimmel zählt der Höchstbetrag.",
  glas: "Im Ceramic-Paket bereits enthalten.",
  cabrio: "Den Preis bestätigen wir, wenn wir das Verdeck gesehen haben.",
  "leder-repair": "Preis je Stelle. Ob eine Reparatur hält, sehen wir am Material.",
  "stoff-loch": "Preis je Stelle. Ob eine Reparatur hält, sehen wir am Gewebe.",
};

/** Zusatzleistungen, die schon im Schritt „Zustand“ abgefragt werden: Zeile ↔ Kennung in `src/data/site.ts`. */
const ZUSTAND_EXTRA = { tierhaare: "tierhaar", geruch: "ozon", dachhimmel: "dachhimmel" } as const;
const ZUSTAND_EXTRA_IDS: readonly string[] = Object.values(ZUSTAND_EXTRA);
type StufenZeile = "innen" | "sitze" | "aussen" | "lack";
export type ZustandZeile = {
  key: StufenZeile | keyof typeof ZUSTAND_EXTRA;
  titel: string;
  gruppe: "innen" | "aussen";
  optionen: { key: string; titel: string; erklaerung: string }[];
};
const stufenOptionen = (bereich: "innen" | "aussen" | "lack", titel?: Record<Stufe, string>) =>
  STUFEN.map((stufe) => ({ key: stufe, titel: titel?.[stufe] ?? STUFEN_TEXT[bereich][stufe].titel, erklaerung: STUFEN_TEXT[bereich][stufe].erklaerung }));

/** Tierhaare, Geruch und Dachhimmel haben heute genau einen Preis. Deshalb gibt es dort keine Stufen. */
export const ZUSTAND_ZEILEN: ZustandZeile[] = [
  { key: "innen", titel: "Innenraum", gruppe: "innen", optionen: stufenOptionen("innen") },
  {
    key: "sitze", titel: "Sitzflecken", gruppe: "innen", optionen: [
      { key: "leicht", titel: "Keine", erklaerung: "Gebrauchsspuren, aber keine Flecken auf den Sitzen." },
      { key: "mittel", titel: "Einzelne Flecken", erklaerung: "Einzelne Flecken, zum Beispiel Kaffee auf dem Beifahrersitz." },
      { key: "stark", titel: "Starke Flecken", erklaerung: "Mehrere tief eingezogene Flecken." },
    ],
  },
  {
    key: "tierhaare", titel: "Tierhaare", gruppe: "innen", optionen: [
      { key: "", titel: "Keine", erklaerung: "Du siehst keine Tierhaare im Auto." },
      { key: "ja", titel: "Vorhanden", erklaerung: "Wir entfernen Tierhaare aus Polstern, Teppichen und Kofferraum." },
    ],
  },
  {
    key: "geruch", titel: "Geruch", gruppe: "innen", optionen: [
      { key: "", titel: "Keiner", erklaerung: "Im Auto riecht es neutral." },
      { key: "ja", titel: "Vorhanden", erklaerung: "Geruchsbehandlung mit Ozon, zum Beispiel gegen Rauch, Tiergeruch oder Feuchtigkeit." },
    ],
  },
  {
    key: "dachhimmel", titel: "Dachhimmel", gruppe: "innen", optionen: [
      { key: "", titel: "Sauber", erklaerung: "Der Dachhimmel braucht keine eigene Reinigung." },
      { key: "ja", titel: "Reinigen", erklaerung: "Wir entfernen Flecken und Grauschleier, soweit das Material es zulässt." },
    ],
  },
  { key: "aussen", titel: "Außenwäsche", gruppe: "aussen", optionen: stufenOptionen("aussen") },
  { key: "lack", titel: "Lack", gruppe: "aussen", optionen: stufenOptionen("lack", { leicht: "Gut erhalten", mittel: "Waschspuren", stark: "Stark beansprucht" }) },
];

const istExtraZeile = (key: ZustandZeile["key"]): key is keyof typeof ZUSTAND_EXTRA => Object.hasOwn(ZUSTAND_EXTRA, key);

export function zustandWert(zeile: ZustandZeile, a: Auswahl): string {
  return istExtraZeile(zeile.key) ? (a.extras.includes(ZUSTAND_EXTRA[zeile.key]) ? "ja" : "") : a[zeile.key];
}
export const zustandOption = (zeile: ZustandZeile, a: Auswahl) =>
  zeile.optionen.find((o) => o.key === zustandWert(zeile, a)) ?? zeile.optionen[0];
export function zustandSetzen(zeile: ZustandZeile, option: string, a: Auswahl): Partial<Auswahl> {
  return istExtraZeile(zeile.key) ? { extras: extraUmschalten(a.extras, ZUSTAND_EXTRA[zeile.key], option !== "") } : { [zeile.key]: option };
}
export const extraUmschalten = (liste: string[], id: string, an: boolean) => [...liste.filter((x) => x !== id), ...(an ? [id] : [])];

/** Preistext unter der gewählten Zustandsstufe. */
export function zustandPreisText(zeile: ZustandZeile, a: Auswahl) {
  const wert = zustandWert(zeile, a);
  const klasse = preisklasse(a);
  if (istExtraZeile(zeile.key)) {
    const extra = extras.find((e) => e.id === ZUSTAND_EXTRA[zeile.key as keyof typeof ZUSTAND_EXTRA])!;
    return !wert ? "" : klasse ? `+ ab ${eur(extra.price * klasse.factor)}` : "Preis nach Prüfung";
  }
  // Lack zählt nur bei Paketen mit Politur. Vor der Paketwahl ist das noch offen.
  if (wert === "leicht" || (zeile.key === "lack" && a.paket && !mitPolitur(a.paket))) return "";
  return "Aufpreis nach Prüfung";
}

/** Die neun Orte mit kostenlosem Hol- und Bringservice (aus `src/data/site.ts`). */
export const ABHOL_ORTE = cities
  .filter((city) => cityPickupFee(city) === 0)
  .map((city) => ({ slug: city.slug, name: city.name, kostenlos: true as const }));
export const ABHOL_HINWEIS = pickupAddressNote;

const mitPolitur = (paket: PaketKey) => paket === "signature" || paket === "ceramic";
const preisklasse = (a: Pick<Auswahl, "fahrzeug">) => vehicleClasses.find((c) => c.id === PREISKLASSE[a.fahrzeug]) ?? null;

/** Zusatzleistungen, die man heute anfragen kann. Verdeckpflege nur beim Cabrio. */
const waehlbareExtras = (a: Pick<Auswahl, "aufbau">) => extras.filter((e) => e.requestable !== false && (e.id !== "cabrio" || a.aufbau === "cabrio"));

/** Gewählte Zusatzleistungen in Katalogreihenfolge, ohne die im Paket enthaltenen und ohne unpassende (z. B. nach Fahrzeugwechsel). */
export function gewaehlteExtras(a: Auswahl, paket: PaketKey) {
  const katalog = katalogPaket(paket)?.id;
  return waehlbareExtras(a).filter((e) => a.extras.includes(e.id) && !extraIncluded(katalog, e.id));
}

export type Zusammenfassung = {
  paket: PaketKey;
  preisCent: number | null;
  preisText: string;
  dauerText: string | null;
  zeilen: { label: string; betrag: string }[];
  hinweise: string[];
};

/** Laufender Preis und Zeit. Ohne Paketwahl zeigt der Konfigurator Classic als Einstieg. */
export function zusammenfassung(a: Auswahl): Zusammenfassung {
  const paket = a.paket ?? "classic";
  const klasse = preisklasse(a);
  const gewaehlt = gewaehlteExtras(a, paket);
  // Vor der Paketwahl ist offen, ob der Lack zählt.
  const lackZaehlt = !a.paket || mitPolitur(paket);
  const erhoeht = ZUSTAND_ZEILEN.filter((z) => !istExtraZeile(z.key) && zustandWert(z, a) !== "leicht" && (z.key !== "lack" || lackZaehlt));
  // „Stark“ ist immer ein Richtwert, auch beim Lack ohne Politur: Den Aufwand sehen wir erst am Auto.
  const stark = [a.innen, a.sitze, a.aussen, a.lack].includes("stark");
  const hinweise: string[] = [];
  if (!lackZaehlt && a.lack !== "leicht")
    hinweise.push(`Der Lackzustand ändert den Preis bei ${paketName(paket)} nicht, denn das Paket enthält keine Politur.`);

  if (!klasse || (paket === "ceramic" && klasse.id === "transporter" && stark)) {
    return {
      paket,
      preisCent: null,
      preisText: "Preis nach Prüfung",
      dauerText: null,
      zeilen: [],
      hinweise: [...hinweise, "Preis und Dauer nennen wir dir nach der Prüfung deines Autos."],
    };
  }

  // Leasing: heutiger Einstiegspreis mit demselben Klassenfaktor wie Pakete und Zusatzleistungen.
  const quote = quoteTotal({ packageId: paket === "leasing" ? "premium" : KATALOG[paket], classId: klasse.id, extraIds: gewaehlt.map((e) => e.id) });
  const grund = (katalogPaket(paket)?.price ?? leasingFromPrice) * klasse.factor;
  const total = grund + quote.extrasSum;
  if (erhoeht.length) hinweise.push(`Aufpreis nach Prüfung: ${erhoeht.map((z) => z.titel).join(", ")}. Wir nennen ihn dir, bevor du zusagst.`);
  if (stark) hinweise.push("Richtwert: Bei starkem Zustand nennen wir den Endpreis nach der Prüfung. Es kann auch länger dauern.");
  if (quote.maximum) hinweise.push(surfaceNotice);
  const dauer = katalogPaket(paket)?.duration ?? null;
  if (!dauer) hinweise.push("Die Dauer klären wir nach der Prüfung deines Autos.");
  // Mit offenem Aufpreis ist die Summe kein Höchstbetrag mehr.
  const vorsatz = quote.maximum ? (erhoeht.length || stark ? "Richtwert" : "Höchstbetrag") : stark ? "Richtwert ab" : "ab";
  return {
    paket,
    preisCent: Math.round(total * 100),
    preisText: `${vorsatz} ${eur(total)}`,
    dauerText: dauer,
    zeilen: [
      { label: `${paketName(paket)} · ${klasse.label}`, betrag: `ab ${eur(grund)}` },
      ...gewaehlt.map((e) => ({ label: extraName(e, paket), betrag: `+ ab ${eur(e.price * klasse.factor)}` })),
      ...erhoeht.map((z) => ({ label: `${z.titel}: ${zustandOption(z, a).titel}`, betrag: "nach Prüfung" })),
    ],
    hinweise,
  };
}

export function paketKarten(a: Auswahl): Karte[] {
  return PAKETE.map((paket) => {
    const s = zusammenfassung({ ...a, paket });
    return { key: paket, titel: paketName(paket), ...PAKET_TEXT[paket], preisText: s.preisText, dauerText: s.dauerText };
  });
}

type KatalogExtra = (typeof extras)[number];
/** Im Ceramic-Paket sind Felgenreinigung und Versiegelung enthalten; zusätzlich gibt es nur die Demontage. */
const extraName = (e: KatalogExtra, paket: PaketKey) => (paket === "ceramic" && e.id === "felgen" ? "Felgen-Demontage und Tiefenreinigung" : e.name);

export function extraKarten(a: Auswahl): Karte[] {
  const paket = a.paket ?? "classic";
  const klasse = preisklasse(a);
  return waehlbareExtras(a)
    .filter((e) => !ZUSTAND_EXTRA_IDS.includes(e.id))
    .map((e) => ({
      key: e.id,
      titel: extraName(e, paket),
      erklaerung: paket === "ceramic" && e.id === "felgen" ? ceramicWheels : `${e.hint}.`,
      tipp: EXTRA_TIPP[e.id] ?? "Sprich uns gern darauf an.",
      preisText: extraIncluded(katalogPaket(paket)?.id, e.id) ? "inklusive" : klasse ? `+ ab ${eur(e.price * klasse.factor)}` : "nach Prüfung",
    }));
}

/* ---------- Anfrage: Der Server prüft alles selbst und rechnet den Preis neu. ---------- */

/** `adresse`: nur bei Abholung, wie im heutigen Anfrageformular Pflicht. Bei „Anderer Ort“ mit Postleitzahl und Ort. */
export type Kontakt = { name: string; email: string; telefon: string; nachricht: string; wunschtag: string; adresse: string; datenschutz: boolean };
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
const bringtNach = (a: Pick<Auswahl, "abholung" | "annahme">): AnnahmeKey | null => (a.abholung === "" ? a.annahme : null);

/**
 * Erster Fehler in den Kontaktangaben oder null. Browser und Server prüfen gleich, die Grenzen passen zur Annahme im Panel.
 * Loßburg: Vor der Eröffnung gibt es dort keine Übergabe, also auch keinen Wunschtag.
 */
export function kontaktFehler(k: Kontakt, heute = new Date(), a: Pick<Auswahl, "abholung" | "annahme"> = STARTAUSWAHL): { feld: keyof Kontakt; text: string } | null {
  const name = k.name.trim();
  const email = k.email.trim();
  const telefon = k.telefon.trim();
  if (name.length < 2 || name.length > 120) return { feld: "name", text: "Bitte gib deinen Namen mit 2 bis 120 Zeichen an." };
  if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { feld: "email", text: "Bitte gib eine gültige E-Mail-Adresse an." };
  if (telefon && !/^\+?[\d ()/.-]{6,40}$/.test(telefon))
    return { feld: "telefon", text: "Bitte gib deine Telefonnummer mit 6 bis 40 Zeichen an oder lass das Feld leer." };
  if (k.wunschtag !== "" && !istWunschtagErlaubt(k.wunschtag, heute))
    return { feld: "wunschtag", text: "Wunschtermine gibt es nur Montag bis Freitag, frühestens ab morgen. An Feiertagen sowie am 24. und 31. Dezember ist geschlossen." };
  if (k.wunschtag !== "" && bringtNach(a) === "lossburg" && k.wunschtag < lossburgLocation.openingIso)
    return { feld: "wunschtag", text: `Die Werkstatt in Loßburg öffnet am ${lossburgLocation.opening}. Bitte wähle einen späteren Tag oder die Übergabe in Horb.` };
  if (a.abholung !== "" && (k.adresse.trim().length < 3 || k.adresse.trim().length > 120))
    return { feld: "adresse", text: `Bitte gib an, wo wir dein Auto abholen sollen: Straße, Hausnummer${a.abholung === "andere" ? ", Postleitzahl und Ort" : " und Ortsteil"}.` };
  if (k.datenschutz !== true) return { feld: "datenschutz", text: "Bitte bestätige den Datenschutz-Hinweis." };
  return null;
}

/** Alles, was der Betreiber für den Auftrag wissen muss, in lesbaren Zeilen (höchstens 2600 Zeichen, Grenze im Panel). */
function anfrageText(a: Auswahl & { paket: PaketKey }, k: Kontakt, s: Zusammenfassung, ortName: string | undefined) {
  const weitere = gewaehlteExtras(a, a.paket).filter((e) => !ZUSTAND_EXTRA_IDS.includes(e.id)).map((e) => extraName(e, a.paket));
  return [
    "Anfrage aus dem Preis-Konfigurator",
    `Fahrzeug: ${AUFBAUTEN.find((x) => x.key === a.aufbau)?.titel}${a.fahrzeug === "luxus" ? " (Luxusfahrzeug)" : ""}`,
    `Zustand: ${ZUSTAND_ZEILEN.map((z) => `${z.titel} ${zustandOption(z, a).titel}`).join(", ")}`,
    `Paket: ${paketName(a.paket)}`,
    // Mit Online-Preis stehen die Leistungen schon in der Aufstellung.
    weitere.length && !s.zeilen.length ? `Weitere Leistungen: ${weitere.join(", ")}` : "",
    `Preis laut Konfigurator: ${s.preisText}${s.dauerText ? `, Dauer ${s.dauerText}` : ""}`,
    s.zeilen.length ? `Preis im Einzelnen: ${s.zeilen.map((z) => `${z.label} ${z.betrag}`).join("; ")}` : "",
    a.abholung === "andere"
      ? `Hol- und Bringservice: ${k.adresse.trim()}, Preis nach Entfernung`
      : ortName
        ? `Hol- und Bringservice: ${k.adresse.trim()}, ${ortName} (kostenlos)`
        : `Selbst bringen: ${ANNAHME_ORTE.find((o) => o.key === a.annahme)?.titel}`,
    k.nachricht.trim() ? `Nachricht: ${k.nachricht.trim()}` : "",
  ].filter(Boolean).join("\n").replaceAll("\u00a0", " ");
}

export function pruefeAnfrage(raw: unknown, heute = new Date()) {
  need(keys(raw, ["auswahl", "kennung", "kontakt", "website"]), "Unbekannter Aufbau.");
  const { auswahl: a, kennung, kontakt: k, website } = raw as KonfiguratorAnfrage;
  need(kurz(website, 200) && website.trim() === "", "Anfrage abgelehnt.");
  need(kurz(kennung, 36) && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(kennung), "Anfragekennung fehlt.");
  need(keys(a, Object.keys(STARTAUSWAHL)), "Unbekannte Auswahl.");
  need(typeof a.fahrzeug === "string" && Object.hasOwn(PREISKLASSE, a.fahrzeug), "Unbekannte Fahrzeugklasse.");
  need(AUFBAUTEN.some((x) => x.key === a.aufbau), "Unbekannter Aufbau.");
  need(a.fahrzeug === "luxus" || a.fahrzeug === klasseFuer(a.aufbau, false), "Aufbau und Fahrzeugklasse passen nicht zusammen.");
  need(ANNAHME_ORTE.some((o) => o.key === a.annahme), "Unbekannter Annahmeort.");
  need(kurz(a.marke, 60) && kurz(a.modell, 60), "Marke oder Modell zu lang.");
  for (const s of [a.innen, a.sitze, a.aussen, a.lack]) need(STUFEN.includes(s), "Unbekannte Zustandsstufe.");
  const paket = a.paket;
  need(paket !== null && PAKETE.includes(paket), "Paket fehlt.");
  need(Array.isArray(a.extras) && new Set(a.extras).size === a.extras.length, "Extras fehlen.");
  need(a.extras.every((id) => extras.some((e) => e.id === id && e.requestable !== false)), "Unbekannte Zusatzleistung.");
  need(a.abholung === "" || a.abholung === "andere" || ABHOL_ORTE.some((o) => o.slug === a.abholung), "Unbekannter Abholort.");
  need(keys(k, ["name", "email", "telefon", "nachricht", "wunschtag", "adresse", "datenschutz"]), "Unbekannte Kontaktangaben.");
  need(kurz(k.name, 200) && kurz(k.email, 200) && kurz(k.telefon, 60) && kurz(k.nachricht, 1500) && kurz(k.wunschtag, 10) && kurz(k.adresse, 200), "Angabe zu lang.");
  const fehler = kontaktFehler(k, heute, a);
  need(!fehler, fehler?.text ?? "");
  const s = zusammenfassung(a);
  const ort = ABHOL_ORTE.find((o) => o.slug === a.abholung);
  const gewaehlt = gewaehlteExtras(a, paket);
  return {
    kennung,
    zusammenfassung: s,
    /** Nur die Angaben des Kunden, ohne Preis: Eine Wiederholung nach einer Preisänderung bleibt dieselbe Anfrage. */
    angaben: {
      auswahl: { ...a, extras: gewaehlt.map((e) => e.id) },
      kontakt: { name: k.name.trim(), email: k.email.trim(), telefon: k.telefon.trim(), nachricht: k.nachricht.trim(), wunschtag: k.wunschtag, adresse: a.abholung ? k.adresse.trim() : "" },
    },
    inquiry: {
      customer_name: k.name.trim(),
      email: k.email.trim(),
      phone: k.telefon.trim(),
      vehicle_make: a.marke.trim(),
      vehicle_model: a.modell.trim(),
      package_id: paket,
      class_id: a.fahrzeug,
      /** Klartext statt Kennung: Das Panel zeigt unbekannte Einträge unverändert an. */
      extra_ids: gewaehlt.map((e) => extraName(e, paket)),
      city_slug: ort?.slug ?? "",
      customer_street: a.abholung ? k.adresse.trim() : "",
      customer_city: ort?.name ?? "",
      note: anfrageText({ ...a, paket }, k, s, ort?.name),
      total_cents: s.preisCent ?? 0,
      preferred_date: k.wunschtag,
      pickup_requested: a.abholung !== "",
    },
  };
}
export type GepruefteAnfrage = ReturnType<typeof pruefeAnfrage>;
