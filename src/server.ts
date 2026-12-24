import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";
import { applySecurityHeaders } from "../server/security-headers";
import { webseiteLiveReady } from "./lib/webseite-live.server";
import { istBesuch, websiteKi } from "./lib/website-ki.server";

// The installed Start entry hook preserves its normal request/context handling.
// Apply CSP to the renderer's response headers, including SSR 404 responses:
// h3 does not merge separately staged response headers into non-2xx responses.
const start = createStartHandler((context) => {
  applySecurityHeaders((name, value) => context.responseHeaders.set(name, value), {
    allowFraming: !import.meta.env.PROD,
    hsts: import.meta.env.PROD,
    nonce: context.router.options.ssr?.nonce,
  });
  return defaultStreamHandler(context);
});

// Zuerst die im Panel veröffentlichten Preise, dann die Seite. Ohne Veröffentlichung ändert sich nichts.
const fetch: typeof start = async (...args) => {
  if (istBesuch(args[0])) websiteKi().zaehle("besuch");
  await webseiteLiveReady();
  return start(...args);
};

export default { fetch };
