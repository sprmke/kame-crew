#!/usr/bin/env bash
# Cursor adapter: same behaviour and config as .claude/hooks/guard-shipped-migrations.sh
exec "$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)/.claude/hooks/guard-shipped-migrations.sh"
