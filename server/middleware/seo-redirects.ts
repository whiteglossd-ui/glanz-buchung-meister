import { consolidatedPaths } from "../../src/lib/seo-policy.ts";

const permanent = (location: string) =>
  new Response(null, { status: 301, headers: { Location: location } });

// Permanent redirects before the router normalizes a trailing slash with a
// separate 307. Targets come only from consolidatedPaths or the request's own
// path without its trailing slashes, never from query parameters.
export default function seoRedirects(
  event: { url: URL; req: { method: string } },
  next: () => unknown,
) {
  if (event.req.method !== "GET" && event.req.method !== "HEAD") return next();
  const { pathname, search } = event.url;
  // "//host/" would become the protocol-relative URL "//host": never redirect it.
  if (pathname.startsWith("//")) return next();
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") || "/" : pathname;
  if (Object.hasOwn(consolidatedPaths, path)) {
    // Preserve Google Ads attribution on the two legacy ad paths only.
    return permanent(consolidatedPaths[path] + (path.startsWith("/horb/") ? search : ""));
  }
  // API routes keep their own handling of a trailing slash.
  if (path !== pathname && !path.startsWith("/api/")) return permanent(path + search);
  return next();
}
