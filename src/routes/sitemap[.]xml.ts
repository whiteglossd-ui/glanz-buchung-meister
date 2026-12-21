import { createFileRoute } from "@tanstack/react-router";
import staticXml from "@/data/sitemap-static.xml?raw";
import { site } from "@/data/site";
import { filterIndexableSitemap } from "@/lib/seo-policy";
import { createSitemapResponder, loadPublishedSitemapBlogs, loadPublishedSitemapPages } from "@/lib/sitemap.server";
import { appendFassungSitemap, fassungSitemapPaths, sharedFassungReader } from "@/lib/fassung.server";

// Etappe 3: Pfade aus der veröffentlichten Fassung (heute keine, V10-Gate zu). Seitenaufrufe warten nie auf das Panel.
async function respondWithFassung() {
  const reader = sharedFassungReader();
  void reader.maybeRefresh();
  const paths = fassungSitemapPaths(reader.current());
  const response = await respond();
  if (!paths.length || response.status !== 200) return response;
  return new Response(appendFassungSitemap(await response.text(), paths, site.origin), {
    status: response.status,
    headers: response.headers,
  });
}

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

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => respondWithFassung(),
      HEAD: async () => {
        const response = await respondWithFassung();
        return new Response(null, { status: response.status, headers: response.headers });
      },
    },
  },
});

