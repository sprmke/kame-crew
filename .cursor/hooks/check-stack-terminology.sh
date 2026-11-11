#!/usr/bin/env bash
# Cursor adapter: same behaviour and config as .claude/hooks/check-stack-terminology.sh
exec "$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)/.claude/hooks/check-stack-terminology.sh"
