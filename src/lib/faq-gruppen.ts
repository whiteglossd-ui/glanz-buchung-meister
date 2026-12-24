import editorial from "../data/editorial-guides.json" with { type: "json" };
import { leasingText, ratingText } from "../data/offer-facts.ts";
import { mitPanelFragen, neuePanelFragen } from "../data/panel-inhalte.ts";
import { faqs } from "../data/site.ts";
import { holidayNotice } from "../data/workshop-hours.ts";

export type FaqFrage = { q: string; a: string; link?: { path: string; label: string } };
export type FaqGruppe = { id: string; title: string; items: FaqFrage[] };

/** Alle Fragen der Seite /faq in Anzeigereihenfolge. Dieselbe Liste speist die Hilfe: Sie kennt nur, was hier steht. */
export function faqGruppen(extra: readonly { title: string; body: string; extra: string }[] = []): FaqGruppe[] {
  const extraFaqs = extra.map((row) => {
    let group = "Aktuell";
    try {
      group = (JSON.parse(row.extra) as { note?: string }).note || group;
    } catch {
      /* ignore */
    }
    return { group, q: row.title, a: row.body };
  });
  const seen = new Set<string>();
  const dedupe = (items: FaqFrage[]) =>
    items.filter(({ q }) => {
      const key = q
        .toLocaleLowerCase("de-DE")
        .normalize("NFKC")
        .trim()
        .replace(/\s+/g, " ")
        .replace(/[?.!]+$/, "");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  const holidays = holidayNotice();
  const base = [
    { group: "Kosten", q: "Was kostet die Leasingaufbereitung und kann trotzdem eine Nachzahlung anfallen?", a: leasingText },
    { group: "Allgemein", q: "Wie wird White-Gloss bei Google bewertet?", a: ratingText },
    ...(holidays ? [{ group: "Allgemein", q: "Wann ist über Weihnachten und Neujahr geschlossen?", a: holidays }] : []),
    ...faqs, ...extraFaqs,
    ...neuePanelFragen("/faq").map((frage) => ({ group: "Weitere Fragen", ...frage })),
  ];
  return [
    ...editorial.faq.groups.map((group) => ({ ...group, items: dedupe(mitPanelFragen(group.items)) })),
    ...[...new Set(base.map((f) => f.group))].map((title, i) => ({
      id: title === "Dauer" ? "faq-dauer" : `faq-basis-${i}`,
      title,
      items: dedupe(base.filter((f) => f.group === title)),
    })),
  ].filter((group) => group.items.length > 0);
}
