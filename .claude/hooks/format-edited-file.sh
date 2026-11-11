#!/usr/bin/env bash
# PostToolUse (Edit|Write): format the edited file with the repo formatter when one
# exists. Never blocks the edit.
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/_repo.sh"

input=$(cat)
file_path="$(hook_field "$input" file_path)"
[[ -n "$file_path" && -f "$file_path" ]] || { echo '{}'; exit 0; }

run_prettier() {
  if command -v npx >/dev/null 2>&1; then npx --no-install prettier --write "$1" >/dev/null 2>&1 && return 0; fi
  if command -v bunx >/dev/null 2>&1; then bunx --bun prettier --write "$1" >/dev/null 2>&1 && return 0; fi
  return 1
}

run_ruff() {
  command -v ruff >/dev/null 2>&1 && ruff format "$1" >/dev/null 2>&1
}

case "$file_path" in
  *.ts|*.tsx|*.js|*.jsx|*.json|*.md|*.mdc|*.css|*.html|*.yaml|*.yml)
    run_prettier "$file_path" || true ;;
  *.py)
    run_ruff "$file_path" || true ;;
esac

echo '{}'
