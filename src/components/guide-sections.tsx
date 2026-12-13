import type { Article } from "@/data/ratgeber";

export function GuideSections({ sections }: { sections: Article["sections"] }) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {sections.map(({ heading, paragraphs }, i) => (
        <details key={i} className="group">
          <summary
            id={`abschnitt-${i + 1}`}
            className="min-h-11 cursor-pointer list-none scroll-mt-28 py-5"
          >
            <h2 className="flex items-center justify-between gap-5 font-display text-2xl">
              <span className="min-w-0 [overflow-wrap:anywhere]">{heading}</span>
              <span className="shrink-0 group-open:rotate-45" aria-hidden="true">
                +
              </span>
            </h2>
          </summary>
          <div className="space-y-4 pb-6">
            {paragraphs.map((text, index) => (
              <p key={index} className="whitespace-pre-line leading-relaxed text-muted">
                {text}
              </p>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}
