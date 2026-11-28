import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { browserSmoothScrollEnv, controlSmoothScroll } from "@/lib/smooth-scroll";
import { bindAnchorNavigation } from "@/lib/anchor-scroll";

/** Lenis und Anker-Sprünge für die öffentliche Website; Admin und Login bleiben nativ. */
export function SmoothScroll() {
  const router = useRouter();
  useEffect(() => controlSmoothScroll(browserSmoothScrollEnv()), []);
  useEffect(() => bindAnchorNavigation(router), [router]);
  return null;
}
