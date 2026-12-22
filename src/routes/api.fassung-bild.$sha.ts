import { createFileRoute } from "@tanstack/react-router";

// Etappe 7: Fotos aus der veröffentlichten Panel-Fassung, von der Webseite selbst ausgeliefert (nie direkt vom Panel).
// Nur Bytes, die beim Abholen geprüft wurden (Prüfsumme, Dateikopf, Größe). Probe-Fotos nur im isolierten Prüfserver.
async function respond(request: Request, sha: string) {
  const { fassungBildResponse, sharedFassungReader } = await import("@/lib/fassung.server");
  let entry = sharedFassungReader().photo(sha);
  if (!entry) {
    const { probeErlaubt } = await import("@/lib/konfigurator.server");
    if (probeErlaubt(process.env)) {
      const { probeFoto } = await import("@/lib/fassung-probe.server");
      entry = probeFoto(sha);
    }
  }
  return fassungBildResponse(sha, entry, request.method);
}

export const Route = createFileRoute("/api/fassung-bild/$sha")({
  server: {
    handlers: {
      GET: ({ request, params }) => respond(request, params.sha),
      HEAD: ({ request, params }) => respond(request, params.sha),
    },
  },
});
