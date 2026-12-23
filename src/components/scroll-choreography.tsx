import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { observePageMotion } from "@/lib/page-motion";
import { observeReveals, splitWords } from "@/lib/page-reveal";
import "@/styles/page-motion.css";

/** Gleiches Verhalten auf beiden Startseiten und den öffentlichen Unterseiten. */
export function ScrollChoreography() {
  const pathname = useRouterState({ select: (s) => (s.resolvedLocation ?? s.location).pathname });
  useEffect(() => {
    const main = document.querySelector<HTMLElement>('[data-shell="public"] main');
    if (!main) return;
    const stops = [observePageMotion(main, splitWords), observeReveals(main)];
    return () => stops.forEach((stop) => stop?.());
  }, [pathname]);
  return null;
}
