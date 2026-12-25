import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { campaignQuery } from "@/data/offer-facts";
import { leseWunsch, type KonfiguratorWunsch } from "@/lib/konfigurator-wunsch";

/**
 * Der eine Hauptweg der Webseite: Preis und Termin über den Konfigurator (Lars, 25.12.2026).
 * `wunsch` nimmt mit, was der Kunde gerade ansieht. Kampagnen-Kennungen aus Anzeigen bleiben erhalten.
 */
export function KonfiguratorCta({
  wunsch,
  className = "btn btn--solid",
  children = "Preis & Termin anfragen",
  ...rest
}: {
  wunsch?: KonfiguratorWunsch;
  className?: string;
  children?: ReactNode;
  onClick?: () => void;
  "aria-label"?: string;
  [data: `data-${string}`]: string | undefined;
}) {
  // Reine Zahlen als Zahl: Sonst setzt der Router Anführungszeichen um „utm_id=123“.
  const kampagne = Object.fromEntries(
    [...campaignQuery(useRouterState({ select: (s) => s.location.searchStr }))].map(([key, value]) => [key, String(Number(value)) === value ? Number(value) : value]),
  );
  // Route.useSearch() reicht auch ungeprüfte Werte aus der Adresse durch. Weiter geht nur, was es bei uns wirklich gibt.
  return (
    <Link to="/konfigurator" search={{ ...kampagne, ...leseWunsch({ ...wunsch }) }} className={className} {...rest}>
      {children}
    </Link>
  );
}
