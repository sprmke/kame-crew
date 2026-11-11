#!/usr/bin/env bash
# PostToolUse: warn when new code mentions stacks this repo does not use.
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/_repo.sh"

input=$(cat)
file_path="$(hook_field "$input" file_path)"
[[ -n "$file_path" && -f "$file_path" ]] || { echo '{}'; exit 0; }
[[ -n "$BANNED" ]] || { echo '{}'; exit 0; }

case "$file_path" in
  *.md|*.mdc|*/docs/*|*/.agent/*|*/.cursor/*|*/.claude/*|*/.opencode/*|*/.codex/*)
    echo '{}'; exit 0 ;;
esac

if grep -qE "$BANNED" "$file_path" 2>/dev/null; then
  emit_context "Possible wrong-stack terminology in ${file_path}. This repo uses the stack described in AGENTS.md. Check the banned term before shipping."
else
  echo '{}'
fi
