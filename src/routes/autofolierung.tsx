import { createFileRoute, redirect } from "@tanstack/react-router";
import { consolidatedPaths } from "@/lib/seo-policy";

/**
 * /autofolierung ist in /folierung aufgegangen. Der 301 hält bestehende Links und
 * Suchergebnisse auf die kanonische Seite.
 */
export const Route = createFileRoute("/autofolierung")({
  beforeLoad: () => {
    throw redirect({ href: consolidatedPaths["/autofolierung"], statusCode: 301 });
  },
});
