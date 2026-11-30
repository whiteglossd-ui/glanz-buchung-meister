import { site } from "@/data/site";

interface WhatsAppPhotoCtaProps {
  className?: string;
  headingLevel?: 2 | 3;
}

export function WhatsAppPhotoCta({ className = "", headingLevel = 2 }: WhatsAppPhotoCtaProps) {
  const Heading = headingLevel === 3 ? "h3" : "h2";
  const whatsappPhotoUrl = `${site.whatsappHref}&text=${encodeURIComponent("Hallo White-Gloss Detailing, ich möchte eine erste Einschätzung per Foto für mein Fahrzeug.")}`;

  return (
    <div
      className={`rounded-card border border-line bg-surface p-6 sm:p-8 relative overflow-hidden ${className}`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-400">
            Persönliche Beratung
          </div>
          <Heading className="heading-3 mt-3 text-xl sm:text-2xl">
            Erste Einschätzung per Foto
          </Heading>
          <p className="mt-3 text-sm sm:text-base text-muted leading-relaxed">
            Du bist unsicher, welches Paket dein Fahrzeug benötigt? Sende uns zwei bis drei
            aussagekräftige Fotos von Lack oder Innenraum per WhatsApp. Wir sehen uns die Aufnahmen an
            und empfehlen dir die passenden Arbeiten. Den verbindlichen Preis stimmen wir nach der
            Fahrzeugprüfung mit dir ab.
          </p>
          <div className="mt-4 flex flex-wrap gap-y-2 gap-x-6 text-xs text-subtle">
            <span>✓ Persönlicher Ansprechpartner</span>
            <span>✓ Unverbindliche erste Einschätzung</span>
            <span>✓ Empfehlung passend zum Fahrzeug</span>
          </div>
        </div>

        <div className="shrink-0 flex flex-col sm:flex-row md:flex-col gap-3">
          <a
            href={whatsappPhotoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn bg-emerald-700 hover:bg-emerald-600 text-white font-medium px-6 py-3.5 rounded-sm inline-flex items-center justify-center gap-2 shadow-lg transition-colors"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5"
              aria-hidden="true"
            >
              <path d="M7.9 20A9 9 0 1 0 4 16.1L3 21z" />
            </svg>
            <span>Beratung per WhatsApp</span>
          </a>
          <span className="text-center text-xs text-subtle">
            Direkter Kontakt: {site.phoneDisplay}
          </span>
        </div>
      </div>
    </div>
  );
}
