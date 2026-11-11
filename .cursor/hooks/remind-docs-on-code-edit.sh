#!/usr/bin/env bash
# Cursor adapter: same behaviour and config as .claude/hooks/remind-docs-on-code-edit.sh
exec "$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)/.claude/hooks/remind-docs-on-code-edit.sh"
