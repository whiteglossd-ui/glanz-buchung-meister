# Handoff: rote Website zum Fertigstellen

Dieser Branch `cursor/red-website-live-322e` (PR https://github.com/whiteglossd-ui/glanz-buchung-meister/pull/165) enthält die vollständige rote Website aus der Projektkopie, inklusive Unterseiten und Ruby-Medien unter `public/media/scroll-film/ruby/`.

Das ist **keine Veröffentlichung**. `main` und die Live-Seite `https://white-gloss.de` dürfen erst gemerged bzw. überschrieben werden, wenn Lars Hägele das ausdrücklich sagt. Ein Merge auf `main` startet den bestehenden GitHub→Hostinger-Auto-Deploy.

`AGENTS.md` und `CLAUDE.md` gelten weiter. Kein lokales Hosting. Geheimnisse nie lesen, committen oder ausgeben.

## Lars’ behaltene Entscheidungen

- Ruby-Film (`/media/scroll-film/ruby/`)
- Roter Startseitentext: „Ein Dienstleister. Eine Rechnung. Hol- und Bringservice.“
- Fünf zusätzliche Leistungsverweise auf `/` und `/freudenstadt-lossburg`: Lackaufbereitung und Politur, Keramikversiegelung für den Lack, Fahrzeugaufbereitung innen und außen, Lederpflege fürs Auto, Innenraumreinigung beim Auto
- `/ueber-uns` bleibt 404
- `BOOKING_OPERATIONS=panel`

## Installieren und prüfen

```bash
npm ci --ignore-scripts
npm audit --omit=dev --audit-level=moderate
npm run lint
npm run typecheck
npm run typecheck:functions
npm test
npm run check:design-content
npm run build
```

Kein `npm run dev`, kein Preview-Server, kein Tunnel. Isolierte Flowtests (`npm run test:release`) gehören in den Linux-GitHub-CI-Job.

## Noch offen

- CI-Job `verify` auf `c6703058` scheiterte noch an gebrochenen langen H1-Wörtern auf schmalen Seiten, dem zweiten Hero-Knopf im Querformat unter dem Cookie-Hinweis und Mobile-Lighthouse 0,98. Die Nachkorrektur liegt auf diesem Branch; der neue `verify`-Lauf muss noch bestehen.
- Sicherung der aktuellen Live-Website vor einem späteren Ersatz
- Prüfung der Server-Umgebung (Namen, keine Werte ausgeben)
- Keine Veröffentlichung, kein Merge auf `main`, keine Änderung an DNS, Caddy, Panel oder der Live-Seite
