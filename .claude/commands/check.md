---
description: Codex prüft uncommittete Änderungen auf Bugs und Logikfehler
---
Prüfe meine aktuellen, noch nicht committeten Änderungen auf Bugs und Logikfehler über Codex.

1. Ist `/codex:review` verfügbar (Codex-Plugin geladen)? Dann führe `/codex:review` aus.
2. Sonst, falls `codex` im PATH ist: `codex login status` prüfen. Eingeloggt: `codex review --uncommitted`.
3. Sonst: nichts erfinden. Sage kurz, was fehlt (Codex nicht installiert oder nicht eingeloggt) und verweise auf `/codex-login`.

Gib das Ergebnis kurz auf Deutsch wieder, Fundstellen mit `datei:zeile`.
