import { createFileRoute } from "@tanstack/react-router";
import { KEINE_INHALTE, panelInhalte } from "@/data/panel-inhalte";
import { priceOverrides } from "@/data/prices";
import { offerFiles } from "@/lib/offer-files";
import { webseiteStand } from "@/lib/webseite-live.server";

/**
 * `/llms.txt` (und mit `?voll` `/llms-full.txt`) mit den veröffentlichten Panel-Preisen.
 * 204 heißt: Es gelten die eingebauten Preise, die feste Datei stimmt und wird ausgeliefert.
 */
export const Route = createFileRoute("/api/ki-uebersicht")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const zeitpunkt = webseiteStand();
        if (!zeitpunkt || (!Object.keys(priceOverrides()).length && panelInhalte() === KEINE_INHALTE)) return new Response(null, { status: 204 });
        const stand = new Date(zeitpunkt).toLocaleDateString("de-DE", {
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
