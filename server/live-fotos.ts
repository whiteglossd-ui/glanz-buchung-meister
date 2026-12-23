type Handler = (request: Request) => Response | Promise<Response>;
type Datei = { bytes: Uint8Array<ArrayBuffer>; type: string; etag: string };

/** Gefüllt von `src/lib/webseite-fotos.server.ts`. */
const REGISTER = Symbol.for("white-gloss.webseite-fotos");
const register = () => (globalThis as unknown as Record<symbol, Map<string, Datei> | undefined>)[REGISTER];

/**
 * Liefert ein im Panel ausgetauschtes Foto unter der Adresse des eingebauten aus. Kopfzeilen wie bei der festen Datei,
 * nur kürzer zwischengespeichert. Ohne Austausch läuft jede Anfrage unverändert weiter.
 */
export function withLiveFotos(next: Handler, files = register): Handler {
  return async (request) => {
    if (request.method !== "GET" && request.method !== "HEAD") return next(request);
    const { pathname } = new URL(request.url);
    const file = pathname.startsWith("/media/") ? files()?.get(pathname) : undefined;
    if (!file) return next(request);
    const original = await next(new Request(request.url, { method: "HEAD" }));
    const headers = new Headers(original.headers);
    for (const name of ["content-encoding", "last-modified", "content-range"]) headers.delete(name);
    headers.set("content-type", file.type);
    headers.set("etag", file.etag);
    headers.set("cache-control", "public, max-age=300, must-revalidate");
    if (request.headers.get("if-none-match")?.split(",").some((tag) => tag.trim().replace(/^W\//, "") === file.etag)) {
      headers.delete("content-length");
      return new Response(null, { status: 304, headers });
    }
    headers.set("content-length", String(file.bytes.byteLength));
    return new Response(request.method === "HEAD" ? null : file.bytes, { headers });
  };
}
