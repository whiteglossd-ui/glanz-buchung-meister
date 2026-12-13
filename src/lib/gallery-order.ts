import { customerPhotos, featuredPhotoIds } from "../data/customer-photos.ts";
import type { GalleryPhoto } from "./studio-public.ts";

// Only the two documented shoots have a public vehicle assignment. New Studio
// uploads keep their editor-provided captions and are never guessed from alt text.
export function galleryVehicle(id: string) {
  const localId = id.replace(/^static:/, "");
  if (/^customer-(0[1-9]|1[0-9])$/.test(localId)) return "BMW";
  if (/^sclass-0[1-6]$/.test(localId)) return "Mercedes S-Klasse Coupé";
  return undefined;
}

function byVehicle(photos: readonly GalleryPhoto[]) {
  const groups = new Map<string | undefined, GalleryPhoto[]>();
  for (const photo of photos) {
    const vehicle = galleryVehicle(photo.id);
    const group = groups.get(vehicle) ?? [];
    group.push(photo);
    groups.set(vehicle, group);
  }
  return [...groups.values()].flat();
}

const featured = featuredPhotoIds.map((id) => customerPhotos.find((item) => item.id === id)!);

export function gallerySelection(filter: string, published?: readonly GalleryPhoto[]) {
  const photos = published ?? customerPhotos;
  const vehicles = new Set(photos.flatMap(({ id }) => galleryVehicle(id) ?? []));
  const filters = ["Auswahl", "Alle", ...vehicles, ...new Set(photos.map((item) => item.category))];
  const selection =
    filter === "Auswahl"
      ? published
        ? photos.slice(0, 6)
        : featured
      : photos.filter(
          ({ id, category }) =>
            filter === "Alle" || filter === category || filter === galleryVehicle(id),
        );
  return { filters, visible: byVehicle(selection) };
}
