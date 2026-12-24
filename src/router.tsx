import { createRouter } from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { createScriptNonce } from "../server/security-headers";
import { NotFoundComponent } from "@/components/not-found";
import { AppErrorComponent } from "@/lib/error-component";
import { handlePreloadError } from "@/lib/preload-recovery";
import { keepScrollOnFirstRender } from "@/lib/start-scroll";
import { routeTree } from "./routeTree.gen";

// Install before the router starts loading its first lazy route, not in an effect.
if (typeof window !== "undefined") {
  window.addEventListener("vite:preloadError", handlePreloadError);
}

const prepareRequestNonce = createIsomorphicFn()
  .server(() => {
    if (!import.meta.env.PROD) return undefined;
    return createScriptNonce();
  })
  .client(() => undefined);

export function getRouter() {
  return keepScrollOnFirstRender(createRouter({
    routeTree,
    defaultErrorComponent: AppErrorComponent,
    defaultNotFoundComponent: NotFoundComponent,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 30_000,
    // In-page anchors scroll through src/lib/anchor-scroll.ts (smooth, header
    // offset from CSS, correction after lazy sections mount).
    defaultHashScrollIntoView: false,
    // Start, React's stream renderer and client hydration share this nonce.
    ssr: { nonce: prepareRequestNonce() },
  }));
}
