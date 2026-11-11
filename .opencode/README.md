# OpenCode — Kame Crew

- **Instructions:** `AGENTS.md` (auto-discovered by V2)
- **Always-on rules:** `.cursor/rules/*.mdc` via `opencode.json` → `instructions`
- **Skills:** `.agent/skills/` + `.agents/skills/`
- **Commands:** `.opencode/commands/` (symlinks to `.claude/commands/`)
- **Agents:** `.opencode/agents/` (V2 frontmatter)
- **MCP:** `opencode.json` → `mcp.servers` (mirrors `.mcp.json`)
- **Guards:** `opencode.json` → `permissions` array

Setup: `npm run setup:ai-tooling` · Drift: `npm run check:ai-tooling-sync`

The machine library at `~/.agents/skill-library` is not loaded directly; use
`agent-skills-index` to read a skill by path when a task needs it.
