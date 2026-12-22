import { useRouter } from "@tanstack/react-router";
import { photoAlts, photoAltScript } from "@/data/foto-alt";
import { PRICE_GLOBAL, priceOverrides } from "@/data/prices";

/**
 * Gibt dem Browser dieselben Preise und Bildbeschreibungen wie dem Server. Steht vor allen Modulen.
 * Ohne Abweichung vom eingebauten Stand entsteht kein Element.
 */
export function LivePricesScript() {
  const nonce = useRouter().options.ssr?.nonce;
  const overrides = priceOverrides();
  const alts = photoAlts();
  const code = [
    Object.keys(overrides).length ? `globalThis.${PRICE_GLOBAL}=${JSON.stringify(overrides)};` : "",
    Object.keys(alts).length ? photoAltScript(alts) : "",
  ].join("");
  if (!code) return null;
  return (
    <script
      nonce={nonce}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: code }}
    />
  );
}
