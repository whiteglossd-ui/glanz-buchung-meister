#!/usr/bin/env bash
# Kopiert .claude/skills -> plugins/white-gloss-skills/skills (Quelle der Wahrheit: .claude/skills).
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf plugins/white-gloss-skills/skills
mkdir -p plugins/white-gloss-skills
cp -R .claude/skills plugins/white-gloss-skills/skills
echo "synced: $(ls plugins/white-gloss-skills/skills | wc -l) skills"
