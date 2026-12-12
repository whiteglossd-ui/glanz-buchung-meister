export const IMMUTABLE_ASSET_CACHE_CONTROL = "public, max-age=31536000, immutable";
export const REVALIDATE_CACHE_CONTROL = "no-cache";
/** Fixed media and font URLs are revalidated after one hour. */
export const STATIC_MEDIA_CACHE_CONTROL =
  "public, max-age=3600, must-revalidate";
export const DISCOVERY_CACHE_CONTROL = "public, max-age=86400";

/** Only Vite's content-hashed build output can safely outlive a deployment. */
export function responseCacheControl({
  pathname,
  contentType = "",
  existing = "",
  method = "GET",
  status = 200,
  hasSetCookie = false,
}: {
  pathname: string;
  contentType?: string;
  existing?: string;
  method?: string;
  status?: number;
  hasSetCookie?: boolean;
}): string | undefined {
  if (pathname === "/auftragsstatus" || pathname === "/danke") return "private, no-store";
  // Drafts, authenticated server functions and revocable media must never be
  // retained by a shared cache, including error responses or pre-existing TTLs.
  if (/^\/(?:admin|_serverFn|api\/(?:auth|studio-media(?:-upload)?))(?:\/|$)/.test(pathname))
    return "private, no-store";
  if (/(?:^|,)\s*(?:private|no-store|no-cache)(?:\s|=|,|$)/i.test(existing)) {
    return undefined;
  }
  if (hasSetCookie) return "private, no-store";
  if (status >= 400 && (contentType.includes("text/html") || pathname.startsWith("/assets/"))) {
    return "no-store";
  }
  if (!/^(?:GET|HEAD)$/i.test(method) || status < 200 || (status >= 300 && status !== 304)) return undefined;
  if (contentType.includes("text/html") || pathname.endsWith(".html")) return REVALIDATE_CACHE_CONTROL;
  if (
    /^\/assets\/.+-[\w-]{8}\.(?:js|css|avif|webp|woff2?|png|jpe?g|svg|webm|mp4|ico|gif)$/i.test(pathname)
  ) {
    return IMMUTABLE_ASSET_CACHE_CONTROL;
  }
  if (/\.(?:avif|webp|woff2?|png|jpe?g|svg|webm|mp4|ico|gif)$/i.test(pathname)) {
    return STATIC_MEDIA_CACHE_CONTROL;
  }
  if (/\.(?:js|css|webmanifest)$/i.test(pathname)) {
    return REVALIDATE_CACHE_CONTROL;
  }
  if (/\.(?:xml|txt)$/i.test(pathname)) return DISCOVERY_CACHE_CONTROL;
  return undefined;
}

