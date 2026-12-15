---
description: Claude-Skizze und unabhängige Codex-Lösung im Vergleich
argument-hint: <Aufgabe>
---
Aufgabe: $ARGUMENTS

1. Skizziere kurz (max. 10 Zeilen) deine eigene Lösung. Ändere dabei KEINE Dateien.
2. Lass Codex unabhängig eine eigene Gegenlösung entwickeln, ohne ihm deine Skizze zu zeigen:
   - `/codex:rescue` verfügbar: `/codex:rescue $ARGUMENTS`
   - sonst `codex` im PATH und eingeloggt: `codex exec "$ARGUMENTS"` (Codex soll nur vorschlagen, nicht committen)
   - sonst: kurz sagen, was fehlt, auf `/codex-login` verweisen, nur Schritt 1 liefern.
3. Stelle beide Ansätze tabellarisch gegenüber: Ansatz, Vorteile, Nachteile. Dann kurze Empfehlung mit Begründung.
