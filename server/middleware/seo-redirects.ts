import { consolidatedPaths, legacyHorbPath } from "../../src/lib/seo-policy.ts";

// Resolve both old spellings before the router normalizes a trailing slash
// with a separate 307. The destination never comes from request parameters.
export default function redirectLegacyHorb(
  event: { url: URL; req: { method: string } },
  next: () => unknown,
) {
  const { pathname } = event.url;
  if (pathname !== legacyHorbPath && pathname !== legacyHorbPath + "/") return next();
  if (event.req.method !== "GET" && event.req.method !== "HEAD") return next();
  return new Response(null, {
    status: 301,
    headers: { Location: consolidatedPaths[legacyHorbPath] },
  });
}
