import { useState } from "react";
import { lossburgAddressLabel, lossburgLocation } from "@/data/home-location";
import { site } from "@/data/site";
import { ctaGhost, ctaPrimary } from "@/components/ui";

const horb = {
  street: site.street as string,
  postalCode: site.postalCode as string,
  city: site.city as string,
  label: `Büro und Fahrzeugannahme in ${site.city}`,
  maps: site.mapsGoogle,
  embed: site.mapsGoogleEmbed,
};
const lossburgQuery = encodeURIComponent(lossburgAddressLabel);
const lossburg: typeof horb = {
  street: lossburgLocation.street,
  postalCode: lossburgLocation.postalCode,
  city: lossburgLocation.name,
  label: `Werkstatt in ${lossburgLocation.name} ab ${lossburgLocation.opening}`,
  maps: `https://www.google.com/maps/search/?api=1&query=${lossburgQuery}`,
  embed: `https://www.google.com/maps?q=${lossburgQuery}&hl=de&z=16&output=embed`,
};

export function WorkshopMap({ className = "", location = "horb" }: { className?: string; location?: "horb" | "lossburg" }) {
  const place = location === "lossburg" ? lossburg : horb;
  const [live, setLive] = useState(false);
  const title = `Google Maps: ${place.street}, ${place.postalCode} ${place.city}`;

  return (
    <figure className={`min-w-0 ${className}`}>
      <div className="workshop-map">
        {live ? (
          <iframe
            title={title}
            src={place.embed}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            className="relative block w-full cursor-pointer text-left"
            onClick={() => setLive(true)}
          >
            <span className="flex min-h-[18rem] flex-col items-center justify-center gap-3 px-6 pb-28 pt-8 text-center sm:min-h-[26rem]">
              <span className="text-2xl text-fg">{place.label}</span>
              <span className="text-sm text-muted">
                {place.street} · {place.postalCode} {place.city}
              </span>
            </span>
            <span className="absolute inset-x-0 bottom-0 flex items-end justify-center bg-gradient-to-t from-bg via-bg/70 to-transparent pb-6 pt-16">
              <span className={`${ctaPrimary} mx-3 min-w-0 whitespace-normal text-center`}>
                Google Maps laden – dabei werden Daten an Google übertragen
              </span>
            </span>
          </button>
        )}
      </div>
      <figcaption className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          {place.street}, {place.postalCode} {place.city} · {site.region}
          <span className="mt-1 block text-xs text-subtle">
            Die Karte lädt Google Maps erst nach einem Klick. Danach kannst du zoomen und eine
            Route legen – auch auf dem Handy.
          </span>
        </p>
        <div className="flex flex-wrap gap-2">
          <a
            href={place.maps}
            className={ctaPrimary}
            target="_blank"
            rel="noopener noreferrer"
          >
            Google Maps
          </a>
          <a href={site.phoneHref} className={ctaGhost}>
            Anrufen
          </a>
        </div>
      </figcaption>
    </figure>
  );
}
