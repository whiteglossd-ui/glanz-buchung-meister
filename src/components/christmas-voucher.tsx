import { heroText } from "@/components/hero-text";
import { useEffect, useState } from "react";
import { site } from "@/data/site";
import { isChristmasVoucherActive } from "@/lib/christmas-voucher-period";

export function ChristmasVoucher() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(isChristmasVoucherActive(Date.now()));
  }, []);
  if (!visible) return null;
  const message =
    "Hallo White-Gloss, ich möchte zu Weihnachten eine Fahrzeugaufbereitung verschenken. Welche Gutscheinmöglichkeiten gibt es?";
  return (
    <aside className="mt-8 border-t border-line pt-6" aria-label="Weihnachtsgutschein">
      <p className="label">Zu Weihnachten</p>
      <h3 className="h3 mt-2">{heroText("Verschenke eine Fahrzeugaufbereitung.")}</h3>
      <p className="muted my-3">
        Frag Lars nach einem Gutschein. Betrag und Übergabe klärt ihr persönlich.
      </p>
      <a
        className="btn btn--line btn--sm"
        href={site.whatsappHref + "&text=" + encodeURIComponent(message)}
        target="_blank"
        rel="noopener noreferrer"
      >
        Gutschein per WhatsApp anfragen
      </a>{" "}
      <a className="tlink" href={site.phoneHref}>
        Lieber anrufen
      </a>
    </aside>
  );
}
