/**
 * Agent discovery and Markdown representations.
 *
 * - `Link` header (RFC 8288) points agents at /llms.txt and at the Markdown
 *   representation of the requested page.
 * - A request that asks for `text/markdown` (and not for HTML) receives
 *   Markdown instead of Start's 406 JSON answer: /llms.txt for the homepage,
 *   the converted <main> content for every other public page.
 */
import { htmlToMarkdown, mainHtml } from "./html-to-markdown.ts";

export const SITE_ORIGIN = "https://white-gloss.de";
export const AGENT_LINK_HEADER =
  '</llms.txt>; rel="describedby"; type="text/plain", </>; rel="alternate"; type="text/markdown"';

const PRIVATE_PATH = /^\/(?:admin|login|auftragsstatus|danke|api|auth|_serverFn|__grok)(?:\/|$)/;

/** Public page paths that have an HTML page and therefore a Markdown representation. */
export function isMarkdownPagePath(pathname: string): boolean {
  if (PRIVATE_PATH.test(pathname)) return false;
  const last = pathname.slice(pathname.lastIndexOf("/") + 1);
  return !last.includes(".");
}

export function agentLinkHeader(pathname: string): string {
  if (pathname === "/") return AGENT_LINK_HEADER;
  return `</llms.txt>; rel="describedby"; type="text/plain", <${pathname}>; rel="alternate"; type="text/markdown"`;
}

export function wantsMarkdown(accept: string | null | undefined): boolean {
  const value = (accept ?? "").toLowerCase();
  return /(?:^|,)\s*text\/markdown\b/.test(value) && !/(?:^|,)\s*text\/html\b/.test(value);
}

function markdownHeaders(pathname: string): Record<string, string> {
  return {
    "Content-Type": "text/markdown; charset=utf-8",
    "Cache-Control": "no-cache",
    Vary: "Accept",
    Link: agentLinkHeader(pathname),
    "X-Robots-Tag": "noindex",
  };
}

/** Homepage (and /index.md): /llms.txt as Markdown. */
export function markdownResponse(
  pathname: string,
  method: string,
  accept: string | null | undefined,
  markdown: string,
): Response | undefined {
  if (method !== "GET" && method !== "HEAD") return undefined;
  if (pathname !== "/" && pathname !== "/index.md") return undefined;
  if (pathname === "/" && !wantsMarkdown(accept)) return undefined;
  return new Response(method === "HEAD" ? null : markdown, { status: 200, headers: markdownHeaders("/") });
}

/** Whether this request should be rendered as HTML and returned as Markdown. */
export function wantsPageMarkdown(pathname: string, method: string, accept: string | null | undefined): boolean {
  return (method === "GET" || method === "HEAD") && pathname !== "/" &&
    isMarkdownPagePath(pathname) && wantsMarkdown(accept);
}

/** Converts a successful server-rendered HTML page into a Markdown response. */
export async function pageMarkdownResponse(
  result: unknown,
  pathname: string,
  method: string,
): Promise<Response | undefined> {
  // srvx and h3 can use their own Response classes: check the shape, not the class.
  const page = result as { status?: number; headers?: Headers; text?: () => Promise<string> } | null;
  if (!page || typeof page.text !== "function" || typeof page.headers?.get !== "function") return undefined;
  if (page.status !== 200) return undefined;
  if (!(page.headers.get("content-type") ?? "").includes("text/html")) return undefined;
  const main = mainHtml(await page.text());
  if (main === undefined) return undefined;
  const markdown = htmlToMarkdown(main, SITE_ORIGIN + pathname) +
    `\n---\nQuelle: ${SITE_ORIGIN}${pathname} · Überblick: ${SITE_ORIGIN}/llms.txt\n`;
  return new Response(method === "HEAD" ? null : markdown, { status: 200, headers: markdownHeaders(pathname) });
}

type HeaderBag = { set: (name: string, value: string) => void; get?: (name: string) => string | null };

/** Adds the discovery Link header and `Vary: Accept` to public HTML pages. */
export function addAgentLinkHeader(pathname: string, result: unknown): void {
  if (!isMarkdownPagePath(pathname) || !result || typeof result !== "object") return;
  const headers = (result as { headers?: HeaderBag }).headers;
  if (typeof headers?.set !== "function") return;
  if (!(headers.get?.("content-type") ?? "").includes("text/html")) return;
  headers.set("Link", agentLinkHeader(pathname));
  const vary = headers.get?.("vary") ?? "";
  if (!/\baccept\b(?!-)/i.test(vary)) headers.set("Vary", vary ? `${vary}, Accept` : "Accept");
}
