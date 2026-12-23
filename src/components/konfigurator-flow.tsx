import { freePickupWord } from "@/data/site";
import { useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { InquiryConfirmation } from "@/components/inquiry-confirmation";
import { ctaGhost, ctaPrimary } from "@/components/ui";
import { createBookingRequestIdStore } from "@/lib/booking-request-id";
import type { PriceModel } from "@/lib/fassung.server";
import {
  ABHOL_HINWEIS,
  ABHOL_ORTE,
  ANNAHME_ORTE,
  AUFBAUTEN,
  KONFIGURATOR_SCHRITTE,
  PAKET_PUNKTE,
  PARTNER_LEISTUNGEN,
  PFLICHT_ZEILEN,
  STARTAUSWAHL,
  ZUSTAND_EXTRAS,
  ZUSTAND_ZEILEN,
  beispielBild,
  bringtNach,
  empfehlung,
  extraKarten,
  gueltigeExtras,
  klasseFuer,
  kontaktFehler,
  paketKarten,
  zeilenInhalt,
  zusammenfassung,
  zustandPreisText,
  type Auswahl,
  type Inhalte,
  type Karte,
  type KarteFoto,
  type Kontakt,
  type PaketKey,
  type ZustandZeile,
} from "@/lib/konfigurator.model";
import { queueBookingConversion } from "@/lib/googleTag";
import { sendeKonfiguratorAnfrage } from "@/lib/konfigurator.functions";
import { queueMetaLead } from "@/lib/metaPixel";
import "@/styles/konfigurator.css";

// Aufbau, Ablauf und Bedienlogik nach Lars' Vorlage (preview.zip): Schrittleiste, drei Schritte, Seitenleiste
// „Dein Preis“ (Handy: Leiste unten). Optik nur aus den Tokens der Webseite, Preise nur aus V10.

type Ergebnis = Awaited<ReturnType<typeof sendeKonfiguratorAnfrage>>;

const LEER: Kontakt = { name: "", email: "", telefon: "", nachricht: "", wunschtag: "", datenschutz: false };
const KEINE_INHALTE: Inhalte = {};
const KEINE_TEXTE: Record<string, string> = {};
const KEINE_BILDER: string[] = [];

/** Eigene Fotos der Webseite je Paket (wie auf der Preisseite). Ein Foto aus der Panel-Fassung geht vor. */
const kundenfoto = (name: string, width: number, height: number, alt: string): KarteFoto => ({
  src: `/media/customer-photos/${name}-900.webp`,
  srcSet: `/media/customer-photos/${name}-480.webp 480w, /media/customer-photos/${name}-900.webp 900w`,
  alt, width, height,
});
const PAKET_FOTO: Record<PaketKey, KarteFoto> = {
  classic: kundenfoto("customer-14", 900, 1200, "Detailaufnahme der gereinigten Mittelkonsole eines BMW nach der Innenraumaufbereitung"),
  signature: kundenfoto("customer-05", 900, 1200, "Glänzende Frontpartie eines schwarzen BMW nach der Lackpolitur"),
  ceramic: kundenfoto("ceramic-sclass", 900, 1127, "Schwarze Mercedes-Benz S-Klasse mit spiegelndem Keramik-Finish und AMG-Felge in der Werkstatt"),
  leasing: {
    src: "/media/atelier-800.webp",
    srcSet: "/media/atelier-480.webp 480w, /media/atelier-800.webp 800w",
    alt: "Schwarzer BMW in Seitenansicht vor einem Holztor", width: 800, height: 450,
  },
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

/**
 * Etappe 7: Foto aus der Panel-Fassung. Nur wenn die Fassung eins liefert; sonst bleibt die Karte wie bisher.
 * In der Auswahlkarte ist das Foto Schmuck (aria-hidden): Der Name der Option bleibt kurz, der Alt-Text bleibt im HTML.
 */
function KartenFoto({ foto }: { foto: KarteFoto }) {
  return (
    <span className="kf-card__media" aria-hidden="true">
      <img src={foto.src} srcSet={foto.srcSet} sizes={foto.srcSet ? "(min-width: 700px) 380px, 92vw" : undefined} alt={foto.alt} width={foto.width} height={foto.height} loading="lazy" decoding="async" />
    </span>
  );
}

function OptionKarte({
  name,
  karte,
  checked,
  onSelect,
  type = "radio",
}: {
  name: string;
  karte: Karte;
  checked: boolean;
  onSelect: () => void;
  type?: "radio" | "checkbox";
}) {
  return (
    <label className="kf-card" data-option={karte.key} data-checked={checked || undefined}>
      <input className="kf-card__input" type={type} name={name} value={karte.key} checked={checked} onChange={onSelect} />
      {karte.foto ? <KartenFoto foto={karte.foto} /> : null}
      <span className="kf-card__head">
        <span className="kf-card__title">{karte.titel}</span>
        <span className="kf-card__price" data-preis={karte.preisText}>{karte.preisText}</span>
      </span>
      {karte.zeitText ? <span className="kf-card__zeit" data-zeit={karte.zeitText}>Zeit: {karte.zeitText}</span> : null}
      <span className="kf-card__text">{karte.erklaerung}</span>
      <span className="kf-card__tip"><b>Tipp:</b> {karte.tipp}</span>
    </label>
  );
}

export function KonfiguratorFlow({
  priceModel,
  inhalte = KEINE_INHALTE,
  texte = KEINE_TEXTE,
  eigeneBilder = KEINE_BILDER,
}: {
  priceModel: PriceModel;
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
  const summe = useMemo(() => zusammenfassung(auswahl, priceModel), [auswahl, priceModel]);
  const aktuell = KONFIGURATOR_SCHRITTE[schritt];
  const setze = (changes: Partial<Auswahl>) => setAuswahl((a) => ({ ...a, ...changes }));
  const luxus = auswahl.fahrzeug === "luxus";
  const paket = auswahl.paket;
  const aufbau = AUFBAUTEN.find((x) => x.key === auswahl.aufbau)!;

  const offen = ZUSTAND_ZEILEN.filter((z) => PFLICHT_ZEILEN.includes(z.key) && !beantwortet.includes(z.key));

  function gehe(index: number) {
    setFehler("");
    if (index > 0 && offen.length) {
      setSchritt(0);
      setFehler(`Bitte gib noch an: ${offen.map((z) => z.titel).join(", ")}.`);
      requestAnimationFrame(() => document.querySelector(`[data-zeile="${offen[0].key}"]`)?.scrollIntoView({ block: "center" }));
      return;
    }
    if (index === 2 && !auswahl.paket) {
      setSchritt(1);
      setFehler("Bitte wähle ein Paket.");
      return;
    }
    setSchritt(index);
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start" }));
  }

  function wert(zeile: ZustandZeile) {
    if (zeile.art === "extra") return (auswahl.extras[zeile.key] as string | undefined) ?? "";
    return auswahl[zeile.key as "innen" | "sitze" | "aussen" | "felgen" | "lack"];
  }
  const istOffen = (zeile: ZustandZeile) => offen.some((z) => z.key === zeile.key);
  const stufenName = (z: ZustandZeile) => (istOffen(z) ? "Offen" : (z.optionen.find((o) => o.key === wert(z)) ?? z.optionen[0]).titel);
  function waehle(zeile: ZustandZeile, option: string) {
    setBeantwortet((alt) => (alt.includes(zeile.key) ? alt : [...alt, zeile.key]));
    setFehler("");
    if (zeile.art === "stufe") return setze({ [zeile.key]: option } as Partial<Auswahl>);
    const extras = { ...auswahl.extras };
    if (option) extras[zeile.key] = option;
    else delete extras[zeile.key];
    setze({ extras });
  }

  async function absenden(event: React.FormEvent) {
    event.preventDefault();
    if (laeuft.current) return;
    const ungueltig = kontaktFehler(kontakt, new Date(), bringtNach(auswahl));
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
          <p className="kf-done__zeit" data-zeit-ende={ergebnis.zeitText}>Zeit: {ergebnis.zeitText}</p>
          <div className="kf-done__receipt">
            <InquiryConfirmation reference={ergebnis.referenz} panelSaved={ergebnis.panelSaved} emailStatus={ergebnis.emailStatus} />
          </div>
          <ul className="kf-done__list">
            <li>Wir prüfen deine Angaben und melden uns mit Preis und Termin. Erst nach deiner Zusage wird daraus ein Auftrag.</li>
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

  const zeile = (z: ZustandZeile) => {
    const frei = istOffen(z);
    const aktiv = wert(z);
    const gewaehlt = z.optionen.find((o) => o.key === aktiv) ?? z.optionen[0];
    const preis = frei ? "" : zustandPreisText(z, aktiv, priceModel);
    const inhalt = zeilenInhalt(z.key, inhalte);
    const bilder = z.optionen.flatMap((o) => {
      const src = beispielBild(z, o.key);
      return src ? [{ option: o, src, eigen: eigeneBilder.includes(src) }] : [];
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
          {frei ? z.frage : gewaehlt.erklaerung}
          {preis ? <b> {preis}</b> : null}
        </p>
        {inhalt?.text ? <p className="kf-cond__hint kf-cond__lead" data-fassung-text>{inhalt.text}</p> : null}
        {bilder.length ? (
          <div className="kf-bilder" id={`kf-bilder-${z.key}`} hidden={!aufgeklappt}>
            {aufgeklappt
              ? bilder.map(({ option, src, eigen }) => (
                  <button
                    type="button"
                    key={option.key}
                    className="kf-bild"
                    aria-pressed={!frei && aktiv === option.key}
                    onClick={() => waehle(z, option.key)}
                  >
                    <img src={src} alt={`${z.titel}, Stufe ${option.titel}`} width={400} height={500} decoding="async" />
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

  const leistungsExtras = extraKarten(auswahl, priceModel, inhalte).filter((k) => !(ZUSTAND_EXTRAS as readonly string[]).includes(k.key));
  const extraKarte = (k: (typeof leistungsExtras)[number]) =>
    k.preisText === "inklusive" ? (
      <div className="kf-card" data-option={k.key} key={k.key} data-included>
        {k.foto ? <KartenFoto foto={k.foto} /> : null}
        <span className="kf-card__head">
          <span className="kf-card__title">{k.titel}</span>
          <span className="kf-card__price">inklusive</span>
        </span>
        <span className="kf-card__text">{k.erklaerung}</span>
      </div>
    ) : (
      <OptionKarte
        key={k.key}
        name={`extra-${k.key}`}
        type="checkbox"
        karte={k}
        checked={auswahl.extras[k.key] === true}
        onSelect={() => {
          const extras = { ...auswahl.extras };
          if (extras[k.key] === true) delete extras[k.key];
          else extras[k.key] = true;
          setze({ extras });
        }}
      />
    );
  const politur = leistungsExtras.filter((k) => k.key === "politur_dreistufig" || k.key === "polymer");
  const weitere = leistungsExtras.filter((k) => !politur.includes(k));
  const selbst = auswahl.abholung === "";
  const ort = selbst
    ? `Selbst bringen, ${ANNAHME_ORTE.find((o) => o.key === auswahl.annahme)?.titel}`
    : `Abholung ${ABHOL_ORTE.find((o) => o.slug === auswahl.abholung)?.name ?? "an anderem Ort"}`;
  const abholPreis = selbst ? "" : auswahl.abholung === "andere" ? "Preis nach Entfernung" : "kostenlos";
  const tipp = empfehlung(auswahl, priceModel);
  const tippKarte = tipp ? (
    <div className="kf-reco" role="status" data-empfehlung={tipp.paket}>
      <p className="kf-reco__title">Deine Auswahl: {summe.preisText}. {tipp.titel} für dein Auto: {tipp.preisText}.</p>
      <p>Dabei sind unter anderem: {tipp.dabei.join(", ")}.</p>
      {tipp.preisMitExtras ? <p>Nicht dabei: {tipp.fehlt.join(", ")}. {tipp.titel} mit diesen Extras: {tipp.preisMitExtras}.</p> : null}
      <button
        type="button"
        className={ctaGhost}
        data-empfehlung-waehlen
        onClick={() => setze({ paket: tipp.paket, extras: gueltigeExtras(auswahl.extras, priceModel, tipp.paket) })}
      >
        Zu {tipp.titel} wechseln
      </button>
    </div>
  ) : null;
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
            disabled={i === 2 && !paket}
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
                    <span className="kf-car__sub">{x.beispiel}</span>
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
                <span><b>Luxusfahrzeug</b><small>Zum Beispiel S-Klasse · Preis nach persönlicher Prüfung</small></span>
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
              <h2 id="kf-leistungen" className="kf-step__title">Welche Pflege möchtest du?</h2>
              <AbschnittText texte={texte} abschnitt="leistungen" />
              <p className="kf-step__lead">
                {luxus ? "Luxusfahrzeug" : aufbau.titel} · Dein Zustand ist eingerechnet.{" "}
                <button type="button" className="kf-link" onClick={() => gehe(0)}>Zustand ändern</button>
              </p>
              <h3 className="kf-sub">Innen und außen im Paket</h3>
              <div className="kf-pkgs" role="radiogroup" aria-label="Paket">
                {paketKarten(auswahl, priceModel, inhalte).map((k) => ({ ...k, foto: k.foto ?? PAKET_FOTO[k.key as PaketKey] })).map((k) => (
                  <div className="kf-pkg" key={k.key}>
                    <OptionKarte
                      name="paket"
                      karte={k}
                      checked={paket === k.key}
                      onSelect={() => setze({ paket: k.key as PaketKey, extras: gueltigeExtras(auswahl.extras, priceModel, k.key as PaketKey) })}
                    />
                    <details className="kf-details">
                      <summary>Was ist dabei?</summary>
                      <ul>{PAKET_PUNKTE[k.key as PaketKey].map((p) => <li key={p}>{p}</li>)}</ul>
                    </details>
                  </div>
                ))}
              </div>
              {paket ? (
                <>
                  {politur.length ? (
                    <>
                      <h3 className="kf-sub">Politur &amp; Lackschutz</h3>
                      <div className="kf-options">{politur.map(extraKarte)}</div>
                    </>
                  ) : null}
                  {weitere.length ? (
                    <>
                      <h3 className="kf-sub">Weitere Leistungen</h3>
                      <div className="kf-options">{weitere.map(extraKarte)}</div>
                    </>
                  ) : null}
                </>
              ) : (
                <p className="kf-step__lead">Wähle ein Paket. Danach siehst du die passenden Zusatzleistungen.</p>
              )}
              {tippKarte}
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

          {aktuell.key === "uebersicht" && paket ? (
            <section className="kf-step" aria-labelledby="kf-uebersicht">
              <h2 id="kf-uebersicht" className="kf-step__title">Deine Aufbereitung</h2>
              <AbschnittText texte={texte} abschnitt="uebersicht" />
              <p className="kf-step__lead">{luxus ? "Luxusfahrzeug" : aufbau.titel} · {priceModel.packages[paket].label}</p>
              <div className="kf-bill">
                <ul className="kf-bill__lines">
                  {summe.zeilen.map((z) => <li key={z.label}><span>{z.label}</span><span>{z.betrag}</span></li>)}
                  {PARTNER_LEISTUNGEN.filter((p) => auswahl.partner.includes(p.key)).map((p) => (
                    <li key={p.key} data-partner-zeile={p.key}><span>{p.titel} (Meister-Partner)</span><span>auf Anfrage</span></li>
                  ))}
                  <li data-uebergabe-zeile><span>{ort}</span><span>{abholPreis || "nach Termin"}</span></li>
                </ul>
                <p className="kf-bill__total"><span>Gesamtpreis inkl. 19 % MwSt.</span><b data-preis-gesamt={summe.preisText}>{summe.preisText}</b></p>
                <p className="kf-bill__zeit"><span>Voraussichtliche Zeit</span><b data-zeit-gesamt={summe.zeitText}>{summe.zeitText}</b></p>
                {Object.keys(auswahl.extras).length || auswahl.partner.length ? <p className="kf-sum__note">Extras und Partnerleistungen können zusätzliche Zeit brauchen.</p> : null}
                {summe.hinweise.map((h) => <p className="kf-sum__note" key={h}>{h}</p>)}
                <p className="kf-bill__links">
                  <button type="button" className="kf-link" onClick={() => gehe(1)}>Leistungen ändern</button>
                  <button type="button" className="kf-link" onClick={() => gehe(0)}>Zustand ändern</button>
                </p>
              </div>
              {tippKarte}
              <details className="kf-details kf-details--box">
                <summary>Fahrzeugzustand</summary>
                <ul>
                  {ZUSTAND_ZEILEN.map((z) => (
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
              <p className="kf-assure">
                <b>Unverbindliche Einschätzung.</b> Wir sehen uns dein Auto an und bestätigen dir den Preis, bevor du zusagst.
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
                  <label className="kf-field"><span>Telefon (optional)</span>
                    <input {...kontaktFeld("telefon")} type="tel" maxLength={40} autoComplete="tel" value={kontakt.telefon} onChange={(e) => setKontakt({ ...kontakt, telefon: e.target.value })} />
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
                    {sendet ? "Wird gesendet …" : "Anfrage senden"}
                  </button>
                </div>
              </form>
            </section>
          ) : null}
        </div>

        <aside className="kf-sum" aria-live="polite" aria-label="Dein Preis">
          <div className="kf-sum__main">
            <p className="kf-sum__label">{paket ? priceModel.packages[paket].label : schritt === 0 ? "Dein Fahrzeug" : "Einstieg ab Classic"}</p>
            <p className="kf-sum__price" data-laufender-preis={summe.preisText}>{summe.preisText}</p>
            {paket ? <p className="kf-sum__zeit" data-laufende-zeit={summe.zeitText}>Zeit: {summe.zeitText}</p> : null}
          </div>
          <ul className="kf-sum__lines">
            {schritt === 0
              ? [
                  <li key="fz"><span>Fahrzeug</span><span>{luxus ? "Luxusfahrzeug" : aufbau.titel}</span></li>,
                  ...ZUSTAND_ZEILEN.map((z) => (
                    <li key={z.key}><span>{z.titel}</span><span>{stufenName(z)}</span></li>
                  )),
                ]
              : summe.zeilen.map((z) => <li key={z.label}><span>{z.label}</span><span>{z.betrag}</span></li>)}
          </ul>
          {offen.length ? <p className="kf-sum__note" data-offen-zahl={offen.length}>{offen.length === 1 ? "1 Angabe offen" : `${offen.length} Angaben offen`}</p> : null}
          {summe.hinweise.map((h) => <p className="kf-sum__note" key={h}>{h}</p>)}
          <p className="kf-sum__note">Alle Preise in Euro inkl. MwSt., gerundet auf volle Euro.</p>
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
