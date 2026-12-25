import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { observePageMotion } from "@/lib/page-motion";
import { observeReveals, splitWords } from "@/lib/page-reveal";
import "@/styles/page-motion.css";

/** Gleiches Verhalten auf beiden Startseiten und den öffentlichen Unterseiten. */
export function ScrollChoreography() {
  const pathname = useRouterState({ select: (s) => (s.resolvedLocation ?? s.location).pathname });
  useEffect(() => {
    // Dekorative Hintergründe unter dem ersten Bildschirm laden erst nach dem Titelbild (sandbox-edition.css).
    const zeigen = () => document.documentElement.setAttribute("data-wg-atmo", "");
    if (document.readyState === "complete") return zeigen();
    window.addEventListener("load", zeigen, { once: true });
    return () => window.removeEventListener("load", zeigen);
  }, []);
  useEffect(() => {
    const main = document.querySelector<HTMLElement>('[data-shell="public"] main');
    if (!main) return;
    // Eigene Aufgabe nach dem Start: So blockiert das Einrichten auf langsamen Handys keine Eingabe.
    let stops: ((() => void) | undefined)[] = [];
    const timer = window.setTimeout(() => {
      stops = [observePageMotion(main, splitWords), observeReveals(main)];
    });
    return () => {
      window.clearTimeout(timer);
      stops.forEach((stop) => stop?.());
    };
  }, [pathname]);
  return null;
}
