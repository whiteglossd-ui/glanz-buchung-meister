---
description: Codex hinterfragt den aktuellen Ansatz kritisch (Schwachstellen, Sicherheit, Alternativen)
---
Hinterfrage den aktuellen Ansatz kritisch über Codex: Schwachstellen, Sicherheit, bessere Alternativen.

1. `/codex:adversarial-review` verfügbar? Dann ausführen.
2. Sonst, falls `codex` im PATH und eingeloggt (`codex login status`): `codex review "Prüfe die uncommitteten Änderungen (git diff HEAD) kritisch: Schwachstellen, Sicherheit, bessere Alternativen. Antworte auf Deutsch."` (`--uncommitted` nicht mit eigenem Prompt kombinierbar, Umfang steht im Prompt)
3. Sonst: kurz sagen, was fehlt, auf `/codex-login` verweisen. Nichts erfinden.
