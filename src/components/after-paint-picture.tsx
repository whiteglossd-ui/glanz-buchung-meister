import { useEffect, useState, type ReactNode } from "react";

// Leeres 1×1-GIF: gültige Bildquelle ohne zusätzliche Anfrage.
const blankPixel = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

/**
 * Handys laden Fotos unterhalb des ersten Bildschirms erst, wenn die Seite steht. Mit `loading="lazy"`
 * allein holen Browser sie schon vorher, weil sie knapp unter dem Bildrand liegen.
 * Ohne JavaScript greift die Regel nicht, dann lädt das Foto wie gewohnt.
 * Das <img> behält seine echte Adresse und seinen Alternativtext im HTML, damit Suchmaschinen sie finden.
 */
export function AfterPaintPicture({ children }: { children: ReactNode }) {
  const [painted, setPainted] = useState(false);
  useEffect(() => setPainted(true), []);
  return (
    <picture className="after-paint">
      {!painted && <source media="(max-width: 767px) and (scripting: enabled)" srcSet={blankPixel} />}
      {children}
    </picture>
  );
}
