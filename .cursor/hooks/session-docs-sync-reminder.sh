#!/usr/bin/env bash
# Cursor adapter: same behaviour and config as .claude/hooks/session-docs-sync-reminder.sh
exec "$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)/.claude/hooks/session-docs-sync-reminder.sh"
