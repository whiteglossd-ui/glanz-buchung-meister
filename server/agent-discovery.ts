/**
 * Agent discovery for the homepage.
 *
 * - `Link` header (RFC 8288) points agents at /llms.txt and at the Markdown
 *   representation of the homepage.
 * - A request that asks for `text/markdown` (and not for HTML) receives
 *   /llms.txt as `text/markdown` instead of Start's 406 JSON answer.
 */
export const AGENT_LINK_HEADER =
  '</llms.txt>; rel="describedby"; type="text/plain", </>; rel="alternate"; type="text/markdown"';

const MARKDOWN_PATHS = new Set(["/", "/index.md"]);

export function wantsMarkdown(accept: string | null | undefined): boolean {
  const value = (accept ?? "").toLowerCase();
  return /(?:^|,)\s*text\/markdown\b/.test(value) && !/(?:^|,)\s*text\/html\b/.test(value);
}

export function markdownResponse(
  pathname: string,
  method: string,
  accept: string | null | undefined,
  markdown: string,
): Response | undefined {
  if (method !== "GET" && method !== "HEAD") return undefined;
  if (!MARKDOWN_PATHS.has(pathname)) return undefined;
  if (pathname === "/" && !wantsMarkdown(accept)) return undefined;
  return new Response(method === "HEAD" ? null : markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "no-cache",
      Vary: "Accept",
      Link: AGENT_LINK_HEADER,
      "X-Robots-Tag": "noindex",
    },
  });
}

type HeaderBag = { set: (name: string, value: string) => void; get?: (name: string) => string | null };

/** Adds the discovery Link header and `Vary: Accept` to the HTML homepage. */
export function addHomepageLinkHeader(pathname: string, result: unknown): void {
  if (pathname !== "/" || !result || typeof result !== "object") return;
  const headers = (result as { headers?: HeaderBag }).headers;
  if (typeof headers?.set !== "function") return;
  headers.set("Link", AGENT_LINK_HEADER);
  const vary = headers.get?.("vary") ?? "";
  if (!/\baccept\b(?!-)/i.test(vary)) headers.set("Vary", vary ? `${vary}, Accept` : "Accept");
}
