import { cities, cityPickupFee, packageSlug, parsePackageSearch, PARTNER_SEITE, services, type PackageId } from "../data/site.ts";
import { KAMPAGNE } from "../data/offer-facts.ts";
import { ANGEBOT, type PaketKey, type ZielKey } from "./konfigurator.model.ts";

/**
 * Vorauswahl für den Konfigurator (Lars, 25.12.2026: Paketbuchung komplett durch den Konfigurator ersetzen).
 * Jeder Knopf der Webseite führt nach /konfigurator und nimmt mit, was der Kunde schon angesehen hat: Paket, Ort,
 * Leistung, Partnerleistung, Ziel oder Standort. Es ist nur ein Vorschlag. Größe, Zustand und Preis bestimmt weiter
 * allein der Konfigurator, und der Kunde kann alles ändern. Persönliche Daten stehen nie in der Adresse.
 */
export type KonfiguratorWunsch = {
  /** Öffentlicher Name wie in /pakete/classic. */
  paket?: (typeof packageSlug)[PackageId];
  ort?: string;
  leistung?: string;
  partner?: string;
  ziel?: ZielKey;
  standort?: "lossburg";
};
export type KonfiguratorSuche = KonfiguratorWunsch & { probe?: "fassung" } & { [kampagne: `utm_${string}`]: string | undefined } & {
  gclid?: string;
  gbraid?: string;
  wbraid?: string;
  oppref?: string;
};

/** Kurze Links aus Texten und alten Lesezeichen, zum Beispiel „?paket=basis“. */
const text = (value: unknown) => (typeof value === "string" ? value.trim().toLowerCase() : "");

const ANLIEGEN: Record<string, string> = { "dellen-druecken": "dellen", "smart-repair": "smart-repair", folierung: "folierung", lackierarbeiten: "lackierung", scheinwerferpruefung: "scheinwerfer" };

export function leseWunsch(raw: Record<string, unknown>): KonfiguratorWunsch {
  const paket = parsePackageSearch(raw.paket);
  const ort = text(raw.ort);
  const leistung = text(raw.leistung);
  // „anliegen“ stand in den Links der früheren Rundum-Anfrage.
  const partner = text(raw.partner) || (ANLIEGEN[text(raw.anliegen)] ?? "");
  const ziel = text(raw.ziel);
  return {
    ...(paket ? { paket: packageSlug[paket] } : {}),
    ...(cities.some((c) => c.slug === ort) ? { ort } : {}),
    ...(services.some((s) => s.slug === leistung) ? { leistung } : {}),
    ...(Object.hasOwn(PARTNER_SEITE, partner) ? { partner } : {}),
    ...(ANGEBOT.ziele.some((z) => z.id === ziel) ? { ziel: ziel as ZielKey } : {}),
    ...(raw.standort === "lossburg" ? { standort: "lossburg" as const } : {}),
  };
}

/** Adresse des Konfigurators: Vorauswahl, Kampagnen-Kennungen und die Probe des Prüfservers. Alles andere fällt weg. */
export function leseKonfiguratorSuche(raw: Record<string, unknown>): KonfiguratorSuche {
  const kampagne = Object.fromEntries(Object.entries(raw).filter(([key, value]) => KAMPAGNE.test(key) && ["string", "number"].includes(typeof value)));
  return { ...kampagne, ...(raw.probe === "fassung" ? { probe: "fassung" as const } : {}), ...leseWunsch(raw) };
}

type Vorauswahl = {
  paket: PaketKey | null;
  ziel: ZielKey | null;
  partner: string[];
  extras: Record<string, boolean>;
  annahme: "horb" | "lossburg";
  abholung: string;
  /** Leistungen, zu denen es im Konfigurator keinen eigenen Schalter gibt. Sie gehen als Hinweis in die Nachricht. */
  notiz: string;
  /** Was der Kunde als „Vorgemerkt“ liest. Leer = keine Vorauswahl. */
  merkliste: string[];
};

/** Leistungsseite → passende Stelle im Konfigurator. Was hier fehlt, wird als Hinweis mitgeschickt. */
const LEISTUNG: Record<string, { ziel?: ZielKey; paket?: PackageId; partner?: string; extra?: string; still?: true }> = {
  fahrzeugaufbereitung: { still: true },
  innenraumreinigung: { paket: "basis" },
  lackkorrektur: { paket: "premium" },
  keramikversiegelung: { paket: "keramik" },
  leasingrueckgabe: { ziel: "leasing" },
  lederpflege: { extra: "lederpflege" },
  lederreparatur: { extra: "lederreparatur" },
  "smart-repair": { partner: "dellen" },
  scheinwerferaufbereitung: { partner: "scheinwerfer" },
};
const PAKET_KEY = { basis: "classic", premium: "signature", keramik: "ceramic", highend: "high_end" } as const;

export function vorauswahl(wunsch: KonfiguratorWunsch): Vorauswahl {
  const service = services.find((s) => s.slug === wunsch.leistung);
  const ausLeistung = service ? LEISTUNG[service.slug] : undefined;
  const id = parsePackageSearch(wunsch.paket) ?? ausLeistung?.paket;
  const paket = id ? PAKET_KEY[id] : null;
  const ziel = wunsch.ziel ?? ausLeistung?.ziel ?? null;
  const partner = [...new Set([wunsch.partner, ausLeistung?.partner].filter((x): x is string => Boolean(x)))];
  const stadt = cities.find((c) => c.slug === wunsch.ort);
  const kostenlos = stadt && cityPickupFee(stadt) === 0;
  const notiz = service && !ausLeistung ? `Interesse an: ${service.nav}` : "";
  return {
    paket,
    ziel,
    partner,
    extras: ausLeistung?.extra ? { [ausLeistung.extra]: true } : {},
    annahme: wunsch.standort === "lossburg" ? "lossburg" : "horb",
    abholung: kostenlos ? stadt.slug : "",
    notiz: [notiz, stadt && !kostenlos ? `Abholung in ${stadt.name} gewünscht` : ""].filter(Boolean).join("\n"),
    merkliste: [
      ...(paket ? [`Paket ${ANGEBOT.pakete.find((p) => p.id === paket)!.titel}`] : []),
      ...(ziel ? [ANGEBOT.ziele.find((z) => z.id === ziel)!.titel] : []),
      ...(ausLeistung?.extra ? [ANGEBOT.extras.find((x) => x.id === ausLeistung.extra)!.titel] : []),
      ...partner.map((x) => `${ANGEBOT.partner.find((p) => p.id === x)!.label} (Partner, auf Anfrage)`),
      ...(notiz && service ? [service.nav] : []),
      ...(stadt ? [`Abholung in ${stadt.name}${kostenlos ? " (ab Signature)" : ""}`] : []),
      ...(wunsch.standort === "lossburg" && !stadt ? ["Annahme in Loßburg"] : []),
    ],
  };
}
