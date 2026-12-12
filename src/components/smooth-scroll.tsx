import { useEffect } from "react";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { browserSmoothScrollEnv, controlSmoothScroll } from "@/lib/smooth-scroll";
import { isHomepageRoute } from "@/lib/deferred-bootstrap";
import { bindAnchorNavigation } from "@/lib/anchor-scroll";

/** Startseiten scrollen nativ. Anker und Fokusführung bleiben überall aktiv. */
export function SmoothScroll() {
  const router = useRouter();
  const native = useRouterState({
    select: (state) => isHomepageRoute((state.resolvedLocation ?? state.location).pathname.replace(/\/$/, "") || "/"),
  });
  useEffect(() => {
    if (!native) return controlSmoothScroll(browserSmoothScrollEnv());
  }, [native]);
  useEffect(() => bindAnchorNavigation(router), [router]);
  return null;
}
