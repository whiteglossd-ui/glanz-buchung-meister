import type { City } from "../data/site.ts";

/**
 * Canonical city landing URL (Betreiberauftrag SEO 30.11.2026):
 * /fahrzeugaufbereitung-[ort]. The old /abholservice/[ort] answers with a 301.
 */
export function cityPath(city: Pick<City, "slug">): string {
  return `/fahrzeugaufbereitung-${city.slug}`;
}
