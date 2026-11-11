#!/usr/bin/env bash
# PreToolUse (Edit): never edit a shipped migration. Add a new one instead.
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/_repo.sh"

input=$(cat)
file_path="$(hook_field "$input" file_path)"
[[ -z "$file_path" ]] && { echo '{}'; exit 0; }
[[ -n "$MIGRATIONS" ]] || { echo '{}'; exit 0; }

norm="${file_path#/}"
IFS='|' read -ra dirs <<<"$MIGRATIONS"
for dir in "${dirs[@]}"; do
  [[ -z "$dir" ]] && continue
  if [[ "$norm" == *"$dir"* ]]; then
    emit_decision deny "Editing a shipped migration under ${dir} is not allowed. Add a new migration instead."
    exit 0
  fi
done

echo '{}'
