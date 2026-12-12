/** A JS import failure cannot be treated as a successful module load. */
export function failedStylesheet(payload: unknown, base: Location | URL) {
  if (!(payload instanceof Error)) return;
  const match = /^Unable to preload CSS for (\S+)$/.exec(payload.message);
  if (!match) return;
  try {
    const url = new URL(match[1], base.href);
    if (url.origin === base.origin && /^\/assets\/.+\.css$/.test(url.pathname)) return url;
  } catch {
    // An unrecognized error belongs to the router's normal error handling.
  }
}

/**
 * Start sends the matched routes' full styles in the HTML. Vite still waits
 * for a second, external stylesheet before importing a lazy component.
 */
export function handlePreloadError(event: Event & { payload?: unknown }) {
  const url = failedStylesheet(event.payload, location);
  if (!url) return;
  event.preventDefault();

  // An initial route already has its styles. A later client navigation can
  // need a new stylesheet, so retry its failed link once without reloading or
  // losing the current hash, consent state or form input.
  const links = Array.from(document.querySelectorAll<HTMLLinkElement>("link[href]"))
    .filter((link) => link.href === url.href);
  if (links.some((link) => link.sheet || link.hasAttribute("data-css-retry"))) return;
  if (links.some((link) => link.rel === "preload" && link.as === "style") &&
      document.querySelector("style[data-tsr-inline-css]")) return;
  const failed = links.find((link) => link.rel === "stylesheet");
  if (!failed) return;
  const retry = failed.cloneNode() as HTMLLinkElement;
  retry.setAttribute("data-css-retry", "");
  failed.replaceWith(retry);
}
