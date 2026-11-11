#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
python3 "$ROOT/scripts/dev/ai-tooling.py" wire
printf '\nAI tooling ready. Drift check: npm run check:ai-tooling-sync\n'
