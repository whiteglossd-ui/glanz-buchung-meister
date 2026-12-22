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
  KONFIGURATOR_SCHRITTE,
  STARTAUSWAHL,
  ZUSTAND_ZEILEN,
  extraKarten,
  extraUmschalten,
  klasseFuer,
  kontaktFehler,
  paketKarten,
  paketName,
  paketPunkte,
  zusammenfassung,
  zustandOption,
  zustandPreisText,
  zustandSetzen,
  zustandWert,
  type Auswahl,
  type Karte,
  type Kontakt,
  type PaketKey,
  type ZustandZeile,
} from "@/lib/konfigurator.model";
import { queueBookingConversion } from "@/lib/googleTag";
import { sendeKonfiguratorAnfrage } from "@/lib/konfigurator.functions";
import "@/styles/konfigurator.css";

// Schrittleiste, drei Schritte und Seitenleiste „Dein Preis“ (Handy: Leiste unten).
// Optik nur aus den Tokens der Webseite, Preise nur aus `src/data/site.ts`.

type Ergebnis = Awaited<ReturnType<typeof sendeKonfiguratorAnfrage>>;

const LEER: Kontakt = { name: "", email: "", telefon: "", nachricht: "", wunschtag: "", adresse: "", datenschutz: false };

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
      <span className="kf-card__head">
        <span className="kf-card__title">{karte.titel}</span>
        <span className="kf-card__price" data-preis={karte.preisText}>{karte.preisText}</span>
      </span>
      {karte.dauerText !== undefined ? <span className="kf-card__time">{karte.dauerText ?? "Dauer nach Prüfung"}</span> : null}
      <span className="kf-card__text">{karte.erklaerung}</span>
      <span className="kf-card__tip"><b>Tipp:</b> {karte.tipp}</span>
    </label>
  );
}

export function KonfiguratorFlow() {
  const [auswahl, setAuswahl] = useState<Auswahl>(STARTAUSWAHL);
  const [schritt, setSchritt] = useState(0);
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
  const summe = useMemo(() => zusammenfassung(auswahl), [auswahl]);
  const aktuell = KONFIGURATOR_SCHRITTE[schritt];
  const setze = (changes: Partial<Auswahl>) => setAuswahl((a) => ({ ...a, ...changes }));
  const luxus = auswahl.fahrzeug === "luxus";
  const paket = auswahl.paket;
  const aufbau = AUFBAUTEN.find((x) => x.key === auswahl.aufbau)!;

  function gehe(index: number) {
    setFehler("");
    if (index === 2 && !auswahl.paket) {
      setSchritt(1);
      setFehler("Bitte wähle ein Paket.");
      return;
    }
    setSchritt(index);
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start" }));
  }

  async function absenden(event: React.FormEvent) {
    event.preventDefault();
    if (laeuft.current) return;
    const ungueltig = kontaktFehler(kontakt, new Date(), auswahl);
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
            {ergebnis.dauerText ? <span> · {ergebnis.dauerText}</span> : null}
          </p>
          <div className="kf-done__receipt">
            <InquiryConfirmation reference={ergebnis.referenz} panelSaved={ergebnis.panelSaved} emailStatus={ergebnis.emailStatus} />
          </div>
          <ul className="kf-done__list">
            <li>Wir prüfen deine Angaben und melden uns mit Preis und Termin. Erst nach deiner Zusage wird daraus ein Auftrag.</li>
            <li>Ein Kundenkonto brauchst du dafür nicht. Ein Konto entsteht erst, nachdem du deine E-Mail-Adresse bestätigt hast.</li>
          </ul>
          <div className="kf-nav">
            <button type="button" className={ctaGhost} onClick={() => { setErgebnis(null); setKontakt(LEER); setAuswahl(STARTAUSWAHL); gehe(0); }}>
              Neu berechnen
            </button>
            <Link to="/preise" className={ctaPrimary}>Zur Preisübersicht</Link>
          </div>
        </div>
      </div>
    );
  }

  const zeile = (z: ZustandZeile) => {
    const aktiv = zustandWert(z, auswahl);
    const preis = zustandPreisText(z, auswahl);
    return (
      <div className="kf-cond" key={z.key} data-zeile={z.key}>
        <p className="kf-cond__name">{z.titel}</p>
        <div className={`kf-levels kf-levels--${z.optionen.length}`} role="group" aria-label={z.titel}>
          {z.optionen.map((o) => (
            <button
              type="button"
              key={o.key || "keine"}
              className="kf-level"
              aria-pressed={aktiv === o.key}
              data-zustand={`${z.key}/${o.key || "keine"}`}
              onClick={() => setze(zustandSetzen(z, o.key, auswahl))}
            >
              {o.titel}
            </button>
          ))}
        </div>
        <p className="kf-cond__hint">
          {zustandOption(z, auswahl).erklaerung}
          {preis ? <b> {preis}</b> : null}
        </p>
      </div>
    );
  };

  const leistungsExtras = extraKarten(auswahl);
  const extraKarte = (k: (typeof leistungsExtras)[number]) =>
    k.preisText === "inklusive" ? (
      <div className="kf-card" data-option={k.key} key={k.key} data-included>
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
        checked={auswahl.extras.includes(k.key)}
        onSelect={() => setze({ extras: extraUmschalten(auswahl.extras, k.key, !auswahl.extras.includes(k.key)) })}
      />
    );
  const selbst = auswahl.abholung === "";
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
              <p className="kf-step__lead">Wähle je Bereich die passende Stufe. Wir prüfen vor Ort und sagen dir, wenn sich etwas ändert.</p>
              <div className="kf-conds">{ZUSTAND_ZEILEN.filter((z) => z.gruppe === "innen").map(zeile)}</div>
              <h3 className="kf-sub">Außen &amp; Lack</h3>
              <div className="kf-conds">{ZUSTAND_ZEILEN.filter((z) => z.gruppe === "aussen").map(zeile)}</div>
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
              <div className="kf-nav kf-nav--end">
                <button type="button" className={ctaPrimary} onClick={() => gehe(1)} data-weiter>Leistungen auswählen</button>
              </div>
            </section>
          ) : null}

          {aktuell.key === "leistungen" ? (
            <section className="kf-step" aria-labelledby="kf-leistungen">
              <h2 id="kf-leistungen" className="kf-step__title">Welche Pflege möchtest du?</h2>
              <p className="kf-step__lead">
                {luxus ? "Luxusfahrzeug" : aufbau.titel} · Deine Angaben zum Zustand sind dabei.{" "}
                <button type="button" className="kf-link" onClick={() => gehe(0)}>Zustand ändern</button>
              </p>
              <h3 className="kf-sub">Innen und außen im Paket</h3>
              <div className="kf-pkgs" role="radiogroup" aria-label="Paket">
                {paketKarten(auswahl).map((k) => (
                  <div className="kf-pkg" key={k.key}>
                    <OptionKarte
                      name="paket"
                      karte={k}
                      checked={paket === k.key}
                      onSelect={() => setze({ paket: k.key as PaketKey })}
                    />
                    <details className="kf-details">
                      <summary>Was ist dabei?</summary>
                      <ul>{paketPunkte(k.key as PaketKey).map((p) => <li key={p}>{p}</li>)}</ul>
                    </details>
                  </div>
                ))}
              </div>
              {paket ? (
                <>
                  <h3 className="kf-sub">Weitere Leistungen</h3>
                  <div className="kf-options">{leistungsExtras.map(extraKarte)}</div>
                </>
              ) : (
                <p className="kf-step__lead">Wähle ein Paket. Danach siehst du die passenden Zusatzleistungen.</p>
              )}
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
              <p className="kf-step__lead">{luxus ? "Luxusfahrzeug" : aufbau.titel} · {paketName(paket)}</p>
              <div className="kf-bill">
                <ul className="kf-bill__lines">
                  {summe.zeilen.map((z) => <li key={z.label}><span>{z.label}</span><span>{z.betrag}</span></li>)}
                  <li><span>Übergabe</span><span>{selbst ? "Selbst bringen" : auswahl.abholung === "andere" ? "Preis nach Entfernung" : "kostenlos"}</span></li>
                </ul>
                <p className="kf-bill__total"><span>Gesamtpreis inkl. 19 % MwSt.</span><b data-preis-gesamt={summe.preisText}>{summe.preisText}</b></p>
                <p className="kf-bill__time">{summe.dauerText ? `Dauer ${summe.dauerText}` : "Dauer nach Prüfung"}</p>
                {summe.hinweise.map((h) => <p className="kf-sum__note" key={h}>{h}</p>)}
                <button type="button" className="kf-link" onClick={() => gehe(1)}>Leistungen ändern</button>
              </div>
              <details className="kf-details kf-details--box">
                <summary>Fahrzeugzustand</summary>
                <ul>
                  {ZUSTAND_ZEILEN.map((z) => (
                    <li key={z.key}><span>{z.titel}</span> <span>{zustandOption(z, auswahl).titel}</span></li>
                  ))}
                </ul>
              </details>

              <h3 className="kf-sub">Übergabe</h3>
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
                  <p className="kf-cond__hint kf-span">In diesen neun Orten ist der Hol- und Bringservice kostenlos. {ABHOL_HINWEIS}.</p>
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
                <div className="kf-fields">
                  {!selbst ? (
                    <label className="kf-field kf-field--wide"><span>{auswahl.abholung === "andere" ? "Abholadresse (Straße, Hausnummer, Postleitzahl und Ort)" : "Abholadresse (Straße, Hausnummer und Ortsteil)"}</span>
                      <input {...kontaktFeld("adresse")} required minLength={3} maxLength={120} autoComplete="street-address" value={kontakt.adresse} onChange={(e) => setKontakt({ ...kontakt, adresse: e.target.value })} />
                    </label>
                  ) : null}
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
            <p className="kf-sum__label">{paket ? paketName(paket) : schritt === 0 ? "Dein Fahrzeug" : "Einstieg mit Classic"}</p>
            <p className="kf-sum__price" data-laufender-preis={summe.preisText}>{summe.preisText}</p>
            <p className="kf-sum__time">{summe.dauerText ? `Dauer ${summe.dauerText}` : "Dauer nach Prüfung"}</p>
          </div>
          <ul className="kf-sum__lines">
            {schritt === 0
              ? [
                  <li key="fz"><span>Fahrzeug</span><span>{luxus ? "Luxusfahrzeug" : aufbau.titel}</span></li>,
                  ...ZUSTAND_ZEILEN.map((z) => (
                    <li key={z.key}><span>{z.titel}</span><span>{zustandOption(z, auswahl).titel}</span></li>
                  )),
                ]
              : summe.zeilen.map((z) => <li key={z.label}><span>{z.label}</span><span>{z.betrag}</span></li>)}
          </ul>
          {summe.hinweise.map((h) => <p className="kf-sum__note" key={h}>{h}</p>)}
          <p className="kf-sum__note">Alle Preise in Euro inkl. 19 % MwSt. Den Endpreis bestätigen wir nach der Prüfung.</p>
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
