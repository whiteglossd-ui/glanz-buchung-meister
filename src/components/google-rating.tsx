import { googleProfile, googleRating } from "@/data/google-profile";

const { ratingValue, bestRating, reviewCount } = googleRating;
const label = `${ratingValue.toLocaleString("de-DE")} von ${bestRating} · ${reviewCount} Google-Bewertungen`;

/** Das bestätigte Profil ist ohne JavaScript oder externe Abrufe erreichbar. */
export function GoogleRating() {
  return (
    <a
      id="bewertungen"
      className="hero__rating"
      href={googleProfile.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label} – Google-Unternehmensprofil öffnen`}
    >
      <span aria-hidden="true">★★★★★</span> {label}
    </a>
  );
}
