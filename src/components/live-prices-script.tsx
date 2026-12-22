import { useRouter } from "@tanstack/react-router";
import { PRICE_GLOBAL, priceOverrides } from "@/data/prices";

/**
 * Gibt dem Browser dieselben Preise, mit denen der Server die Seite gebaut hat. Steht vor allen Modulen.
 * Ohne Abweichung vom eingebauten Stand entsteht kein Element.
 */
export function LivePricesScript() {
  const nonce = useRouter().options.ssr?.nonce;
  const overrides = priceOverrides();
  if (!Object.keys(overrides).length) return null;
  return (
    <script
      nonce={nonce}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: `globalThis.${PRICE_GLOBAL}=${JSON.stringify(overrides)}` }}
    />
  );
}
