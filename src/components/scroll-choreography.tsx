import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { observePageMotion } from "@/lib/page-motion";
import "@/styles/page-motion.css";

/** Gleiches Verhalten auf beiden Startseiten und den öffentlichen Unterseiten. */
export function ScrollChoreography() {
  const pathname = useRouterState({ select: (s) => (s.resolvedLocation ?? s.location).pathname });
  useEffect(() => {
    const main = document.querySelector<HTMLElement>('[data-shell="public"] main');
    if (main) return observePageMotion(main);
  }, [pathname]);
  return null;
}
