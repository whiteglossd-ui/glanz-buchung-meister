import { workshopFaqs } from "@/data/home-copy";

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
        {workshopFaqs.map(({ q, a, href, label }) => (
          <details className="faq" key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
            <a className="inline-flex min-h-11 items-center underline underline-offset-4" href={href}>
              {label}
            </a>
          </details>
        ))}
      </div>
    </section>
  );
}
