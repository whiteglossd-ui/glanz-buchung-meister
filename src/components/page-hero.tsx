import { imageDescription } from "@/lib/image-description";
import { Link, useRouterState } from "@tanstack/react-router";
import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import type { ShotName } from "./media";
import type { SlotPhoto } from "./partner-landing";
import { cn } from "@/lib/utils";
import { panelInhalte } from "@/data/panel-inhalte";
import { heroAvifSrcSet, heroWebpSrcSet } from "@/data/media-src";
import { pageHeroSizes } from "@/lib/seo";
import { heroText } from "@/components/hero-text";
import { sandboxHeroImage } from "@/lib/sandbox-hero";
// Unterseiten-Abschnitte wie Sandbox: nur auf Unterseiten geladen, damit die Startseite schlank bleibt.
import "@/styles/sandbox-subsections.css";

export function PageCrumbs({ items }: { items: { label: string; to?: string }[] }) {
  // Dark Edition: Brotkrumen wie in der Vorlage (.crumbs).
  return (
    <nav aria-label="Brotkrumen" className="crumbs">
      {items.map((item, i) => (
        <span key={item.label} className="contents">
          {i > 0 ? <i aria-hidden="true">/</i> : null}
          {item.to ? (
            <Link to={item.to as never} preload={false}>
              {heroText(item.label)}
            </Link>
          ) : (
            <span aria-current={i === items.length - 1 ? "page" : undefined}>{heroText(item.label)}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

// Describe what is visible in the current files. Several routes use the same
// photograph to introduce different services.
const pageShots: Record<ShotName, { width: number; height: number; alt: string }> = {
  hero: {
    width: 1600,
    height: 907,
    alt: "Schwarzer Oldtimer schräg von hinten zwischen zwei senkrechten Lichtleisten",
  },
  atelier: { width: 1200, height: 675, alt: "Schwarzer BMW in Seitenansicht vor einem Holztor" },
  lack: {
    width: 1200,
    height: 900,
    alt: "Glänzende Frontpartie eines schwarzen BMW mit Scheinwerfer und Vorderrad",
  },
  keramik: {
    width: 1200,
    height: 900,
    alt: "Spiegelung einer Holzfassade auf dem dunklen Fahrzeuglack",
  },
  leder: {
    width: 1200,
    height: 900,
    alt: "Gepflegte Mittelkonsole mit Ledermittelarmlehne und Schalthebel",
  },
  dellen: { width: 1200, height: 800, alt: "Delle in einem hellen Karosserieblech am Radlauf" },
  finish: {
    width: 1200,
    height: 900,
    alt: "Heckleuchte und glänzende Heckpartie eines schwarzen BMW",
  },
  private: {
    width: 1200,
    height: 675,
    alt: "Schwarzer BMW mit glänzendem Lack vor bewaldeten Hügeln",
  },
  felgen: {
    width: 1200,
    height: 900,
    alt: "Seitenansicht eines schwarzen BMW mit Mehrspeichenfelgen",
  },
};

// Intrinsic dimensions of the workshop photos used by guides and service heroes.
const editorialDimensions: Record<string, [number, number]> = {
  "own-02": [960, 600],
  "own-04": [1148, 718],
  "own-07": [1148, 1531],
  "own-08": [1082, 676],
  // Customer S-Class after detailing, cropped to the 4:3.5 hero frame (30.11.2026).
  "own-11": [1064, 931],
};

const staticMediaDimensions: Record<string, [number, number]> = {
  "/media/hero-gloss.webp": [1600, 900],
};

export function PagePhoto({
  shot,
  src,
  alt,
  priority = false,
  sizes = pageHeroSizes,
}: {
  shot?: ShotName;
  src?: string;
  alt: string;
  priority?: boolean;
  sizes?: string;
}) {
  const source = src ?? `/media/${shot ?? "hero"}.webp`;
  const imageProps = {
    sizes,
    loading: priority ? ("eager" as const) : ("lazy" as const),
    ...(priority ? { fetchPriority: "high" as const } : {}),
    decoding: "async" as const,
    className: "block size-full object-cover",
  };
  const stem = source.match(/^\/media\/([a-z]+)\.webp$/)?.[1];
  if (stem && Object.hasOwn(pageShots, stem)) {
    const photo = pageShots[stem as ShotName];
    const base = `/media/${stem}`;
    const variants = (format: string) =>
      [480, 800, 1200].map((w) => `${base}-${w}.${format} ${w}w`).join(", ");
    const hero = stem === "hero";
    return (
      <picture className="block size-full">
        <source type="image/avif" srcSet={hero ? heroAvifSrcSet : variants("avif")} sizes={sizes} />
        <img
          {...imageProps}
          src={`${base}-${hero ? 720 : 480}.webp`}
          srcSet={hero ? heroWebpSrcSet : variants("webp")}
          width={photo.width}
          height={photo.height}
          {...imageDescription(source, photo.alt)}
        />
      </picture>
    );
  }
  const editorial = source.match(
    /^(\/media\/dark\/customer-selection\/(own-\d+))-(?:full|800|480)\.webp$/,
  );
  const size = editorial && editorialDimensions[editorial[2]];
  if (editorial && size) {
    const path = editorial[1];
    return (
      <img
        src={`${path}-480.webp`}
        srcSet={`${path}-480.webp 480w, ${path}-800.webp 800w, ${path}-full.webp ${size[0]}w`}
        width={size[0]}
        height={size[1]}
        {...imageDescription(source, alt)}
        {...imageProps}
      />
    );
  }
  const staticSize = staticMediaDimensions[source];
  return (
    <img
      src={source}
      {...(staticSize ? { width: staticSize[0], height: staticSize[1] } : {})}
      {...imageDescription(source, alt)}
      {...imageProps}
    />
  );
}

/**
 * Shared Dark Edition opening. Keep the artwork in normal reading order,
 * below the copy, so links and long headings stay usable on mobile.
 */
export function PageHero({
  kicker,
  title,
  lead,
  shot,
  src,
  alt,
  priority = true,
  actions,
  crumbs,
  media,
  children,
}: {
  kicker?: string;
  title: string;
  lead?: string;
  shot?: ShotName;
  src?: string;
  alt: string;
  priority?: boolean;
  actions?: ReactNode;
  crumbs?: { label: string; to?: string }[];
  media?: ReactNode;
  children?: ReactNode;
}) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  // Titel und Einleitung, die der Betreiber im Panel geändert hat.
  const eigene = panelInhalte().seiten[pathname];
  if (eigene) ({ title, lead } = eigene);
  const hero = sandboxHeroImage(pathname);
  // Das eigene Seitenfoto steht unter dem Startbild und lädt erst beim Scrollen.
  // Das allgemeine Werkstattfoto (atelier) ohne eigenes Motiv entfällt dort.
  const lazyMedia = isValidElement(media) && media.type === "img"
    ? cloneElement(media as ReactElement<Record<string, unknown>>, { loading: "lazy", fetchPriority: "auto" })
    : media;
  // The workshop exterior and the façade reflection do not explain the service.
  // A published editorial photo takes priority over these built-in fallbacks.
  const fallbackPhoto = src ?? (shot ? `/media/${shot}.webp` : undefined);
  const ownPhoto = lazyMedia ?? (fallbackPhoto && fallbackPhoto !== "/media/atelier.webp" && fallbackPhoto !== "/media/keramik.webp"
    ? <PagePhoto src={fallbackPhoto} alt={alt} sizes="auto, (min-width: 1100px) 55vw, (min-width: 800px) 720px, 90vw" />
    : null);
  const heroPhoto = (
    <img
      src={hero.src}
      srcSet={hero.srcSet}
      sizes="100vw"
      width={hero.width}
      height={hero.height}
      alt="" aria-hidden="true"
      loading={priority ? "eager" : "lazy"}
      {...(priority ? { fetchPriority: "high" as const } : {})}
      decoding="async"
      className="block size-full object-cover"
      suppressHydrationWarning
    />
  );
  return (
    <>
      {/* page-motion setzt hier --sh-p und am Bild --wg-depth, teils schon vor der Übernahme durch React. */}
      <section className="phero page-hero" suppressHydrationWarning>
        <div className="phero__shade" aria-hidden="true" />
        <div className="wrap phero__in phero__in--fig">
          <div className="phero__copy">
            {kicker ? <p className="kicker">{heroText(kicker)}</p> : null}
            <h1 className="phero__title chrome">{heroText(title)}</h1>
            {lead ? <p className="hero__lead">{lead}</p> : null}
            {actions ? <div className="hero__actions">{actions}</div> : null}
            {children}
          </div>
          {/* Sandbox-Startbild (Inhaberauftrag 15.12.2026): dunkles Themenbild als Hintergrund. */}
          <figure className="phero__fig" aria-hidden="true">
            <div className="phero__frame">
              {hero.avif ? (
                <picture className="contents">
                  <source type="image/avif" srcSet={hero.avif.srcSet} sizes="100vw" />
                  {heroPhoto}
                </picture>
              ) : heroPhoto}
            </div>
          </figure>
        </div>
      </section>
      {/* Brotkrumen wie in der Sandbox direkt unter dem Startbild. */}
      {crumbs ? <div className="phero-crumbs"><PageCrumbs items={crumbs} /></div> : null}
      {ownPhoto ? <figure className="phero-photo"><div className="phero-photo__frame">{ownPhoto}</div></figure> : null}
    </>
  );
}

export type MediaTilePhoto = SlotPhoto & { avifSrcSet?: string };

export function MediaTile({
  shot,
  src,
  alt = "",
  photo,
  children,
  className,
}: {
  shot?: ShotName;
  src?: string;
  alt?: string;
  photo?: MediaTilePhoto;
  children: ReactNode;
  className?: string;
}) {
  const sizes = "auto, (min-width: 1356px) 570px, (min-width: 768px) 43vw, 90vw";
  return (
    <div className={cn("group flex h-full flex-col", className)}>
      <div className="aspect-[16/10] overflow-hidden rounded-[var(--r)]">
        {photo ? (
          <picture className="block size-full">
            {photo.avifSrcSet && <source type="image/avif" srcSet={photo.avifSrcSet} sizes={sizes} />}
            <img
              src={photo.src}
              srcSet={photo.srcSet}
              sizes={sizes}
              {...imageDescription(photo.src, photo.alt)}
              width={photo.width}
              height={photo.height}
              loading="lazy"
              decoding="async"
              className="block size-full object-cover"
            />
          </picture>
        ) : <PagePhoto shot={shot} src={src} alt={alt} sizes={sizes} />}
      </div>
      <div className="min-w-0 px-1 pt-5 pb-2 sm:pt-7">{children}</div>
    </div>
  );
}
