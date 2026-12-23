import { useId, type ReactNode } from "react";

/**
 * Abschnitt wie in der Sandbox (.sec): Kopf links (laufende Nummer oder eigene Kennzeile
 * plus Überschrift), Inhalt rechts. Ohne Überschrift steht nur der Inhalt in der rechten
 * Spalte (Einleitung unter dem Startbild). Stile: src/styles/sandbox-subsections.css.
 */
export function SbSection({
  id,
  title,
  kicker,
  wide = false,
  className = "",
  children,
}: {
  id?: string;
  title?: ReactNode;
  /** Eigene Kennzeile statt der laufenden Nummer. */
  kicker?: string;
  /** Inhalt über die volle Breite unter dem Kopf (Bildergalerien). */
  wide?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const headingId = useId();
  const classes = ["sb-sec", title ? "" : "sb-sec--intro", wide ? "sb-sec--wide" : "", kicker ? "sb-sec--kicker" : "", className]
    .filter(Boolean)
    .join(" ");
  return (
    <section id={id} className={classes} aria-labelledby={title ? headingId : undefined}>
      {title ? (
        <div className="sb-sec__h">
          {kicker ? <p className="kicker">{kicker}</p> : null}
          <h2 id={headingId}>{title}</h2>
        </div>
      ) : null}
      <div className="sb-sec__c">{children}</div>
    </section>
  );
}

/** Aufklappbarer Eintrag wie in der Sandbox (.acc): Frage links, Plus rechts. */
export function SbAccordion({ summary, open, children }: { summary: ReactNode; open?: boolean; children: ReactNode }) {
  return (
    <details className="sb-acc" open={open}>
      <summary>
        <span>{summary}</span>
        <i aria-hidden="true" />
      </summary>
      <div className="sb-acc__b">{children}</div>
    </details>
  );
}

/** Nummerierte Schrittliste wie in der Sandbox (.stps). */
export function SbSteps({
  steps,
  headingLevel = 3,
}: {
  steps: { n: string; title: ReactNode; text: ReactNode }[];
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <ol className="sb-steps">
      {steps.map((step) => (
        <li key={step.n}>
          <span className="sb-steps__n" aria-hidden="true">{step.n}</span>
          <Heading className="sb-steps__h">{step.title}</Heading>
          <p>{step.text}</p>
        </li>
      ))}
    </ol>
  );
}
