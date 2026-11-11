#!/usr/bin/env bash
# PostToolUse (Edit|Write): remind the agent to update docs in the same change.
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/_repo.sh"

input=$(cat)
file_path="$(hook_field "$input" file_path)"
[[ -z "$file_path" ]] && { echo '{}'; exit 0; }

case "$file_path" in
  *"/${DOCS_PATH}/"*|"${DOCS_PATH}"/*|*'/AGENTS.md'|AGENTS.md|*'/CLAUDE.md'|CLAUDE.md|*'/README.md'|README.md|*'/.cursor/rules/'*|*'/.agent/skills/'*)
    echo '{}'; exit 0 ;;
esac

[[ -n "$CODE_PATHS" ]] || { echo '{}'; exit 0; }
is_code=0
IFS='|' read -ra paths <<<"$CODE_PATHS"
for path in "${paths[@]}"; do
  [[ -z "$path" ]] && continue
  case "$file_path" in
    *"/${path}/"*|"${path}"/*) is_code=1; break ;;
  esac
done
[[ "$is_code" -eq 1 ]] || { echo '{}'; exit 0; }

emit_context "Docs sync reminder: you edited ${file_path}. If this changes behavior, API, schema, env vars, or UX, update the matching docs in this same change. Do not claim done with docs deferred."
