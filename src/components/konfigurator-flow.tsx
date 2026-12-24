import { freePickupWord } from "@/data/site";
import { useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { InquiryConfirmation } from "@/components/inquiry-confirmation";
import { ctaGhost, ctaPrimary } from "@/components/ui";
import { createBookingRequestIdStore } from "@/lib/booking-request-id";
import type { PriceModel } from "@/lib/fassung.server";
import {
  ABHOLUNG_MINDESTWERT_EUR,
  ABHOL_HINWEIS,
  ABHOL_ORTE,
  ANNAHME_ORTE,
  AUFBAUTEN,
  FRAGEN,
  KONFIGURATOR_SCHRITTE,
  PARTNER_LEISTUNGEN,
  PFLICHT_ZEILEN,
  STARTAUSWAHL,
  ZIELE,
  ZUSTAND_ZEILEN,
  abholungUnterMindestwert,
  andereSitze,
  bausteinKarten,
  beantworte,
  beispielBild,
  bringtNach,
  grundKarte,
  klasseFuer,
  kontaktFehler,
  mitZiel,
  schalte,
  zeilenInhalt,
  zusammenfassung,
  zeileFuer,
  type Auswahl,
  type BausteinKarte,
  type GrundTeil,
  type Inhalte,
  type KarteFoto,
  type Kontakt,
  type PreisZeile,
  type ZustandKey,
  type ZustandZeile,
} from "@/lib/konfigurator.model";
import { BAUSTEINE, BEREICHE, type Baustein } from "@/lib/konfigurator-bausteine.mjs";
import { queueBookingConversion } from "@/lib/googleTag";
import { sendeKonfiguratorAnfrage } from "@/lib/konfigurator.functions";
import { queueMetaLead } from "@/lib/metaPixel";
import "@/styles/konfigurator.css";

// Der Konfigurator führt wie ein Gutachter (Lars, 24.12.2026): eine Frage nach der anderen, ohne Preis. Danach eine klare Empfehlung mit Grund,
// alles andere bleibt eingeklappt. Jede Leistung ist abwählbar, ihr Kartenpreis steht genauso in der Preisbox. Pakete und Arbeitszeiten kommen hier nicht vor.
// Optik nur aus den Tokens der Webseite, Preise nur aus dem Rechenmodul.

type Ergebnis = Awaited<ReturnType<typeof sendeKonfiguratorAnfrage>>;

const LEER: Kontakt = { name: "", email: "", telefon: "", nachricht: "", wunschtag: "", datenschutz: false };
const KEINE_INHALTE: Inhalte = {};
const KEINE_TEXTE: Record<string, string> = {};
const KEINE_BILDER: string[] = [];

/** Eigene Fotos der Webseite zu den Bausteinen. Ein Foto aus der Panel-Fassung geht vor, ohne passendes eigenes Foto bleibt die Karte ohne Bild. */
const kundenfoto = (name: string, height: number, alt: string): KarteFoto => ({
  src: `/media/customer-photos/${name}-900.webp`,
  srcSet: `/media/customer-photos/${name}-480.webp 480w, /media/customer-photos/${name}-900.webp 900w`,
  alt, width: 900, height,
});
const BAUSTEIN_FOTO: Record<string, KarteFoto | undefined> = {
  grundreinigung: kundenfoto("customer-14", 1200, "Detailaufnahme der gereinigten Mittelkonsole eines BMW nach der Innenraumaufbereitung"),
  innen_intensiv: kundenfoto("customer-04", 1200, "Gereinigter BMW-Fond mit schwarzen Sitzen und roten Akzenten nach der Innenraumaufbereitung"),
  felgen_ceramic: kundenfoto("customer-09", 1200, "Polierte Frontpartie mit aufbereitetem Leichtmetallrad und roter Bremse"),
  politur_einstufig: kundenfoto("customer-05", 1200, "Glänzende Frontpartie eines schwarzen BMW nach der Lackpolitur"),
  politur_mehrstufig: kundenfoto("customer-11", 1200, "Nahaufnahme einer polierten schwarzen Motorhaube mit klaren Reflexionen nach der Lackaufbereitung"),
  keramik_1: kundenfoto("customer-07", 1200, "Schwarzer BMW im Seitenprofil mit gleichmäßig glänzendem Lack nach der Aufbereitung"),
  keramik: kundenfoto("ceramic-sclass", 1127, "Schwarze Mercedes-Benz S-Klasse mit spiegelndem Keramik-Finish und AMG-Felge in der Werkstatt"),
};

/** Wofür ein Bereich gut ist, als ein Satz am eingeklappten Bereich. */
const BEREICH_HINWEIS: Partial<Record<Baustein["bereich"], string>> = {
  innen: "Für Flecken, Kunststoffe und empfindliche Sitze",
  aussen: "Für Felgen und ausgeblichene Kunststoffe",
  lack: "Für mehr Glanz und weniger Kratzer. Außen intensiv und eine Versiegelung gehören dazu.",
  schutz: "Vom einfachen Schutz bis Keramik. Bei Keramik sind Reinigung und Politur schon dabei.",
  extra: "Motorraum und weitere Arbeiten",
  reparatur: "Leder und Textil. Ob es geht, sehen wir am Auto. Der Betrag ist ein Richtwert und steht nicht in deiner Summe.",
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

/** Ein Arbeitsschritt: eigener Preis, ein Satz, Tipp und Umfang erst beim Aufklappen. */
function BausteinWahl({ karte, foto, onSelect }: { karte: BausteinKarte; foto?: KarteFoto; onSelect: () => void }) {
  const inhalt = (
    <>
      <span className="kf-bau__haken" aria-hidden="true" />
      <span className="kf-bau__text">
        <span className="kf-bau__kopf">
          <span className="kf-card__title">{karte.label}</span>
          <span className="kf-card__price" data-preis={karte.preisText}>{karte.preisText}</span>
        </span>
        <span className="kf-card__text">{karte.text}</span>
        {karte.warum ? (
          <span className="kf-bau__passt" data-warum data-rat={karte.warum === karte.rat || undefined}>{karte.warum}</span>
        ) : karte.rat ?? karte.passt ? (
          <span className="kf-bau__passt" data-rat={karte.rat ? true : undefined}>{karte.rat ?? karte.passt}</span>
        ) : null}
        {karte.dazu.length ? <span className="kf-bau__dazu" data-dazu>Dazu gehört: {karte.dazu.join(", ")}</span> : null}
        {karte.entfaellt.length ? <span className="kf-bau__dazu">Dann entfällt: {karte.entfaellt.join(", ")}</span> : null}
      </span>
      {foto ? <img className="kf-bau__bild" src={foto.src} srcSet={foto.srcSet} sizes="72px" alt="" aria-hidden="true" width={foto.width} height={foto.height} loading="lazy" decoding="async" /> : null}
    </>
  );
  return (
    <div className="kf-bau" data-baustein={karte.id} data-checked={karte.an || undefined} data-included={karte.inklusive || undefined} data-stufe={karte.stufe || undefined}>
      {karte.inklusive ? (
        <div className="kf-bau__wahl">{inhalt}</div>
      ) : (
        <label className="kf-bau__wahl">
          <input className="kf-card__input" type="checkbox" name="baustein" value={karte.id} checked={karte.an} onChange={onSelect} />
          {inhalt}
        </label>
      )}
      <details className="kf-details">
        <summary>Details<span className="sr-only"> zu {karte.label}</span></summary>
        {karte.details.length ? <ul>{karte.details.map((p) => <li key={p}>{p}</li>)}</ul> : null}
        <p className="kf-bau__tipp"><b>Tipp:</b> {karte.tipp}</p>
      </details>
    </div>
  );
}

function Zeilen({ zeilen }: { zeilen: PreisZeile[] }) {
  return zeilen.map((z) => (
    <li key={z.key} data-zeile-preis={z.key}>
      <span>{z.label}{z.detail?.length ? <small>{z.detail.join(", ")}</small> : null}</span>
      <span data-betrag={z.betrag}>{z.betrag}</span>
    </li>
  ));
}

/** Ein Teil der Grundreinigung: Grund, an und aus, bei der Außenwäsche auch der Wechsel der Stufe. */
function GrundTeilWahl({ teil, onSelect, onWechsel }: { teil: GrundTeil; onSelect: () => void; onWechsel: (id: string) => void }) {
  return (
    <div className="kf-grund__teil" data-grund={teil.id} data-checked={teil.an || undefined}>
      <label className="kf-bau__wahl">
        <input className="kf-card__input" type="checkbox" name="grund" value={teil.id} checked={teil.an} disabled={teil.fest} onChange={onSelect} />
        <span className="kf-bau__haken" aria-hidden="true" />
        <span className="kf-bau__text">
          <span className="kf-grund__name">{teil.label}</span>
          {teil.warum ? <span className="kf-bau__passt" data-warum>{teil.warum}</span> : null}
        </span>
      </label>
      {teil.wechsel ? (
        <button type="button" className="kf-link kf-grund__wechsel" data-wechsel={teil.wechsel.id} onClick={() => onWechsel(teil.wechsel!.id)}>
          Lieber „{teil.wechsel.label}“{teil.wechsel.unterschied ? ` (${teil.wechsel.unterschied})` : ""}
          {teil.wechsel.entfaellt.length ? `, dann entfällt: ${teil.wechsel.entfaellt.join(", ")}` : ""}
        </button>
      ) : null}
    </div>
  );
}

export function KonfiguratorFlow({
  priceModel,
  bausteine = BAUSTEINE,
  inhalte = KEINE_INHALTE,
  texte = KEINE_TEXTE,
  eigeneBilder = KEINE_BILDER,
}: {
  priceModel: PriceModel;
  /** Arbeitsschritte mit Preis, Text und Tipp. Ohne Panel-Fassung gilt die eingebaute Liste. */
  bausteine?: readonly Baustein[];
  inhalte?: Inhalte;
  /** Etappe 7T: Abschnittstexte aus der veröffentlichten Panel-Fassung (leer = nur eingebaute Texte). */
  texte?: Record<string, string>;
  /** Beispielbilder, die der Betreiber im Panel durch eigene Fotos ersetzt hat: Dort entfällt der Hinweis „KI-Beispiel“. */
  eigeneBilder?: string[];
}) {
  const [auswahl, setAuswahl] = useState<Auswahl>(STARTAUSWAHL);
  const [schritt, setSchritt] = useState(0);
  /** Selbst eingeschätzte Bereiche. Vorher steht dort die Frage, der Preis ist der Einstieg („ab“). */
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
  const summe = useMemo(() => zusammenfassung(auswahl, priceModel, bausteine), [auswahl, priceModel, bausteine]);
  const zeilen = ZUSTAND_ZEILEN.map((z) => zeileFuer(z, auswahl));
  const offen = zeilen.filter((z) => PFLICHT_ZEILEN.includes(z.key) && !beantwortet.includes(z.key));
  const aktuell = KONFIGURATOR_SCHRITTE[schritt];
  const setze = (changes: Partial<Auswahl>) => setAuswahl((a) => ({ ...a, ...changes }));
  const luxus = auswahl.fahrzeug === "luxus";
  const aufbau = AUFBAUTEN.find((x) => x.key === auswahl.aufbau)!;

  const frage = FRAGEN[frageNr];
  const frageOffen = (nr: number) => (FRAGEN[nr].key === "ziel" ? !auswahl.ziel : FRAGEN[nr].zeilen.some((key) => offen.some((z) => z.key === key)));
  const ersteOffene = FRAGEN.findIndex((_, nr) => frageOffen(nr));
  const nachOben = () => requestAnimationFrame(() => {
    top.current?.scrollIntoView({ block: "start" });
    top.current?.querySelector<HTMLElement>(".kf-step__title")?.focus({ preventScroll: true });
  });

  function zeigeFrage(nr: number) {
    setFehler("");
    setSchritt(0);
    setFrageNr(nr);
    nachOben();
  }
  function weiter() {
    if (frageOffen(frageNr)) return setFehler(frage.key === "ziel" ? "Bitte wähle dein Ziel." : "Bitte wähle aus, was am besten passt.");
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
    if (index === 2 && !auswahl.bausteine.length) {
      setSchritt(1);
      setFehler("Bitte wähle mindestens eine Leistung.");
      return;
    }
    setPreisOffen(false);
    setSchritt(index);
    nachOben();
  }

  const istOffen = (zeile: ZustandZeile) => offen.some((z) => z.key === zeile.key);
  const stufenName = (z: ZustandZeile) => (istOffen(z) ? "Offen" : (z.optionen.find((o) => o.key === auswahl[z.key]) ?? z.optionen[0]).titel);
  function waehle(zeile: ZustandZeile, option: string) {
    setBeantwortet((alt) => (alt.includes(zeile.key) ? alt : [...alt, zeile.key]));
    setFehler("");
    setAuswahl((a) => beantworte(a, zeile.key, option, bausteine));
  }

  async function absenden(event: React.FormEvent) {
    event.preventDefault();
    if (laeuft.current) return;
    const ungueltig = kontaktFehler(kontakt, new Date(), bringtNach(auswahl), summe.rueckruf);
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
  /** Besonderheiten: erst Nein oder Ja, die Stufen erst nach „Ja“. „Leicht“ beim Dachhimmel kostet wie sauber und fehlt hier. */
  const jaNein = (key: ZustandKey) => {
    const z = ZUSTAND_ZEILEN.find((x) => x.key === key)!;
    const ja = auswahl[key] !== "";
    const bezahlt = (option: string) => option !== "" && !(key === "dachhimmel" && option === "leicht");
    return (
      <div className="kf-ja" key={key} data-zeile={key}>
        {kopf(z, true, true)}
        <div className="kf-levels kf-levels--2" role="group" aria-label={z.titel}>
          <button type="button" className="kf-level" aria-pressed={!ja} data-zustand={`${key}/keine`} onClick={() => waehle(z, "")}>Nein</button>
          <button type="button" className="kf-level" aria-pressed={ja} data-ja={key} onClick={() => { if (!ja) waehle(z, z.optionen.find((o) => bezahlt(o.key))!.key); }}>Ja</button>
        </div>
        {ja ? zeile(key, false, bezahlt) : null}
      </div>
    );
  };

  // Schritt 2: oben nur die Empfehlung, der Rest liegt eingeklappt darunter und bleibt an seinem Platz, auch wenn er gewählt ist.
  const karten = bausteinKarten(auswahl, priceModel, bausteine);
  const empfohlen = karten.filter((k) => k.rat);
  const weitere = karten.filter((k) => !k.rat);
  const grund = grundKarte(auswahl, priceModel, bausteine);
  const ziel = ZIELE.find((z) => z.key === auswahl.ziel);
  const schalteUm = (id: string) => { setFehler(""); setAuswahl((a) => schalte(a, id, bausteine)); };
  const bausteinWahl = (k: BausteinKarte) => (
    <BausteinWahl
      key={k.id}
      karte={k}
      foto={k.foto ?? BAUSTEIN_FOTO[k.id]}
      onSelect={() => schalteUm(k.id)}
    />
  );
  const selbst = auswahl.abholung === "";
  const ort = selbst
    ? `Selbst bringen, ${ANNAHME_ORTE.find((o) => o.key === auswahl.annahme)?.titel}`
    : `Abholung ${ABHOL_ORTE.find((o) => o.slug === auswahl.abholung)?.name ?? "an anderem Ort"}`;
  const abholPreis = selbst ? "" : auswahl.abholung === "andere" ? "Preis nach Entfernung" : "kostenlos";
  const mindestwert = abholungUnterMindestwert(auswahl, summe);
  const aufschluesselung = (
    <>
      <Zeilen zeilen={summe.posten} />
      {summe.pruefung.length ? <li className="kf-zwischen"><span>Braucht noch Prüfung, nicht in der Summe</span><span /></li> : null}
      <Zeilen zeilen={summe.pruefung} />
    </>
  );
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
            disabled={i === 2 && !auswahl.bausteine.length}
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
              {frage.key === "fahrzeug" ? (
                <>
                  <AbschnittText texte={texte} abschnitt="fahrzeug" />
                    <div className="kf-cars" role="group" aria-label="Fahrzeugklasse">
                      {AUFBAUTEN.map((x) => (
                        <button
                          type="button"
                          key={x.key}
                          className="kf-car"
                          aria-pressed={auswahl.aufbau === x.key}
                          data-aufbau={x.key}
                          onClick={() => setze({ aufbau: x.key, fahrzeug: klasseFuer(x.key, luxus) })}
                        >
                          <img className="kf-car__bild" src={`/media/konfigurator/auto-${x.key}.svg`} alt="" aria-hidden="true" width={224} height={87} decoding="async" />
                          <span className="kf-car__name">{x.titel}</span>
                          <span className="kf-car__sub">{texte[`option:fahrzeug:${x.key}`] ?? x.beispiel}</span>
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={luxus}
                      className="kf-switch"
                      data-luxus
                      onClick={() => setze({ fahrzeug: klasseFuer(auswahl.aufbau, !luxus) })}
                    >
                      <span><b>Luxusfahrzeug</b><small>{texte["frage:luxus"] ?? "Zum Beispiel S-Klasse · Wir rufen dich zurück und nennen den Preis nach der Prüfung"}</small></span>
                      <span className="kf-switch__toggle" aria-hidden="true" />
                    </button>
                </>
              ) : frage.key === "ziel" ? (
                <div className="kf-ziele" role="group" aria-label="Dein Ziel">
                  {ZIELE.map((z) => (
                    <button type="button" key={z.key} className="kf-choice" aria-pressed={auswahl.ziel === z.key} data-ziel={z.key} onClick={() => { setFehler(""); setAuswahl((a) => (a.ziel === z.key ? a : mitZiel(a, z.key, bausteine))); }}>
                      <b>{z.titel}</b><small>{texte[`ziel:${z.key}`] ?? z.text}</small>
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
                  {frage.freiwillig ? (
                    <details className="kf-details kf-details--box">
                      <summary>Hat dein Lack schon einen Schutz? (optional)</summary>
                      {frage.freiwillig.map((key) => zeile(key, false))}
                    </details>
                  ) : null}
                </>
              )}
              {fehler ? <p className="kf-error" role="alert">{fehler}</p> : null}
              <div className="kf-nav kf-nav--frage">
                {frageNr > 0 ? <button type="button" className={ctaGhost} onClick={() => zeigeFrage(frageNr - 1)} data-zurueck>Zurück</button> : <span />}
                <button type="button" className={ctaPrimary} onClick={weiter} data-weiter>{frageNr === FRAGEN.length - 1 ? "Zur Empfehlung" : "Weiter"}</button>
              </div>
            </section>
          ) : null}

          {aktuell.key === "leistungen" ? (
            <section className="kf-step" aria-labelledby="kf-leistungen">
              <h2 id="kf-leistungen" className="kf-step__title" tabIndex={-1}>Das empfehlen wir dir</h2>
              <AbschnittText texte={texte} abschnitt="leistungen" />
              <p className="kf-step__lead">
                {luxus ? "Luxusfahrzeug" : aufbau.titel}, dein Ziel: {ziel?.titel}. Du kannst alles abwählen oder ändern. Jeder Preis gilt für dein Auto.{" "}
                <button type="button" className="kf-link" onClick={() => zeigeFrage(FRAGEN.length - 1)}>Ziel ändern</button>{" "}
                <button type="button" className="kf-link" onClick={() => zeigeFrage(0)}>Zustand ändern</button>
              </p>
              <div className="kf-baus" data-empfehlungen>
                <div className="kf-bau kf-grund" data-baustein="grundreinigung" data-checked={grund.teile.some((t) => t.an) || undefined}>
                  <div className="kf-grund__kopf">
                    <span className="kf-bau__text">
                      <span className="kf-bau__kopf">
                        <span className="kf-card__title">{grund.label}</span>
                        <span className="kf-card__price" data-preis={grund.preisText}>{grund.preisText}</span>
                      </span>
                      <span className="kf-card__text">Die Grundlage für alles Weitere. Dein Zustand ist im Preis eingerechnet.</span>
                    </span>
                    <img className="kf-bau__bild" src={BAUSTEIN_FOTO.grundreinigung!.src} srcSet={BAUSTEIN_FOTO.grundreinigung!.srcSet} sizes="72px" alt="" aria-hidden="true" width={900} height={1200} loading="lazy" decoding="async" />
                  </div>
                  {grund.teile.map((teil) => <GrundTeilWahl key={teil.id} teil={teil} onSelect={() => schalteUm(teil.id)} onWechsel={schalteUm} />)}
                  <details className="kf-details">
                    <summary>Details<span className="sr-only"> zur Grundreinigung</span></summary>
                    <ul>{bausteine.filter((b) => grund.teile.some((t) => t.an && t.id === b.id)).flatMap((b) => b.details).map((p) => <li key={p}>{p}</li>)}</ul>
                  </details>
                </div>
                {empfohlen.map(bausteinWahl)}
              </div>
              <h3 className="kf-sub">Möchtest du noch etwas dazu?</h3>
              <p className="kf-step__lead">Alles hier ist freiwillig. Tippe einen Bereich an, wenn er für dich wichtig ist.</p>
              {BEREICHE.map((bereich) => {
                const liste = weitere.filter((k) => k.bereich === bereich.key);
                if (!liste.length) return null;
                const dazu = liste.filter((k) => k.an && !k.inklusive).length;
                return (
                  <details className="kf-bereich" key={bereich.key} data-bereich={bereich.key}>
                    <summary>
                      <span className="kf-bereich__titel">{bereich.titel}{dazu ? ` · ${dazu} gewählt` : ""}</span>
                      <span className="kf-bereich__inhalt">{BEREICH_HINWEIS[bereich.key]}</span>
                    </summary>
                    <div className="kf-baus">{liste.map(bausteinWahl)}</div>
                    {andereSitze(auswahl, bausteine, bereich.key).map((satz) => <p className="kf-cond__hint kf-regel" data-andere-sitze key={satz}>{satz}</p>)}
                  </details>
                );
              })}
              <details className="kf-bereich" data-bereich="partner">
                <summary>
                  <span className="kf-bereich__titel">Partnerleistungen auf Anfrage{auswahl.partner.length ? ` · ${auswahl.partner.length} gewählt` : ""}</span>
                  <span className="kf-bereich__inhalt">Dellen, Folierung, Lackierung und Smart Repair über unsere Meister-Partner. Den Preis nennen wir nach der Prüfung, er steht nicht in deiner Summe.</span>
                </summary>
              <div className="kf-partner">
                {PARTNER_LEISTUNGEN.map((p) => (
                  <div className="kf-partner__zeile" key={p.key}>
                    <label className="kf-partner__wahl">
                      <input
                        type="checkbox"
                        name="partner"
                        value={p.key}
                        checked={auswahl.partner.includes(p.key)}
                        onChange={() =>
                          setze({ partner: auswahl.partner.includes(p.key) ? auswahl.partner.filter((x) => x !== p.key) : [...auswahl.partner, p.key] })
                        }
                      />
                      <span>{p.titel}</span>
                    </label>
                    <a className="kf-partner__mehr" href={p.to} target="_blank" rel="noopener" aria-label={`Mehr zu ${p.titel} (neuer Tab)`}>Mehr dazu</a>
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
              <p className="kf-step__lead">{luxus ? "Luxusfahrzeug" : aufbau.titel}{auswahl.ziel ? ` · Dein Ziel: ${ZIELE.find((z) => z.key === auswahl.ziel)?.titel}` : ""}</p>
              <div className="kf-bill">
                <ul className="kf-bill__lines">
                  {aufschluesselung}
                  <li data-uebergabe-zeile><span>{ort}</span><span>{abholPreis || "nach Termin"}</span></li>
                </ul>
                <p className="kf-bill__total"><span>Gesamtpreis inkl. 19 % MwSt.</span><b data-preis-gesamt={summe.preisText}>{summe.preisText}</b></p>
                {summe.hinweise.map((h) => <p className="kf-sum__note" key={h}>{h}</p>)}
                <p className="kf-bill__links">
                  <button type="button" className="kf-link" onClick={() => gehe(1)}>Leistungen ändern</button>
                  <button type="button" className="kf-link" onClick={() => gehe(0)}>Zustand ändern</button>
                </p>
              </div>
              <details className="kf-details kf-details--box">
                <summary>Deine Angaben zum Auto</summary>
                <ul>
                  {FRAGEN.map((f, nr) => (
                    <li key={f.key}>
                      <span>{f.key === "fahrzeug" ? (luxus ? "Luxusfahrzeug" : aufbau.titel) : f.key === "ziel" ? `Ziel: ${ziel?.titel}` : [...f.zeilen, ...(f.freiwillig ?? [])].map((key) => zeilen.find((z) => z.key === key)!).map((z) => `${z.titel}: ${stufenName(z)}`).join(", ")}</span>{" "}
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
                  data-uebergabe="abholung"
                  onClick={() => { if (selbst) setze({ abholung: ABHOL_ORTE[0].slug }); }}
                >
                  <b>Hol- und Bringservice</b><small>Wir holen dein Auto ab und bringen es zurück.</small>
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
                    <label className="kf-place" key={o.slug} data-option={o.slug} data-checked={auswahl.abholung === o.slug || undefined}>
                      <input type="radio" name="abholung" checked={auswahl.abholung === o.slug} onChange={() => setze({ abholung: o.slug })} />
                      <span className="kf-place__name">{o.name}</span>
                      <span className="kf-place__price">{o.preis}</span>
                    </label>
                  ))}
                </fieldset>
              )}
              {mindestwert ? <p className="kf-assure" role="status" data-mindestwert>Bei reinen Innenarbeiten holen wir ab {ABHOLUNG_MINDESTWERT_EUR} € Auftragswert kostenlos ab. Darunter sprechen wir die Abholung mit dir ab.</p> : null}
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
                  <label className="kf-field"><span>Marke (optional)</span>
                    <input value={auswahl.marke} maxLength={60} autoComplete="off" onChange={(e) => setze({ marke: e.target.value })} />
                  </label>
                  <label className="kf-field"><span>Modell (optional)</span>
                    <input value={auswahl.modell} maxLength={60} autoComplete="off" onChange={(e) => setze({ modell: e.target.value })} />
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
            <p className="kf-sum__note">Alle Preise in Euro inkl. MwSt. und für dein Auto gerechnet. Dein Endpreis hat immer eine 9 am Ende, das ist in den Beträgen schon eingerechnet. Der verbindliche Preis steht nach der Prüfung fest.</p>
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
