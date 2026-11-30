# Lighthouse-Baseline: white-gloss.de (vor der SEO-Menge)

Messung: 30.11.2026, gegen die Live-Produktion `https://white-gloss.de` (kein lokaler Server, siehe Betreiberregel in `AGENTS.md`).

## Methode

- Tool: `@lhci/cli@0.15.1` (`autorun`) mit den vorhandenen Repo-Konfigs `lighthouserc.mobile.cjs` / `lighthouserc.desktop.cjs`.
- Browser: `chrome-headless-shell` 158.0.8127.88 (frisch heruntergeladen, System-Libs lokal nach `/tmp` entpackt; keine Systemänderung).
- Umfang: 4 URLs (`/`, `/preise`, `/leistungen`, `/abholservice`) x 3 Läufe x 2 Profile (mobile + desktop), exakt wie im CI-Workflow `.github/workflows/lighthouse-audit.yml`.
- Auswertung: `node scripts/lighthouse-summary.mjs` (Mediane der 3 gültigen Samples; Rohdaten liegen git-ignored unter `.lighthouseci/`).
- Synthetische Lab-Messung der veröffentlichten Website — keine Field-Daten (CrUX), TBT ist nicht INP.

## Ergebnis (Median of 3)

| Profile | URL | Performance | Accessibility | Best practices | SEO | LCP ms | CLS | TBT ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| mobile | / | 100 (99–100) | 100 | 100 | 100 | 1727 | 0 | 31.5 |
| mobile | /preise | 100 | 100 | 100 | 100 | 1655 | 0 | 12.5 |
| mobile | /leistungen | 100 | 100 | 100 | 100 | 1727 | 0 | 14 |
| mobile | /abholservice | 100 | 100 | 100 | 100 | 1727 | 0 | 26.5 |
| desktop | / | 100 | 100 | 100 | 100 | 402 | 0 | 0 |
| desktop | /preise | 100 | 100 | 100 | 100 | 362 | 0 | 0 |
| desktop | /leistungen | 100 | 100 | 100 | 100 | 362 | 0 | 0 |
| desktop | /abholservice | 100 | 100 | 100 | 100 | 363 | 0 | 0 |

Alle Assertions aus beiden `lighthouserc.*.cjs` (Performance ≥ 0.9 warn, Accessibility/SEO ≥ 0.95 error, Best practices ≥ 0.9 error, LCP ≤ 2500 ms, CLS ≤ 0.1) bestanden.

## Vergleichswerte für die Nachher-Messung

Ziel nach der SEO-Menge: alle Kategorien weiterhin ≥ den Assertion-Schwellen, LCP mobile ≤ 2500 ms, CLS ≤ 0.1 — gemessen mit exakt derselben Methode (gleiche Configs, 3 Läufe, beide Profile, gleiche 4 URLs plus neu hinzugekommene Leistungs-/Ortsseiten).
