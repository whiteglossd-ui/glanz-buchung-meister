import type { CmsDocumentContent } from "./cms.model.ts";

// Public projection only. Never alter an editor's stored revision. Commercial
// claims belong in the catalogue, including the ones that happen to match today.
const reserved =
  /€|\beur(?:o|os)?\b|\b(?:preis|kostenlos|kostenfrei|gratis|aufpreis|festpreis|tarif|abhol|hol[ -]+und[ -]+bring|bewertung|rezension|rating|sterne|punkte von|kundenstimmen)|[★⭐]|(?:\b[0-5][.,]\d+\b)|(?:\bab|kostet|kosten)\s*\d|(?:classic|signature|ceramic|high[ -]?end)\s*[:–-]?\s*\d|(?:\/pakete(?:\/|\b)|[?&]paket=)|(?:\d+|kein\w*)\s+(?:orte|bewertungen|kundenrezensionen)/iu;

export function catalogSafe(text: string) {
  let value = text.normalize("NFKC").replace(/[\u200b-\u200d\ufeff]/g, "");
  try {
    value = decodeURIComponent(value);
  } catch {
    /* ordinary percent signs */
  }
  return !reserved.test(value);
}
export function publicEditorial(content: CmsDocumentContent) {
  const clean = (s: string) => (catalogSafe(s) ? s : "");
  return {
    ...content,
    title: clean(content.title),
    lead: clean(content.lead),
    body: clean(content.body),
    metaTitle: clean(content.metaTitle),
    metaDescription: clean(content.metaDescription),
    sections: content.sections.filter((s) => catalogSafe(s.title + " " + s.body)),
    faqs: content.faqs.filter((f) => catalogSafe(f.question + " " + f.answer)),
    images: content.images.filter((i) => catalogSafe(i.alt + " " + i.caption)),
  };
}
