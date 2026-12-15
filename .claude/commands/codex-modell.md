---
description: Codex-Modell und Reasoning-Effort anzeigen oder ändern
argument-hint: [modell] [low|medium|high]
---
Datei: `~/.codex/config.toml` der aktuellen Umgebung (in der Cloud gilt sie nur für diese Sitzung, nicht für Lars' PC).

Argumente: $ARGUMENTS

- Ohne Argument: Datei lesen und `model` sowie `model_reasoning_effort` anzeigen. Fehlt die Datei oder der Key: das sagen, nichts erfinden.
- Mit Argument (z. B. `gpt-5.4 high` oder `spark low`): `model` setzen, falls ein Effort-Wert (`low`, `medium`, `high`) angegeben ist auch `model_reasoning_effort`. Andere Zeilen unverändert lassen. Fehlt die Datei, neu anlegen.
- Modellnamen nicht raten: ist der Name unklar oder neu, kurz nachfragen.
- Danach neuen Stand anzeigen.
