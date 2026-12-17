# CLAUDE.md – White Gloss (glanz-buchung-meister)

Ergänzt `AGENTS.md` (Betreiberregeln dort haben Vorrang: kein lokales Hosting, Deploy nur via GitHub→Hostinger).

## Regeln

- **Beweise vor Behauptungen:** Nichts über Dateien, DB-Felder, APIs oder Live-Seiten behaupten ohne vorherige Prüfung per `Read`, `Grep`, `Bash`/`curl`. Nicht prüfbar → exakt: `Nicht verifiziert`.
- **Erst prüfen, dann ändern:** Betroffene Dateien vor Änderung vollständig lesen. `Grep` statt ganze Ordner einlesen.
- **Selbstkontrolle vor Abschluss:** Aufgabe erst als erledigt melden, nachdem `npm run lint`, `npm run typecheck` und passende Tests/Build fehlerfrei gelaufen sind.
- **Geschäftslogik schützen:** Im Buchungs-/Admin-Panel (`panel.white-gloss.de`) bleiben alle Preis- und Buchungsschritte manuell durch den Admin freigebbar und änderbar. Benachrichtigungen laufen über `Anfrage@white-gloss.de`.
  - Tatsächliche Empfänger-Adresse vor jeder Aussage in `src/data/site.ts` prüfen. Abweichung nur melden, nicht eigenmächtig ändern.
- **Token-Spar-Modus:** Extrem knapp, kein Smalltalk, Aufgabe nicht wiederholen. Bei Code nur geänderte Stellen/Diffs, keine unveränderten Dateien.

## Geschäftsdaten (verbindlich)

- **Inhouse:** Innenraumreinigung, Lackkorrektur, Keramikversiegelung, Hol- und Bringservice mit festem Ansprechpartner.
- **Nur Partnerleistung, nie als eigene darstellen:** Dellenentfernung, Autofolierung, Lackierarbeiten, Scheinwerfer-Service (nur Prüfung & Partner-Austausch; keine Scheinwerfer-Politur, kein Schleifen, keine Versiegelung).
- **Standorte:** Horb am Neckar (Arnistal 27). Loßburg ab Mitte Januar 2027 (Code sagt aktuell `1. Januar 2027`, `src/data/home-location.ts` – nur melden). Freudenstadt = reines Hol-/Bringgebiet, kein eigenes Standortprofil.
- **Markenton:** bodenständig, direkt, klar („No compromise, only Resultat“).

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
- `luxury-webdesign`: Edles, dunkles High-End-Design für `white-gloss.de`, Desktop + Mobile.
- `caveman`: Extrem knappe Antworten, nur Fakten, Befehle, Diffs.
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
