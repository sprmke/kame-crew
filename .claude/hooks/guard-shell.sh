#!/usr/bin/env bash
# PreToolUse (Bash / beforeShellExecution): block production deploys and destructive
# shell commands. Unlock by including the repo's unlock word in the command.
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/_repo.sh"

input=$(cat)
command_str="$(hook_field "$input" command)"
[[ -z "$command_str" ]] && { echo '{}'; exit 0; }

lower="$(printf '%s' "$command_str" | tr '[:upper:]' '[:lower:]')"
unlock="$(printf '%s' "$UNLOCK_WORD" | tr '[:upper:]' '[:lower:]')"

if [[ -n "$unlock" && "$lower" == *"$unlock"* ]]; then
  echo '{}'
  exit 0
fi

if [[ -n "$PROD_PATTERNS" ]]; then
  IFS='|' read -ra patterns <<<"$PROD_PATTERNS"
  for pattern in "${patterns[@]}"; do
    [[ -z "$pattern" ]] && continue
    if [[ "$lower" == *"$(printf '%s' "$pattern" | tr '[:upper:]' '[:lower:]')"* ]]; then
      emit_decision deny "Blocked: this command can change production state. The user must say the unlock word '${UNLOCK_WORD}' in the same message, then rerun with that word in the command."
      exit 0
    fi
  done
fi

case "$command_str" in
  *"rm -rf /"*|*"rm -rf /*"*|*"rm -rf ~"*|*"rm -rf ~/*"*)
    emit_decision deny "Blocked: recursive delete of root or home is not allowed. Use a specific path."
    exit 0
    ;;
  *"drop table"*|*"DROP TABLE"*)
    emit_decision ask "This command may drop database tables. Confirm before running."
    exit 0
    ;;
  *"push --force"*|*"push -f "*|*"push -f")
    emit_decision ask "Force-push can overwrite remote history. Confirm before running."
    exit 0
    ;;
esac

echo '{}'
