import { definePlugin } from "nitro";
import { getAsset } from "#nitro/virtual/public-assets";
import { showcasePath, showcaseRange } from "../showcase-range.ts";

// Nitro bedient statische Dateien schon vor den regulären Server-Middlewares.
// Ausschließlich Bereichsanfragen für diesen öffentlichen Film abfangen.
export default definePlugin((app) => {
  const next = app.fetch;
  const asset = getAsset(showcasePath);
  const entryUrl = (globalThis as typeof globalThis & { __nitro_main__?: string }).__nitro_main__;
  if (!asset || !entryUrl) return;
  app.fetch = (request) => {
    if (request.method !== "GET" || !request.headers.has("range") ||
      new URL(request.url).pathname !== showcasePath) return next(request);
    return showcaseRange(request, asset, entryUrl).then((response) => response ?? next(request));
  };
});
