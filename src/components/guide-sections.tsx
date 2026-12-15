import type { Article } from "@/data/ratgeber";

export function GuideSections({ sections }: { sections: Article["sections"] }) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {sections.map(({ heading, paragraphs }, i) => (
        <details key={i} className="group">
          <summary
            id={`abschnitt-${i + 1}`}
            className="guide-sum flex min-h-11 cursor-pointer list-none items-center justify-between gap-5 scroll-mt-28 py-5"
          >
            <h2 className="min-w-0 font-display text-2xl [overflow-wrap:anywhere]">{heading}</h2>
            {/* Plus-Zeichen neben der Überschrift, damit es nicht im Überschriftentext steht. */}
            <span className="guide-sum__i" aria-hidden="true" />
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
