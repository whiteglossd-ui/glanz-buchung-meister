// A separate media version keeps cached posters and scroll frames in sync.
// Studiofahrt zur Fahrertür (15.12.2026): 136 Bilder, jedes ein Schlüsselbild.
const base = "/media/scroll-film/door-journey";
export const scrollFilm = {
  mobileQuery: "(max-width: 767px)",
  desktopVideo: `${base}/door-desktop-1280.mp4`,
  mobileVideo: `${base}/door-mobile-540.mp4`,
  desktopPoster: `${base}/poster-desktop-1280.webp`,
  desktopPosters: `${base}/poster-desktop-1280.webp 1280w`,
  mobilePoster: `${base}/poster-mobile-540.webp`,
  mobilePosters: `${base}/poster-mobile-540.webp 540w`,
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
    media: scrollFilm.mobileQuery,
    href: scrollFilm.mobilePoster,
  },
  {
    rel: "preload" as const,
    as: "image",
    type: "image/webp",
    fetchPriority: "high" as const,
    media: "(min-width: 768px)",
    href: scrollFilm.desktopPoster,
  },
];
