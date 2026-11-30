import { serializeJsonLd } from "@/lib/json-ld";

type HeadLike = { meta?: unknown[]; links?: unknown[]; scripts?: unknown[] };
type JsonLdScripts = Array<{ type: string; children: string }>;

/**
 * Attach a JSON-LD block to a route's head() result. TanStack Start renders
 * head scripts (with the SSR nonce) inside <head>, so structured data is
 * present in the raw HTML response instead of only after hydration.
 */
export function withJsonLd<T extends HeadLike>(
  head: T,
  jsonLd: unknown,
): Omit<T, "scripts"> & { scripts?: JsonLdScripts } {
  if (jsonLd === undefined) return head as Omit<T, "scripts"> & { scripts?: JsonLdScripts };
  return {
    ...head,
    scripts: [{ type: "application/ld+json", children: serializeJsonLd(jsonLd) }],
  } as Omit<T, "scripts"> & { scripts?: JsonLdScripts };
}
