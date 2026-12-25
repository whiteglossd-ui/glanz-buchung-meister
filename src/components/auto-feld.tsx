import { useId, useRef, useState } from "react";

export type AutoOption = { wert: string };

/**
 * Geführtes Feld für Marke, Modell und Baujahr (Lars, 25.12.2026): antippen, suchen, auswählen. Getippt wird nur, was
 * nicht in der Liste steht. Bedienung nach dem ARIA-Muster „Combobox“: Pfeiltasten, Eingabe, Escape, Tippen.
 */
export function AutoFeld({ feld, wert, optionen, hinweis, leer, onWert, onGewaehlt, ...eingabe }: {
  feld: { id: string; name: string; "aria-invalid": true | undefined; "aria-describedby": string | undefined };
  wert: string;
  /** Vorschläge passend zur bisherigen Eingabe. */
  optionen: AutoOption[];
  /** Steht unter der Liste, damit niemand hängen bleibt. */
  hinweis: string;
  /** Steht statt der Liste, wenn nichts passt. */
  leer?: string;
  onWert: (wert: string) => void;
  /** Nach dem Antippen eines Vorschlags geht es im nächsten Feld weiter. */
  onGewaehlt: (wert: string) => void;
} & Pick<React.InputHTMLAttributes<HTMLInputElement>, "placeholder" | "maxLength" | "inputMode">) {
  const liste = useId();
  const [offen, setOffen] = useState(false);
  const [aktiv, setAktiv] = useState(-1);
  const box = useRef<HTMLUListElement>(null);
  // Steht der einzige Treffer schon im Feld, gibt es nichts mehr zu wählen.
  const fertig = optionen.length === 1 && optionen[0].wert.toLowerCase() === wert.trim().toLowerCase();
  const zeigt = offen && optionen.length > 0 && !fertig;
  const waehle = (option: AutoOption) => { onWert(option.wert); setOffen(false); setAktiv(-1); onGewaehlt(option.wert); };
  const gehe = (index: number) => {
    setOffen(true);
    setAktiv(index);
    box.current?.children[index]?.scrollIntoView({ block: "nearest" });
  };
  return (
    <div className="kf-auswahl">
      <input
        {...feld}
        {...eingabe}
        required
        autoComplete="off"
        autoCapitalize="words"
        spellCheck={false}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={zeigt}
        aria-controls={liste}
        aria-activedescendant={zeigt && aktiv >= 0 ? `${liste}-${aktiv}` : undefined}
        value={wert}
        onChange={(e) => { onWert(e.target.value); setOffen(true); setAktiv(-1); }}
        onFocus={() => setOffen(true)}
        onClick={() => setOffen(true)}
        onBlur={() => { setOffen(false); setAktiv(-1); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            if (!optionen.length) return;
            e.preventDefault();
            const n = optionen.length;
            gehe(e.key === "ArrowDown" ? (aktiv + 1) % n : (aktiv <= 0 ? n : aktiv) - 1);
          } else if (e.key === "Enter" && zeigt && optionen[aktiv]) {
            e.preventDefault();
            waehle(optionen[aktiv]);
          } else if (e.key === "Escape" && zeigt) {
            e.preventDefault();
            setOffen(false);
          }
        }}
      />
      {optionen.length ? <span className="kf-auswahl__pfeil" aria-hidden="true" /> : null}
      <div className="kf-auswahl__box" hidden={!zeigt} onMouseDown={(e) => e.preventDefault()}>
        <ul ref={box} id={liste} role="listbox" aria-label={`Vorschläge: ${feld.name === "marke" ? "Marke" : feld.name === "modell" ? "Modell" : "Baujahr"}`} data-auswahl={feld.name}>
          {zeigt && optionen.map((option, i) => (
            <li key={option.wert} id={`${liste}-${i}`} role="option" aria-selected={i === aktiv} data-option-wert={option.wert} onClick={() => waehle(option)}>
              {option.wert}
            </li>
          ))}
        </ul>
        <p className="kf-auswahl__hinweis">{hinweis}</p>
      </div>
      {leer && wert.trim() && !optionen.length ? <small className="kf-field__hinweis">{leer}</small> : null}
    </div>
  );
}
