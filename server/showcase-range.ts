import { openAsBlob } from "node:fs";
import type { PublicAsset } from "nitro/types";
import { REVALIDATE_CACHE_CONTROL } from "./cache-policy.ts";

export const showcasePath = "/videos/white-gloss-showcase.mp4";

// Kleine Abschnitte halten den ersten Metadatenabruf kurz. Der Browser kann
// ab dem nächsten Byte weiterlesen oder direkt zu einer anderen Stelle springen.
const chunk = 512 * 1024;

export async function showcaseRange(
  request: Request,
  asset: PublicAsset,
  entryUrl: string,
): Promise<Response | undefined> {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get("range") ?? "");
  if (!match || !(match[1] || match[2])) return;
  const { size, etag } = asset;
  const modified = new Date(asset.mtime).toUTCString();
  const validator = request.headers.get("if-range");
  if (validator && validator !== etag && validator !== modified) return;
  if (request.headers.has("if-none-match") || request.headers.has("if-modified-since")) return;

  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1)
    : match[1] ? Math.min(start + chunk - 1, size - 1) : size - 1;
  if (start > end || start >= size) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  // Nur der fest im Build hinterlegte Pfad wird geöffnet.
  const source = await openAsBlob(new URL(asset.path, entryUrl));
  if (source.size !== size) throw new Error("Die Größe des Kundenfilms stimmt nicht mit dem Build überein.");
  return new Response(source.slice(start, end + 1), {
    status: 206,
    headers: {
      "Accept-Ranges": "bytes",
      "Content-Type": asset.type,
      "Content-Length": String(end - start + 1),
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Cache-Control": REVALIDATE_CACHE_CONTROL,
      "Last-Modified": modified,
      ETag: etag,
    },
  });
}
