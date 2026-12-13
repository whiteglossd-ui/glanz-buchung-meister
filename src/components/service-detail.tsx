import { heroText } from "@/components/hero-text";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

/** Native disclosure. The complete copy remains available in the server HTML. */
export function ServiceDetail({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group mt-5 border-y border-line">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium text-fg [&::-webkit-details-marker]:hidden">
        <span>{heroText(title)}</span>
        <ChevronDown className="size-5 shrink-0 group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="max-w-prose space-y-4 pb-5 leading-relaxed text-muted">{children}</div>
    </details>
  );
}
