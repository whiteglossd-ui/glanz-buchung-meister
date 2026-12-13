import { useRouterState } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { PackageId } from "@/data/site";
import { site } from "@/data/site";
import { InquiryLoadBoundary } from "./inquiry-load-boundary";

const Configurator = lazy(() =>
  import("@/components/configurator").then((m) => ({ default: m.Configurator })),
);

function Skeleton() {
  return (
    <div className="gd-form min-h-[18rem]" role="status" aria-label="Buchungsformular wird geladen">
      <span className="sr-only">Buchungsformular wird geladen.</span>
      <div className="ga-fields flex flex-col justify-between gap-4 rounded-card border border-line bg-surface p-6">
        <div className="space-y-3">
          <div className="h-4 w-36 max-w-full rounded bg-white/10" />
          <div className="h-10 w-full rounded bg-white/5" />
          <div className="h-10 w-full rounded bg-white/5" />
        </div>
        <p className="text-sm text-muted">
          Lieber direkt sprechen?{" "}
          <a href={site.phoneHref} className="underline underline-offset-4">
            {site.phoneDisplay}
          </a>{" "}
          oder{" "}
          <a href={site.whatsapp} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
            WhatsApp
          </a>
          .
        </p>
      </div>
      <div className="ga-quote h-fit min-h-48 rounded-card border border-line bg-elevated p-6">
        <div className="h-4 w-28 max-w-full rounded bg-white/10" />
        <div className="mt-4 h-8 w-32 max-w-full rounded bg-white/10" />
      </div>
    </div>
  );
}

export function LazyConfigurator({
  eager = false,
  initialPackage,
  initialCity,
}: {
  eager?: boolean;
  initialPackage?: PackageId;
  initialCity?: string;
}) {
  const hash = useRouterState({ select: (s) => s.location.hash });
  const startRef = useRef<HTMLDivElement>(null);
  // URL fragments are absent on the server; keep the initial client render identical.
  const [ready, setReady] = useState(eager);

  useEffect(() => {
    if (eager || ["buchung", "termin"].includes(hash)) setReady(true);
  }, [eager, hash]);

  useEffect(() => {
    if (ready) return;
    const el = startRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setReady(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setReady(true);
          io.disconnect();
        }
      },
      { rootMargin: "240px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ready]);

  return (
    <div>
      {/* A jump to the following section must not load this form through a hidden placeholder tail. */}
      <div ref={startRef} data-inquiry-start="booking" className="h-px" aria-hidden="true" />
      <noscript>
        <style>{".lazy-configurator-js { display: none; }"}</style>
        <p className="mb-6 text-muted">
          Für deine Terminanfrage erreichst du uns telefonisch unter{" "}
          <a href={site.phoneHref} className="underline underline-offset-4">
            {site.phoneDisplay}
          </a>
          .
        </p>
      </noscript>
      <div className="lazy-configurator-js">
        {ready ? (
          <InquiryLoadBoundary>
            <Suspense fallback={<Skeleton />}>
              <Configurator initialPackage={initialPackage} initialCity={initialCity} />
            </Suspense>
          </InquiryLoadBoundary>
        ) : (
          <Skeleton />
        )}
      </div>
    </div>
  );
}
