import { useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ctaGhost, ctaPrimary } from "@/components/ui";
import type { PriceModel } from "@/lib/fassung.server";
import {
  ABHOL_HINWEIS,
  ABHOL_ORTE,
  KONFIGURATOR_SCHRITTE,
  STARTAUSWAHL,
  extraKarten,
  fahrzeugKarten,
  gueltigeExtras,
  istWunschtagErlaubt,
  paketKarten,
  stufenKarten,
  zusammenfassung,
  type Auswahl,
  type Karte,
  type Kontakt,
  type PaketKey,
  type Stufe,
} from "@/lib/konfigurator.model";
import { sendeKonfiguratorAnfrage } from "@/lib/konfigurator.functions";
import "@/styles/konfigurator.css";

type Ergebnis =
  | { status: "vorschau" | "gesendet"; preisText: string; dauerText: string | null; referenz?: string }
  | { status: "kopie" };

const LEER: Kontakt = { name: "", email: "", telefon: "", nachricht: "", wunschtag: "", datenschutz: false };

function OptionKarte({
  name,
  karte,
  checked,
  onSelect,
  type = "radio",
  children,
}: {
  name: string;
  karte: Karte;
  checked: boolean;
  onSelect: () => void;
  type?: "radio" | "checkbox";
  children?: ReactNode;
}) {
  return (
    <label className="kf-card" data-option={karte.key} data-checked={checked || undefined}>
      <input className="kf-card__input" type={type} name={name} value={karte.key} checked={checked} onChange={onSelect} />
      <span className="kf-card__head">
        <span className="kf-card__title">{karte.titel}</span>
        <span className="kf-card__price" data-preis={karte.preisText}>{karte.preisText}</span>
      </span>
      {karte.dauerText !== undefined ? (
        <span className="kf-card__time">{karte.dauerText ?? "Dauer nach Prüfung"}</span>
      ) : null}
      <span className="kf-card__text">{karte.erklaerung}</span>
      <span className="kf-card__tip"><b>Tipp:</b> {karte.tipp}</span>
      {children}
    </label>
  );
}

export function KonfiguratorFlow({ priceModel, vorschau }: { priceModel: PriceModel; vorschau: boolean }) {
  const [auswahl, setAuswahl] = useState<Auswahl>(STARTAUSWAHL);
  const [schritt, setSchritt] = useState(0);
  const [kontakt, setKontakt] = useState<Kontakt>(LEER);
  const [fehler, setFehler] = useState("");
  const [sendet, setSendet] = useState(false);
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const summe = useMemo(() => zusammenfassung(auswahl, priceModel), [auswahl, priceModel]);
  const aktuell = KONFIGURATOR_SCHRITTE[schritt];
  const setze = (changes: Partial<Auswahl>) => setAuswahl((a) => ({ ...a, ...changes }));

  function gehe(index: number) {
    setFehler("");
    setSchritt(index);
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start" }));
  }

  function weiter() {
    if (aktuell.key === "paket" && !auswahl.paket) return setFehler("Bitte wähle ein Paket.");
    gehe(Math.min(schritt + 1, KONFIGURATOR_SCHRITTE.length - 1));
  }

  async function absenden(event: React.FormEvent) {
    event.preventDefault();
    setFehler("");
    if (kontakt.wunschtag && !istWunschtagErlaubt(kontakt.wunschtag))
      return setFehler("Wunschtermine gibt es nur Montag bis Freitag, frühestens ab morgen.");
    if (!kontakt.datenschutz) return setFehler("Bitte bestätige den Datenschutz-Hinweis.");
    setSendet(true);
    try {
      const r = await sendeKonfiguratorAnfrage({ data: { auswahl, kontakt } });
      setErgebnis(r);
    } catch (error) {
      // In der Prüfkopie (Start.mjs) ist Senden abgeschaltet (HTTP 405): ehrlich melden, nichts vortäuschen.
      if (vorschau) setErgebnis({ status: "kopie" });
      else setFehler(error instanceof Error ? error.message : "Die Anfrage konnte nicht gesendet werden.");
    } finally {
      setSendet(false);
      requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start" }));
    }
  }

  if (ergebnis) {
    return (
      <div className="kf" ref={top} data-konfigurator-ergebnis={ergebnis.status}>
        <div className="kf-done">
          <p className="kicker">{ergebnis.status === "gesendet" ? "Testanfrage übergeben" : "Vorschau"}</p>
          <h2 className="kf-step__title">
            {ergebnis.status === "gesendet"
              ? `Danke. Deine Anfrage ${ergebnis.referenz} liegt als Test bei White Gloss.`
              : "Vorschau: Diese Anfrage wurde nicht gesendet."}
          </h2>
          <p className="kf-done__price" data-preis-ende={summe.preisText}>
            {summe.preisText}
            {summe.dauerText ? <span> · {summe.dauerText}</span> : null}
          </p>
          <ul className="kf-done__list">
            <li>Wir prüfen deine Angaben und melden uns mit Preis und Termin. Erst nach deiner Zusage wird daraus ein Auftrag.</li>
            <li>Ein Kundenkonto brauchst du dafür nicht. Ein Konto entsteht erst, nachdem du deine E-Mail-Adresse bestätigt hast.</li>
            {ergebnis.status === "kopie" ? <li>Prüfkopie: Senden ist hier abgeschaltet, es wurden keine Daten übertragen.</li> : null}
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

  const paket = auswahl.paket;
  return (
    <div className="kf" ref={top} data-konfigurator-schritt={aktuell.key}>
      <ol className="kf-steps" aria-label="Schritte">
        {KONFIGURATOR_SCHRITTE.map((s, i) => (
          <li key={s.key}>
            <button
              type="button"
              className="kf-steps__btn"
              aria-current={i === schritt ? "step" : undefined}
              disabled={i > schritt}
              onClick={() => gehe(i)}
            >
              <span className="kf-steps__num">{String(i + 1).padStart(2, "0")}</span>
              <span className="kf-steps__label">{s.titel}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="kf-grid">
        <div className="kf-main">
          {aktuell.key === "auto" ? (
            <section className="kf-step" aria-labelledby="kf-auto">
              <h2 id="kf-auto" className="kf-step__title">Welches Auto dürfen wir aufbereiten?</h2>
              <p className="kf-step__lead">Marke und Modell helfen uns bei der Vorbereitung. Der Preis richtet sich nach der Größe.</p>
              <div className="kf-fields">
                <label className="kf-field"><span>Marke (optional)</span>
                  <input value={auswahl.marke} maxLength={60} autoComplete="off" onChange={(e) => setze({ marke: e.target.value })} />
                </label>
                <label className="kf-field"><span>Modell (optional)</span>
                  <input value={auswahl.modell} maxLength={60} autoComplete="off" onChange={(e) => setze({ modell: e.target.value })} />
                </label>
              </div>
              <fieldset className="kf-options">
                <legend className="kf-legend">Fahrzeuggröße</legend>
                {fahrzeugKarten(auswahl, priceModel).map((k) => (
                  <OptionKarte key={k.key} name="fahrzeug" karte={k} checked={auswahl.fahrzeug === k.key} onSelect={() => setze({ fahrzeug: k.key })} />
                ))}
              </fieldset>
            </section>
          ) : null}

          {aktuell.key === "zustand" ? (
            <section className="kf-step" aria-labelledby="kf-zustand">
              <h2 id="kf-zustand" className="kf-step__title">Wie ist der Zustand?</h2>
              <p className="kf-step__lead">Ehrlich geschätzt ist am besten. Wir prüfen vor Ort und sagen dir, wenn sich etwas ändert.</p>
              {(["innen", "aussen", "lack"] as const).map((bereich) => (
                <fieldset className="kf-options kf-options--3" key={bereich}>
                  <legend className="kf-legend">{bereich === "innen" ? "Innenraum" : bereich === "aussen" ? "Außen" : "Lack"}</legend>
                  {stufenKarten(bereich, auswahl, priceModel).map((k) => (
                    <OptionKarte key={k.key} name={bereich} karte={k} checked={auswahl[bereich] === k.key} onSelect={() => setze({ [bereich]: k.key as Stufe })} />
                  ))}
                </fieldset>
              ))}
            </section>
          ) : null}

          {aktuell.key === "paket" ? (
            <section className="kf-step" aria-labelledby="kf-paket">
              <h2 id="kf-paket" className="kf-step__title">Welches Paket passt?</h2>
              <p className="kf-step__lead">Die Preise gelten für dein Auto und den gewählten Zustand.</p>
              <fieldset className="kf-options">
                <legend className="kf-legend">Paket</legend>
                {paketKarten(auswahl, priceModel).map((k) => (
                  <OptionKarte
                    key={k.key}
                    name="paket"
                    karte={k}
                    checked={paket === k.key}
                    onSelect={() => setze({ paket: k.key as PaketKey, extras: gueltigeExtras(auswahl.extras, priceModel, k.key as PaketKey) })}
                  />
                ))}
              </fieldset>
            </section>
          ) : null}

          {aktuell.key === "extras" ? (
            <section className="kf-step" aria-labelledby="kf-extras">
              <h2 id="kf-extras" className="kf-step__title">Noch Wünsche?</h2>
              <p className="kf-step__lead">Alles optional. Tippe an, was dazukommen soll.</p>
              <div className="kf-options">
                {extraKarten(auswahl, priceModel).map((k) =>
                  k.stufen ? (
                    <fieldset className="kf-card kf-card--stages" key={k.key} data-option={k.key}>
                      <legend className="kf-card__head">
                        <span className="kf-card__title">{k.titel}</span>
                        <span className="kf-card__price">{k.preisText}</span>
                      </legend>
                      <span className="kf-card__text">{k.erklaerung}</span>
                      <span className="kf-card__tip"><b>Tipp:</b> {k.tipp}</span>
                      <span className="kf-chips">
                        {[{ key: "", titel: "Keine", preisText: "" }, ...k.stufen].map((s) => (
                          <label className="kf-chip" key={s.key || "keine"} data-stufe={s.key || "keine"}>
                            <input
                              type="radio"
                              name={`extra-${k.key}`}
                              checked={(auswahl.extras[k.key] ?? "") === s.key}
                              onChange={() => {
                                const extras = { ...auswahl.extras };
                                if (s.key) extras[k.key] = s.key;
                                else delete extras[k.key];
                                setze({ extras });
                              }}
                            />
                            <span>{s.titel}{s.preisText ? ` · ${s.preisText}` : ""}</span>
                          </label>
                        ))}
                      </span>
                    </fieldset>
                  ) : k.preisText === "inklusive" ? (
                    <div className="kf-card" data-option={k.key} key={k.key} data-included>
                      <span className="kf-card__head">
                        <span className="kf-card__title">{k.titel}</span>
                        <span className="kf-card__price">inklusive</span>
                      </span>
                      <span className="kf-card__text">{k.erklaerung}</span>
                      <span className="kf-card__tip"><b>Tipp:</b> {k.tipp}</span>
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
                  ),
                )}
              </div>
            </section>
          ) : null}

          {aktuell.key === "abholung" ? (
            <section className="kf-step" aria-labelledby="kf-abholung">
              <h2 id="kf-abholung" className="kf-step__title">Holen und bringen wir dein Auto?</h2>
              <p className="kf-step__lead">In diesen neun Orten ist der Hol- und Bringservice kostenlos. {ABHOL_HINWEIS}.</p>
              <fieldset className="kf-options kf-options--places">
                <legend className="kf-legend">Abholung</legend>
                {[
                  { slug: "", name: "Ich bringe mein Auto selbst", preis: "" },
                  ...ABHOL_ORTE.map((o) => ({ slug: o.slug, name: o.name, preis: "kostenlos" })),
                  { slug: "andere", name: "Anderer Ort", preis: "Preis nach Entfernung" },
                ].map((o) => (
                  <label className="kf-place" key={o.slug || "selbst"} data-option={o.slug || "selbst"} data-checked={auswahl.abholung === o.slug || undefined}>
                    <input type="radio" name="abholung" checked={auswahl.abholung === o.slug} onChange={() => setze({ abholung: o.slug })} />
                    <span className="kf-place__name">{o.name}</span>
                    {o.preis ? <span className="kf-place__price">{o.preis}</span> : null}
                  </label>
                ))}
              </fieldset>
            </section>
          ) : null}

          {aktuell.key === "kontakt" ? (
            <form className="kf-step" aria-labelledby="kf-kontakt" onSubmit={absenden} noValidate>
              <h2 id="kf-kontakt" className="kf-step__title">Fast geschafft: Wie erreichen wir dich?</h2>
              <p className="kf-step__lead">Unverbindlich. Wir prüfen deine Angaben und melden uns mit Preis und Termin.</p>
              <div className="kf-fields">
                <label className="kf-field"><span>Name</span>
                  <input required minLength={2} maxLength={120} autoComplete="name" value={kontakt.name} onChange={(e) => setKontakt({ ...kontakt, name: e.target.value })} />
                </label>
                <label className="kf-field"><span>E-Mail</span>
                  <input required type="email" maxLength={200} autoComplete="email" value={kontakt.email} onChange={(e) => setKontakt({ ...kontakt, email: e.target.value })} />
                </label>
                <label className="kf-field"><span>Telefon (optional)</span>
                  <input type="tel" maxLength={40} autoComplete="tel" value={kontakt.telefon} onChange={(e) => setKontakt({ ...kontakt, telefon: e.target.value })} />
                </label>
                <label className="kf-field"><span>Wunschtag (Mo–Fr, optional)</span>
                  <input type="date" value={kontakt.wunschtag} onChange={(e) => setKontakt({ ...kontakt, wunschtag: e.target.value })} />
                </label>
                <label className="kf-field kf-field--wide"><span>Nachricht (optional)</span>
                  <textarea rows={3} maxLength={1500} value={kontakt.nachricht} onChange={(e) => setKontakt({ ...kontakt, nachricht: e.target.value })} />
                </label>
              </div>
              <label className="kf-consent">
                <input type="checkbox" checked={kontakt.datenschutz} onChange={(e) => setKontakt({ ...kontakt, datenschutz: e.target.checked })} />
                <span>Ich habe die <Link to="/datenschutz">Datenschutzerklärung</Link> gelesen. Meine Angaben werden nur für diese Anfrage verwendet.</span>
              </label>
              {fehler ? <p className="kf-error" role="alert">{fehler}</p> : null}
              <div className="kf-nav">
                <button type="button" className={ctaGhost} onClick={() => gehe(schritt - 1)}>Zurück</button>
                <button type="submit" className={ctaPrimary} disabled={sendet} data-senden>
                  {sendet ? "Wird gesendet …" : vorschau ? "Anfrage senden (Vorschau)" : "Anfrage senden"}
                </button>
              </div>
            </form>
          ) : (
            <>
              {fehler ? <p className="kf-error" role="alert">{fehler}</p> : null}
              <div className="kf-nav">
                {schritt > 0 ? <button type="button" className={ctaGhost} onClick={() => gehe(schritt - 1)}>Zurück</button> : <span />}
                <button type="button" className={ctaPrimary} onClick={weiter} data-weiter>Weiter</button>
              </div>
            </>
          )}
        </div>

        <aside className="kf-sum" aria-live="polite" aria-label="Dein Preis">
          <p className="kf-sum__label">{paket ? priceModel.packages[paket].label : "Einstieg ab Classic"}</p>
          <p className="kf-sum__price" data-laufender-preis={summe.preisText}>{summe.preisText}</p>
          <p className="kf-sum__time">{summe.dauerText ? `Dauer ${summe.dauerText}` : "Dauer nach Prüfung"}</p>
          {summe.zeilen.length ? (
            <ul className="kf-sum__lines">
              {summe.zeilen.map((z) => <li key={z.label}><span>{z.label}</span><span>{z.betrag}</span></li>)}
            </ul>
          ) : null}
          {summe.hinweise.map((h) => <p className="kf-sum__note" key={h}>{h}</p>)}
          <p className="kf-sum__note">Alle Preise in Euro inkl. MwSt., gerundet auf volle Euro.</p>
        </aside>
      </div>
    </div>
  );
}
