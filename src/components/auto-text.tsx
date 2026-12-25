import { useEffect, useId, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ctaGhost } from "@/components/ui";
import { AUTO_TEXT_MAX, leseAutoText, type AutoVorschlag } from "@/lib/auto-text";
import type { AngebotFahrzeug } from "@/lib/konfigurator-angebot.mjs";
import { erkenneFoto, holeKiStand } from "@/lib/website-ki.functions";

/** Foto im Browser verkleinern und neu speichern. Dabei fallen Standort und Kameradaten weg. */
async function verkleinert(datei: File): Promise<string> {
  const bild = await createImageBitmap(datei, { imageOrientation: "from-image" });
  const faktor = Math.min(1, 1024 / Math.max(bild.width, bild.height));
  const flaeche = document.createElement("canvas");
  flaeche.width = Math.round(bild.width * faktor);
  flaeche.height = Math.round(bild.height * faktor);
  flaeche.getContext("2d")!.drawImage(bild, 0, 0, flaeche.width, flaeche.height);
  bild.close();
  return flaeche.toDataURL("image/jpeg", 0.8).split(",")[1] ?? "";
}

type Uebernahme = Pick<AutoVorschlag, "marke" | "modell" | "baujahr" | "hinweise">;

/** Auto in eigenen Worten oder per Foto. Zeigt nur einen Vorschlag, übernommen wird erst nach dem Antippen. */
export function AutoText({ fahrzeuge, onUebernehmen }: { fahrzeuge: readonly AngebotFahrzeug[]; onUebernehmen: (vorschlag: Uebernahme) => void }) {
  const id = useId();
  const [offen, setOffen] = useState(false);
  const [text, setText] = useState("");
  const [vorschlag, setVorschlag] = useState<(AutoVorschlag & { foto?: true }) | null>(null);
  const [meldung, setMeldung] = useState("");
  const [foto, setFoto] = useState(false);
  const [zustimmung, setZustimmung] = useState(false);
  const [laeuft, setLaeuft] = useState(false);
  // Erst beim Aufklappen fragen wir, ob die Fotoerkennung eingeschaltet ist.
  useEffect(() => {
    if (!offen) return;
    let da = true;
    holeKiStand().then((stand) => { if (da) setFoto(stand.foto); }).catch(() => undefined);
    return () => { da = false; };
  }, [offen]);

  function lies() {
    const neu = leseAutoText(fahrzeuge, text);
    setVorschlag(neu.marke || neu.modell || neu.baujahr || Object.keys(neu.hinweise).length ? neu : null);
    setMeldung(neu.marke || neu.modell ? "" : "Marke und Modell haben wir nicht erkannt. Trag sie bitte unten ein.");
  }
  async function fotoGewaehlt(event: React.ChangeEvent<HTMLInputElement>) {
    const datei = event.target.files?.[0];
    event.target.value = "";
    if (!datei || laeuft) return;
    setLaeuft(true);
    setVorschlag(null);
    setMeldung("Wir sehen uns das Foto an.");
    try {
      const treffer = await erkenneFoto({ data: { bild: await verkleinert(datei), zustimmung: true } });
      setVorschlag(treffer ? { ...treffer, baujahr: "", hinweise: {}, fehlt: treffer.modell ? ["Baujahr"] : ["Modell", "Baujahr"], foto: true } : null);
      setMeldung(treffer ? "" : "Das Auto auf dem Foto haben wir nicht erkannt. Trag es bitte unten ein.");
    } catch {
      setMeldung("Das Foto konnten wir nicht lesen. Trag dein Auto bitte unten ein.");
    } finally {
      setLaeuft(false);
    }
  }
  const genannt = vorschlag ? Object.values(vorschlag.hinweise).flat() : [];
  return (
    <details className="kf-details kf-details--box kf-autotext" data-autotext onToggle={(e) => setOffen(e.currentTarget.open)}>
      <summary>Lieber in eigenen Worten beschreiben?</summary>
      <div className="kf-autotext__inhalt">
        <div className="kf-field">
          <label htmlFor={`${id}-text`}>Dein Auto in einem Satz</label>
          <textarea id={`${id}-text`} name="autotext" rows={3} maxLength={AUTO_TEXT_MAX} autoComplete="off" placeholder="z. B. VW Golf 7 Variant von 2018, Hundehaare im Kofferraum" aria-describedby={`${id}-hinweis`} value={text} onChange={(e) => { setText(e.target.value); setVorschlag(null); setMeldung(""); }} />
          <small id={`${id}-hinweis`} className="kf-field__hinweis">Der Text bleibt in deinem Browser. Kennzeichen und Fahrgestellnummer brauchen wir nicht.</small>
        </div>
        <button type="button" className={ctaGhost} disabled={!text.trim()} onClick={lies} data-autotext-lesen>Auslesen</button>
        {foto ? (
          <div className="kf-autotext__foto" data-autotext-foto>
            <label className="kf-place kf-place--stack" data-checked={zustimmung || undefined}>
              <input type="checkbox" checked={zustimmung} onChange={(e) => setZustimmung(e.target.checked)} />
              <span className="kf-place__name">Foto von Googles KI erkennen lassen</span>
              <span className="kf-place__price">Wir schicken das verkleinerte Foto dafür an Google (Gemini) und speichern es nicht. Bitte ohne Personen und ohne Kennzeichen. <Link to="/datenschutz">Mehr dazu</Link></span>
            </label>
            <label className="kf-field">Foto von deinem Auto<input type="file" accept="image/*" disabled={!zustimmung || laeuft} onChange={fotoGewaehlt} /></label>
          </div>
        ) : null}
        <div role="status" aria-live="polite">
          {meldung ? <p className="kf-assure">{meldung}</p> : null}
          {vorschlag ? (
            <div className="kf-assure" data-autotext-vorschlag>
              {vorschlag.marke || vorschlag.baujahr ? <p><b>{vorschlag.foto ? "Die KI vermutet: " : "Verstanden: "}{[vorschlag.marke, vorschlag.modell, vorschlag.baujahr && `Baujahr ${vorschlag.baujahr}`].filter(Boolean).join(", ")}</b></p> : null}
              {genannt.length ? <p>Zum Zustand: {genannt.join(", ")}. Daran erinnern wir dich bei der passenden Frage.</p> : null}
              {vorschlag.fehlt.length ? <p data-autotext-fehlt>Es fehlt noch: {vorschlag.fehlt.join(", ")}.</p> : null}
              <button type="button" className="kf-link" data-autotext-uebernehmen onClick={() => { onUebernehmen(vorschlag); setVorschlag(null); setMeldung("Übernommen. Bitte prüfe die Angaben unten."); }}>Stimmt, übernehmen</button>
            </div>
          ) : null}
        </div>
      </div>
    </details>
  );
}
