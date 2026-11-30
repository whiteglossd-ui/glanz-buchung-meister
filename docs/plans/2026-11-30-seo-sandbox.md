# SEO-Sandbox & Umsetzungsplan (Freigabe ausstehend)

Stand: 30.11.2026, Branch `vibe/seo-sandbox-e75b81` (abgeleitet von `main` @ 9e92759).
Die eigentliche Menge (Aufgaben 1–5 unten) startet erst nach ausdrücklichem Okay des Betreibers.
Bis dahin: nur Baseline-Messungen und dieser Plan auf dem Branch. Push auf den Branch deployed nichts
(`auto-deploy-hostinger.yml` feuert nur auf `main` nach erfolgreicher CI).

## Verbindliche Leitplanken (aus AGENTS.md / docs)

- Kein lokales Hosting der Website (Dev/Preview/QA-Server verboten). Nachweis nur über `npm run lint`, `typecheck`, `test`, `build`; Browser-Messungen nur gegen die Live-Seite auf Hostinger.
- NAP-Konsistenz: Stammdaten zentral in `src/data/site.ts` (Arnistal 27, 72160 Horb am Neckar, Tel 0152 33540284, Mo–Fr 09:00–17:00, Geo 48.4155662 / 8.6249998). Keine neuen Standort-/Bewertungsbehauptungen, keine erfundenen Reviews/Sterne (siehe `docs/seo-quality-gate.md`).
- Eine indexierbare Quelle: `src/lib/seo-policy.ts` + `src/data/sitemap-static.xml` steuern Robots/Sitemap; `src/routes/sitemap[.]xml.ts` filtert vor CMS-Ergänzung.
- Visuelles Design bleibt unangetastet außer wo SEO es erzwingt.

## Baseline (vor der Menge) — gemessen 30.11.2026

- Lighthouse (LHCI 0.15.1, 4 URLs x 3 Läufe, mobil + desktop, gegen Produktion): alle Kategorien 100/100, LCP mobil ~1,7 s, desktop ~0,4 s, CLS 0 → Details in `reports/lighthouse-baseline-2026-11-30.md`.
- SEO-Crawl aller 67 Sitemap-URLs (read-only): alle HTTP 200, je genau 1 Title/H1/Canonical, OG+Twitter komplett, JSON-LD valide (72 Blöcke auf 64 Seiten) aber **0 im `<head>`** (nur Body). 10 Seiten mit Meta-Description > 155 Zeichen. 183/533 Bilder ohne alt, 184 ohne width/height, 332 mit lazy. → Details in `reports/seo-baseline-2026-11-30.md`.

## Mapping: angefragte URLs → bestehende Architektur

Bestehend: Leistungsseiten als `/leistungen/[slug]` (+ `[slug]/[city]`-Matrix), Abholorte als `/abholservice/[city]`, Ratgeber als `/ratgeber/[slug]`, Standort-Info als `/freudenstadt-lossburg`, `/kontakt`, `/ueber-uns`.

| Angeforderte URL | Umsetzung |
| --- | --- |
| `/fahrzeugaufbereitung-horb-am-neckar`, `/keramikversiegelung`, `/lackpolitur-lackkorrektur`, `/innenraumreinigung`, `/leasingrueckgabe-aufbereitung`, `/lederpflege`, `/polsterreinigung`, `/scheinwerferaufbereitung`, `/ozon-behandlung`, `/smart-repair`, `/dellen-druecken`, `/autofolierung` | Neue Top-Level-Routen (TanStack file routes), bestehende `/leistungen/[slug]` und Themenseiten (`/folierung`, `/smart-repair`, `/dellen-druecken` …) per 301 auf die neuen Kanonischen; Mapping in `src/lib/seo-policy.ts` pflegen |
| `/standort-horb-am-neckar` | Neue Seite mit NAP-Block, Öffnungszeiten, Anfahrt, Karten-Embed (bestehendes `site.mapsGoogleEmbed`) |
| `/fahrzeugaufbereitung-freudenstadt`, `/fahrzeugaufbereitung-lossburg` | „Neueröffnung Mitte Januar 2027"-Seiten mit Early-Interest-Formular; bestehender `/freudenstadt-lossburg` bleibt, 301 oder Verlinkung klären |
| `/fahrzeugaufbereitung-[ort]` (19 Abholorte) | Bestehende `/abholservice/[city]`-Seiten umbenennen/301; Inhalte individuell (≥150 Wörter/Ort), Abholbedingung aus `src/lib/city-seo.ts` / Pickup-Daten |

## Aufgaben

1. **Technisches Fundament**: `pageHead()` in `src/lib/seo.ts` pro Seite mit eindeutigem Title, Description ≤155 Zeichen + CTA, Canonical, OG/Twitter; JSON-LD (`src/lib/seo.ts` `localBusinessJsonLd`, `src/lib/page-schema.ts` Service/FAQ/Breadcrumb) zusätzlich in den `<head>` verlagern; `sitemap.xml`/`robots.txt` (existieren) konsistent halten; alt-Texte + width/height + lazy für alle Bilder; externe Links `rel="noopener"`; Videos erst nach Klick.
2. **12 Leistungsseiten** mit 400–600 Wörtern unique Content, eigener H1/Title/Description, interner Verlinkung (Nav + Startseite + Pakete `/preise`), 301 für alte URLs.
3. **Lokale Seiten**: Standortseite Horb, Freudenstadt/Loßburg „ab Mitte Januar 2027" mit Early-Interest-Formular, 19 Ortsseiten mit individuellen Texten und Abholkonditionen (kostenlos / 30 € / 50 € / 70 € / auf Anfrage).
4. **Interne Verlinkung & Ratgeber**: Kontext-Block mit 3–5 Links auf jeder Leistungsseite; Ratgeber (`src/data/ratgeber.ts`, `/ratgeber/[slug]`) mit Title/Description/H1 nach Muster und CTA-Block am Ende.
5. **Finalisierung**: Lighthouse mobil+desktop nach der Menge (gleiche Methode wie Baseline), genau eine H1 + saubere H2→H3-Hierarchie, Mobile-Checks (tel:-Links, CTA-Klickbarkeit), README-Sektion „SEO", Commits pro Aufgabe, am Ende ein PR mit Zusammenfassung.

## Messung vor/nach (verbindlich)

- Vorher: erledigt, siehe `reports/lighthouse-baseline-2026-11-30.md` + `reports/seo-baseline-2026-11-30.md`.
- Nachher: identischer LHCI-Lauf (gleiche 4 URLs + neue Seiten) und identischer Sitemap-Crawl; Ergebnis als `reports/lighthouse-after-2026-12-*.md` / `reports/seo-after-2026-12-*.md` mit Delta-Tabelle. Zusätzlich wöchentlicher CI-Lauf `.github/workflows/lighthouse-audit.yml` als Referenz.

## Commit-/PR-Strategie

Ein Commit pro Aufgabe auf `vibe/seo-sandbox-e75b81` (z. B. „SEO: Technisches Fundament + JSON-LD im Head“, „SEO: 12 Leistungsseiten + 301-Mapping“, „SEO: Ortsseiten Abholorte“ …), am Ende ein Draft-PR gegen `main` mit Gesamtzusammenfassung. Merge/Deploy erst nach Betreiberfreigabe.
