// Count rendered image occurrences. Distinguish an intentional empty alt from
// a missing attribute. External CMS content and newly added routes are included.
export function imageInventory(html) {
  const images = [];
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  for (const [tag] of markup.matchAll(/<img\b[^>]*>/gi)) {
    const attribute = (name) => new RegExp(`\\s${name}="([^"]*)"`, "i").exec(tag)?.[1];
    const src = attribute("src");
    const alt = attribute("alt");
    const hidden = attribute("aria-hidden") === "true";
    const category = alt?.trim() && !hidden ? "described" : alt === "" && hidden ? "decorative" : "unresolved";
    images.push({ src, alt, category });
  }
  return images;
}
