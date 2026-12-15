import { heroText } from "@/components/hero-text";
import { site } from "@/data/site";
import { IconMessage } from "./icons";
import { ctaPrimary } from "./ui";

interface WhatsAppPhotoCtaProps {
  className?: string;
  headingLevel?: 2 | 3;
  children?: string;
}

export const whatsappPhotoUrl = `${site.whatsappHref}&text=${encodeURIComponent(
  "Hallo White-Gloss Detailing, ich möchte eine erste Einschätzung per Foto für mein Fahrzeug.",
)}`;

export function WhatsAppPhotoCta({
  className = "",
  headingLevel = 2,
  children,
}: WhatsAppPhotoCtaProps) {
  const Heading = headingLevel === 3 ? "h3" : "h2";
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-6 rounded-card border border-line bg-surface p-5 sm:p-8 ${className}`}
    >
      <div className="min-w-0 max-w-2xl flex-[1_1_24rem]">
        <Heading className="heading-3">{heroText("Erste Einschätzung per Foto")}</Heading>
        <p className="mt-3 text-muted">
          {children ??
            "Zeig uns das ganze Bauteil und die Stelle aus der Nähe. Den Preis klären wir nach der Prüfung am Auto."}
        </p>
      </div>
      <div className="flex min-w-0 max-w-full flex-col">
        <a
          href={whatsappPhotoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`${ctaPrimary} photo-advice-action`}
        >
          <IconMessage className="size-5 shrink-0" aria-hidden="true" />
          <span>Beratung per WhatsApp</span>
        </a>
        <a
          href={site.phoneHref}
          className="inline-flex min-h-11 flex-wrap items-center justify-center gap-x-1 text-sm text-muted underline underline-offset-4"
        >
          Anrufen <span>{site.phoneDisplay}</span>
        </a>
      </div>
    </div>
  );
}
