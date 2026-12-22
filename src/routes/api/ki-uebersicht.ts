import { createFileRoute } from "@tanstack/react-router";
import { priceOverrides } from "@/data/prices";
import { offerFiles } from "@/lib/offer-files";
import { webseiteLive } from "@/lib/webseite-live.server";

/**
 * `/llms.txt` (und mit `?voll` `/llms-full.txt`) mit den veröffentlichten Panel-Preisen.
 * 204 heißt: Es gelten die eingebauten Preise, die feste Datei stimmt und wird ausgeliefert.
 */
export const Route = createFileRoute("/api/ki-uebersicht")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const live = webseiteLive();
        if (!live || !Object.keys(priceOverrides()).length) return new Response(null, { status: 204 });
        const stand = new Date(live.publishedAt).toLocaleDateString("de-DE", {
          day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Berlin",
        });
        const [short, full] = offerFiles(stand);
        return new Response(new URL(request.url).searchParams.has("voll") ? full : short, {
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache" },
        });
      },
    },
  },
});
