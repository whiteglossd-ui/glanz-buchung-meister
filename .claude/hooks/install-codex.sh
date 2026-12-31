#!/bin/bash
# Nur in Cloud-Sitzungen: Codex-CLI bereitstellen (idempotent, bricht nie ab).
[ "$CLAUDE_CODE_REMOTE" = "true" ] || exit 0
command -v codex >/dev/null 2>&1 && exit 0
npm i -g @openai/codex >/dev/null 2>&1 || echo "Codex-CLI Installation fehlgeschlagen (Netzwerk?)" >&2
exit 0
