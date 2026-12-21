import { quoteV10 } from "./price-engine-v10.mjs";
import { cities, cityPickupFee, pickupAddressNote } from "../data/site.ts";
import type { PriceModelV10 as PriceModel } from "./price-engine-v10.mjs";

/**
 * Etappe 4: Preis-Konfigurator. Reine Logik ohne React, im Browser und auf dem Server gleich.
 * Preise kommen nur aus der V10-Engine (byte-gleich mit dem Panel), nie aus eigenen Zahlen.
 */
export type Stufe = "leicht" | "mittel" | "stark";
export type PaketKey = "classic" | "signature" | "ceramic" | "leasing";
export type Auswahl = {
  fahrzeug: string;
  marke: string;
  modell: string;
  innen: Stufe;
  aussen: Stufe;
  lack: Stufe;
  paket: PaketKey | null;
  extras: Record<string, string | boolean>;
  abholung: string;
};
export type Karte = { key: string; titel: string; erklaerung: string; tipp: string; preisText: string; dauerText?: string | null };

export const KONFIGURATOR_SCHRITTE = [
  { key: "auto", titel: "Dein Auto" },
  { key: "zustand", titel: "Zustand" },
  { key: "paket", titel: "Paket" },
  { key: "extras", titel: "Wünsche" },
  { key: "abholung", titel: "Hol- & Bringservice" },
  { key: "kontakt", titel: "Anfrage" },
] as const;

export const STARTAUSWAHL: Auswahl = {
  fahrzeug: "kompakt",
  marke: "",
  modell: "",
  innen: "leicht",
  aussen: "leicht",
  lack: "leicht",
  paket: null,
  extras: {},
  abholung: "",
};

const STUFEN: Stufe[] = ["leicht", "mittel", "stark"];
const PAKETE: PaketKey[] = ["classic", "signature", "ceramic", "leasing"];
const rang = (s: Stufe) => STUFEN.indexOf(s);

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
    erklaerung: "Vor der privaten Rückgabe prüfen wir dein Auto und besprechen, welche Arbeiten helfen können, unnötige Nachzahlungen zu vermeiden.",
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

/** Die neun Orte mit kostenlosem Hol- und Bringservice (aus `src/data/site.ts`). */
export const ABHOL_ORTE = cities
  .filter((city) => cityPickupFee(city) === 0)
  .map((city) => ({ slug: city.slug, name: city.name, kostenlos: true as const }));
export const ABHOL_HINWEIS = pickupAddressNote;

const euro = (n: number) => `${n.toLocaleString("de-DE")} €`;

function lackZaehlt(model: PriceModel, paket: PaketKey) {
  return model.packages[paket].lackSurcharge === true;
}

function engineEingabe(a: Auswahl, model: PriceModel, paket: PaketKey) {
  return {
    package: paket,
    vehicleClass: a.fahrzeug,
    innen: a.innen,
    aussen: a.aussen,
    lack: lackZaehlt(model, paket) ? a.lack : "leicht",
    extras: a.extras,
  };
}

function dauerFuer(a: Auswahl, model: PriceModel, paket: PaketKey): string | null {
  const dauer = model.packages[paket].durations;
  if (!dauer) return null; // O1: Leasing ohne Dauer.
  const stufen = [a.innen, a.aussen, ...(lackZaehlt(model, paket) ? [a.lack] : [])];
  const hoechste = stufen.reduce((x, y) => (rang(y) > rang(x) ? y : x), "leicht" as Stufe); // O2
  return dauer[hoechste] ?? null;
}

type Quote = ReturnType<typeof quoteV10>;
function preisText(q: Quote) {
  if (q.status !== "price" || q.totalEur === null) return "Preis nach Prüfung";
  if (q.guideValue) return `Richtwert ${euro(q.totalEur)}`;
  return `${q.fromPrice ? "ab " : ""}${euro(q.totalEur)}`;
}

export type Zusammenfassung = {
  paket: PaketKey;
  preisEur: number | null;
  preisText: string;
  dauerText: string | null;
  zeilen: { label: string; betrag: string }[];
  hinweise: string[];
};

/** Laufender Preis und Zeit. Ohne Paketwahl zeigt der Konfigurator Classic als Einstieg („ab“). */
export function zusammenfassung(a: Auswahl, model: PriceModel): Zusammenfassung {
  const paket = a.paket ?? "classic";
  const extras = a.paket ? gueltigeExtras(a.extras, model, paket) : {};
  const q = quoteV10(engineEingabe({ ...a, extras }, model, paket), model);
  const hinweise = [...q.notes];
  if (!lackZaehlt(model, paket) && a.lack !== "leicht")
    hinweise.push(`Lackzustand fließt bei ${model.packages[paket].label} nicht in den Preis ein, denn das Paket enthält keine Politur.`);
  if (model.packages[paket].durations === null) hinweise.push("Die Dauer klären wir nach der Prüfung deines Autos.");
  const text = preisText(q);
  return {
    paket,
    preisEur: q.status === "price" ? q.totalEur : null,
    preisText: a.paket ? text : q.status === "price" ? `ab ${euro(q.totalEur ?? 0)}` : text,
    dauerText: dauerFuer(a, model, paket),
    zeilen: q.lines.map((l: Quote["lines"][number]) => ({
      label: l.label,
      betrag: l.included ? "inklusive" : l.withFactor ? "im Paketpreis" : `+${euro(l.amountCents / 100)}`,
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

export function fahrzeugKarten(a: Auswahl, model: PriceModel): Karte[] {
  return Object.entries(model.vehicleClasses).map(([key, v]) => {
    const s = zusammenfassung({ ...a, fahrzeug: key }, model);
    return { key, titel: v.label, ...FAHRZEUG_TEXT[key], preisText: s.preisText, dauerText: s.dauerText };
  });
}

export function stufenKarten(bereich: "innen" | "aussen" | "lack", a: Auswahl, model: PriceModel): Karte[] {
  return STUFEN.map((stufe) => {
    const s = zusammenfassung({ ...a, [bereich]: stufe }, model);
    return { key: stufe, ...STUFEN_TEXT[bereich][stufe], preisText: s.preisText, dauerText: s.dauerText };
  });
}

export function paketKarten(a: Auswahl, model: PriceModel): Karte[] {
  return PAKETE.map((paket) => {
    const s = zusammenfassung({ ...a, paket }, model);
    return { key: paket, titel: model.packages[paket].label, ...PAKET_TEXT[paket], preisText: s.preisText, dauerText: s.dauerText };
  });
}

export type ExtraKarte = Karte & { stufen: { key: string; titel: string; preisText: string }[] | null };

export function extraKarten(a: Auswahl, model: PriceModel): ExtraKarte[] {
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
      const min = Math.min(...Object.values(extra.stages).filter((eur) => eur > 0));
      karten.push({ key, titel: extra.label, ...text, preisText: `ab +${euro(min)}`, stufen });
      continue;
    }
    karten.push({ key, titel: extra.label, ...text, preisText: `${extra.from ? "ab " : ""}+${euro(extra.priceEur ?? 0)}`, stufen: null });
  }
  return karten;
}

/* ---------- Anfrage: Der Server prüft alles selbst und rechnet den Preis neu. ---------- */

export type Kontakt = { name: string; email: string; telefon: string; nachricht: string; wunschtag: string; datenschutz: boolean };
export type KonfiguratorAnfrage = { auswahl: Auswahl; kontakt: Kontakt };

function need(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}
const keys = (v: unknown, list: string[]) =>
  Boolean(v) && typeof v === "object" && !Array.isArray(v) && Object.keys(v as object).sort().join() === [...list].sort().join();
const kurz = (v: unknown, max: number) => typeof v === "string" && v.length <= max;

/** Werktag (Mo–Fr), frühestens morgen, höchstens ein Jahr voraus. Keine Wochenendtermine. */
export function istWunschtagErlaubt(tag: string, heute = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tag)) return false;
  const d = new Date(`${tag}T12:00:00.000Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== tag) return false;
  const start = new Date(`${heute.toISOString().slice(0, 10)}T12:00:00.000Z`);
  const tage = Math.round((d.getTime() - start.getTime()) / 86_400_000);
  const wochentag = d.getUTCDay();
  return tage >= 1 && tage <= 366 && wochentag >= 1 && wochentag <= 5;
}

export function pruefeAnfrage(raw: unknown, model: PriceModel, heute = new Date()) {
  need(keys(raw, ["auswahl", "kontakt"]), "Unbekannter Aufbau.");
  const { auswahl: a, kontakt: k } = raw as KonfiguratorAnfrage;
  need(keys(a, Object.keys(STARTAUSWAHL)), "Unbekannte Auswahl.");
  need(Object.hasOwn(model.vehicleClasses, a.fahrzeug), "Unbekannte Fahrzeugklasse.");
  need(kurz(a.marke, 60) && kurz(a.modell, 60), "Marke oder Modell zu lang.");
  for (const s of [a.innen, a.aussen, a.lack]) need(STUFEN.includes(s), "Unbekannte Zustandsstufe.");
  need(a.paket !== null && PAKETE.includes(a.paket), "Paket fehlt.");
  need(a.extras && typeof a.extras === "object" && !Array.isArray(a.extras), "Extras fehlen.");
  need(a.abholung === "" || a.abholung === "andere" || ABHOL_ORTE.some((o) => o.slug === a.abholung), "Unbekannter Abholort.");
  need(keys(k, ["name", "email", "telefon", "nachricht", "wunschtag", "datenschutz"]), "Unbekannte Kontaktangaben.");
  need(kurz(k.name, 120) && k.name.trim().length >= 2, "Name fehlt.");
  need(kurz(k.email, 200) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(k.email), "E-Mail fehlt.");
  need(kurz(k.telefon, 40) && kurz(k.nachricht, 1500), "Angabe zu lang.");
  need(k.wunschtag === "" || istWunschtagErlaubt(k.wunschtag, heute), "Wunschtag nur Montag bis Freitag.");
  need(k.datenschutz === true, "Datenschutz-Hinweis nicht bestätigt.");
  // Die Engine wirft bei unbekannten Extras, falschen Stufen oder Extras, die es beim Paket nicht gibt.
  const q = quoteV10(engineEingabe(a, model, a.paket), model);
  const s = zusammenfassung(a, model);
  const ort = ABHOL_ORTE.find((o) => o.slug === a.abholung);
  const note = [
    "TEST · Konfigurator (Vorschau, kein echter Auftrag)",
    `Zustand: innen ${a.innen}, außen ${a.aussen}, Lack ${a.lack}`,
    `Preis laut Konfigurator: ${s.preisText}${s.dauerText ? `, Dauer ${s.dauerText}` : ""}`,
    a.abholung === "andere" ? "Hol- und Bringservice: anderer Ort, Preis nach Entfernung" : ort ? `Hol- und Bringservice: ${ort.name} (kostenlos)` : "",
    k.nachricht.trim(),
  ].filter(Boolean).join("\n");
  return {
    preisEur: q.status === "price" ? q.totalEur : null,
    zusammenfassung: s,
    inquiry: {
      intake_version: 1 as const,
      test: true as const,
      request_kind: "konfigurator",
      customer_name: k.name.trim(),
      email: k.email.trim(),
      phone: k.telefon.trim(),
      vehicle: [a.marke, a.modell].map((x) => x.trim()).filter(Boolean).join(" "),
      vehicle_make: a.marke.trim(),
      vehicle_model: a.modell.trim(),
      package_id: a.paket,
      class_id: a.fahrzeug,
      extra_ids: Object.keys(gueltigeExtras(a.extras, model, a.paket)),
      city_slug: ort?.slug ?? "",
      note,
      total_cents: q.status === "price" && q.totalEur !== null ? q.totalEur * 100 : 0,
      pickup_cents: 0,
      preferred_date: k.wunschtag,
      preferred_slot: "",
      address: "",
      review_email_consent: false,
      requested_services: [],
      pickup_requested: a.abholung !== "",
    },
  };
}
