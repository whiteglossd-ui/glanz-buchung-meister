/** The owner's Dark Edition inventory marks these atmosphere shots and their
 * pricing thumbnails as decorative. Other photos can convey editorial content. */
export function imageDescription(src: string, description: string) {
  const alt = /^\/media\/(?:dark\/gen|pricing)\//.test(src) ? "" : description.trim();
  return alt ? { alt } : { alt: "", "aria-hidden": true as const };
}
