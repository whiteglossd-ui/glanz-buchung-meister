import { freePickupWord } from "@/data/site";
import { useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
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
  MARKEN,
  PARTNER_SEITE,
  PFLICHT_ZEILEN,
  STARTAUSWAHL,
  ZUSTAND_ZEILEN,
  abholungVon,
  beantworte,
  begutachtung,
  beispielBild,
  bringtNach,
  expressKarten,
  fahrzeugFehler,
  fahrzeugKlasse,
  kontaktFehler,
  mitAbholung,
  paketKarten,
  partnerPreis,
  schalte,
  upgrade,
  zeilenInhalt,
  zusammenfassung,
  zusatzKarten,
  zeileFuer,
  type Auswahl,
  type ExpressKarte,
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
import { queueBookingConversion } from "@/lib/googleTag";
import { sendeKonfiguratorAnfrage } from "@/lib/konfigurator.functions";
import { queueMetaLead } from "@/lib/metaPixel";
import "@/styles/konfigurator.css";

// Der Konfigurator führt wie ein Gutachter (Lars, 24.12.2026): erst das Auto, dann eine Frage nach der anderen, ohne Preis. Danach ein
// empfohlenes Paket mit Grund und die Zusätze, die zum Zustand gehören. Alles andere bleibt eingeklappt. Kartenpreis, Preisbox und Übersicht
// zeigen denselben Gesamtpreis. Arbeitszeiten kommen hier nicht vor. Optik nur aus den Tokens der Webseite, Preise nur aus der Engine.

type Ergebnis = Awaited<ReturnType<typeof sendeKonfiguratorAnfrage>>;

const LEER: Kontakt = { name: "", email: "", telefon: "", nachricht: "", wunschtag: "", datenschutz: false };
const KEINE_INHALTE: Inhalte = {};
const KEINE_TEXTE: Record<string, string> = {};
const KEINE_BILDER: string[] = [];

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

/** So rechnet der Konfigurator und wo Aufbereitung an Grenzen kommt (Lars, 24.12.2026, 02:00 Uhr). Der Text aus dem Panel geht vor. */
function SoFunktionierts({ texte }: { texte: Record<string, string> }) {
  const eigen = [texte["abschnitt:preisrechner:text"], texte["abschnitt:preisrechner:tipp"]].filter(Boolean).join("\n").split("\n").filter((x) => x.trim());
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
        <li><b>Dein Auto.</b> Marke, Modell, Baujahr und Größe bestimmen den Grundpreis.</li>
        <li><b>Der Zustand.</b> Beantworte die Fragen ehrlich, dann passt auch der Preis.</li>
        <li><b>Dein Paket.</b> Wir empfehlen dir eins und fügen hinzu, was dein Auto braucht. Weitere Sonderleistungen kannst du selbst wählen.</li>
      </ol>
      <p>Oldtimer und Luxusfahrzeuge sehen wir uns immer persönlich an. Dafür gibt es hier keinen Festpreis.</p>
      <p>Der Preis gilt, wenn deine Angaben stimmen. Weicht etwas ab, besprechen wir es vorher. Ohne deine Freigabe machen wir nichts.</p>
      <p><b>Was nicht geht:</b> Tiefe Kratzer, Steinschläge und Lackschäden lassen sich nicht wegpolieren. Wir messen die Lackdicke. Ist der Lack zu dünn, polieren wir nur schonend. Bei einem sehr schlechten Zustand holen wir das Beste heraus, aber es wird kein Neuwagen. Welche Spuren bleiben, besprechen wir vorher.</p>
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
      <p className="kf-paket__klein">{text("tipp", "Nicht dabei: Shampoonieren, Flecken, Tierhaare, Geruch, Politur und Versiegelung. Dafür sind Classic und Signature da.")}</p>
    </section>
  );
}

function Zeilen({ zeilen }: { zeilen: PreisZeile[] }) {
  return zeilen.map((z) => (
    <li key={z.key} data-zeile-preis={z.key}>
      <span>{z.label}</span>
      <span data-betrag={z.betrag}>{z.betrag}</span>
    </li>
  ));
}

export function KonfiguratorFlow({
  katalog,
  inhalte = KEINE_INHALTE,
  texte = KEINE_TEXTE,
  eigeneBilder = KEINE_BILDER,
}: {
  katalog: Katalog;
  inhalte?: Inhalte;
  /** Etappe 7T: Abschnittstexte aus der veröffentlichten Panel-Fassung (leer = nur eingebaute Texte). */
  texte?: Record<string, string>;
  /** Beispielbilder, die der Betreiber im Panel durch eigene Fotos ersetzt hat: Dort entfällt der Hinweis „KI-Beispiel“. */
  eigeneBilder?: string[];
}) {
  const [auswahl, setAuswahl] = useState<Auswahl>(STARTAUSWAHL);
  const [schritt, setSchritt] = useState(0);
  /** Selbst beantwortete Fragen. Vorher ist nichts vorgewählt. */
  const [beantwortet, setBeantwortet] = useState<string[]>([]);
  /** Welche Frage in Schritt 1 gerade dran ist. */
  const [frageNr, setFrageNr] = useState(0);
  const [kontakt, setKontakt] = useState<Kontakt>(LEER);
  const [website, setWebsite] = useState("");
  const [fehler, setFehler] = useState("");
  const [fehlerFeld, setFehlerFeld] = useState<keyof Kontakt | null>(null);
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
  const setze = (changes: Partial<Auswahl>) => setAuswahl((a) => ({ ...a, ...changes }));
  /** Angaben zum Auto: Die Preisklasse folgt immer daraus. */
  const setzeAuto = (changes: Partial<Auswahl>) => { setFehler(""); setAuswahl((a) => { const neu = { ...a, ...changes }; return { ...neu, fahrzeug: fahrzeugKlasse(neu, katalog.angebot) }; }); };
  const ohneFestpreis = begutachtung(auswahl, katalog.angebot);
  const abholung = abholungVon(auswahl, katalog);
  const aufbau = AUFBAUTEN.find((x) => x.key === auswahl.aufbau)!;

  const frage = FRAGEN[frageNr];
  const autoFehler = fahrzeugFehler(auswahl);
  const frageOffen = (nr: number) => {
    const { key, zeilen: teile } = FRAGEN[nr];
    if (key === "auto") return autoFehler !== null;
    if (key === "aufbau") return !beantwortet.includes("aufbau");
    return key === "ziel" ? !auswahl.ziel : teile.some((zeile) => offen.some((z) => z.key === zeile));
  };
  const ersteOffene = FRAGEN.findIndex((_, nr) => frageOffen(nr));
  const nachOben = () => requestAnimationFrame(() => {
    top.current?.scrollIntoView({ block: "start" });
    // Wer in diesem Moment schon in einem Feld steht, behält es. Sonst ging beim Tippen das Baujahr verloren.
    if (top.current?.contains(document.activeElement) && document.activeElement?.matches("input, textarea")) return;
    top.current?.querySelector<HTMLElement>(".kf-step__title")?.focus({ preventScroll: true });
  });

  function zeigeFrage(nr: number) {
    setFehler("");
    setSchritt(0);
    setFrageNr(nr);
    nachOben();
  }
  function weiter() {
    if (frageOffen(frageNr)) {
      setFehler(frage.key === "auto" ? autoFehler!.text : frage.key === "ziel" ? "Bitte wähle dein Ziel." : "Bitte wähle aus, was am besten passt.");
      if (frage.key === "auto") top.current?.querySelector<HTMLElement>(`[name="${autoFehler!.feld}"]`)?.focus();
      return;
    }
    if (frageNr < FRAGEN.length - 1) zeigeFrage(frageNr + 1);
    else gehe(1);
  }
  function gehe(index: number) {
    setFehler("");
    if (index === 0) return zeigeFrage(0);
    if (ersteOffene >= 0) {
      zeigeFrage(ersteOffene);
      setFehler("Diese Frage ist noch offen.");
      return;
    }
    setPreisOffen(false);
    setSchritt(index);
    nachOben();
  }

  const istOffen = (zeile: ZustandZeile) => offen.some((z) => z.key === zeile.key);
  const stufenName = (z: ZustandZeile) => (istOffen(z) ? "Offen" : (z.optionen.find((o) => o.key === auswahl[z.key]) ?? z.optionen[0]).titel);
  const merke = (key: string) => setBeantwortet((alt) => (alt.includes(key) ? alt : [...alt, key]));
  function waehle(zeile: ZustandZeile, option: string) {
    merke(zeile.key);
    setFehler("");
    setAuswahl((a) => beantworte(a, zeile.key, option));
  }

  async function absenden(event: React.FormEvent) {
    event.preventDefault();
    if (laeuft.current) return;
    const ungueltig = kontaktFehler(kontakt, new Date(), bringtNach({ ...auswahl, abholung }), summe.rueckruf);
    setFehler(ungueltig?.text ?? "");
    setFehlerFeld(ungueltig?.feld ?? null);
    if (ungueltig) {
      (formular.current?.elements.namedItem(ungueltig.feld) as HTMLElement | null)?.focus();
      return;
    }
    laeuft.current = true;
    setSendet(true);
    try {
      const r = await sendeKonfiguratorAnfrage({ data: { kennung: anfrageId.get(), website, auswahl, kontakt } });
      setErgebnis(r);
      anfrageId.clear();
      queueBookingConversion(r.referenz);
      queueMetaLead(r.referenz, "konfigurator");
      requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start" }));
    } catch {
      setFehler("Der Eingang konnte noch nicht bestätigt werden. Du kannst dieselbe Anfrage erneut senden oder uns per WhatsApp kontaktieren.");
    } finally {
      laeuft.current = false;
      setSendet(false);
    }
  }
  const kontaktFeld = (feld: keyof Kontakt) => ({
    name: feld,
    "aria-invalid": fehlerFeld === feld ? (true as const) : undefined,
    "aria-describedby": fehlerFeld === feld ? "kf-kontakt-fehler" : undefined,
  });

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
            <button type="button" className={ctaGhost} onClick={() => { setErgebnis(null); setKontakt(LEER); setAuswahl(STARTAUSWAHL); setBeantwortet([]); zeigeFrage(0); }}>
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
    /** Texte und Bilder aus dem Panel gelten für die Fragen mit eigener Kennung, die Leder-Fassung der Sitzfrage hat keine. */
    const eigeneFrage = z.titel === roh.titel;
    const optionen = stufen ? z.optionen.filter((o) => stufen(o.key)) : z.optionen;
    const bild = (o: ZustandZeile["optionen"][number]) => {
      if (!eigeneFrage) return null;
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
    const ja = auswahl[key] !== "";
    const stufe = (option: string) => option !== "";
    return (
      <div className="kf-ja" key={key} data-zeile={key}>
        {kopf(z, true, true)}
        <div className="kf-levels kf-levels--2" role="group" aria-label={z.titel}>
          <button type="button" className="kf-level" aria-pressed={!ja} data-zustand={`${key}/keine`} onClick={() => waehle(z, "")}>Nein</button>
          <button type="button" className="kf-level" aria-pressed={ja} data-ja={key} onClick={() => { if (!ja) waehle(z, z.optionen.find((o) => stufe(o.key))!.key); }}>Ja</button>
        </div>
        {ja ? zeile(key, false, stufe) : null}
      </div>
    );
  };

  // Schritt 2: oben das Paket und was der Zustand dazu braucht, der Rest liegt eingeklappt darunter.
  const pakete = paketKarten(auswahl, katalog, inhalte);
  const paket = pakete.find((k) => k.gewaehlt)!;
  const zusaetze = zusatzKarten(auswahl, katalog, inhalte);
  const noetig = zusaetze.filter((k) => k.weil);
  const freiwillig = zusaetze.filter((k) => !k.weil && !k.inklusive);
  const passend = freiwillig.filter((k) => k.passt && !k.an);
  const dazu = freiwillig.filter((k) => k.an).length;
  const groesser = upgrade(auswahl, katalog);
  const paketFoto = (key: PaketKey) => inhalte[`paket:${key}`]?.foto ?? PAKET_FOTO[key];
  const ziel = katalog.angebot.ziele.find((z) => z.id === auswahl.ziel);
  const autoName = [auswahl.marke.trim(), auswahl.modell.trim()].filter(Boolean).join(" ");
  const autoText = [autoName, auswahl.baujahr, ohneFestpreis === "luxus" ? "Luxusfahrzeug" : ohneFestpreis === "oldtimer" ? "Oldtimer" : aufbau.titel].filter(Boolean).join(", ");
  const zusatzWahl = (k: ZusatzKarte) => <ZusatzWahl key={k.key} karte={k} onSelect={() => setAuswahl((a) => schalte(a, k.key, !k.an))} />;
  const waehlePaket = (key: PaketKey) => { setze({ paket: key }); nachOben(); };
  const abholbar = mitAbholung(auswahl, katalog);
  const selbst = abholung === "";
  const ort = selbst
    ? `Selbst bringen, ${ANNAHME_ORTE.find((o) => o.key === auswahl.annahme)?.titel}`
    : `Abholung ${ABHOL_ORTE.find((o) => o.slug === abholung)?.name ?? "an anderem Ort"}`;
  const abholPreis = selbst ? "" : abholung === "andere" ? "Preis nach Entfernung" : "kostenlos";
  const aufschluesselung = <Zeilen zeilen={summe.posten} />;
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
              <p className="kf-frage__stand" id="kf-frage-stand">Frage {frageNr + 1} von {FRAGEN.length}</p>
              <div className="kf-frage__balken" aria-hidden="true"><span style={{ width: `${((frageNr + 1) / FRAGEN.length) * 100}%` }} /></div>
              <h2 id="kf-frage" className="kf-step__title" tabIndex={-1} aria-describedby="kf-frage-stand">{frage.titel}</h2>
              {frage.key === "auto" ? (
                <>
                  <SoFunktionierts texte={texte} />
                  <AbschnittText texte={texte} abschnitt="fahrzeug" />
                  <div className="kf-fields kf-fields--auto">
                    <label className="kf-field"><span>Marke</span>
                      <input name="marke" required maxLength={60} autoComplete="off" list="kf-marken" placeholder="z. B. Volkswagen" value={auswahl.marke} aria-invalid={(fehler && autoFehler?.feld === "marke") || undefined} onChange={(e) => setzeAuto({ marke: e.target.value })} />
                    </label>
                    <label className="kf-field"><span>Modell</span>
                      <input name="modell" required maxLength={60} autoComplete="off" placeholder="z. B. Golf" value={auswahl.modell} aria-invalid={(fehler && autoFehler?.feld === "modell") || undefined} onChange={(e) => setzeAuto({ modell: e.target.value })} />
                    </label>
                    <label className="kf-field"><span>Baujahr</span>
                      <input name="baujahr" required inputMode="numeric" maxLength={4} autoComplete="off" placeholder="z. B. 2019" value={auswahl.baujahr} aria-invalid={(fehler && autoFehler?.feld === "baujahr") || undefined} onChange={(e) => setzeAuto({ baujahr: e.target.value.replace(/\D/g, "") })} />
                    </label>
                    <datalist id="kf-marken">{MARKEN.map((m) => <option key={m} value={m} />)}</datalist>
                  </div>
                </>
              ) : frage.key === "aufbau" ? (
                <>
                  <div className="kf-cars" role="group" aria-label="Fahrzeuggröße">
                    {AUFBAUTEN.map((x) => (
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
                  <button type="button" role="switch" aria-checked={auswahl.luxus} className="kf-switch" data-luxus onClick={() => setzeAuto({ luxus: !auswahl.luxus })}>
                    <span><b>Luxus- oder Sportwagen</b><small>{texte["frage:luxus"] ?? "Zum Beispiel S-Klasse. Diese Autos sehen wir uns immer persönlich an."}</small></span>
                    <span className="kf-switch__toggle" aria-hidden="true" />
                  </button>
                </>
              ) : frage.key === "ziel" ? (
                <div className="kf-ziele" role="group" aria-label="Dein Ziel">
                  {katalog.angebot.ziele.map((z) => (
                    <button type="button" key={z.id} className="kf-choice" aria-pressed={auswahl.ziel === z.id} data-ziel={z.id} onClick={() => { setFehler(""); setAuswahl((a) => (a.ziel === z.id ? a : { ...a, ziel: z.id, paket: null })); }}>
                      <b>{z.titel}</b>{z.text ? <small>{z.text}</small> : null}
                    </button>
                  ))}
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
              {ohneFestpreis && (frage.key === "aufbau" || frage.key === "auto") && !frageOffen(frageNr) ? (
                <p className="kf-assure" role="status" data-begutachtung={ohneFestpreis}>
                  <b>{ohneFestpreis === "oldtimer" ? "Oldtimer sehen wir uns persönlich an." : "Dieses Auto sehen wir uns persönlich an."}</b> Einen Festpreis gibt es hier nicht. Beantworte kurz die Fragen, dann sind wir vorbereitet und rufen dich an.
                </p>
              ) : null}
              {fehler ? <p className="kf-error" role="alert">{fehler}</p> : null}
              <div className="kf-nav kf-nav--frage">
                {frageNr > 0 ? <button type="button" className={ctaGhost} onClick={() => zeigeFrage(frageNr - 1)} data-zurueck>Zurück</button> : <span />}
                <button type="button" className={ctaPrimary} onClick={weiter} data-weiter>{frageNr === FRAGEN.length - 1 ? "Zur Empfehlung" : "Weiter"}</button>
              </div>
            </section>
          ) : null}

          {aktuell.key === "leistungen" ? (
            <section className="kf-step" aria-labelledby="kf-leistungen">
              <h2 id="kf-leistungen" className="kf-step__title" tabIndex={-1}>{texte["abschnitt:paketwahl:titel"] ?? "Deine Pakete werden anhand deines Zustandes berechnet"}</h2>
              <p className="kf-step__lead" data-paketwahl>{texte["abschnitt:paketwahl:text"] ?? "Du hast deinen Zustand angegeben. Wir haben eingerechnet, was dein Auto braucht."} {texte["abschnitt:paketwahl:preis"] ?? "Der Preis auf jeder Karte ist dein Preis für genau dieses Auto."}</p>
              <AbschnittText texte={texte} abschnitt="leistungen" />
              <div className="kf-angaben">
                <p>{autoText}. Dein Ziel: {ziel?.titel}.</p>
                <p className="kf-bill__links">
                  <button type="button" className="kf-link" onClick={() => zeigeFrage(FRAGEN.length - 1)}>Ziel ändern</button>
                  <button type="button" className="kf-link" onClick={() => zeigeFrage(2)}>Zustand ändern</button>
                </p>
              </div>
              <PaketGross karte={paket} foto={paketFoto(paket.key)} />
              {groesser ? (
                <div className="kf-assure kf-upgrade" data-upgrade={groesser.paket}>
                  <p><b>Ein größeres Paket lohnt sich.</b> {groesser.text}</p>
                  <button type="button" className="kf-link" onClick={() => waehlePaket(groesser.paket)}>Zu {groesser.titel} wechseln</button>
                </div>
              ) : null}
              {noetig.length ? (
                <>
                  <h3 className="kf-sub">Das braucht dein Auto dazu</h3>
                  <p className="kf-step__lead">{noetig.every((k) => k.inklusive) ? "In deinem Paket ist das schon enthalten." : "Aus deinen Angaben. Im Preis oben ist es eingerechnet, du kannst es abwählen."}</p>
                  <div className="kf-baus" data-empfehlungen>{noetig.map(zusatzWahl)}</div>
                </>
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
                      <button type="button" className={`${ctaGhost} kf-paket-wahl`} data-paket-wahl={k.key} onClick={() => waehlePaket(k.key)}>{k.titel} wählen</button>
                    </div>
                  ))}
                </div>
              </div>
              <Express karten={expressKarten(auswahl, katalog, texte["abschnitt:express:whatsapp"])} stark={katalog.angebot.express.length > 0 && !summe.rueckruf} texte={texte} />
              <h3 className="kf-sub">Möchtest du noch etwas dazu?</h3>
              {freiwillig.length ? (
                <details className="kf-bereich" data-bereich="sonder">
                  <summary>
                    <span className="kf-bereich__titel">Sonderleistungen{dazu ? ` · ${dazu} gewählt` : ""}</span>
                    <span className="kf-bereich__inhalt">{passend.length ? `Passt zu deinen Angaben: ${passend.map((k) => k.titel).join(", ")}` : "Zum Beispiel Räder, Scheiben oder Motorraum. Alles freiwillig."}</span>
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
              {fehler ? <p className="kf-error" role="alert">{fehler}</p> : null}
              <div className="kf-nav">
                <button type="button" className={ctaGhost} onClick={() => zeigeFrage(FRAGEN.length - 1)}>Zurück</button>
                <button type="button" className={ctaPrimary} onClick={() => gehe(2)} data-weiter>Zur Übersicht</button>
              </div>
            </section>
          ) : null}

          {aktuell.key === "uebersicht" ? (
            <section className="kf-step" aria-labelledby="kf-uebersicht">
              <h2 id="kf-uebersicht" className="kf-step__title" tabIndex={-1}>Deine Aufbereitung</h2>
              <AbschnittText texte={texte} abschnitt="uebersicht" />
              <p className="kf-step__lead">{autoText}. Dein Ziel: {ziel?.titel}.</p>
              <div className="kf-bill">
                <ul className="kf-bill__lines">
                  {aufschluesselung}
                  <Zeilen zeilen={summe.anfrage} />
                  <li data-uebergabe-zeile><span>{ort}</span><span>{abholPreis || "nach Termin"}</span></li>
                </ul>
                <p className="kf-bill__total"><span>Gesamtpreis inkl. 19 % MwSt.</span><b data-preis-gesamt={summe.preisText}>{summe.preisText}</b></p>
                {summe.hinweise.map((h) => <p className="kf-sum__note" key={h}>{h}</p>)}
                <p className="kf-bill__links">
                  <button type="button" className="kf-link" onClick={() => gehe(1)}>Paket ändern</button>
                  <button type="button" className="kf-link" onClick={() => zeigeFrage(2)}>Zustand ändern</button>
                </p>
              </div>
              <details className="kf-details kf-details--box">
                <summary>Deine Angaben zum Auto</summary>
                <ul>
                  {FRAGEN.map((f, nr) => (
                    <li key={f.key}>
                      <span>{f.key === "auto" ? `${autoName}, Baujahr ${auswahl.baujahr}` : f.key === "aufbau" ? `${aufbau.titel}${auswahl.luxus ? ", Luxus- oder Sportwagen" : ""}` : f.key === "ziel" ? `Ziel: ${ziel?.titel}` : f.zeilen.map((key) => zeilen.find((z) => z.key === key)!).map((z) => `${z.titel}: ${stufenName(z)}`).join(", ")}</span>{" "}
                      <button type="button" className="kf-link" data-aendern={f.key} onClick={() => zeigeFrage(nr)}>Ändern</button>
                    </li>
                  ))}
                </ul>
              </details>

              <h3 className="kf-sub">Übergabe</h3>
              <AbschnittText texte={texte} abschnitt="uebergabe" />
              <div className="kf-handover" role="radiogroup" aria-label="Übergabe">
                <button type="button" role="radio" aria-checked={selbst} className="kf-choice" data-uebergabe="selbst" onClick={() => setze({ abholung: "" })}>
                  <b>Selbst bringen</b><small>Übergabe in Horb oder Loßburg nach Termin.</small>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={!selbst}
                  className="kf-choice"
                  disabled={!abholbar}
                  data-uebergabe="abholung"
                  onClick={() => { if (selbst) setze({ abholung: ABHOL_ORTE[0].slug }); }}
                >
                  <b>Hol- und Bringservice</b><small>{abholbar ? "Wir holen dein Auto ab und bringen es zurück." : katalog.angebot.holBring.text}</small>
                </button>
              </div>
              {selbst ? (
                <fieldset className="kf-options">
                  <legend className="kf-legend">Wo bringst du dein Auto vorbei?</legend>
                  {ANNAHME_ORTE.map((o) => (
                    <label className="kf-place kf-place--stack" key={o.key} data-option={o.key} data-checked={auswahl.annahme === o.key || undefined}>
                      <input type="radio" name="annahme" checked={auswahl.annahme === o.key} onChange={() => setze({ annahme: o.key })} />
                      <span className="kf-place__name">{o.titel}</span>
                      <span className="kf-place__price">{o.text}</span>
                    </label>
                  ))}
                </fieldset>
              ) : (
                <fieldset className="kf-options kf-options--places">
                  <legend className="kf-legend">Wo holen wir dein Auto ab?</legend>
                  <p className="kf-cond__hint kf-span">In diesen {freePickupWord} Orten ist der Hol- und Bringservice kostenlos. {ABHOL_HINWEIS}.</p>
                  {[...ABHOL_ORTE.map((o) => ({ slug: o.slug, name: o.name, preis: "kostenlos" })), { slug: "andere", name: "Anderer Ort", preis: "Preis nach Entfernung" }].map((o) => (
                    <label className="kf-place" key={o.slug} data-option={o.slug} data-checked={abholung === o.slug || undefined}>
                      <input type="radio" name="abholung" checked={abholung === o.slug} onChange={() => setze({ abholung: o.slug })} />
                      <span className="kf-place__name">{o.name}</span>
                      <span className="kf-place__price">{o.preis}</span>
                    </label>
                  ))}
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
                <h3 id="kf-kontakt" className="kf-sub">Wie erreichen wir dich?</h3>
                <AbschnittText texte={texte} abschnitt="anfrage" />
                <div className="kf-fields">
                  <label className="kf-field"><span>Name</span>
                    <input {...kontaktFeld("name")} required minLength={2} maxLength={120} autoComplete="name" value={kontakt.name} onChange={(e) => setKontakt({ ...kontakt, name: e.target.value })} />
                  </label>
                  <label className="kf-field"><span>E-Mail</span>
                    <input {...kontaktFeld("email")} required type="email" maxLength={160} autoComplete="email" value={kontakt.email} onChange={(e) => setKontakt({ ...kontakt, email: e.target.value })} />
                  </label>
                  <label className="kf-field"><span>{summe.rueckruf ? "Telefon für den Rückruf" : "Telefon (optional)"}</span>
                    <input {...kontaktFeld("telefon")} required={summe.rueckruf} type="tel" maxLength={40} autoComplete="tel" value={kontakt.telefon} onChange={(e) => setKontakt({ ...kontakt, telefon: e.target.value })} />
                  </label>
                  <label className="kf-field"><span>Wunschtag (Mo–Fr, ohne Feiertage, optional)</span>
                    <input {...kontaktFeld("wunschtag")} type="date" value={kontakt.wunschtag} onChange={(e) => setKontakt({ ...kontakt, wunschtag: e.target.value })} />
                  </label>
                  <label className="kf-field kf-field--wide kf-note">
                    <span>Was sollten wir noch wissen? (optional)</span>
                    <textarea rows={3} maxLength={1500} placeholder="Zum Beispiel Kaffee auf dem Beifahrersitz" value={kontakt.nachricht} onChange={(e) => setKontakt({ ...kontakt, nachricht: e.target.value })} />
                  </label>
                </div>
                <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
                  <label htmlFor="kf-website">Website</label>
                  <input id="kf-website" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                </div>
                <label className="kf-consent">
                  <input {...kontaktFeld("datenschutz")} type="checkbox" checked={kontakt.datenschutz} onChange={(e) => setKontakt({ ...kontakt, datenschutz: e.target.checked })} />
                  <span>Ich habe die <Link to="/datenschutz">Datenschutzerklärung</Link> gelesen. Meine Angaben werden nur für diese Anfrage verwendet.</span>
                </label>
                {fehler ? <p id="kf-kontakt-fehler" className="kf-error" role="alert">{fehler}</p> : null}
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
            <p className="kf-sum__label">Dein Preis</p>
            <p className="kf-sum__price" data-laufender-preis={summe.preisText}>{summe.preisText}</p>
            <button type="button" className="kf-sum__mehr" aria-expanded={preisOffen} aria-controls="kf-preis-zeilen" onClick={() => setPreisOffen(!preisOffen)}>
              {preisOffen ? "Zuklappen" : "Aufschlüsselung"}
            </button>
          </div>
          <div className="kf-sum__detail" id="kf-preis-zeilen">
            <ul className="kf-sum__lines">{aufschluesselung}</ul>
            {summe.hinweise.map((h) => <p className="kf-sum__note" key={h}>{h}</p>)}
            <p className="kf-sum__note">Alle Preise in Euro inkl. MwSt. für dein Auto. Der Preis gilt, wenn deine Angaben stimmen. Weicht etwas ab, besprechen wir es vorher mit dir.</p>
          </div>
          <div className="kf-sum__actions">
            <button type="button" className="kf-sum__back" aria-label="Zurück" onClick={() => (schritt === 1 ? zeigeFrage(FRAGEN.length - 1) : gehe(schritt - 1))}>‹</button>
            <button type="button" className={`${ctaPrimary} kf-sum__cta`} onClick={dock.onClick} data-dock>{dock.label}</button>
          </div>
        </aside> : null}
      </div>
    </div>
  );
}
