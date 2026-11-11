#!/usr/bin/env bash
# Cursor adapter: same behaviour and config as .claude/hooks/format-edited-file.sh
exec "$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)/.claude/hooks/format-edited-file.sh"
