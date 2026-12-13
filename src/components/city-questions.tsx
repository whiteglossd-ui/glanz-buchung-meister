import { ChevronDown } from "lucide-react";

export function CityQuestions({ questions }: { questions: readonly { q: string; a: string }[] }) {
  return (
    <div className="editorial-faq mt-6 max-w-3xl">
      {questions.map(({ q, a }) => (
        <details key={q}>
          <summary>
            {q}
            <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
          </summary>
          <p className="leading-relaxed text-muted">{a}</p>
        </details>
      ))}
    </div>
  );
}
