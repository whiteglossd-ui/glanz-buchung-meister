# SEO-Kontext für White-Gloss Detailing

Kurzer Einstieg für SEO-Audits (z. B. Skill `onpage-optimierung`).

- **Website:** https://white-gloss.de · Werkstatt Arnistal 27, 72160 Horb am Neckar.
  Loßburg: Stand in `src/data/home-location.ts`.
- **Ein Hauptbegriff je Seite:** `src/data/search-watchlist.ts`, Stand und Historie in
  [`docs/seo-sichtbarkeit.md`](docs/seo-sichtbarkeit.md). Der Test
  `src/lib/search-watchlist.test.ts` erlaubt höchstens vier Nennungen eines Begriffs.
- **Texte der Leistungsseiten:** `services` in `src/data/site.ts`. Ein im Website Studio
  veröffentlichtes Dokument (`service:<slug>`) überschreibt Title, Description, H1,
  Einleitung und Text. Vor einem Audit die Live-Seite abrufen und mit dem Code vergleichen.
- **Freigegebene Inhaltsstände:** `scripts/check-design-content.mjs` vergleicht Texte und
  SEO-Dateien mit freigegebenen Fassungen. Jede beauftragte Textänderung braucht dort
  einen eigenen, kommentierten Freigabeblock.
- **Messdaten:** Search Console `sc-domain:white-gloss.de`.
- **Veröffentlichung:** `main` → fünf Pflichtprüfungen → Hostinger ([`docs/deployment.md`](docs/deployment.md)).
- **Audits:** `docs/onpage-*.md`, `reports/seo-audit.md`.
