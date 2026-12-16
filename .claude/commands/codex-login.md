---
description: Codex in der Cloud-Sitzung einrichten und per Geräte-Code einloggen
---
Richte Codex in dieser Sitzung ein.

1. `codex --version`. Fehlt es: `npm i -g @openai/codex`.
2. `codex login status`. Eingeloggt: fertig, kurz melden.
3. Sonst `codex login --device-auth` im Hintergrund starten, die ausgegebene URL und den Code sofort an Lars zeigen. Lars öffnet die URL (z. B. am Handy) und gibt den Code ein. Danach `codex login status` prüfen.
4. Niemals `auth.json` oder Tokens ausgeben, kopieren oder committen.
