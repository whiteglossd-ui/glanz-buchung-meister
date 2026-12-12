import { TriangleAlert } from "lucide-react";

/** A real route error must never publish an exception or an asset URL as page copy. */
export function AppErrorComponent() {
  return (
    <main id="main-content" className="min-h-dvh bg-bg text-fg">
      <meta name="robots" content="noindex,follow" />
      <section
        data-nosnippet=""
        className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center"
      >
        <span className="text-danger" aria-hidden="true">
          <TriangleAlert className="size-10" strokeWidth={2} />
        </span>
        <h1 className="font-display text-2xl tracking-tight">Seite vorübergehend nicht verfügbar</h1>
        <p className="max-w-md text-sm text-muted">Bitte lade die Seite erneut.</p>
        <button
          type="button"
          className="inline-flex min-h-11 items-center rounded-sm bg-accent px-5 text-sm font-medium text-accent-fg"
          onClick={() => window.location.reload()}
        >
          Erneut laden
        </button>
        <a className="inline-flex min-h-11 items-center underline" href="/">Zur Startseite</a>
      </section>
    </main>
  );
}
