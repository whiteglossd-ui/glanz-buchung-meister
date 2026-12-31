import { AfterPaintPicture } from "@/components/after-paint-picture";
import { pagePhoto, type Shot } from "@/data/page-photos";

/** Breites Bild über die volle Fensterbreite. photo-band.ts zieht es beim Scrollen auf (--in). */
export function PhotoBand({ shot }: { shot?: Shot }) {
  if (!shot) return null;
  const { alt, ...image } = pagePhoto(shot);
  return (
    <figure className="ph-band" suppressHydrationWarning data-wg-static="" aria-hidden={alt ? undefined : true}>
      <AfterPaintPicture>
        <img {...image} alt={alt} aria-hidden={alt ? undefined : true} sizes="100vw" loading="lazy" decoding="async" />
      </AfterPaintPicture>
    </figure>
  );
}

/** Drei Bilder nebeneinander, am Handy eins breit und zwei darunter. */
export function PhotoRow({ shots }: { shots?: readonly Shot[] }) {
  if (!shots) return null;
  return (
    <div className="ph-row" data-wg-static="">
      {shots.map((shot) => {
        const { alt, ...image } = pagePhoto(shot);
        return (
          <figure key={shot} aria-hidden={alt ? undefined : true}>
            <AfterPaintPicture>
              <img {...image} alt={alt} aria-hidden={alt ? undefined : true} sizes="(max-width: 767px) 92vw, 40vw" loading="lazy" decoding="async" />
            </AfterPaintPicture>
          </figure>
        );
      })}
    </div>
  );
}
