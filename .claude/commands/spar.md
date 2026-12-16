---
description: Aufgabe direkt an Codex übergeben, um Claude-Tokens zu sparen
argument-hint: <Beschreibung der Aufgabe>
---
Übergib diese Aufgabe direkt an Codex, damit Claude-Tokens gespart werden: $ARGUMENTS

1. `/codex:rescue` verfügbar? Dann `/codex:rescue $ARGUMENTS` ausführen.
2. Sonst, falls `codex` im PATH und eingeloggt (`codex login status`): `codex exec --sandbox workspace-write "$ARGUMENTS"` ausführen, wenn Codex Dateien ändern soll. Reine Analyse: `codex exec --sandbox read-only "$ARGUMENTS"` (Codex-Standard ist read-only, ohne Flag kann Codex nichts schreiben). Vorher Repo-Regeln aus `CLAUDE.md` und `AGENTS.md` beachten (kein lokaler Websitestart, keine Secrets).
3. Sonst: kurz sagen, was fehlt, auf `/codex-login` verweisen.

Eigene Analyse von Claude minimal halten, nur Codex-Ergebnis kurz zusammenfassen.
