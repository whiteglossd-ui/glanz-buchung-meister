export function WorkshopFacts() {
  return (
    <section className="grid gap-8 border-t border-white/15 py-12 lg:grid-cols-[2fr_3fr] lg:gap-16 lg:py-16">
      <h2 className="max-w-[20ch] text-balance font-display text-4xl leading-tight tracking-tight sm:text-5xl">
        Warum White-Gloss Detailing in Horb am Neckar?
      </h2>
      <div className="min-w-0 max-w-[68ch] space-y-5 leading-relaxed">
        <p>
          Du hast einen Ansprechpartner für die vereinbarten Arbeiten und bekommst eine Rechnung.
          Auf Wunsch holen wir dein Auto ab und bringen es zurück. In unserer Werkstatt im
          Arnistal 27 in Horb am Neckar prüfen wir jedes Fahrzeug einzeln unter Prüflicht.
        </p>
        <details className="faq">
          <summary>Welche Arbeiten übernehmen wir selbst?</summary>
          <p>
            Wir reinigen den Innenraum, je nach Material auch mit Dampf, und pflegen das Leder.
            Vor einer Politur messen wir die Lackdicke. Je nach Zustand und Paket kommen eine
            mehrstufige Lackkorrektur und eine Keramikversiegelung infrage.
          </p>
          <a className="inline-flex min-h-11 items-center underline underline-offset-4" href="/preise">
            Pakete und Preise vergleichen
          </a>
        </details>
        <details className="faq">
          <summary>Wann kommt ein Partnerbetrieb dazu?</summary>
          <p>
            Dellenentfernung, Folierung, Lackierarbeiten und Smart Repair stimmen wir mit
            spezialisierten Partnerbetrieben ab. Bei matten Scheinwerfern organisieren wir die
            Prüfung und bei Bedarf den Austausch über einen Meisterbetrieb. An Fahrzeugen im
            Straßenverkehr schleifen, polieren oder versiegeln wir keine Scheinwerferabdeckungen.
          </p>
          <a className="inline-flex min-h-11 items-center underline underline-offset-4" href="/leistungen">
            Alle Leistungen ansehen
          </a>
        </details>
        <details className="faq">
          <summary>Wo und wann können wir dein Fahrzeug abholen?</summary>
          <p>
            Wir vereinbaren Ort, Kosten und Uhrzeit der Übergabe mit dir. Nach vorheriger
            Absprache sind Termine und Abholungen auch außerhalb der Werkstattzeiten und am
            Wochenende möglich.
          </p>
          <a className="inline-flex min-h-11 items-center underline underline-offset-4" href="/abholservice">
            Abholorte und Kosten prüfen
          </a>
        </details>
      </div>
    </section>
  );
}
