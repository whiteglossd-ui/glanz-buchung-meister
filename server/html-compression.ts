import { Duplex } from "node:stream";
import { constants, createBrotliCompress } from "node:zlib";

// Prefer Brotli when the client gives it the same weight as gzip. Explicit
// exclusions take precedence over a wildcard, including an explicit q=0.
function htmlEncoding(accept: string): "br" | "gzip" | undefined {
  const qualities = new Map<string, number>();
  for (const item of accept.toLowerCase().split(",")) {
    const [encoding, parameter] = item.trim().split(/\s*;\s*/);
    const quality = parameter === undefined ? 1 : Number(parameter.replace(/^q=/, ""));
    qualities.set(encoding, Number.isFinite(quality) && quality >= 0 && quality <= 1 ? quality : 0);
  }
  const fallback = qualities.get("*") ?? 0;
  const br = qualities.get("br") ?? fallback;
  const gzip = qualities.get("gzip") ?? fallback;
  if (Math.max(br, gzip) < (qualities.get("identity") ?? 0)) return undefined;
  if (br > 0 && br >= gzip) return "br";
  return gzip > 0 ? "gzip" : undefined;
}

export function compressHtml(response: Response, accept: string): Response {
  if (!response.body || response.headers.has("content-encoding")) return response;
  const headers = new Headers(response.headers);
  const vary = headers.get("vary")?.toLowerCase().split(/\s*,\s*/) ?? [];
  if (!vary.includes("*") && !vary.includes("accept-encoding")) headers.append("vary", "Accept-Encoding");
  const encoding = htmlEncoding(accept);
  let body: ReadableStream<Uint8Array> = response.body;
  if (encoding) {
    // Limit per-request CPU on the Node host while streaming the complete SSR
    // document, including its response-specific CSP nonce and bootstrap.
    const compressor = encoding === "br"
      ? Duplex.toWeb(createBrotliCompress({ params: {
          [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_TEXT,
          [constants.BROTLI_PARAM_QUALITY]: 5,
        } }))
      : new CompressionStream("gzip");
    body = body.pipeThrough(compressor as ReadableWritablePair<Uint8Array, Uint8Array>);
    headers.set("content-encoding", encoding);
    headers.delete("content-length");
  }
  return new Response(body, { status: response.status, statusText: response.statusText, headers });
}
