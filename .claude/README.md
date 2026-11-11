# Claude Code — Kame Crew

`CLAUDE.md` imports `AGENTS.md`, the canonical brief for every provider.

- **Skills:** `.agent/skills/` → `.claude/skills/` (symlinks)
- **Commands:** `.claude/commands/` (`/kc-*`)
- **Agents:** `debugger`, `security-auditor`, `test-runner`, `verifier`, `design-reviewer`
- **Hooks:** `.claude/settings.json` + `.claude/hooks/` (config in `.ai-tooling.json`)
- **MCP:** root `.mcp.json`

## Hooks

| Hook                            | Event                  | Purpose                                  |
| ------------------------------- | ---------------------- | ---------------------------------------- |
| `session-docs-sync-reminder.sh` | SessionStart           | Injects the docs-sync mandate            |
| `guard-shell.sh`                | PreToolUse Bash        | Blocks prod deploy and destructive shell |
| `guard-shipped-migrations.sh`   | PreToolUse Edit        | Blocks shipped-migration edits           |
| `format-edited-file.sh`         | PostToolUse Edit/Write | Prettier                                 |
| `check-stack-terminology.sh`    | PostToolUse Edit/Write | Warns on out-of-scope stack terms        |
| `remind-docs-on-code-edit.sh`   | PostToolUse Edit/Write | Reminds to update docs                   |

Setup: `npm run setup:ai-tooling` · Drift: `npm run check:ai-tooling-sync`
