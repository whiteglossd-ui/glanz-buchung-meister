type Handler = (request: Request) => Response | Promise<Response>;

const FILES: Record<string, string> = {
  "/llms.txt": "/api/ki-uebersicht",
  "/llms-full.txt": "/api/ki-uebersicht?voll",
};

/** Text mit veröffentlichten Panel-Preisen, sonst `undefined` (dann gilt die feste Datei). */
export async function liveLlms(handle: Handler, url: string, file = "/llms.txt"): Promise<Response | undefined> {
  try {
    const response = await handle(new Request(new URL(FILES[file], url)));
    return response.status === 200 ? response : undefined;
  } catch {
    return undefined;
  }
}

/** Nitro liefert feste Dateien vor allen Middlewares aus. Deshalb hier vorher abfangen. */
export function withLiveLlms(next: Handler): Handler {
  return async (request) => {
    if (request.method !== "GET" && request.method !== "HEAD") return next(request);
    const { pathname } = new URL(request.url);
    if (!Object.hasOwn(FILES, pathname)) return next(request);
    const live = await liveLlms(next, request.url, pathname);
    if (!live) return next(request);
    return request.method === "HEAD" ? new Response(null, { headers: live.headers }) : live;
  };
}
