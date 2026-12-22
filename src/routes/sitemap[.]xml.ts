import { createFileRoute } from "@tanstack/react-router";
import staticXml from "@/data/sitemap-static.xml?raw";
import { site } from "@/data/site";
import { filterIndexableSitemap } from "@/lib/seo-policy";
import { createSitemapResponder, loadPublishedSitemapBlogs, loadPublishedSitemapPages } from "@/lib/sitemap.server";

const respond = createSitemapResponder({
  staticXml: filterIndexableSitemap(staticXml),
  origin: site.origin,
  loadPublished: async () => {
    const { getSql } = await import("@/lib/db");
    return loadPublishedSitemapBlogs(await getSql());
  },
  loadPublishedPages: async () => {
    const { getSql } = await import("@/lib/db");
    return loadPublishedSitemapPages(await getSql());
  },
  onFallback: () => console.warn("[sitemap] CMS unavailable; serving the static sitemap."),
});

// Etappe 7 (O-3/4-2): Pfade aus der Live-Fassung des Panels (heute nur /konfigurator).
// Ohne Live-Fassung (V10-Gate zu) bleibt die Antwort dieselbe, byte-gleich. Fehler hier ändern nichts an der Sitemap.
async function withFassung(pending: Promise<Response>) {
  const response = await pending;
  try {
    const { fassungSitemapResponse, sharedFassungReader } = await import("@/lib/fassung.server");
    const reader = sharedFassungReader();
    void reader.maybeRefresh();
    return await fassungSitemapResponse(response, reader.current(), site.origin);
  } catch {
    return response;
  }
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => withFassung(respond()),
      HEAD: async () => {
        const response = await withFassung(respond());
        return new Response(null, { status: response.status, headers: response.headers });
      },
    },
  },
});

