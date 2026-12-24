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
  klasseFuer,
  kontaktFehler,
  mitZiel,
  schalte,
  zeilenInhalt,
  zusammenfassung,
  zeileFuer,
  zustandPreisText,
  type Auswahl,
  type BausteinKarte,
  type Inhalte,
  type KarteFoto,
  type Kontakt,
  type PreisZeile,
  type ZustandZeile,
} from "@/lib/konfigurator.model";
import { BAUSTEINE, BEREICHE, type Baustein } from "@/lib/konfigurator-bausteine.mjs";
import { queueBookingConversion } from "@/lib/googleTag";
import { sendeKonfiguratorAnfrage } from "@/lib/konfigurator.functions";
import { queueMetaLead } from "@/lib/metaPixel";
import "@/styles/konfigurator.css";

// Der Konfigurator arbeitet wie ein Gutachter (Lars, 23.12.2026): Auto und Zustand bewerten, daraus entsteht der Grundpreis,
// dann empfiehlt der Ratgeber aus Zustand und Ziel passende Bausteine, jeder ist abwählbar. Pakete kommen hier nicht vor. Arbeitszeiten nennt die Seite nirgends.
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
  innenreinigung: kundenfoto("customer-14", 1200, "Detailaufnahme der gereinigten Mittelkonsole eines BMW nach der Innenraumaufbereitung"),
  innen_intensiv: kundenfoto("customer-04", 1200, "Gereinigter BMW-Fond mit schwarzen Sitzen und roten Akzenten nach der Innenraumaufbereitung"),
  aussenwaesche: kundenfoto("customer-01", 1200, "Eingeschäumter schwarzer BMW während der Fahrzeugwäsche und Schaumpflege"),
  felgen_ceramic: kundenfoto("customer-09", 1200, "Polierte Frontpartie mit aufbereitetem Leichtmetallrad und roter Bremse"),
  politur_einstufig: kundenfoto("customer-05", 1200, "Glänzende Frontpartie eines schwarzen BMW nach der Lackpolitur"),
  politur_mehrstufig: kundenfoto("customer-11", 1200, "Nahaufnahme einer polierten schwarzen Motorhaube mit klaren Reflexionen nach der Lackaufbereitung"),
  aussen_intensiv: kundenfoto("customer-03", 1200, "Schwarzer BMW mit geöffneten Türen, Motorhaube und Heckklappe nach der Außenaufbereitung"),
  keramik_1: kundenfoto("customer-07", 1200, "Schwarzer BMW im Seitenprofil mit gleichmäßig glänzendem Lack nach der Aufbereitung"),
  keramik: kundenfoto("ceramic-sclass", 1127, "Schwarze Mercedes-Benz S-Klasse mit spiegelndem Keramik-Finish und AMG-Felge in der Werkstatt"),
};

/** Kurze Regel über den Karten eines Bereichs. */
const BEREICH_HINWEIS: Partial<Record<Baustein["bereich"], string>> = {
  innen: "Dachhimmel Standard inklusive. Leder-Reinigung nach Größe, Leder-Pflege separat wählbar.",
  aussen: "Wähle eine Stufe: Intensiv enthält alles aus der normalen Wäsche.",
  lack: "Jede Politur setzt die Außenreinigung intensiv voraus und enthält schon eine Versiegelung.",
  schutz: "Wähle einen Schutz. Bei Keramik sind Reinigung, Dekontamination und Politur schon dabei.",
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
        {karte.rat ? <span className="kf-bau__passt" data-rat>{karte.rat}</span> : karte.passt && !karte.inklusive ? <span className="kf-bau__passt">{karte.passt}</span> : null}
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
  return zeilen.map((z) => <li key={z.key} data-zeile-preis={z.key}><span>{z.label}</span><span>{z.betrag}</span></li>);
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
  const [bilderVon, setBilderVon] = useState<string | null>(null);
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
  /** Solange Angaben fehlen, ist der Preis nur der Einstieg. */
  const laufend = offen.length && !summe.rueckruf && !/^(?:ab|Richtwert) /.test(summe.preisText) ? `ab ${summe.preisText}` : summe.preisText;
  const aktuell = KONFIGURATOR_SCHRITTE[schritt];
  const setze = (changes: Partial<Auswahl>) => setAuswahl((a) => ({ ...a, ...changes }));
  const luxus = auswahl.fahrzeug === "luxus";
  const aufbau = AUFBAUTEN.find((x) => x.key === auswahl.aufbau)!;

  function gehe(index: number) {
    setFehler("");
    if (index > 0 && offen.length) {
      setSchritt(0);
      setFehler(`Bitte gib noch an: ${offen.map((z) => z.titel).join(", ")}.`);
      requestAnimationFrame(() => document.querySelector(`[data-zeile="${offen[0].key}"]`)?.scrollIntoView({ block: "center" }));
      return;
    }
    if (index === 2 && !auswahl.bausteine.length) {
      setSchritt(1);
      setFehler("Bitte wähle mindestens eine Leistung.");
      return;
    }
    setPreisOffen(false);
    setSchritt(index);
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start" }));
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
            <button type="button" className={ctaGhost} onClick={() => { setErgebnis(null); setKontakt(LEER); setAuswahl(STARTAUSWAHL); setBeantwortet([]); gehe(0); }}>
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
  const zeile = (roh: ZustandZeile) => {
    const z = zeileFuer(roh, auswahl);
    /** Texte und Bilder aus dem Panel gelten für die Fragen mit eigener Kennung, die Leder-Fassung der Sitzfrage hat keine. */
    const eigeneFrage = z.titel === roh.titel;
    const frei = istOffen(z);
    const aktiv = auswahl[z.key];
    const gewaehlt = z.optionen.find((o) => o.key === aktiv) ?? z.optionen[0];
    const preis = frei ? "" : zustandPreisText(z, aktiv, auswahl, priceModel);
    const inhalt = zeilenInhalt(z.key, inhalte);
    const bilder = !eigeneFrage ? [] : z.optionen.flatMap((o) => {
      const foto = inhalte[`option:${z.key}:${o.key || "keine"}`]?.foto;
      if (foto) return [{ option: o, src: foto.src, alt: foto.alt, eigen: true }];
      const src = beispielBild(z, o.key);
      return src ? [{ option: o, src, alt: `${z.titel}, Stufe ${o.titel}`, eigen: eigeneBilder.includes(src) }] : [];
    });
    const vorschau = bilder.find((b) => b.option.key === aktiv) ?? bilder[0];
    const aufgeklappt = bilderVon === z.key;
    return (
      <div className="kf-cond" key={z.key} data-zeile={z.key} data-offen={frei || undefined}>
        <div className={`kf-cond__name${inhalt?.foto || vorschau ? " kf-cond__name--foto" : ""}`}>
          {inhalt?.foto ? (
            <img src={inhalt.foto.src} alt={inhalt.foto.alt} width={inhalt.foto.width} height={inhalt.foto.height} loading="lazy" decoding="async" />
          ) : vorschau ? (
            <img src={vorschau.src} alt="" aria-hidden="true" width={400} height={500} loading="lazy" decoding="async" />
          ) : null}
          <span>
            {z.titel}
            {bilder.length ? (
              <button
                type="button"
                className="kf-cond__mehr"
                aria-expanded={aufgeklappt}
                aria-controls={`kf-bilder-${z.key}`}
                aria-label={`${z.titel}: Bilder ${aufgeklappt ? "schließen" : "vergleichen"}`}
                data-bilder={z.key}
                onClick={() => setBilderVon(aufgeklappt ? null : z.key)}
              >
                {aufgeklappt ? "Bilder schließen" : bilder.every((b) => b.eigen) ? "Bilder vergleichen" : "KI-Beispiele"}
              </button>
            ) : null}
          </span>
        </div>
        <div className={`kf-levels kf-levels--${z.optionen.length}`} role="group" aria-label={z.titel}>
          {z.optionen.map((o) => (
            <button
              type="button"
              key={o.key || "keine"}
              className="kf-level"
              aria-pressed={!frei && aktiv === o.key}
              data-zustand={`${z.key}/${o.key || "keine"}`}
              onClick={() => waehle(z, o.key)}
            >
              {o.titel}
            </button>
          ))}
        </div>
        <p className="kf-cond__hint">
          {frei ? ((eigeneFrage && texte[`frage:${z.key}`]) || z.frage) : eigeneFrage ? antwortText(z, gewaehlt) : gewaehlt.erklaerung}
          {preis ? <b> {preis}</b> : null}
        </p>
        {inhalt?.text ? <p className="kf-cond__hint kf-cond__lead" data-fassung-text>{inhalt.text}</p> : null}
        {bilder.length ? (
          <div className="kf-bilder" id={`kf-bilder-${z.key}`} hidden={!aufgeklappt}>
            {aufgeklappt
              ? bilder.map(({ option, src, alt, eigen }) => (
                  <button
                    type="button"
                    key={option.key}
                    className="kf-bild"
                    aria-pressed={!frei && aktiv === option.key}
                    onClick={() => waehle(z, option.key)}
                  >
                    <img src={src} alt={alt} width={400} height={500} decoding="async" />
                    <span className="kf-bild__name">{option.titel}</span>
                    {eigen ? null : <span className="kf-bild__ki">KI-Beispiel</span>}
                  </button>
                ))
              : null}
          </div>
        ) : null}
      </div>
    );
  };

  const karten = bausteinKarten(auswahl, priceModel, bausteine);
  const bausteinWahl = (k: BausteinKarte) => (
    <BausteinWahl
      key={k.id}
      karte={k}
      foto={k.foto ?? BAUSTEIN_FOTO[k.id]}
      onSelect={() => { setFehler(""); setAuswahl((a) => schalte(a, k.id, bausteine)); }}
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
      <li className="kf-zwischen" data-grundpreis={summe.grundpreisText}><span>Grundpreis nach Zustand</span><span>{summe.grundpreis.length ? "" : summe.grundpreisText}</span></li>
      <Zeilen zeilen={summe.grundpreis} />
      {summe.bausteine.length ? <li className="kf-zwischen"><span>Deine Bausteine</span><span /></li> : null}
      <Zeilen zeilen={summe.bausteine} />
      {summe.rundung ? (
        <>
          <li className="kf-zwischen" data-zusammen><span>Einzelbeträge zusammen</span><span>{summe.rundung.zusammen}</span></li>
          <li data-rundung><span>Auf die nächste 9 gerundet</span><span>{summe.rundung.gerundet}</span></li>
        </>
      ) : null}
      {summe.pruefung.length ? <li className="kf-zwischen"><span>Braucht noch Prüfung, nicht in der Summe</span><span /></li> : null}
      <Zeilen zeilen={summe.pruefung} />
    </>
  );
  const dock = [
    { label: "Leistungen wählen", onClick: () => gehe(1) },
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

      <div className="kf-grid">
        <div className="kf-main">
          {aktuell.key === "zustand" ? (
            <section className="kf-step" aria-labelledby="kf-zustand">
              <h2 id="kf-zustand" className="kf-step__title">Welches Fahrzeug fährst du?</h2>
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
              <div className="kf-fields">
                <label className="kf-field"><span>Marke (optional)</span>
                  <input value={auswahl.marke} maxLength={60} autoComplete="off" onChange={(e) => setze({ marke: e.target.value })} />
                </label>
                <label className="kf-field"><span>Modell (optional)</span>
                  <input value={auswahl.modell} maxLength={60} autoComplete="off" onChange={(e) => setze({ modell: e.target.value })} />
                </label>
              </div>

              <h3 className="kf-sub">Wie sieht’s in deinem Auto aus?</h3>
              <AbschnittText texte={texte} abschnitt="innen" />
              <p className="kf-step__lead">Vergleiche dein Auto mit den Bildern und wähle je Bereich die passende Stufe. Wir prüfen vor Ort und sagen dir, wenn sich etwas ändert.</p>
              <div className="kf-conds">{ZUSTAND_ZEILEN.filter((z) => z.gruppe === "innen").map(zeile)}</div>
              <h3 className="kf-sub">Außen &amp; Lack</h3>
              <AbschnittText texte={texte} abschnitt="aussen" />
              <AbschnittText texte={texte} abschnitt="lack" />
              <div className="kf-conds">{ZUSTAND_ZEILEN.filter((z) => z.gruppe === "aussen").map(zeile)}</div>
              <p className="kf-cond__hint kf-regel">Sitzflecken und Innenraum sowie Felgen und Außenwäsche zählen zusammen: Die höhere Stufe gilt, und zwar nur einmal.</p>
              <h3 className="kf-sub">Was hast du mit dem Auto vor?</h3>
              <div className="kf-conds">{ZUSTAND_ZEILEN.filter((z) => z.gruppe === "vorhaben").map(zeile)}</div>
              <label className="kf-field kf-field--wide kf-note">
                <span>Was sollten wir noch wissen? (optional)</span>
                <textarea
                  rows={3}
                  maxLength={1500}
                  placeholder="Zum Beispiel Kaffee auf dem Beifahrersitz"
                  value={kontakt.nachricht}
                  onChange={(e) => setKontakt({ ...kontakt, nachricht: e.target.value })}
                />
              </label>
              {fehler ? <p className="kf-error" role="alert">{fehler}</p> : null}
              <div className="kf-nav kf-nav--end">
                <button type="button" className={ctaPrimary} onClick={() => gehe(1)} data-weiter>Leistungen auswählen</button>
              </div>
            </section>
          ) : null}

          {aktuell.key === "leistungen" ? (
            <section className="kf-step" aria-labelledby="kf-leistungen">
              <h2 id="kf-leistungen" className="kf-step__title">Was möchtest du erreichen?</h2>
              <AbschnittText texte={texte} abschnitt="leistungen" />
              <p className="kf-step__lead">
                {luxus ? "Luxusfahrzeug" : aufbau.titel} · Dein Zustand ist eingerechnet.{" "}
                <button type="button" className="kf-link" onClick={() => gehe(0)}>Zustand ändern</button>
              </p>
              <div className="kf-ziele" role="group" aria-label="Dein Ziel">
                {ZIELE.map((z) => (
                  <button type="button" key={z.key} className="kf-choice" aria-pressed={auswahl.ziel === z.key} data-ziel={z.key} onClick={() => { setFehler(""); setAuswahl((a) => mitZiel(a, z.key, bausteine)); }}>
                    <b>{z.titel}</b><small>{texte[`ziel:${z.key}`] ?? z.text}</small>
                  </button>
                ))}
              </div>
              <h3 className="kf-sub">Stell dir deine Aufbereitung zusammen</h3>
              <p className="kf-step__lead">
                {auswahl.ziel
                  ? "Unsere Empfehlungen sind mit Grund markiert und schon ausgewählt. Tippe ab, was du nicht möchtest, oder nimm etwas dazu."
                  : "Wähle oben dein Ziel, dann markieren wir passende Leistungen. Du kannst auch alles selbst auswählen."}{" "}
                Jeder Preis gilt für dein Auto.
              </p>
              <div data-empfehlungen>
                {BEREICHE.map((bereich) => {
                  const liste = karten.filter((k) => k.bereich === bereich.key);
                  if (!liste.length) return null;
                  // Kernbereiche stehen offen da, seltene Extras und Reparaturen klappen auf.
                  if (bereich.key !== "extra" && bereich.key !== "reparatur")
                    return (
                      <section className="kf-gruppe" key={bereich.key} data-bereich={bereich.key} aria-labelledby={`kf-bereich-${bereich.key}`}>
                        <h4 id={`kf-bereich-${bereich.key}`} className="kf-gruppe__titel">{bereich.titel}</h4>
                        {BEREICH_HINWEIS[bereich.key] ? <p className="kf-cond__hint kf-regel">{BEREICH_HINWEIS[bereich.key]}</p> : null}
                        <div className="kf-baus">{liste.map(bausteinWahl)}</div>
                        {andereSitze(auswahl, bausteine, bereich.key).map((satz) => <p className="kf-cond__hint kf-regel" data-andere-sitze key={satz}>{satz}</p>)}
                      </section>
                    );
                  return (
                    <details className="kf-bereich" key={bereich.key} data-bereich={bereich.key} open={liste.some((k) => k.rat) || undefined}>
                      <summary>
                        <span className="kf-bereich__titel">{bereich.titel}</span>
                        <span className="kf-bereich__inhalt">{liste.map((k) => k.label).join(", ")}</span>
                      </summary>
                      {bereich.key === "reparatur" ? <p className="kf-cond__hint kf-regel">Ob sich eine Stelle reparieren lässt, sehen wir am Auto. Der Betrag ist ein Richtwert und steht nicht in deiner Summe.</p> : null}
                      <div className="kf-baus">{liste.map(bausteinWahl)}</div>
                    </details>
                  );
                })}
              </div>
              <h3 className="kf-sub">Partnerleistungen auf Anfrage</h3>
              <p className="kf-step__lead">Diese Arbeiten übernehmen unsere Meister-Partner. Den Preis nennen wir dir nach der Prüfung, er steht nicht in deiner Summe.</p>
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
              {fehler ? <p className="kf-error" role="alert">{fehler}</p> : null}
              <div className="kf-nav">
                <button type="button" className={ctaGhost} onClick={() => gehe(0)}>Zurück</button>
                <button type="button" className={ctaPrimary} onClick={() => gehe(2)} data-weiter>Zur Übersicht</button>
              </div>
            </section>
          ) : null}

          {aktuell.key === "uebersicht" ? (
            <section className="kf-step" aria-labelledby="kf-uebersicht">
              <h2 id="kf-uebersicht" className="kf-step__title">Deine Aufbereitung</h2>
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
                <summary>Fahrzeugzustand</summary>
                <ul>
                  {zeilen.map((z) => (
                    <li key={z.key}><span>{z.titel}</span> <span>{stufenName(z)}</span></li>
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

        <aside className="kf-sum" aria-live="polite" aria-label="Dein Preis" data-offen={preisOffen || undefined}>
          <div className="kf-sum__main">
            <p className="kf-sum__label">{schritt === 0 ? "Dein Grundpreis" : "Dein Preis"}</p>
            <p className="kf-sum__price" data-laufender-preis={laufend}>{laufend}</p>
            <button type="button" className="kf-sum__mehr" aria-expanded={preisOffen} aria-controls="kf-preis-zeilen" onClick={() => setPreisOffen(!preisOffen)}>
              {preisOffen ? "Zuklappen" : "Aufschlüsselung"}
            </button>
          </div>
          <div className="kf-sum__detail" id="kf-preis-zeilen">
            <ul className="kf-sum__lines">{aufschluesselung}</ul>
            {offen.length ? <p className="kf-sum__note" data-offen-zahl={offen.length}>{offen.length === 1 ? "1 Angabe offen" : `${offen.length} Angaben offen`}</p> : null}
            {summe.hinweise.map((h) => <p className="kf-sum__note" key={h}>{h}</p>)}
            <p className="kf-sum__note">Alle Preise in Euro inkl. MwSt. Einzelbeträge gelten für dein Auto. Nur die Summe runden wir auf die nächste Zahl mit 9 am Ende, mal nach oben, mal nach unten. Der verbindliche Preis steht nach der Prüfung fest.</p>
          </div>
          <div className="kf-sum__actions">
            {schritt > 0 ? (
              <button type="button" className="kf-sum__back" aria-label="Zurück" onClick={() => gehe(schritt - 1)}>‹</button>
            ) : null}
            <button type="button" className={`${ctaPrimary} kf-sum__cta`} onClick={dock.onClick} data-dock>{dock.label}</button>
          </div>
        </aside>
      </div>
    </div>
  );
}
