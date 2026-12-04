import type { SlotPhoto } from "@/components/partner-landing";

/** Visible subjects of the illustrative photos, independent of the service shown. */
export const atmosphereSubjects = {
  "profile-wide": "Schwarzes Coupé im Seitenprofil auf spiegelndem Boden",
  "studio-wide": "Dunkles Fahrzeug unter einer schmalen Lichtleiste",
  "chrome-curves": "Lichtstreifen auf Kotflügel und Außenspiegel",
  "hood-wide": "Dachlinie und Motorhaube eines schwarzen Coupés im Streiflicht",
  "wheel-wide": "Nahaufnahme einer dunklen Mehrspeichenfelge",
  "drops-wide": "Wassertropfen auf dem Lack unterhalb des Außenspiegels",
  "headlight-wide": "Frontscheinwerfer mit Wassertropfen auf dem Gehäuse",
  "leather-wide": "Dunkler Autositz mit rautenförmiger Steppung",
  "polish-sq": "Poliermaschine auf einer dunklen Lackfläche",
  inspection: "Längliche Lichtreflexe auf einer schwarzen Fahrzeugtür",
  applicator: "Ein Pflegepad gleitet über eine dunkle Lackfläche",
  taillight: "Rotes Rücklicht an einem dunklen Fahrzeugheck",
} as const;

export function atmosphere(name: keyof typeof atmosphereSubjects, width = 1600, height = 900): SlotPhoto {
  const base = `/media/dark/gen/${name}`;
  // The "-800" file is 800 px on its longer side.
  const small = Math.round((width * 800) / Math.max(width, height));
  return {
    src: `${base}-800.webp`,
    srcSet: `${base}-800.webp ${small}w, ${base}-1600.webp ${width}w`,
    alt: atmosphereSubjects[name],
    width,
    height,
  };
}

/** Dent in light paint, seen under raking light (illustrative). */
export const dentPhoto: SlotPhoto = {
  src: "/media/dellen-800.webp",
  srcSet: "/media/dellen-480.webp 480w, /media/dellen-800.webp 800w, /media/dellen-1200.webp 1200w",
  alt: "Delle im hellen Autolack, im Streiflicht gut sichtbar",
  width: 1200,
  height: 800,
};
