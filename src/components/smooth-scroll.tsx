import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { bindAnchorNavigation } from "@/lib/anchor-scroll";

/** Mausrad und Touch bleiben nativ. Nur angeforderte Sprünge werden geführt. */
export function SmoothScroll() {
  const router = useRouter();
  useEffect(() => bindAnchorNavigation(router), [router]);
  return null;
}
