#!/usr/bin/env bash
# Shared config for repo hooks. Source this file, do not execute it.
# Values come from .ai-tooling.json so every repo uses the same hook scripts.

set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
CONFIG="$ROOT/.ai-tooling.json"

_cfg() {
  [[ -f "$CONFIG" ]] || { printf ''; return; }
  python3 - "$CONFIG" "$1" <<'PY' 2>/dev/null
import json, sys
path, expr = sys.argv[1], sys.argv[2]
data = json.load(open(path))
value = eval(expr, {"d": data})
print(value if isinstance(value, str) else "")
PY
}

UNLOCK_WORD="$(_cfg "d.get('unlockWord','')")"
MIGRATIONS="$(_cfg "'|'.join(d.get('migrations',[]))")"
CODE_PATHS="$(_cfg "'|'.join(d.get('codePaths',[]))")"
DOCS_PATH="$(_cfg "d.get('docsPath','docs')")"
BANNED="$(_cfg "'|'.join(d.get('banned',[]))")"
PROD_PATTERNS="$(_cfg "'|'.join(d.get('prodPatterns',[]))")"

# Read a field from a hook payload. Accepts Claude Code and Cursor shapes.
hook_field() {
  local input="$1" field="$2"
  if command -v jq >/dev/null 2>&1; then
    printf '%s' "$input" | jq -r --arg f "$field" '.tool_input[$f] // .[$f] // empty' 2>/dev/null
    return
  fi
  printf '%s' "$input" | grep -o "\"$field\":\"[^\"]*\"" | head -1 | sed "s/\"$field\":\"//;s/\"$//"
}

json_escape() {
  local s="$1"
  s="${s//\\/\\\\}"
  s="${s//\"/\\\"}"
  s="${s//$'\n'/\\n}"
  printf '%s' "$s"
}

# Emit a decision that both Claude Code and Cursor understand.
emit_decision() {
  local decision="$1" reason="$2"
  printf '{"permission":"%s","user_message":"%s","hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"%s","permissionDecisionReason":"%s"}}\n' \
    "$decision" "$(json_escape "$reason")" "$decision" "$(json_escape "$reason")"
}

emit_context() {
  local message="$1"
  printf '{"additional_context":"%s","hookSpecificOutput":{"hookEventName":"PostToolUse","additionalContext":"%s"}}\n' \
    "$(json_escape "$message")" "$(json_escape "$message")"
}
