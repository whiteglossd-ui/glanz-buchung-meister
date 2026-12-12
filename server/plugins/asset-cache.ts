import { definePlugin } from "nitro";
import { responseCacheControl } from "../cache-policy";

// Nitro serves static files before the regular security headers middleware.
// Apply the same policy to actual responses, including conditional requests.
export default definePlugin((app) => {
  app.hooks.hook("response", (response, event) => {
    const { pathname } = new URL(event.req.url);
    if (!pathname.startsWith("/assets/")) return;
    const value = responseCacheControl({
      pathname,
      method: event.req.method,
      status: response.status,
      contentType: response.headers.get("content-type") ?? "",
      existing: response.headers.get("cache-control") ?? "",
      hasSetCookie: response.headers.has("set-cookie"),
    });
    if (value) response.headers.set("Cache-Control", value);
  });
});
