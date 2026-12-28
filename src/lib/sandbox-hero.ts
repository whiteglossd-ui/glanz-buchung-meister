/**
 * Startbild der Unterseiten wie im Sandbox-Nachbau (Inhaberauftrag 15.12.2026):
 * ein dunkles Themenbild je Seitenthema. Die Zuordnung entspricht der Sandbox.
 * Das eigene Seitenfoto steht danach direkt unter dem Startbild.
 */
const HERO_BY_TOPIC: [RegExp, string][] = [
  [/keramik/, "drops-wide"],
  [/swirl|lackkorrektur|politur/, "hood-wide"],
  [/lackdicke/, "inspection"],
  [/leder/, "leather-wide"],
  [/innenraum|geruch|hundehaare/, "cockpit-wide"],
  [/scheinwerfer/, "headlight-wide"],
  [/folier|folie/, "chrome-curves"],
  [/dellen|hagel|smart-repair/, "inspection"],
  [/lackier/, "applicator"],
  [/leasing|verkauf/, "key"],
  [/abholservice|hol-und-bring/, "profile-wide"],
  [/preise|kosten|express/, "foamwash"],
  [/galerie|qualitaet/, "studio-wide"],
  [/luxus/, "taillight"],
  [/b2b/, "wheel-wide"],
  [/winter/, "foam-sq"],
  [/faq|kontakt|fahrzeug-zustand/, "glove-towel"],
  [/fahrzeugaufbereitung|leistungen/, "hood-wide"],
  [/freudenstadt|lossburg/, "studio-wide"],
  [/ratgeber/, "towels"],
];

/** Echte Breiten der Dateien (-800, -1600) und Höhe der großen Datei. */
const SIZES: Record<string, [number, number, number]> = {
  "drops-wide": [800, 1600, 900],
  "hood-wide": [800, 1600, 800],
  "inspection": [533, 1024, 1536],
  "leather-wide": [800, 1600, 900],
  "cockpit-wide": [800, 1600, 800],
  "headlight-wide": [800, 1600, 900],
  "chrome-curves": [800, 1600, 900],
  "applicator": [533, 1024, 1536],
  "key": [533, 1024, 1536],
  "profile-wide": [800, 1600, 681],
  "foamwash": [800, 1600, 817],
  "studio-wide": [800, 1600, 900],
  "taillight": [800, 1600, 800],
  "wheel-wide": [800, 1600, 900],
  "foam-sq": [800, 1254, 1254],
  "glove-towel": [533, 1024, 1536],
  "towels": [533, 1024, 1536],
};

export type SandboxHero = { src: string; srcSet: string; width: number; height: number; avif?: { src: string; srcSet: string } };

export function sandboxHeroImage(pathname: string): SandboxHero {
  const path = pathname.toLowerCase();
  const name = HERO_BY_TOPIC.find(([pattern]) => pattern.test(path))?.[1];
  if (!name) {
    return {
      src: "/media/hero-gloss-1080.webp",
      srcSet: "/media/hero-gloss-720.webp 720w, /media/hero-gloss-1080.webp 1080w, /media/hero-gloss-1600.webp 1600w",
      ...(path.startsWith("/pakete/") ? { avif: {
        src: "/media/hero-gloss-1080.avif",
        srcSet: "/media/hero-gloss-720.avif 720w, /media/hero-gloss-1080.avif 1080w, /media/hero-gloss-1600.avif 1600w",
      } } : {}),
      width: 1600,
      height: 900,
    };
  }
  const base = `/media/dark/gen/${name}`;
  const [small, large, height] = SIZES[name];
  return { src: `${base}-800.webp`, srcSet: `${base}-800.webp ${small}w, ${base}-1600.webp ${large}w`, width: large, height };
}

/** Vorlade-Hinweis für pageHead: das sichtbare Startbild statt des Fotos darunter. */
export function sandboxHeroPreload(pathname: string) {
  const hero = sandboxHeroImage(pathname);
  const image = hero.avif ?? hero;
  return { preloadImage: image.src, preloadSrcSet: image.srcSet, preloadSizes: "100vw", preloadType: hero.avif ? "image/avif" : "image/webp" };
}
