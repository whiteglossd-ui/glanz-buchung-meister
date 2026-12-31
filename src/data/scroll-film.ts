// A separate media version keeps cached posters and scroll frames in sync.
// Drei Autos, Titan und Rubin (30.12.2026): 145 Bilder bei 24 fps, jedes ein Schlüsselbild.
// Die Scheinwerfer gehen kurz an, während der Rahmen bildfüllend wird (31.12.2026). Neuer Dateiname, damit kein alter Film im Zwischenspeicher bleibt.
const base = "/media/scroll-film/ruby";
export const scrollFilm = {
  mobileQuery: "(max-width: 767px)",
  desktopVideo: `${base}/scroll-1600-licht.mp4`,
  mobileVideo: `${base}/scroll-mobile-720-licht.mp4`,
  // Erstes Handybild mit Licht. Es blendet ein, während der Rahmen bildfüllend wird.
  mobileLight: `${base}/licht-mobile.webp`,
  desktopPoster: `${base}/scroll-poster.webp`,
  desktopPosters: `${base}/scroll-poster.webp 1600w`,
  mobilePoster: `${base}/scroll-poster-mobile.webp`,
  mobilePosters: `${base}/scroll-poster-mobile.webp 720w`,
};

// Startseite (Sandbox-Aufbau 15.12.2026): Das Standbild im Hero ist das erste große Bild.
// Das erste Filmbild dient als Poster, "still" ersetzt den Film bei reduzierter Bewegung.
export const homeHero = {
  mobileQuery: scrollFilm.mobileQuery,
  desktop: `${base}/intro-start.webp`,
  mobile: `${base}/intro-start-828.webp`,
  still: `${base}/intro-end.webp`,
  intro: `${base}/intro-1920.mp4`,
  introWebm: `${base}/intro-1920.webm`,
  introMobile: `${base}/intro-960.mp4`,
};

// Die Startseite lädt vor der ersten Scrollbewegung nur das passende Standbild.
// Keep the media-qualified head hints and the visible hero <picture> in exact agreement.
export const darkMobilePoster = scrollFilm.mobilePoster;
export const scrollFilmPreloads = [
  {
    rel: "preload" as const,
    as: "image",
    type: "image/webp",
    fetchPriority: "high" as const,
    media: homeHero.mobileQuery,
    href: homeHero.mobile,
  },
  {
    rel: "preload" as const,
    as: "image",
    type: "image/webp",
    fetchPriority: "high" as const,
    media: "(min-width: 768px)",
    href: homeHero.desktop,
  },
];
