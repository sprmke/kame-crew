# Cursor rules — Kame Crew

After clone: `npm run setup:ai-tooling`.

Canonical project brief: `AGENTS.md`.

## Always-on

| Rule                            | Purpose                         |
| ------------------------------- | ------------------------------- |
| `project-context.mdc`           | Stack and where to edit         |
| `ai-usage.mdc`                  | Session hygiene                 |
| `documentation-maintenance.mdc` | Docs sync                       |
| `human-copy.mdc`                | Copy policy                     |
| `git-commits.mdc`               | No AI attribution               |
| `no-prod-deploy.mdc`            | Prod guard (unlock: `crewwave`) |
| `markitdown-mcp.mdc`            | PDF/Office via MCP              |

## Scoped

`security.mdc`, `nextjs-conventions.mdc`, `convex-conventions.mdc`, `billing-stripe.mdc`, `ui-minimal-copy.mdc`.

Skills: `.agent/skills/`. Commands: `.claude/commands/`. Subagents: `.claude/agents/`.
