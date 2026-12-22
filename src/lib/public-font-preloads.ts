// The public shell already preloads the regular body and light display faces.
// Home and package pages also use these weights during their initial layout.
export const sectionFontPreloads = ["barlow-300", "barlow-600", "barlow-500", "bc-400"].map(name => ({
  rel: "preload" as const,
  href: `/fonts/de-v1/${name}.woff2`,
  as: "font" as const,
  type: "font/woff2",
  crossOrigin: "anonymous" as const,
}));
