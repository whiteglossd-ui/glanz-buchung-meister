/**
 * Startbild der Unterseiten wie im Sandbox-Nachbau (Inhaberauftrag 15.12.2026):
 * ein dunkles Themenbild je Seitenthema. Die Zuordnung entspricht der Sandbox.
 * Das eigene Seitenfoto steht danach direkt unter dem Startbild.
 */
/**
 * Jede Seite hat ihr eigenes Motiv (Inhaberauftrag 01.01.2027: nicht überall das gleiche Foto).
 * Nur Querformate und Quadrate; Hochformate wirken bildschirmbreit unscharf.
 */
const HERO_BY_PATH: Record<string, string> = {
  "/pakete/classic": "foamwash",
  "/pakete/signature": "hood-wide",
  "/pakete/ceramic": "drops-wide",
  "/pakete/high-end": "chrome-curves",
  "/konfigurator": "studio-wide",
  "/preise": "foam-sq",
  "/express": "foamwash",
  "/leistungen": "chrome-curves",
  "/leistungen/fahrzeugaufbereitung": "hood-wide",
  "/leistungen/innenraumreinigung": "cockpit-wide",
  "/leistungen/lackkorrektur": "polish-sq",
  "/leistungen/lackdickenmessung": "profile-wide",
  "/leistungen/keramikversiegelung": "beads-sq",
  "/leistungen/lederpflege": "leather-wide",
  "/leistungen/leasingrueckgabe": "studio-wide",
  "/leistungen/lederreparatur": "foam-sq",
  "/leistungen/geruchsneutralisation": "wheel-wide",
  "/leistungen/scheinwerferaufbereitung": "headlight-wide",
  "/luxusfahrzeuge": "taillight",
  "/b2b": "wheel-wide",
  "/qualitaet": "polish-sq",
  "/galerie": "studio-wide",
  "/faq": "cockpit-wide",
  "/kontakt": "profile-wide",
  "/fahrzeug-zustand": "headlight-wide",
  "/folierung-smart-repair": "chrome-curves",
  "/ratgeber": "beads-sq",
  "/ratgeber/fahrzeugaufbereitung-kosten": "wheel-wide",
  "/ratgeber/hundehaare-aus-dem-auto-entfernen": "leather-wide",
  "/ratgeber/auto-vor-dem-verkauf-aufbereiten": "profile-wide",
  "/ratgeber/auto-im-winter-waschen": "foam-sq",
  "/ratgeber/auto-folieren-lassen": "studio-wide",
  "/ratgeber/folieren-oder-lackieren": "chrome-curves",
  "/ratgeber/autofolie-pflegen": "taillight",
  "/ratgeber/hagelschaden-was-tun": "drops-wide",
  "/ratgeber/keramikversiegelung-kosten": "beads-sq",
  "/ratgeber/keramikversiegelung-langzeitschutz": "drops-wide",
  "/ratgeber/lackkorrektur-swirls": "polish-sq",
  "/ratgeber/innenraumreinigung-gerueche": "cockpit-wide",
  "/ratgeber/hol-und-bringservice": "taillight",
  "/ratgeber/leasingrueckgabe-checkliste": "headlight-wide",
  "/ratgeber/keramikversiegelung-pflege": "foamwash",
  "/ratgeber/lackkorrektur-swirls-kratzer-politur": "hood-wide",
  "/ratgeber/innenraumreinigung-komplettguide-auto": "leather-wide",
  "/ratgeber/smart-repair-oder-lackkorrektur": "wheel-wide",
  "/ratgeber/leasingrueckgabe-aufbereitung-vermeiden-mehrkosten": "profile-wide",
  "/ratgeber/fahrzeugaufbereitung-horb-am-neckar": "studio-wide",
  "/ratgeber/keramikversiegelung-lackvorbereitung-pflege": "polish-sq",
};

/** Ortsseiten wechseln reihum, damit benachbarte Orte nie dasselbe Bild zeigen. */
const PICKUP_HEROES = [
  "profile-wide", "chrome-curves", "taillight", "hood-wide", "wheel-wide",
  "studio-wide", "headlight-wide", "beads-sq", "foamwash", "drops-wide",
];
const PICKUP_SLUGS = [
  "horb-am-neckar", "nagold", "rottenburg-am-neckar", "freudenstadt", "lossburg", "alpirsbach", "baiersbronn",
  "bad-rippoldsau-schapbach", "eutingen-im-gaeu", "glatten", "groembach", "pfalzgrafenweiler", "seewald",
  "waldachtal", "woernersberg", "oberndorf-am-neckar", "herrenberg", "tuebingen", "calw", "balingen",
  "rottweil", "boeblingen", "reutlingen", "sindelfingen", "sulz-am-neckar", "empfingen", "voehringen",
  "dornhan", "dornstetten", "schopfloch",
];

/** Für neue Seiten ohne eigenen Eintrag: Motiv nach Thema. */
const HERO_BY_TOPIC: [RegExp, string][] = [
  [/keramik/, "drops-wide"],
  [/lackkorrektur|politur/, "hood-wide"],
  [/leder/, "leather-wide"],
  [/innenraum|geruch/, "cockpit-wide"],
  [/folie|folier/, "chrome-curves"],
  [/abholservice/, "profile-wide"],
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
  "beads-sq": [800, 1254, 1254],
  "polish-sq": [800, 1254, 1254],
  "glove-towel": [533, 1024, 1536],
  "towels": [533, 1024, 1536],
};

export type SandboxHero = { src: string; srcSet: string; width: number; height: number };

export function sandboxHeroImage(pathname: string): SandboxHero {
  const path = pathname.toLowerCase();
  const town = PICKUP_SLUGS.indexOf(path.replace(/^\/abholservice\//, ""));
  const name =
    HERO_BY_PATH[path] ??
    (path.startsWith("/abholservice/") && town >= 0 ? PICKUP_HEROES[town % PICKUP_HEROES.length] : undefined) ??
    HERO_BY_TOPIC.find(([pattern]) => pattern.test(path))?.[1] ??
    "studio-wide";
  const base = `/media/dark/gen/${name}`;
  const [small, large, height] = SIZES[name];
  return { src: `${base}-800.webp`, srcSet: `${base}-800.webp ${small}w, ${base}-1600.webp ${large}w`, width: large, height };
}

/** Vorlade-Hinweis für pageHead: das sichtbare Startbild statt des Fotos darunter. */
export function sandboxHeroPreload(pathname: string) {
  const hero = sandboxHeroImage(pathname);
  return { preloadImage: hero.src, preloadSrcSet: hero.srcSet, preloadSizes: "100vw", preloadType: "image/webp" };
}
