import { useId, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ctaGhost } from "@/components/ui";
import { site } from "@/data/site";
import { HILFE_FRAGE_MAX, type HilfeEintrag } from "@/lib/hilfe";
import { frageHilfe } from "@/lib/website-ki.functions";
import "@/styles/hilfe.css";

type Antwort = Awaited<ReturnType<typeof frageHilfe>>;

/** Eigene Frage stellen. Angezeigt werden nur geprüfte Antworten aus den häufigen Fragen, Wort für Wort. */
export function HilfeFrage({ titel = "Stell deine Frage" }: { titel?: string }) {
  const id = useId();
  const [frage, setFrage] = useState("");
  const [antwort, setAntwort] = useState<Antwort | null>(null);
  const [offen, setOffen] = useState<HilfeEintrag | null>(null);
  const [status, setStatus] = useState<"bereit" | "sucht" | "fehler">("bereit");

  async function suche(event: React.FormEvent) {
    event.preventDefault();
    if (status === "sucht" || !frage.trim()) return;
    setStatus("sucht");
    setAntwort(null);
    setOffen(null);
    try {
      setAntwort(await frageHilfe({ data: { frage: frage.trim() } }));
      setStatus("bereit");
    } catch {
      setStatus("fehler");
    }
  }
  const treffer = antwort?.art === "antwort" ? antwort.eintraege[0] : offen;
  return (
    <section className="hilfe" aria-labelledby={`${id}-titel`} data-hilfe>
      <h2 id={`${id}-titel`} className="hilfe__titel">{titel}</h2>
      <form className="hilfe__form" onSubmit={suche}>
        <label className="sr-only" htmlFor={`${id}-feld`}>Deine Frage</label>
        <input
          id={`${id}-feld`}
          name="hilfe"
          type="text"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={HILFE_FRAGE_MAX}
          placeholder="z. B. Bekommt ihr Hundehaare raus?"
          aria-describedby={`${id}-hinweis`}
          value={frage}
          onChange={(e) => setFrage(e.target.value)}
        />
        <button type="submit" className={ctaGhost} aria-disabled={status === "sucht" || undefined}>{status === "sucht" ? "Sucht" : "Fragen"}</button>
      </form>
      <p id={`${id}-hinweis`} className="hilfe__klein">Automatische Hilfe, kein Mensch. Sie zeigt nur unsere geprüften Antworten. Passt keine, kann eine KI von Google beim Suchen helfen. Bitte gib keine persönlichen Daten ein. <Link to="/datenschutz">Mehr dazu</Link></p>
      <div role="status" aria-live="polite">
        {treffer ? (
          <div className="hilfe__antwort" data-hilfe-antwort>
            <p className="hilfe__frage">{treffer.q}</p>
            <p className="hilfe__text">{treffer.a}</p>
            {antwort?.ki ? <p className="hilfe__klein" data-hilfe-ki>Eine KI hat die passende Frage ausgesucht. Der Text ist von uns.</p> : null}
          </div>
        ) : null}
        {antwort?.art === "auswahl" && !offen ? (
          <div className="hilfe__antwort" data-hilfe-auswahl>
            <p className="hilfe__frage">Meinst du eine dieser Fragen?</p>
            <ul className="hilfe__liste">
              {antwort.eintraege.map((x) => <li key={x.q}><button type="button" onClick={() => setOffen(x)}>{x.q}</button></li>)}
            </ul>
          </div>
        ) : null}
        {antwort?.art === "unbekannt" ? <p className="hilfe__antwort" data-hilfe-unbekannt><b>Das weiß ich nicht.</b> Frag uns bitte direkt, wir antworten dir persönlich.</p> : null}
        {status === "fehler" ? <p className="hilfe__antwort" data-hilfe-fehler><b>Die Hilfe antwortet gerade nicht.</b> Frag uns bitte direkt.</p> : null}
      </div>
      {antwort || status === "fehler" ? (
        <p className="hilfe__wege">
          <a href={site.whatsappHref} target="_blank" rel="noopener">Per WhatsApp fragen<span className="sr-only"> (neuer Tab)</span></a>
          <a href={site.phoneHref}>{site.phoneDisplay}</a>
          <Link to="/konfigurator">Preis berechnen</Link>
        </p>
      ) : null}
    </section>
  );
}
