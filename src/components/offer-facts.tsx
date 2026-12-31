import { useRouterState } from "@tanstack/react-router";
import { money } from "@/lib/utils";
import type { ReactNode } from "react";
import {
  cities,
  aktivePakete,
  pickupShortSummary,
  pickupTierSummary,
  site,
  leasingFromPrice,
  leasingLimit,
  type City,
  type Package,
} from "@/data/site";
import {
  campaignQuery,
  locationText,
  packagePath,
  packagePrice,
  polishText,
  ratingText,
} from "@/data/offer-facts";

export function PackageLink({
  pack,
  regional,
  city,
  children,
  className = "underline",
  "aria-current": ariaCurrent,
}: {
  pack: Package;
  regional?: boolean;
  city?: City;
  children: ReactNode;
  className?: string;
  "aria-current"?: "page";
}) {
  const params = campaignQuery(useRouterState({ select: (s) => s.location.searchStr }));
  if (city) params.set("ort", city.slug);
  if (regional) params.set("standort", "lossburg");
  return (
    <a className={className} aria-current={ariaCurrent} href={packagePath(pack.id) + (params.size ? "?" + params : "")}>
      {children}
    </a>
  );
}

// Editorial cross-links between pickup pages. These groups do not set prices.
const relatedPlaces = [
  ["horb-am-neckar", "empfingen", "sulz-am-neckar", "voehringen"],
  ["dornstetten", "schopfloch", "freudenstadt", "baiersbronn"],
  ["lossburg", "alpirsbach", "dornhan", "freudenstadt"],
  ["nagold", "calw", "herrenberg"],
  ["boeblingen", "sindelfingen", "herrenberg"],
  ["tuebingen", "rottenburg-am-neckar", "reutlingen"],
  ["oberndorf-am-neckar", "rottweil", "balingen"],
];

export function CeramicFact({ place, className }: { place: string; className?: string }) {
  return (
    <p className={className}>
      <a className="underline" href="/leistungen/keramikversiegelung">
        Keramikversiegelung für {place} ab {money(packagePrice("keramik"))} €
      </a>{" "}
      · {polishText} Ceramic High End mit 3 bis 4 Jahren Standzeit gibt es ab {money(packagePrice("highend"))} €.
    </p>
  );
}

export function LeasingFact({ place, className }: { place: string; className?: string }) {
  return (
    <p className={className}>
      <a className="underline" href="/leistungen/leasingrueckgabe">
        Leasingaufbereitung mit Signature ab {leasingFromPrice} € für {place}
      </a>{" "}
      · {leasingLimit}
    </p>
  );
}

export function OfferFacts({ city, kurzeOrte }: { city?: City; kurzeOrte?: boolean }) {
  const related = city && relatedPlaces.find((group) => group.includes(city.slug));
  const place = city?.name ?? "Horb und Loßburg";
  const pickup = (
    <p>
      {/* Ortsseiten nennen den Abholpreis schon oben und bei den Fragen. */}
      {!city && (kurzeOrte ? pickupShortSummary() : pickupTierSummary() + ".")}{" "}
      <a className="underline" href="/abholservice">
        Abholorte und Kosten
      </a>
    </p>
  );
  const packages = (
      <p>
        {aktivePakete.map((p) => (
          <span key={p.id} className="block">
            <PackageLink city={city} pack={p}>
              {p.name} ab {money(p.price)} € für {place}
            </PackageLink>
          </span>
        ))}
        Kompakt {site.vatNote}{" "}
        <a className="underline" href="/preise">
          Preise aller Fahrzeugklassen
        </a>
      </p>
  );
  const facts = (
    <>
      {city && <h2 className="heading-3">Keramikversiegelung in {place}</h2>}
      <CeramicFact place={place} />
      {city && <h2 className="heading-3">Leasingaufbereitung für {place}</h2>}
      <LeasingFact place={place} />
      {related && (
        <p>
          Weitere Abholorte ·{" "}
          {cities
            .filter((c) => c.slug !== city.slug && related.includes(c.slug))
            .map((c) => (
              <a key={c.slug} className="mr-3 underline" href={`/abholservice/${c.slug}`}>
                {c.name}
              </a>
            ))}
        </p>
      )}
      <p>{locationText}</p>
      <p>
        {ratingText} ·{" "}
        <a className="underline" href={site.phoneHref}>
          {site.phoneDisplay}
        </a>{" "}
        · {site.hoursLabel} ·{" "}
        <a href="/kontakt" className="underline">
          Kontakt
        </a>
      </p>
    </>
  );
  if (city) return <div className="offer-facts leading-relaxed text-muted">{pickup}{packages}{facts}</div>;
  // Ortsseiten zeigen alles offen. Sonst sind nur die Pakete offen: Der volle Text mit allen Links steht im HTML.
  return (
    <>
      <div className="offer-facts offer-facts--pakete leading-relaxed text-muted">{packages}</div>
      <details className="home-disclosure">
        <summary>Abholorte, Standorte und Leistungen auf einen Blick</summary>
        <div className="offer-facts leading-relaxed text-muted">{pickup}{facts}</div>
      </details>
    </>
  );
}
