# CLAUDE.md – White Gloss (glanz-buchung-meister)

Ergänzt `AGENTS.md` (Betreiberregeln dort haben Vorrang: kein lokales Hosting, Deploy nur via GitHub→Hostinger).

Auf Branch `cursor/red-website-live-322e` zuerst `HANDOFF.md` lesen. Dieser Branch ist die vollständige rote Website zum Fertigstellen, keine Veröffentlichung. `main` und Live erst mergen bzw. ersetzen, wenn Lars das ausdrücklich sagt.

## Regeln
- **Beweise vor Behauptungen:** Nichts über Dateien, DB-Felder, APIs oder Live-Seiten behaupten ohne vorherige Prüfung per `Read`, `Grep`, `Bash`/`curl`. Nicht prüfbar → exakt: `Nicht verifiziert`.
- **Erst prüfen, dann ändern:** Betroffene Dateien vor Änderung vollständig lesen. `Grep` statt ganze Ordner einlesen.
- **Selbstkontrolle vor Abschluss:** Erst "erledigt" melden, wenn `npm run lint`, `npm run typecheck` und passende Tests/Build fehlerfrei liefen.
- **Geschäftslogik schützen:** Im Buchungs-/Admin-Panel (`panel.white-gloss.de`) bleiben alle Preis- und Buchungsschritte manuell durch den Admin freigebbar und änderbar. E-Mail-Benachrichtigungen laufen über `Anfrage@white-gloss.de`.
- **Token-Spar-Modus:** Extrem knapp, kein Smalltalk, Aufgabe nicht wiederholen. Bei Code nur geänderte Stellen/Diffs, keine unveränderten Dateien.

## Befehle (aus `package.json`)
- Lint: `npm run lint` (ESLint, max. 100 Warnungen)
- Typecheck: `npm run typecheck` (`tsc --noEmit`)
- Edge Functions: `npm run typecheck:functions`
- Tests: `npm test` (Node-Testrunner, Liste in `package.json`)
- Build: `npm run build`
- Weitere Checks: `npm run check:auth`, `check:migrations`, `check:rls`, `check:release`
- Install: `npm ci --ignore-scripts`

## Verboten
- **Nie** Website lokal starten (`dev`, `preview`, `qa:serve`, Docker, Tunnel). Lokal nur Build, Lint, Typecheck, Tests.
- `.env` / `secrets/` nicht lesen oder ändern. Geheimnisse nie in Code, Logs oder Commits.
- Keine CI-Sperren umgehen, keine echten Kundenanfragen/Uploads bei Live-Prüfungen.
- Veröffentlichung nie behaupten, bevor der Hostinger-Release bestätigt ist.

## Skills (`.claude/skills/`)
- `whitegloss-live-check`: Live-Prüfung `white-gloss.de` / `panel.white-gloss.de`.
- `multi-ai-check`: Perplexity-Recherche oder Gemini/OpenAI-Zweitmeinung.
- `luxury-webdesign`: edles dunkles Webdesign, Mobile-Performance.
- `caveman`: extrem knappe Antworten.
- `caveman-commit`, `caveman-review`, `caveman-help`, `ultracave`, `megacave`: Caveman-Zusatzskills (Fremd-Skills).
- `headroom`: Kompression von LLM-Kontext (Fremd-Skill von headroomlabs-ai).

## Headroom (lokal, Windows)
Token-Kompression für Claude Code. Einmalig einrichten:
- `pip install --only-binary headroom-ai "headroom-ai[all]"`
- `headroom mcp install`, Claude Code neu starten, Test: `headroom_stats`
- Optional: `headroom wrap claude` (Proxy). Rückgängig: `headroom mcp uninstall`.
- Skill `headroom`: nur für Apps, die selbst ein LLM aufrufen.

## Codex-Zusammenarbeit (Claude Pro + ChatGPT/Codex)
- Claude Pro hat strenges Token-Limit, Codex großes Kontingent.
- **Token sparen:** Viele Dateien durchsuchen, tiefe Log-Analyse, hartnäckige Fehlersuche → proaktiv an Codex delegieren oder `/spar` vorschlagen.
- **Kontrolle:** Nach größeren Code-Änderungen kurz an `/check` (Codex-Prüfung) erinnern.
- **Limit-Schutz:** Wird das Claude-Kontingent knapp, auf `/uebergabe` hinweisen.
- Befehle in `.claude/commands/`: `/check`, `/kritik`, `/spar`, `/vergleich`, `/codex-modell`, `/uebergabe`, `/codex-login`.
- Cloud: Codex-CLI wird per SessionStart-Hook installiert. Login einmal pro Sitzung mit `/codex-login` (Geräte-Code). Ohne Login melden die Befehle klar, was fehlt.
