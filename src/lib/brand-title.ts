import { site } from "../data/site.ts";

/** Google schneidet Titel nach etwa 60 Zeichen ab. */
export const TITLE_MAX = 60;

/** Der Suchbegriff bleibt immer ganz. Der Name folgt nur, wenn er in die sichtbare Länge passt: erst lang, sonst kurz. */
export function brandTitle(title: string) {
  const keyword = title.trim().replace(/ \| White-Gloss(?: Detailing)?$/, "");
  return [` | ${site.name}`, " | White-Gloss"].map((brand) => keyword + brand).find((t) => t.length <= TITLE_MAX) ?? keyword;
}
