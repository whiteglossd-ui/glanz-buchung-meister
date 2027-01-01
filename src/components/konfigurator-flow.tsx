import { lossburgLocation } from "@/data/home-location";
import { freePickupWord, PARTNER_SEITE } from "@/data/site";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AutoFeld } from "@/components/auto-feld";
import { AutoText } from "@/components/auto-text";
import { nimmAuto } from "@/lib/auto-merker";
import { leseAutoText } from "@/lib/auto-text";
import { InquiryConfirmation } from "@/components/inquiry-confirmation";
import { ctaGhost, ctaPrimary } from "@/components/ui";
import { createBookingRequestIdStore } from "@/lib/booking-request-id";
import {
  ABHOL_HINWEIS,
  ABHOL_ORTE,
  ANNAHME_ORTE,
  AUFBAUTEN,
  FRAGEN,
  KONFIGURATOR_SCHRITTE,
  PFLICHT_ZEILEN,
  STARTAUSWAHL,
  ZUSTAND_ZEILEN,
  abholungVon,
  autoGroesse,
  autoLage,
  beantworte,
  begutachtung,
  beispielBild,
  bringtNach,
  ersterWunschtag,
  expressKarten,
  ausfuehrung,
  autoFehler as fehlerAmAuto,
  autoModell,
  fahrzeugFehler,
  fragenFuer,
  kontaktFehler,
  mitAbholung,
  PREISRECHNER,
  eigenerPreisrechnerText,
  mitAuto,
  paketKarten,
  partnerPreis,
  schalte,
  uebergabeFehler,
  upgrade,
  wunschtagFehler,
  zeilenInhalt,
  zusammenfassung,
  zusatzKarten,
  zeileFuer,
  zeigtExpress,
  zielEmpfehlung,
  type Auswahl,
  type ExpressKarte,
  type FrageKey,
  type Inhalte,
  type Katalog,
  type KarteFoto,
  type Kontakt,
  type PaketKarte,
  type PaketKey,
  type PreisZeile,
  type ZusatzKarte,
  type ZustandKey,
  type ZustandZeile,
} from "@/lib/konfigurator.model";
import { jahreAuswahl, markenAuswahl, modelleAuswahl } from "@/lib/fahrzeugerkennung.mjs";
import { queueBookingConversion } from "@/lib/googleTag";
import { sendeKonfiguratorAnfrage } from "@/lib/konfigurator.functions";
import { vorauswahl, type KonfiguratorWunsch } from "@/lib/konfigurator-wunsch";
import { queueMetaLead } from "@/lib/metaPixel";
import { bookingMeasurement } from "@/lib/openai-measurement";
import { zaehleBesuch } from "@/lib/website-ki.functions";
import "@/styles/konfigurator.css";

// Der Konfigurator führt wie ein Gutachter (Lars, 24.12.2026): erst das Auto, dann eine Frage nach der anderen, ohne Preis. Danach ein
// empfohlenes Paket mit Grund und die Zusätze, die zum Zustand gehören. Alles andere bleibt eingeklappt. Kartenpreis, Preisbox und Übersicht
// zeigen denselben Gesamtpreis. Arbeitszeiten kommen hier nicht vor. Optik nur aus den Tokens der Webseite, Preise nur aus der Engine.

type Ergebnis = Awaited<ReturnType<typeof sendeKonfiguratorAnfrage>>;

const LEER: Kontakt = { name: "", email: "", telefon: "", nachricht: "", wunschtag: "", datenschutz: false };
const KEINE_INHALTE: Inhalte = {};
const KEINE_TEXTE: Record<string, string> = {};
const KEINE_BILDER: string[] = [];
const KEIN_WUNSCH: KonfiguratorWunsch = {};
/** Eigene Fotos der Webseite zu den Paketen. Ein Foto aus der Panel-Fassung geht vor. */
const kundenfoto = (name: string, height: number, alt: string): KarteFoto => ({
  src: `/media/customer-photos/${name}-900.webp`,
  srcSet: `/media/customer-photos/${name}-480.webp 480w, /media/customer-photos/${name}-900.webp 900w`,
  alt, width: 900, height,
});
const PAKET_FOTO: Record<PaketKey, KarteFoto> = {
  classic: kundenfoto("customer-14", 1200, "Detailaufnahme der gereinigten Mittelkonsole eines BMW nach der Innenraumaufbereitung"),
  signature: kundenfoto("customer-05", 1200, "Glänzende Frontpartie eines schwarzen BMW nach der Lackpolitur"),
  ceramic: kundenfoto("customer-07", 1200, "Schwarzer BMW im Seitenprofil mit gleichmäßig glänzendem Lack nach der Aufbereitung"),
  high_end: kundenfoto("ceramic-sclass", 1127, "Schwarze Mercedes-Benz S-Klasse mit spiegelndem Keramik-Finish und AMG-Felge in der Werkstatt"),
};

/** Erklärung und Tipp eines Abschnitts aus der Panel-Fassung. Ohne Fassung: nichts, die Seite bleibt eins zu eins. */
function AbschnittText({ texte, abschnitt }: { texte: Record<string, string>; abschnitt: string }) {
  const text = texte[`abschnitt:${abschnitt}:text`];
  const tipp = texte[`abschnitt:${abschnitt}:tipp`];
  if (!text && !tipp) return null;
  return (
    <div className="kf-abschnitt" data-fassung-text>
      {text ? <p className="kf-step__lead">{text}</p> : null}
      {tipp ? <p className="kf-cond__hint">Tipp: {tipp}</p> : null}
    </div>
  );
}

/** So rechnet der Konfigurator und wo Aufbereitung an Grenzen kommt (Lars, 24.12.2026, 02:00 Uhr). Ein geänderter Text aus dem Panel geht vor. */
function SoFunktionierts({ texte }: { texte: Record<string, string> }) {
  const eigen = eigenerPreisrechnerText(texte);
  if (eigen.length) {
    return (
      <details className="kf-details kf-details--box" data-erklaerung data-fassung-text>
        <summary>So funktioniert der Preisrechner</summary>
        {eigen.map((x) => <p key={x}>{x}</p>)}
      </details>
    );
  }
  return (
    <details className="kf-details kf-details--box" data-erklaerung>
      <summary>So funktioniert der Preisrechner</summary>
      <ol className="kf-erklaerung">
        {PREISRECHNER.schritte.map(([titel, text]) => <li key={titel}><b>{titel}</b> {text}</li>)}
      </ol>
      {PREISRECHNER.hinweise.map((text) => <p key={text}>{text}</p>)}
      <p><b>{PREISRECHNER.grenzen[0]}</b> {PREISRECHNER.grenzen[1]}</p>
    </details>
  );
}

/** Ein Zusatz: Grund, Preis, an und aus. Zwingende Zusätze sind gesperrt und sagen warum, enthaltene kosten nichts extra. */
function ZusatzWahl({ karte, onSelect }: { karte: ZusatzKarte; onSelect: () => void }) {
  const grund = [karte.weil ?? karte.passt, karte.inklusive ? null : karte.zwingend].filter(Boolean).join(" ");
  const inhalt = (
    <>
      <span className="kf-bau__haken" aria-hidden="true" />
      <span className="kf-bau__text">
        <span className="kf-bau__kopf">
          <span className="kf-card__title">{karte.titel}</span>
          <span className="kf-card__price" data-preis={karte.preisText}>{karte.preisText}</span>
        </span>
        {grund ? <span className="kf-bau__passt" data-warum>{grund}</span> : null}
        <span className="kf-card__text">{karte.text}</span>
      </span>
    </>
  );
  return (
    <div className="kf-bau" data-zusatz={karte.key} data-checked={karte.an || karte.inklusive || undefined} data-included={karte.inklusive || undefined} data-zwingend={(!karte.inklusive && karte.zwingend !== null) || undefined}>
      {karte.inklusive ? (
        <div className="kf-bau__wahl">{inhalt}</div>
      ) : (
        <label className="kf-bau__wahl">
          <input className="kf-card__input" type="checkbox" name="zusatz" value={karte.key} checked={karte.an} disabled={karte.zwingend !== null} onChange={onSelect} />
          {inhalt}
        </label>
      )}
    </div>
  );
}

/** Das geltende Paket, groß mit Foto, Grund, Umfang und Gesamtpreis für dieses Auto. */
function PaketGross({ karte, foto }: { karte: PaketKarte; foto: KarteFoto }) {
  return (
    <article className="kf-paket" data-paket={karte.key} data-empfohlen={karte.empfohlen || undefined}>
      <img className="kf-paket__bild" src={foto.src} srcSet={foto.srcSet} sizes="(min-width: 700px) 260px, 100vw" alt={foto.alt} width={foto.width} height={foto.height} decoding="async" />
      <div className="kf-paket__text">
        <p className="kf-paket__marke">{karte.marke}</p>
        <h3 className="kf-paket__name">{karte.titel}</h3>
        <p className="kf-paket__preis" data-preis={karte.preisText}>{karte.preisText}</p>
        {karte.zusammensetzung ? <p className="kf-paket__klein" data-zusammensetzung>{karte.zusammensetzung}</p> : null}
        {karte.grund ? <p className="kf-paket__grund" data-warum>{karte.grund}</p> : null}
        <p className="kf-card__text">{karte.text}</p>
        <ul className="kf-paket__punkte">{karte.punkte.map((p) => <li key={p}>{p}</li>)}</ul>
        {karte.garantie ? <p className="kf-paket__klein" data-garantie>{karte.garantie}</p> : null}
        <Aufstellung karte={karte} offen />
      </div>
    </article>
  );
}

/** Express: kleine Karten, Anfrage nur über WhatsApp, weil es allein um spontan freie Lücken geht (Lars, 24.12.2026, 02:11 Uhr). */
function Express({ karten, stark, texte }: { karten: ExpressKarte[]; /** Express fällt nur wegen des Zustands weg. */ stark: boolean; texte: Record<string, string> }) {
  const text = (key: string, eingebaut: string) => texte[`abschnitt:express:${key}`] ?? eingebaut;
  if (!karten.length)
    return stark ? <p className="kf-paket__klein" data-express-stark>{text("stark", "Express gibt es nur für Autos in normalem Zustand. Für dein Auto passen Classic oder Signature besser.")}</p> : null;
  return (
    <section className="kf-express" aria-labelledby="kf-express" data-express>
      <h3 id="kf-express" className="kf-sub">{text("titel", "Express, wenn spontan eine Lücke frei ist")}</h3>
      <p className="kf-step__lead">{text("text", "Nur für Autos in normalem Zustand. Du bringst dein Auto selbst und fragst kurz per WhatsApp nach einer Uhrzeit. Einen festen Termin gibt es dafür nicht.")}</p>
      <ul className="kf-express__liste">
        {karten.map((k) => (
          <li key={k.id} data-express-karte={k.id}>
            <b>{k.titel}</b>
            <span className="kf-express__preis" data-preis={k.preisText}>{k.preisText}</span>
            {k.text ? <small>{k.text}</small> : null}
            <a className={`${ctaGhost} kf-express__knopf`} href={k.whatsapp} target="_blank" rel="noopener" aria-label={`${k.titel} per WhatsApp anfragen (neuer Tab)`}>Per WhatsApp anfragen</a>
          </li>
        ))}
      </ul>
      <p className="kf-paket__klein">{text("tipp", "Nicht dabei: Shampoonieren, Flecken, Tierhaare, Geruch, Politur und eine separate Versiegelung. Dafür sind Classic und Signature da.")}</p>
    </section>
  );
}

function Zeilen({ zeilen, mitGrund }: { zeilen: PreisZeile[]; mitGrund?: boolean }) {
  return zeilen.map((z) => (
    <li key={z.key} data-zeile-preis={z.key}>
      <span>{z.label}{mitGrund && z.grund ? <small className="kf-zeile__grund">{z.grund}</small> : null}</span>
      <span data-betrag={z.betrag}>{z.betrag}</span>
    </li>
  ));
}
/** Angaben, die in diesem Paket nichts extra kosten: So sieht der Kunde, dass nichts vergessen ist. */
function OhneAufpreis({ zeilen, mitGrund }: { zeilen: PreisZeile[]; mitGrund?: boolean }) {
  if (!zeilen.length) return null;
  return (
    <div className="kf-dabei" data-ohne-aufpreis>
      <p className="kf-dabei__titel">Ohne Aufpreis dabei</p>
      <ul>
        {zeilen.map((z) => (
          <li key={z.key} data-dabei={z.key}>
            <span>{z.label}{mitGrund && z.grund ? <small className="kf-zeile__grund">{z.grund}</small> : null}</span>
            <span data-betrag={z.betrag}>{z.betrag}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
/** Woraus der Preis eines Pakets besteht, jede Zeile mit Grund. */
function Aufstellung({ karte, offen }: { karte: PaketKarte; offen?: boolean }) {
  const { posten, dabei } = karte.aufstellung;
  if (posten.length + dabei.length < 2) return null;
  return (
    <details className="kf-details kf-aufstellung" open={offen} data-aufstellung={karte.key}>
      <summary>So kommt der Preis zustande<span className="sr-only">: {karte.titel}</span></summary>
      <ul className="kf-aufstellung__zeilen"><Zeilen zeilen={posten} mitGrund /></ul>
      <OhneAufpreis zeilen={dabei} mitGrund />
    </details>
  );
}

type Fehler = { stelle: string; text: string } | null;
const fehlerId = (stelle: string) => `kf-fehler-${stelle}`;
function FehlerText({ fehler, stelle }: { fehler: Fehler; stelle: string }) {
  return fehler?.stelle === stelle ? <p id={fehlerId(stelle)} className="kf-error" role="alert">{fehler.text}</p> : null;
}
type FeldProps = { id: string; name: string; "aria-invalid": true | undefined; "aria-describedby": string | undefined };
/** Eingabefeld mit eigener Beschriftung. Der Fehler steht direkt darunter und ist mit dem Feld verbunden. */
function Feld({ name, titel, hinweis, fehler, breit, children }: { name: string; titel: string; hinweis?: string; fehler: Fehler; breit?: boolean; children: (feld: FeldProps) => React.ReactNode }) {
  const falsch = fehler?.stelle === name;
  const id = `kf-feld-${name}`;
  return (
    <div className={`kf-field${breit ? " kf-field--wide" : ""}`}>
      <label htmlFor={id}>{titel}</label>
      {children({ id, name, "aria-invalid": falsch || undefined, "aria-describedby": [falsch ? fehlerId(name) : "", hinweis ? `${id}-hinweis` : ""].filter(Boolean).join(" ") || undefined })}
      {hinweis ? <small id={`${id}-hinweis`} className="kf-field__hinweis">{hinweis}</small> : null}
      <FehlerText fehler={fehler} stelle={name} />
    </div>
  );
}

export function KonfiguratorFlow({
  katalog,
  inhalte = KEINE_INHALTE,
  texte = KEINE_TEXTE,
  eigeneBilder = KEINE_BILDER,
  wunsch = KEIN_WUNSCH,
}: {
  katalog: Katalog;
  inhalte?: Inhalte;
  /** Etappe 7T: Abschnittstexte aus der veröffentlichten Panel-Fassung (leer = nur eingebaute Texte). */
  texte?: Record<string, string>;
  /** Beispielbilder, die der Betreiber im Panel durch eigene Fotos ersetzt hat: Dort entfällt der Hinweis „KI-Beispiel“. */
  eigeneBilder?: string[];
  /** Was der Kunde auf der Webseite schon ausgesucht hat, zum Beispiel ein Paket oder seinen Ort. */
  wunsch?: KonfiguratorWunsch;
}) {
  const [vorgemerkt, setVorgemerkt] = useState(() => vorauswahl(wunsch));
  /** Vorauswahl nur aus dem, was es im Panel noch gibt. */
  const start = (v: ReturnType<typeof vorauswahl>): Auswahl => ({
    ...STARTAUSWAHL,
    paket: katalog.angebot.pakete.some((p) => p.id === v.paket) ? v.paket : null,
    ziel: katalog.angebot.ziele.some((z) => z.id === v.ziel) ? v.ziel : STARTAUSWAHL.ziel,
    partner: v.partner.filter((id) => katalog.angebot.partner.some((p) => p.id === id)),
    extras: { ...v.extras },
    annahme: v.annahme,
    abholung: v.abholung,
  });
  const [auswahl, setAuswahl] = useState<Auswahl>(() => start(vorgemerkt));
  /** Bis zur Paketwahl bleibt eine vorgemerkte Sonderleistung stehen, auch wenn der Kunde die Sitze erst danach angibt. */
  const extrasOffen = useRef(true);
  const [schritt, setSchritt] = useState(0);
  /** Selbst beantwortete Fragen. Vorher ist nichts vorgewählt. */
  const [beantwortet, setBeantwortet] = useState<string[]>([]);
  /** „Ja“ gesagt, aber noch keine Stärke gewählt. Wir wählen nie still eine Stufe vor. */
  const [jaOffen, setJaOffen] = useState<ZustandKey[]>([]);
  /** Welche Frage in Schritt 1 gerade dran ist. */
  const [frageKey, setFrageKey] = useState<FrageKey>("auto");
  /** Schritt, aus dem der Kunde eine Angabe ändert. Danach geht es direkt dorthin zurück. */
  const [zurueck, setZurueck] = useState<number | null>(null);
  /** Was der Kunde in eigenen Worten zum Zustand geschrieben hat. Nur eine Erinnerung an der Frage, nie eine Antwort. */
  /** „Mein Auto ist nicht dabei“: Marke, Modell und Baujahr ohne Vorschläge eintippen. */
  const [frei, setFrei] = useState(false);
  const [genannt, setGenannt] = useState<Partial<Record<FrageKey, string[]>>>({});
  /** Anonyme Summe je Seitenaufruf, jede Stelle einmal. */
  const gezaehlt = useRef(new Set<string>());
  const zaehle = (was: "konfigurator_start" | "konfigurator_uebersicht") => {
    if (gezaehlt.current.has(was)) return;
    gezaehlt.current.add(was);
    void zaehleBesuch({ data: { was } }).catch(() => undefined);
  };
  const [kontakt, setKontakt] = useState<Kontakt>({ ...LEER, nachricht: vorgemerkt.notiz });
  const [website, setWebsite] = useState("");
  /** Freiwillig und nur für diese Anfrage (Datenschutz, Abschnitt 6a). */
  const [messung, setMessung] = useState(false);
  const [fehler, setFehler] = useState<Fehler>(null);
  const [sendet, setSendet] = useState(false);
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const laeuft = useRef(false);
  // Gleiche Kennung bei Doppelklick und Wiederholung: Aus einer Anfrage werden nie zwei. Gespeichert wird nur die Zufallsnummer.
  const [anfrageId] = useState(() =>
    createBookingRequestIdStore(
      () => (typeof window === "undefined" ? null : window.sessionStorage),
      () => crypto.randomUUID(),
      "white-gloss.konfigurator-request.v1",
    ),
  );
  const top = useRef<HTMLDivElement>(null);
  const formular = useRef<HTMLFormElement>(null);
  /** Handy: Aufschlüsselung über der Preisleiste. */
  const [preisOffen, setPreisOffen] = useState(false);
  const summe = useMemo(() => zusammenfassung(auswahl, katalog), [auswahl, katalog]);
  const zeilen = ZUSTAND_ZEILEN.map((z) => zeileFuer(z, auswahl));
  const offen = zeilen.filter((z) => PFLICHT_ZEILEN.includes(z.key) && !beantwortet.includes(z.key));
  const aktuell = KONFIGURATOR_SCHRITTE[schritt];
  const setze = (changes: Partial<Auswahl>) => { setFehler(null); setAuswahl((a) => ({ ...a, ...changes })); };
  /** Angaben zum Auto: Größe und Preisklasse folgen immer daraus. Ein anderes Auto hebt die selbst gewählte Größe auf. */
  const setzeAuto = (changes: Partial<Auswahl>) => {
    const anderes = "marke" in changes || "modell" in changes;
    setFehler(null);
    if (anderes) setBeantwortet((alt) => alt.filter((key) => key !== "aufbau"));
    setAuswahl((a) => mitAuto({ ...a, ...(anderes ? { luxus: false, ausfuehrung: "" } : {}), ...changes }, katalog.angebot));
  };
  const wunschPaket = start(vorgemerkt).paket;
  const ohneFestpreis = begutachtung(auswahl, katalog.angebot);
  const { erkennung, nachfrage } = autoLage(auswahl, katalog.angebot);
  const fahrzeuge = katalog.angebot.fahrzeuge ?? [];
  /** Baujahre, in denen es dieses Modell gab. Ältere Autos lassen sich eintippen. */
  /** Nur Modelle aus dem gewählten Baujahr. Passt keins, zeigen wir alle Treffer: Das Baujahr kann noch vom vorigen Auto sein. */
  const modelle = (baujahr: string) => modelleAuswahl(fahrzeuge, auswahl.marke, auswahl.modell, baujahr);
  const modellListe = frei ? [] : modelle(auswahl.baujahr).length ? modelle(auswahl.baujahr) : modelle("");
  const jahreVon = (modell: string) => jahreAuswahl(fahrzeuge, auswahl.marke, modell, new Date().getFullYear());
  const abholung = abholungVon(auswahl, katalog);
  const groesse = autoGroesse(auswahl, katalog.angebot);

  const fragen = fragenFuer(auswahl, katalog.angebot);
  const frageNr = Math.max(0, fragen.findIndex((f) => f.key === frageKey));
  const frage = fragen[frageNr];
  const autoFehler = fehlerAmAuto(auswahl, katalog.angebot);
  /** „Astra“ gibt es als Schrägheck und als Kombi: Erst wenn Marke, Modell und Baujahr stehen, fragen wir nach der Ausführung. */
  const ausfuehrungen = fahrzeugFehler(auswahl) ? null : ausfuehrung(auswahl, katalog.angebot);
  const frageOffen = ({ key, zeilen: teile }: (typeof fragen)[number]) => {
    if (key === "auto") return autoFehler !== null;
    if (key === "aufbau") return !auswahl.luxus && !beantwortet.includes("aufbau");
    return key === "ziel" ? !auswahl.ziel : teile.some((zeile) => jaOffen.includes(zeile) || offen.some((z) => z.key === zeile));
  };
  const ersteOffene = fragen.find(frageOffen);
  /** Vor der letzten Angabe zum Auto steht noch nicht fest, ob wir nach der Fahrzeugart fragen müssen. Fast jedes Auto steht in der Liste. */
  const anzahl = autoFehler ? FRAGEN.length - 1 : fragen.length;
  /** Wer sein Auto in der Liste nicht findet, tippt es selbst ein. Ein erkanntes Modell war dann das falsche und wird geleert. */
  const wechsleFrei = () => {
    if (!frei && erkennung.art !== "unbekannt") setzeAuto({ modell: "", baujahr: "" });
    setFrei(!frei);
    zumFeld(auswahl.marke ? "modell" : "marke");
  };
  const nachOben = () => requestAnimationFrame(() => {
    top.current?.scrollIntoView({ block: "start" });
    // Wer in diesem Moment schon in einem Feld steht, behält es. Sonst ging beim Tippen das Baujahr verloren.
    if (top.current?.contains(document.activeElement) && document.activeElement?.matches("input, textarea")) return;
    top.current?.querySelector<HTMLElement>(".kf-step__title")?.focus({ preventScroll: true });
  });

  function zeigeFrage(key: FrageKey) {
    setFehler(null);
    setSchritt(0);
    setFrageKey(key);
    nachOben();
  }
  /** Eine einzelne Angabe ändern und danach dorthin zurück, wo der Kunde war. */
  function aendere(key: FrageKey) {
    setZurueck(schritt);
    zeigeFrage(key);
  }
  /** Zum Fehler springen: erst das Feld selbst, sonst die erste offene Antwort. */
  const zumFehler = (selector: string) => {
    const vorher = document.activeElement;
    requestAnimationFrame(() => {
      // Wer inzwischen in ein anderes Feld gegangen ist, behält es. Sonst landete das Getippte im falschen Feld.
      if (document.activeElement !== vorher && top.current?.contains(document.activeElement) && document.activeElement?.matches("input, textarea")) return;
      const ziel = top.current?.querySelector<HTMLElement>(selector);
      ziel?.focus({ preventScroll: true });
      ziel?.scrollIntoView({ block: "center" });
    });
  };
  /** Marke gewählt: weiter zum Modell, danach zum Baujahr. */
  const zumFeld = (name: string) => requestAnimationFrame(() => top.current?.querySelector<HTMLElement>(`[name="${name}"]`)?.focus());
  /** Baujahr gewählt: weiter zur Ausführung, wenn danach gefragt wird, sonst zu „Weiter“. */
  const nachDemBaujahr = () => requestAnimationFrame(() => {
    const wahl = top.current?.querySelector<HTMLElement>("[data-ausfuehrung]");
    (wahl ?? top.current?.querySelector<HTMLElement>("[data-weiter]"))?.focus({ preventScroll: true });
    wahl?.closest("[data-ausfuehrungen]")?.scrollIntoView({ block: "nearest" });
  });
  // Auto von der Startseite: Erkanntes steht schon in den Feldern, weiter geht es mit der ersten fehlenden Angabe.
  // Was wir nicht erkennen, bleibt so stehen, wie der Kunde es getippt hat, und lässt sich ändern.
  const uebernimmStart = useRef(() => {
    const text = nimmAuto();
    if (!text) return;
    const gelesen = leseAutoText(fahrzeuge, text);
    const [erstes = "", ...rest] = text.split(/\s+/).filter((wort) => wort !== gelesen.baujahr);
    const auto = gelesen.marke || gelesen.modell
      ? { marke: gelesen.marke, modell: gelesen.modell, baujahr: gelesen.baujahr }
      : { marke: erstes, modell: rest.join(" ").slice(0, 60), baujahr: gelesen.baujahr };
    setzeAuto(auto);
    setGenannt(gelesen.hinweise);
    zumFeld(!auto.marke ? "marke" : !auto.modell ? "modell" : "baujahr");
  });
  useEffect(() => uebernimmStart.current(), []);
  function weiter() {
    if (frageOffen(frage)) {
      if (frage.key === "auto") {
        setFehler({ stelle: autoFehler!.feld, text: autoFehler!.text });
        zumFehler(autoFehler!.feld === "ausfuehrung" ? "[data-ausfuehrung]" : `[name="${autoFehler!.feld}"]`);
        return;
      }
      setFehler({ stelle: "frage", text: frage.key === "ziel" ? "Bitte wähle dein Ziel." : frage.ja ? "Bitte wähle noch, wie stark es ist." : "Bitte wähle aus, was am besten passt." });
      zumFehler(frage.key === "aufbau" ? ".kf-car" : frage.key === "ziel" ? "[data-ziel]" : "[data-offen] .kf-antwort");
      return;
    }
    if (frage.key === "auto") zaehle("konfigurator_start");
    const naechste = fragen[frageNr + 1];
    if (zurueck !== null) gehe(zurueck);
    else if (naechste) zeigeFrage(naechste.key);
    else gehe(1);
  }
  function gehe(index: number) {
    setFehler(null);
    if (index === 0) {
      setZurueck(null);
      return zeigeFrage("auto");
    }
    if (ersteOffene) {
      zeigeFrage(ersteOffene.key);
      setFehler({ stelle: "frage", text: "Diese Frage ist noch offen." });
      return;
    }
    setZurueck(null);
    setPreisOffen(false);
    extrasOffen.current = false;
    setSchritt(index);
    if (index === 2) zaehle("konfigurator_uebersicht");
    nachOben();
  }

  const istOffen = (zeile: ZustandZeile) => jaOffen.includes(zeile.key) || offen.some((z) => z.key === zeile.key);
  const stufenName = (z: ZustandZeile) => (istOffen(z) ? "Offen" : (z.optionen.find((o) => o.key === auswahl[z.key]) ?? z.optionen[0]).titel);
  const merke = (key: string) => setBeantwortet((alt) => (alt.includes(key) ? alt : [...alt, key]));
  function waehle(zeile: ZustandZeile, option: string) {
    merke(zeile.key);
    setJaOffen((alt) => alt.filter((key) => key !== zeile.key));
    setFehler(null);
    const merken = extrasOffen.current ? vorgemerkt.extras : {};
    setAuswahl((a) => { const neu = beantworte(a, zeile.key, option); return { ...neu, extras: { ...merken, ...neu.extras } }; });
  }
  /** Vorauswahl verwerfen: Dann entscheidet allein die Empfehlung. */
  function ohneVorauswahl() {
    const leer = vorauswahl(KEIN_WUNSCH);
    const { marke, modell, baujahr, ausfuehrung: variante } = auswahl;
    setKontakt((k) => (k.nachricht === vorgemerkt.notiz ? { ...k, nachricht: "" } : k));
    setVorgemerkt(leer);
    setAuswahl(mitAuto({ ...start(leer), marke, modell, baujahr, ausfuehrung: variante }, katalog.angebot));
  }

  const bringt = bringtNach({ ...auswahl, abholung });
  // Den Wunschtag prüfen wir sofort. Beim Tippen meldet der Browser erst Jahre wie 0002, die zählen noch nicht.
  const tagFehler = kontakt.wunschtag >= "2000" ? wunschtagFehler(kontakt.wunschtag, bringt) : null;
  const feldFehler: Fehler = tagFehler && (!fehler || fehler.stelle === "wunschtag") ? { stelle: "wunschtag", text: tagFehler } : fehler;
  const setzeKontakt = (changes: Partial<Kontakt>) => { setFehler(null); setKontakt((k) => ({ ...k, ...changes })); };

  async function absenden(event: React.FormEvent) {
    event.preventDefault();
    if (laeuft.current) return;
    const ungueltig = uebergabeFehler(auswahl, katalog) ?? kontaktFehler(kontakt, new Date(), bringt, summe.rueckruf);
    setFehler(ungueltig && { stelle: ungueltig.feld, text: ungueltig.text });
    if (ungueltig) {
      zumFehler(`[name="${ungueltig.feld}"]`);
      return;
    }
    laeuft.current = true;
    setSendet(true);
    try {
      const r = await sendeKonfiguratorAnfrage({ data: { kennung: anfrageId.get(), website, auswahl, kontakt, openAiMeasurement: bookingMeasurement(messung, () => window.location.search) } });
      setErgebnis(r);
      anfrageId.clear();
      queueBookingConversion(r.referenz);
      queueMetaLead(r.referenz, "konfigurator");
      requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start" }));
    } catch {
      setFehler({ stelle: "senden", text: "Der Eingang konnte noch nicht bestätigt werden. Du kannst dieselbe Anfrage erneut senden oder uns per WhatsApp kontaktieren." });
    } finally {
      laeuft.current = false;
      setSendet(false);
    }
  }
  if (ergebnis) {
    return (
      <div className="kf" ref={top} data-konfigurator-ergebnis={ergebnis.referenz}>
        <div className="kf-done">
          <p className="kicker">Deine Anfrage</p>
          <h2 className="kf-step__title">Danke. Wir melden uns bei dir.</h2>
          <p className="kf-done__price" data-preis-ende={ergebnis.preisText}>
            {ergebnis.preisText}
          </p>
          <div className="kf-done__receipt">
            <InquiryConfirmation reference={ergebnis.referenz} panelSaved={ergebnis.panelSaved} emailStatus={ergebnis.emailStatus} />
          </div>
          <ul className="kf-done__list">
            <li>Wir prüfen deine Angaben und melden uns mit dem verbindlichen Preis und einem Termin. Erst nach deiner Zusage wird daraus ein Auftrag.</li>
            <li>Ein Kundenkonto brauchst du dafür nicht. Ein Konto entsteht erst, nachdem du deine E-Mail-Adresse bestätigt hast.</li>
          </ul>
          <div className="kf-nav">
            <button type="button" className={ctaGhost} onClick={() => { setErgebnis(null); setMessung(false); setKontakt(LEER); setVorgemerkt(vorauswahl(KEIN_WUNSCH)); setAuswahl(STARTAUSWAHL); setBeantwortet([]); setJaOffen([]); setGenannt({}); zeigeFrage("auto"); }}>
              Neu berechnen
            </button>
            <Link to="/preise" className={ctaPrimary}>Zur Preisübersicht</Link>
          </div>
        </div>
      </div>
    );
  }

  /** Text zu einer Antwort: aus der Panel-Fassung, sonst der eingebaute. */
  const antwortText = (z: ZustandZeile, o: ZustandZeile["optionen"][number]) => texte[`option:${z.key}:${o.key || "keine"}`] ?? o.erklaerung;
  /** Kopf einer Zeile: Name, Frage und, falls vorhanden, Foto und Text aus dem Panel. */
  const kopf = (z: ZustandZeile, eigeneFrage: boolean, mitName: boolean) => {
    const inhalt = zeilenInhalt(z.key, inhalte);
    const frageText = (eigeneFrage && texte[`frage:${z.key}`]) || z.frage;
    return (
      <>
        {mitName || inhalt?.foto ? (
          <h3 className={`kf-cond__name${inhalt?.foto ? " kf-cond__name--foto" : ""}`}>
            {inhalt?.foto ? <img src={inhalt.foto.src} alt={inhalt.foto.alt} width={inhalt.foto.width} height={inhalt.foto.height} loading="lazy" decoding="async" /> : null}
            <span>{z.titel}</span>
          </h3>
        ) : null}
        {frageText ? <p className="kf-cond__hint kf-cond__frage">{frageText}</p> : null}
        {inhalt?.text ? <p className="kf-cond__hint kf-cond__lead" data-fassung-text>{inhalt.text}</p> : null}
      </>
    );
  };
  /** Antworten mit Bild und einem Satz: Der Kunde vergleicht sein Auto und tippt die passende Karte an. */
  const zeile = (key: ZustandKey, mitName: boolean, stufen?: (option: string) => boolean) => {
    const roh = ZUSTAND_ZEILEN.find((z) => z.key === key)!;
    const z = zeileFuer(roh, auswahl);
    /** Texte aus dem Panel gelten für die normale Frage. Die Fassungen für Leder und gemischte Sitze haben eigene. */
    const eigeneFrage = !z.variante;
    const optionen = stufen ? z.optionen.filter((o) => stufen(o.key)) : z.optionen;
    const bild = (o: ZustandZeile["optionen"][number]) => {
      if (z.variante && !z.bilder) return null;
      const foto = inhalte[`option:${key}:${o.key || "keine"}`]?.foto;
      if (foto) return { src: foto.src, alt: foto.alt, eigen: true };
      const src = beispielBild(z, o.key);
      return src ? { src, alt: `${z.titel}, Stufe ${o.titel}`, eigen: eigeneBilder.includes(src) } : null;
    };
    const bilder = optionen.map(bild);
    return (
      <div className="kf-antworten-block" key={key} data-zeile={key} data-offen={istOffen(z) || undefined}>
        {stufen ? null : kopf(z, eigeneFrage, mitName)}
        <div className={`kf-antworten${bilder.some(Boolean) ? " kf-antworten--bild" : ""}`} role="group" aria-label={z.titel}>
          {optionen.map((o, i) => {
            const b = bilder[i];
            return (
              <button type="button" key={o.key || "keine"} className="kf-antwort" aria-pressed={!istOffen(z) && auswahl[key] === o.key} data-zustand={`${key}/${o.key || "keine"}`} onClick={() => waehle(z, o.key)}>
                {b ? (
                  <span className="kf-antwort__bild">
                    <img src={b.src} alt={b.alt} width={400} height={500} decoding="async" />
                    {b.eigen ? null : <span className="kf-bild__ki">KI-Beispiel</span>}
                  </span>
                ) : null}
                <span className="kf-antwort__text"><b>{o.titel}</b><small>{eigeneFrage ? antwortText(z, o) : o.erklaerung}</small></span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };
  /** Besonderheiten: erst Nein oder Ja, die Stufen erst nach „Ja“. */
  const jaNein = (key: ZustandKey) => {
    const z = ZUSTAND_ZEILEN.find((x) => x.key === key)!;
    const ja = auswahl[key] !== "" || jaOffen.includes(key);
    const stufe = (option: string) => option !== "";
    return (
      <div className="kf-ja" key={key} data-zeile={key}>
        {kopf(z, true, true)}
        <div className="kf-levels kf-levels--2" role="group" aria-label={z.titel}>
          <button type="button" className="kf-level" aria-pressed={!ja} data-zustand={`${key}/keine`} onClick={() => waehle(z, "")}>Nein</button>
          <button type="button" className="kf-level" aria-pressed={ja} data-ja={key} onClick={() => { if (!ja) { setFehler(null); setJaOffen((alt) => [...alt, key]); } }}>Ja</button>
        </div>
        {ja ? (
          <>
            <p className="kf-ja__staerke">{jaOffen.includes(key) ? "Wie stark? Wähle die Stufe, die am besten passt." : `Deine Stufe: ${stufenName(z)}`}</p>
            {zeile(key, false, stufe)}
          </>
        ) : null}
      </div>
    );
  };

  // Schritt 2: oben das Paket und was der Zustand dazu braucht, der Rest liegt eingeklappt darunter.
  const pakete = paketKarten(auswahl, katalog, inhalte);
  const paket = pakete.find((k) => k.gewaehlt)!;
  const zusaetze = zusatzKarten(auswahl, katalog, inhalte);
  const noetig = zusaetze.filter((k) => k.weil);
  const freiwillig = zusaetze.filter((k) => !k.weil && !k.inklusive);
  const enthalten = zusaetze.filter((k) => !k.weil && k.inklusive);
  const passend = freiwillig.filter((k) => k.passt && !k.an);
  const dazu = freiwillig.filter((k) => k.an).length;
  const groesser = upgrade(auswahl, katalog);
  const empfohlen = pakete.find((k) => k.empfohlen);
  const paketFoto = (key: PaketKey) => inhalte[`paket:${key}`]?.foto ?? PAKET_FOTO[key];
  const ziel = katalog.angebot.ziele.find((z) => z.id === auswahl.ziel);
  const autoName = [auswahl.marke.trim(), autoModell(auswahl, katalog.angebot)].filter(Boolean).join(" ");
  const autoText = [autoName, auswahl.baujahr, groesse].filter(Boolean).join(", ");
  const zusatzWahl = (k: ZusatzKarte) => <ZusatzWahl key={k.key} karte={k} onSelect={() => setAuswahl((a) => schalte(a, k.key, !k.an))} />;
  const waehlePaket = (key: PaketKey) => { setze({ paket: key }); nachOben(); };
  const abholbar = mitAbholung(auswahl, katalog);
  const selbst = abholung === "";
  const aufschluesselung = <Zeilen zeilen={summe.posten} />;
  /** Alles, was der Kunde angegeben hat, jede Zeile einzeln änderbar. */
  const angaben: { key: string; text: string; onClick: () => void }[] = [
    { key: "auto", text: `Auto: ${autoName}, Baujahr ${auswahl.baujahr}`, onClick: () => aendere("auto") },
    // Die Klasse kommt aus dem Modell. Nur wenn der Kunde sie selbst wählen musste, lässt sie sich hier ändern.
    ...(nachfrage ? [{ key: "aufbau", text: `Fahrzeugart: ${groesse}`, onClick: () => aendere("aufbau") }] : []),
    ...fragen.filter((f) => f.zeilen.length).map((f) => ({
      key: f.key as string,
      text: f.zeilen.map((key) => zeilen.find((z) => z.key === key)!).map((z) => `${z.titel}: ${stufenName(z)}`).join(", "),
      onClick: () => aendere(f.key),
    })),
    { key: "ziel", text: `Ziel: ${ziel?.titel}`, onClick: () => aendere("ziel") },
  ];
  const angabenListe = (
    <ul className="kf-angaben__liste">
      {angaben.map((x) => (
        <li key={x.key}><span>{x.text}</span> <button type="button" className="kf-link" data-aendern={x.key} aria-label={`${x.text} ändern`} onClick={x.onClick}>Ändern</button></li>
      ))}
    </ul>
  );
  const springeZu = (selector: string) => {
    const stelle = top.current?.querySelector<HTMLElement>(selector);
    if (stelle instanceof HTMLDetailsElement) stelle.open = true;
    stelle?.scrollIntoView({ block: "start" });
    stelle?.focus({ preventScroll: true });
  };
  /** Zusätze aus den Zustandsangaben. */
  const noetigBlock = noetig.length ? (
    <>
      <h3 className="kf-sub">Das braucht dein Auto dazu</h3>
      <p className="kf-step__lead">{noetig.every((k) => k.inklusive) ? "In deinem Paket ist das schon enthalten." : "Aus deinen Angaben. Im Preis ist es eingerechnet, du kannst es abwählen."}</p>
      <div className="kf-baus" data-empfehlungen>{noetig.map(zusatzWahl)}</div>
    </>
  ) : null;
  /** Zusätze und Partnerleistungen: gleich bei der Paketwahl und noch einmal in der Übersicht. */
  const zusatzBereiche = (
    <>
      <h3 className="kf-sub">Möchtest du noch etwas dazu?</h3>
      {enthalten.length ? (
        <p className="kf-assure" data-enthalten><b>In {paket.titel} schon enthalten:</b> {enthalten.map((k) => k.titel).join(", ")}. Das kostet nichts extra.</p>
      ) : null}
      {freiwillig.length ? (
        <details className="kf-bereich" data-bereich="sonder">
          <summary>
            <span className="kf-bereich__titel">Sonderleistungen{dazu ? ` · ${dazu} gewählt` : ""}</span>
            <span className="kf-bereich__inhalt">{passend.length ? `Passt zu deinen Angaben: ${passend.map((k) => k.titel).join(", ")}` : `Zum Beispiel ${freiwillig.slice(0, 3).map((k) => k.titel).join(", ")}. Alles freiwillig.`}</span>
          </summary>
          <div className="kf-baus">{freiwillig.map(zusatzWahl)}</div>
        </details>
      ) : null}
      <details className="kf-bereich" data-bereich="partner">
        <summary>
          <span className="kf-bereich__titel">Partnerleistungen auf Anfrage{auswahl.partner.length ? ` · ${auswahl.partner.length} gewählt` : ""}</span>
          <span className="kf-bereich__inhalt">Dellen, Hagel, Folierung, Lackierung und Smart Repair über unsere Meister-Partner. Den Preis nennen wir nach der Prüfung, er steht nicht in deiner Summe.</span>
        </summary>
        <div className="kf-partner">
          {katalog.angebot.partner.map((p) => (
            <div className="kf-partner__zeile" key={p.id}>
              <label className="kf-partner__wahl">
                <input
                  type="checkbox"
                  name="partner"
                  value={p.id}
                  checked={auswahl.partner.includes(p.id)}
                  onChange={() =>
                    setze({ partner: auswahl.partner.includes(p.id) ? auswahl.partner.filter((x) => x !== p.id) : [...auswahl.partner, p.id] })
                  }
                />
                <span>{p.label}{p.preisEur === null ? "" : ` · ${partnerPreis(p)}`}{p.text ? <small className="kf-partner__text">{p.text}</small> : null}</span>
              </label>
              {PARTNER_SEITE[p.id] ? <a className="kf-partner__mehr" href={PARTNER_SEITE[p.id]} target="_blank" rel="noopener" aria-label={`Mehr zu ${p.label} (neuer Tab)`}>Mehr dazu</a> : null}
            </div>
          ))}
        </div>
      </details>
    </>
  );
  const vorschlag = erkennung.art === "unbekannt" && !autoFehler ? erkennung.vorschlag : null;
  const meintestDu = vorschlag ? (
    <p className="kf-assure" role="status" data-vorschlag>
      <b>„{autoName}“ kennen wir nicht.</b> Meintest du {vorschlag.marke} {vorschlag.modell}?{" "}
      <button type="button" className="kf-link" onClick={() => { setzeAuto(vorschlag); if (frage.key === "aufbau") zeigeFrage("auto"); }}>Ja, übernehmen</button>
    </p>
  ) : null;
  const preisTitel = summe.rueckruf || summe.richtwert ? "Dein Preis" : "Dein Gesamtpreis";
  const dock = [
    { label: "Zur Empfehlung", onClick: () => gehe(1) },
    { label: "Zur Übersicht", onClick: () => gehe(2) },
    { label: "Zur Anfrage", onClick: () => formular.current?.scrollIntoView({ block: "start" }) },
  ][schritt];

  return (
    <div className="kf" ref={top} data-konfigurator-schritt={aktuell.key}>
      <nav className="kf-track" aria-label="Schritte der Aufbereitung">
        {KONFIGURATOR_SCHRITTE.map((s, i) => (
          <button
            type="button"
            key={s.key}
            className="kf-steps__btn"
            aria-current={i === schritt ? "step" : undefined}
            data-done={i < schritt || undefined}
            onClick={() => gehe(i)}
          >
            <span className="kf-steps__num" aria-hidden="true">{i < schritt ? "✓" : i + 1}</span>
            <span className="kf-steps__label">{s.titel}</span>
          </button>
        ))}
      </nav>

      <div className="kf-grid" data-ohne-preis={schritt === 0 || undefined}>
        <div className="kf-main">
          {aktuell.key === "zustand" ? (
            <section className="kf-step kf-frage" aria-labelledby="kf-frage" data-frage={frage.key}>
              <p className="kf-frage__stand" id="kf-frage-stand">Frage {frageNr + 1} von {anzahl}</p>
              <div className="kf-frage__balken" aria-hidden="true"><span style={{ width: `${((frageNr + 1) / anzahl) * 100}%` }} /></div>
              <h2 id="kf-frage" className="kf-step__title" tabIndex={-1} aria-describedby="kf-frage-stand">{frage.titel}</h2>
              {genannt[frage.key]?.length ? <p className="kf-assure" data-genannt>Du hast geschrieben: <b>{genannt[frage.key]!.join(", ")}</b>. Wähle bitte, was am besten passt.</p> : null}
              {frage.key === "auto" ? (
                <>
                  {vorgemerkt.merkliste.length ? (
                    <p className="kf-assure" data-vorgemerkt>
                      <b>Vorgemerkt:</b> {vorgemerkt.merkliste.join(", ")}. Den Preis berechnen wir für dein Auto und seinen Zustand.{" "}
                      <button type="button" className="kf-link" onClick={ohneVorauswahl}>Ohne Vorauswahl starten</button>
                    </p>
                  ) : null}
                  <AbschnittText texte={texte} abschnitt="fahrzeug" />
                  <div className="kf-fields kf-fields--auto">
                    <Feld name="marke" titel="Marke" fehler={fehler}>
                      {(feld) => <AutoFeld feld={feld} maxLength={60} placeholder={frei ? "Marke eintippen" : "Marke wählen"} wert={auswahl.marke} optionen={frei ? [] : markenAuswahl(fahrzeuge, auswahl.marke, auswahl.modell ? "" : auswahl.baujahr).map((wert) => ({ wert }))} hinweis="Tippe die ersten Buchstaben, dann findest du sie schneller." leer={frei ? undefined : "Diese Marke steht nicht in der Liste. Wir übernehmen sie so."} onWert={(marke) => setzeAuto({ marke })} onGewaehlt={() => { setzeAuto({ modell: "", ...(auswahl.modell ? { baujahr: "" } : {}) }); zumFeld("modell"); }} />}
                    </Feld>
                    <Feld name="modell" titel="Modell" fehler={fehler}>
                      {(feld) => <AutoFeld feld={feld} maxLength={60} placeholder={frei ? "Modell eintippen" : auswahl.marke ? "Modell wählen" : "Erst die Marke, dann das Modell"} wert={auswahl.modell} optionen={modellListe.map((wert) => ({ wert }))} hinweis="Kombi, Cabrio oder Sportmodell? Einfach dazu tippen, zum Beispiel „Golf Kombi“." leer={frei || !auswahl.marke.trim() ? undefined : "Dieses Modell steht nicht in der Liste. Wir übernehmen es so."} onWert={(modell) => setzeAuto({ modell })} onGewaehlt={(modell) => { if (auswahl.baujahr && !jahreVon(modell).includes(auswahl.baujahr)) setzeAuto({ baujahr: "" }); zumFeld("baujahr"); }} />}
                    </Feld>
                    <Feld name="baujahr" titel="Baujahr" fehler={fehler}>
                      {(feld) => <AutoFeld feld={feld} inputMode="numeric" maxLength={4} placeholder={frei ? "Baujahr eintippen" : "Baujahr wählen"} wert={auswahl.baujahr} optionen={frei ? [] : jahreVon(auswahl.modell).filter((jahr) => jahr.startsWith(auswahl.baujahr)).map((wert) => ({ wert }))} hinweis="Im Fahrzeugschein steht unter B die Erstzulassung." onWert={(baujahr) => setzeAuto({ baujahr: baujahr.replace(/\D/g, "") })} onGewaehlt={nachDemBaujahr} />}
                    </Feld>
                  </div>
                  {ausfuehrungen && !ausfuehrungen.genannt ? (
                    <div className="kf-ausfuehrung" role="group" aria-labelledby="kf-ausfuehrung" data-ausfuehrungen>
                      <h3 id="kf-ausfuehrung" className="kf-ausfuehrung__titel">Welche Ausführung ist es?</h3>
                      <p className="kf-field__hinweis">„{ausfuehrungen.modell}“ gibt es in mehreren Ausführungen. Wähle deine, dann stimmt dein Grundpreis.</p>
                      <div className="kf-ziele">
                        {ausfuehrungen.wahl.map((x) => (
                          <button type="button" key={x.modell} className="kf-choice" aria-pressed={ausfuehrungen.gewaehlt === x.modell} data-ausfuehrung={x.modell} onClick={() => setzeAuto({ ausfuehrung: x.modell })}>
                            <b>{x.modell}</b>{x.hinweis ? <small>{x.hinweis}</small> : null}
                          </button>
                        ))}
                      </div>
                      <FehlerText fehler={fehler} stelle="ausfuehrung" />
                    </div>
                  ) : null}
                  {frei && erkennung.art === "unbekannt" ? <p className="kf-assure" role="status" data-frei>Tippe Marke, Modell und Baujahr so ein, wie sie im Fahrzeugschein stehen. Danach fragen wir dich einmal nach der Fahrzeugart.</p> : null}
                  <button type="button" className="kf-link" data-nicht-dabei aria-pressed={frei} onClick={wechsleFrei}>{frei ? "Doch aus der Liste wählen" : "Mein Auto ist nicht dabei"}</button>
                  {meintestDu}
                  {!autoFehler && !ohneFestpreis && erkennung.art === "erkannt" ? (
                    <p className="kf-assure" role="status" data-erkannt={auswahl.aufbau}>
                      <b>Erkannt: {groesse}.</b> Daraus ergibt sich dein Grundpreis.
                    </p>
                  ) : null}
                  <AutoText
                    fahrzeuge={fahrzeuge}
                    onUebernehmen={({ marke, modell, baujahr, hinweise }) => {
                      setzeAuto({ ...(marke ? { marke, modell } : {}), ...(baujahr ? { baujahr } : {}) });
                      setGenannt(hinweise);
                    }}
                  />
                  <SoFunktionierts texte={texte} />
                </>
              ) : frage.key === "aufbau" ? (
                <>
                  {meintestDu ?? <p className="kf-step__lead">„{autoName}“ steht noch nicht in unserer Liste. Kein Problem: Wähle die Fahrzeugart, dann geht es normal weiter.</p>}
                  <div className="kf-cars" role="group" aria-label="Fahrzeugart">
                    {AUFBAUTEN.filter((x) => nachfrage?.includes(x.key)).map((x) => (
                      <button
                        type="button"
                        key={x.key}
                        className="kf-car"
                        aria-pressed={beantwortet.includes("aufbau") && auswahl.aufbau === x.key}
                        data-aufbau={x.key}
                        onClick={() => { merke("aufbau"); setzeAuto({ aufbau: x.key }); }}
                      >
                        <img className="kf-car__bild" src={`/media/konfigurator/auto-${x.key}.svg`} alt="" aria-hidden="true" width={224} height={87} decoding="async" />
                        <span className="kf-car__name">{x.titel}</span>
                        <span className="kf-car__sub">{texte[`option:fahrzeug:${x.key}`] ?? x.beispiel}</span>
                      </button>
                    ))}
                  </div>
                  {erkennung.art === "unbekannt" ? <button type="button" role="switch" aria-checked={auswahl.luxus} className="kf-switch" data-luxus onClick={() => setzeAuto({ luxus: !auswahl.luxus })}>
                    <span><b>Luxusauto oder Luxus-Sportwagen</b><small>{texte["frage:luxus"] ?? "Zum Beispiel S-Klasse. Diese Autos sehen wir uns immer persönlich an."}</small></span>
                    <span className="kf-switch__toggle" aria-hidden="true" />
                  </button> : null}
                </>
              ) : frage.key === "ziel" ? (
                <div className="kf-ziele kf-ziele--ziel" role="group" aria-label="Dein Ziel">
                  {katalog.angebot.ziele.map((z) => {
                    const rat = zielEmpfehlung(z.id, katalog);
                    return (
                      <button type="button" key={z.id} className={rat ? "kf-choice kf-choice--rat" : "kf-choice"} aria-pressed={auswahl.ziel === z.id} data-ziel={z.id} onClick={() => { setFehler(null); setAuswahl((a) => (a.ziel === z.id ? a : { ...a, ziel: z.id, paket: wunschPaket })); }}>
                        <b>{z.titel}</b>{z.text ? <small>{z.text}</small> : null}
                        {rat ? <span className="kf-choice__rat" data-ziel-empfehlung>{rat}</span> : null}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <>
                  {frage.key === "innen" || frage.key === "aussen" || frage.key === "lack" ? <AbschnittText texte={texte} abschnitt={frage.key} /> : null}
                  {frage.ja
                    ? frage.zeilen.map(jaNein)
                    // Die zweite Zeile einer Frage kommt erst, wenn die erste beantwortet ist.
                    : frage.zeilen.map((key, i) => (i === 0 || !offen.some((z) => z.key === frage.zeilen[i - 1]) ? zeile(key, frage.zeilen.length > 1) : null))}
                </>
              )}
              {ohneFestpreis && (frage.key === "aufbau" || frage.key === "auto") && !frageOffen(frage) ? (
                <p className="kf-assure" role="status" data-begutachtung={ohneFestpreis}>
                  <b>{ohneFestpreis === "oldtimer" ? "Oldtimer sehen wir uns persönlich an." : "Dieses Auto sehen wir uns persönlich an."}</b> Einen Festpreis gibt es hier nicht. Beantworte kurz die Fragen, dann sind wir vorbereitet und rufen dich an.
                </p>
              ) : null}
              <FehlerText fehler={fehler} stelle="frage" />
              <div className="kf-nav kf-nav--frage">
                {zurueck === null && frageNr > 0 ? <button type="button" className={ctaGhost} onClick={() => zeigeFrage(fragen[frageNr - 1].key)} data-zurueck>Zurück</button> : <span />}
                <button type="button" className={ctaPrimary} onClick={weiter} data-weiter>{zurueck !== null ? "Übernehmen" : frageNr === fragen.length - 1 ? "Zur Empfehlung" : "Weiter"}</button>
              </div>
            </section>
          ) : null}

          {aktuell.key === "leistungen" ? (
            <section className="kf-step" aria-labelledby="kf-leistungen">
              <h2 id="kf-leistungen" className="kf-step__title" tabIndex={-1}>{texte["abschnitt:paketwahl:titel"] ?? "Deine Pakete werden anhand deines Zustandes berechnet"}</h2>
              <p className="kf-step__lead" data-paketwahl>{texte["abschnitt:paketwahl:text"] ?? "Du hast deinen Zustand angegeben. Wir haben eingerechnet, was dein Auto braucht."} {texte["abschnitt:paketwahl:preis"] ?? "Der Preis auf jeder Karte ist dein Preis für genau dieses Auto."}</p>
              <AbschnittText texte={texte} abschnitt="leistungen" />
              <details className="kf-details kf-details--box kf-angaben" data-angaben tabIndex={-1}>
                <summary>{autoText} · Angaben ändern</summary>
                {angabenListe}
              </details>
              {wunschPaket === paket.key && empfohlen && !paket.empfohlen ? (
                <div className="kf-assure kf-upgrade" data-wunsch-hinweis={empfohlen.key}>
                  <p><b>Du hast {paket.titel} vorgemerkt.</b> Nach deinen Angaben empfehlen wir {empfohlen.titel} für {empfohlen.preisText}. {empfohlen.grund ?? ""}</p>
                  <button type="button" className="kf-link" onClick={() => waehlePaket(empfohlen.key)}>Zu {empfohlen.titel} wechseln</button>
                </div>
              ) : null}
              <PaketGross karte={paket} foto={paketFoto(paket.key)} />
              {groesser ? (
                <div className="kf-assure kf-upgrade" data-upgrade={groesser.paket}>
                  <p><b>Ein größeres Paket lohnt sich.</b> {groesser.text}</p>
                  <button type="button" className="kf-link" onClick={() => waehlePaket(groesser.paket)}>Zu {groesser.titel} wechseln</button>
                </div>
              ) : null}
              {noetigBlock}
              {pakete.some((k) => k.aufstellung.posten.length > 1) ? (
                <p className="kf-assure" data-aufpreis>
                  <b>{texte["abschnitt:aufpreis:titel"] ?? "Warum kostet dein Zustand je Paket anders?"}</b> {texte["abschnitt:aufpreis:text"] ?? "Jedes Paket enthält schon einen Teil der Arbeit. Was dein Auto darüber hinaus braucht, kommt dazu. Deshalb ist der Aufpreis je Paket verschieden. Bei Ceramic High End ist dein Zustand im Preis enthalten."}
                </p>
              ) : null}
              <h3 className="kf-sub">Oder ein anderes Paket</h3>
              <div data-bereich="pakete">
                <div className="kf-baus kf-baus--pakete">
                  {pakete.filter((k) => !k.gewaehlt).map((k) => (
                    <div className="kf-bau" key={k.key} data-paket-karte={k.key}>
                      <div className="kf-bau__wahl kf-paket-klein">
                        <span className="kf-bau__text">
                          <span className="kf-bau__kopf">
                            <span className="kf-card__title">{k.titel}{k.empfohlen ? " · empfohlen" : ""}</span>
                            <span className="kf-card__price" data-preis={k.preisText}>{k.preisText}</span>
                          </span>
                          {k.zusammensetzung ? <span className="kf-bau__dazu" data-zusammensetzung>{k.zusammensetzung}</span> : null}
                          {k.text ? <span className="kf-card__text">{k.text}</span> : null}
                        </span>
                      </div>
                      <details className="kf-details">
                        <summary>Was ist dabei?<span className="sr-only"> {k.titel}</span></summary>
                        <ul>{k.punkte.map((p) => <li key={p}>{p}</li>)}</ul>
                        {k.garantie ? <p className="kf-bau__tipp" data-garantie>{k.garantie}</p> : null}
                      </details>
                      <Aufstellung karte={k} />
                      <button type="button" className={`${ctaGhost} kf-paket-wahl`} data-paket-wahl={k.key} onClick={() => waehlePaket(k.key)}>{k.titel} wählen</button>
                    </div>
                  ))}
                </div>
              </div>
              <Express karten={expressKarten(auswahl, katalog, texte["abschnitt:express:whatsapp"])} stark={zeigtExpress(auswahl, katalog) && !summe.rueckruf} texte={texte} />
              {zusatzBereiche}
              <div className="kf-nav">
                <button type="button" className={ctaGhost} onClick={() => zeigeFrage("ziel")}>Zurück</button>
                <button type="button" className={ctaPrimary} onClick={() => gehe(2)} data-weiter>Zur Übersicht</button>
              </div>
            </section>
          ) : null}

          {aktuell.key === "uebersicht" ? (
            <section className="kf-step" aria-labelledby="kf-uebersicht">
              <h2 id="kf-uebersicht" className="kf-step__title" tabIndex={-1}>Deine Aufbereitung</h2>
              <AbschnittText texte={texte} abschnitt="uebersicht" />
              <section className="kf-angaben" aria-labelledby="kf-angaben">
                <h3 id="kf-angaben" className="kf-sub" data-angaben tabIndex={-1}>Dein Auto und sein Zustand</h3>
                {angabenListe}
              </section>
              <h3 className="kf-sub" data-paket-uebersicht={paket.key}>
                Dein Paket: {paket.titel}{paket.empfohlen ? <span className="kf-sub__marke"> · unsere Empfehlung</span> : null}
              </h3>
              <div className="kf-bill">
                <ul className="kf-bill__lines">
                  <Zeilen zeilen={summe.posten} mitGrund />
                  <Zeilen zeilen={summe.anfrage} />
                  <li data-uebergabe-zeile><span>{summe.uebergabe.label}</span><span>{summe.uebergabe.betrag}</span></li>
                </ul>
                <OhneAufpreis zeilen={summe.dabei} />
                <p className="kf-bill__total"><span>{summe.rueckruf ? "Preis" : summe.richtwert ? "Voraussichtlicher Gesamtpreis inkl. 19 % MwSt." : "Gesamtpreis inkl. 19 % MwSt."}</span><b data-preis-gesamt={summe.preisText}>{summe.preisText.replaceAll(" €", "\u00a0€")}</b></p>
                {summe.zuzueglich ? <p className="kf-sum__zzgl" data-zuzueglich>{summe.zuzueglich}</p> : null}
                {summe.hinweise.map((h) => <p className="kf-sum__note" key={h}>{h}</p>)}
                <p className="kf-bill__links">
                  <button type="button" className="kf-link" onClick={() => gehe(1)}>Paket ändern</button>
                  <button type="button" className="kf-link" onClick={() => springeZu("[data-angaben]")}>Auto und Zustand ändern</button>
                  <button type="button" className="kf-link" onClick={() => springeZu("#kf-uebergabe")}>Übergabe ändern</button>
                </p>
              </div>
              {noetigBlock}
              {zusatzBereiche}

              <h3 id="kf-uebergabe" className="kf-sub" tabIndex={-1}>Übergabe</h3>
              <AbschnittText texte={texte} abschnitt="uebergabe" />
              <div className="kf-handover" role="radiogroup" aria-label="Übergabe">
                <button type="button" role="radio" aria-checked={selbst} className="kf-choice" data-uebergabe="selbst" onClick={() => setze({ abholung: "" })}>
                  <b>Selbst bringen</b><small>{`Übergabe in Horb nach Termin, in Loßburg ab ${lossburgLocation.opening}.`}</small>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={!selbst}
                  className="kf-choice"
                  disabled={!abholbar}
                  data-uebergabe="abholung"
                  onClick={() => { if (selbst) setze({ abholung: "offen" }); }}
                >
                  <b>Hol- und Bringservice</b><small>{abholbar ? "Wir holen dein Auto ab und bringen es zurück." : katalog.angebot.holBring.text}</small>
                </button>
              </div>
              {selbst ? (
                <fieldset className="kf-options">
                  <legend className="kf-legend">Wo bringst du dein Auto vorbei?</legend>
                  {ANNAHME_ORTE.map((o) => (
                    <label className="kf-place kf-place--stack" key={o.key} data-option={o.key} data-checked={auswahl.annahme === o.key || undefined}>
                      <input type="radio" name="annahme" value={o.key} checked={auswahl.annahme === o.key} onChange={() => setze({ annahme: o.key })} />
                      <span className="kf-place__name">{o.titel}{o.ab ? <span className="kf-place__ab"> · erst ab {o.ab}</span> : null}</span>
                      <span className="kf-place__price">{o.text}</span>
                    </label>
                  ))}
                </fieldset>
              ) : (
                <fieldset className="kf-options kf-options--places" aria-describedby={fehler?.stelle === "abholung" ? fehlerId("abholung") : undefined}>
                  <legend className="kf-legend">Wo holen wir dein Auto ab?</legend>
                  <p className="kf-cond__hint kf-span">In diesen {freePickupWord} Orten ist der Hol- und Bringservice kostenlos. {ABHOL_HINWEIS}.</p>
                  {[...ABHOL_ORTE.map((o) => ({ slug: o.slug, name: o.name, preis: "kostenlos" })), { slug: "andere", name: "Anderer Ort", preis: "Preis nach Entfernung" }].map((o) => (
                    <label className="kf-place" key={o.slug} data-option={o.slug} data-checked={abholung === o.slug || undefined}>
                      <input type="radio" name="abholung" checked={abholung === o.slug} onChange={() => setze({ abholung: o.slug })} />
                      <span className="kf-place__name">{o.name}</span>
                      <span className="kf-place__price">{o.preis}</span>
                    </label>
                  ))}
                  {abholung === "andere" ? (
                    <Feld name="ort" titel="Postleitzahl und Ort" hinweis="Den Preis für die Strecke nennen wir dir, bevor du zusagst." fehler={fehler} breit>
                      {(feld) => <input {...feld} required maxLength={80} autoComplete="off" placeholder="z. B. 78628 Rottweil" value={auswahl.ort} onChange={(e) => setze({ ort: e.target.value })} />}
                    </Feld>
                  ) : null}
                  <FehlerText fehler={fehler} stelle="abholung" />
                </fieldset>
              )}
              <p className="kf-assure">
                {summe.rueckruf ? (
                  <><b>Rückruf statt Festpreis.</b> Für dieses Auto nennen wir online keinen Preis. Wir rufen dich an, sehen es uns an und nennen dir dann den Preis.</>
                ) : (
                  <><b>Unverbindliche Einschätzung.</b> Wir sehen uns dein Auto an und bestätigen dir den Preis, bevor du zusagst.</>
                )}
              </p>

              <form ref={formular} className="kf-form" aria-labelledby="kf-kontakt" onSubmit={absenden} noValidate>
                <h3 className="kf-sub" data-terminwunsch>Wann passt es dir?</h3>
                <div className="kf-fields">
                  <Feld name="wunschtag" titel="Wunschtag (optional)" hinweis={bringt === "lossburg" ? `Montag bis Freitag, nicht an Feiertagen. In Loßburg ab ${lossburgLocation.opening}.` : "Montag bis Freitag, nicht an Feiertagen."} fehler={feldFehler}>
                    {(feld) => <input {...feld} type="date" min={ersterWunschtag(bringt)} value={kontakt.wunschtag} onChange={(e) => setzeKontakt({ wunschtag: e.target.value })} />}
                  </Feld>
                </div>
                <h3 id="kf-kontakt" className="kf-sub">Wie erreichen wir dich?</h3>
                <AbschnittText texte={texte} abschnitt="anfrage" />
                <div className="kf-fields">
                  <Feld name="name" titel="Name" fehler={feldFehler}>
                    {(feld) => <input {...feld} required minLength={2} maxLength={120} autoComplete="name" value={kontakt.name} onChange={(e) => setzeKontakt({ name: e.target.value })} />}
                  </Feld>
                  <Feld name="email" titel="E-Mail" fehler={feldFehler}>
                    {(feld) => <input {...feld} required type="email" maxLength={160} autoComplete="email" value={kontakt.email} onChange={(e) => setzeKontakt({ email: e.target.value })} />}
                  </Feld>
                  <Feld name="telefon" titel={summe.rueckruf ? "Telefon für den Rückruf" : "Telefon (optional)"} fehler={feldFehler}>
                    {(feld) => <input {...feld} required={summe.rueckruf} type="tel" maxLength={40} autoComplete="tel" value={kontakt.telefon} onChange={(e) => setzeKontakt({ telefon: e.target.value })} />}
                  </Feld>
                  <Feld name="nachricht" titel="Was sollten wir noch wissen? (optional)" fehler={feldFehler} breit>
                    {(feld) => <textarea {...feld} rows={3} maxLength={1500} placeholder="Zum Beispiel Kaffee auf dem Beifahrersitz" value={kontakt.nachricht} onChange={(e) => setzeKontakt({ nachricht: e.target.value })} />}
                  </Feld>
                </div>
                <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
                  <label htmlFor="kf-website">Website</label>
                  <input id="kf-website" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                </div>
                <label className="kf-consent">
                  <input name="datenschutz" type="checkbox" required aria-invalid={fehler?.stelle === "datenschutz" || undefined} aria-describedby={fehler?.stelle === "datenschutz" ? fehlerId("datenschutz") : undefined} checked={kontakt.datenschutz} onChange={(e) => setzeKontakt({ datenschutz: e.target.checked })} />
                  <span>Ich habe die <Link to="/datenschutz">Datenschutzerklärung</Link> gelesen. Meine Angaben werden nur für diese Anfrage verwendet.</span>
                </label>
                <FehlerText fehler={fehler} stelle="datenschutz" />
                <label className="kf-consent">
                  <input name="messung" type="checkbox" checked={messung} onChange={(e) => setMessung(e.target.checked)} />
                  <span>Freiwillig: White-Gloss darf OpenAI melden, dass diese Anfrage angekommen ist, um Anzeigen zu messen. Ohne Kontakt- und Fahrzeugdaten, nur für diese Anfrage. <Link to="/datenschutz">Mehr dazu</Link></span>
                </label>
                <FehlerText fehler={fehler} stelle="senden" />
                <div className="kf-nav">
                  <button type="button" className={ctaGhost} onClick={() => gehe(1)}>Zurück</button>
                  <button type="submit" className={ctaPrimary} disabled={sendet} data-senden>
                    {sendet ? "Wird gesendet …" : summe.rueckruf ? "Rückruf anfordern" : "Anfrage senden"}
                  </button>
                </div>
              </form>
            </section>
          ) : null}
        </div>

        {schritt > 0 ? <aside className="kf-sum" aria-live="polite" aria-label="Dein Preis" data-offen={preisOffen || undefined}>
          <div className="kf-sum__main">
            <p className="kf-sum__label">{preisTitel}</p>
            <p className="kf-sum__price" data-laufender-preis={summe.preisText}>{summe.preisText.replaceAll(" €", "\u00a0€")}</p>
            {summe.zuzueglich ? <p className="kf-sum__zzgl">{summe.zuzueglich}</p> : null}
            <button type="button" className="kf-sum__mehr" aria-expanded={preisOffen} aria-controls="kf-preis-zeilen" onClick={() => setPreisOffen(!preisOffen)}>
              {preisOffen ? "Zuklappen" : "Aufschlüsselung"}
            </button>
          </div>
          <div className="kf-sum__detail" id="kf-preis-zeilen">
            <ul className="kf-sum__lines">{aufschluesselung}</ul>
            <OhneAufpreis zeilen={summe.dabei} />
            <ul className="kf-sum__lines" data-sonst>
              {summe.anfrage.map((z) => <li key={z.key}><span>{z.label}</span><span>{z.betrag}</span></li>)}
              <li data-uebergabe-box><span>{summe.uebergabe.label}</span><span>{summe.uebergabe.betrag}</span></li>
            </ul>
            <p className="kf-bill__links"><button type="button" className="kf-link" onClick={() => { setPreisOffen(false); springeZu("[data-angaben]"); }}>Angaben ändern</button></p>
            {summe.hinweise.map((h) => <p className="kf-sum__note" key={h}>{h}</p>)}
            <p className="kf-sum__note">Alle Preise in Euro inkl. MwSt. für dein Auto. Der Preis gilt, wenn deine Angaben stimmen. Weicht etwas ab, besprechen wir es vorher mit dir.</p>
          </div>
          <div className="kf-sum__actions">
            <button type="button" className="kf-sum__back" aria-label="Zurück" onClick={() => (schritt === 1 ? zeigeFrage("ziel") : gehe(schritt - 1))}>‹</button>
            <button type="button" className={`${ctaPrimary} kf-sum__cta`} onClick={dock.onClick} data-dock>{dock.label}</button>
          </div>
        </aside> : null}
      </div>
    </div>
  );
}
