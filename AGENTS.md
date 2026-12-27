# AGENTS.md

Single always-loaded context for every AI tool on this repo: Codex, Cursor, Claude Code, OpenCode.
`CLAUDE.md` imports this file. `.cursor/rules/*.mdc` adds scoped constraints. `opencode.json` lists the always-on rules.

## What this is

**KameCrew** — a web app for building a personal team of companions. Users pick curated companions or create their own, chat in a three-panel workspace, spend token credits, and upgrade with Stripe. Real-time data lives in Convex. Chat is proxied through Eden AI.

Stack: **Next.js 15 App Router + React 18 + TypeScript + Tailwind 3 + shadcn/ui**. Backend and database: **Convex** (queries, mutations, schema in `convex/`). Auth: **Google OAuth** via `@react-oauth/google`. AI: **Eden AI** (`/api/eden-ai-model`). Payments: **Stripe** Checkout plus `/api/webhook`. Hosting: Vercel.

**npm is the canonical package manager** (`packageManager: npm@11.18.0`, `package-lock.json`). Ignore stray `bun.lock` and `pnpm-lock.yaml`.

## Commands

```bash
npm ci                 # canonical install
cp env.example .env.local
npm run dev            # Next.js on http://localhost:3000
npx convex dev         # Convex dev sync, run alongside next dev
npm run build          # production build
npm run start          # production server
npm run lint / lint:fix
npm run format
npm run test            # Vitest, pure logic in lib/**/*.test.ts; no DB, Convex or server needed
stripe listen --forward-to localhost:3000/api/webhook   # local webhooks
```

Vitest covers pure logic only (no DOM, no Convex, no Stripe network calls). Still verify everything else
with `npm run test`, `npm run lint`, `npm run type-check` and `npm run build`.

`npm run test` needs Node >=20.19 or >=22.12 (Vitest's nested `vite@7.3.8`). Not declared in `package.json`'s
`engines`: that field also gates `npm run build`/Vercel's deploy, which doesn't run tests and shouldn't be
blocked by a dev-only requirement. Check your local Node version (`node -v`) if `npm run test` fails to start.

## Architecture

```text
app/
  (main)/               landing, /assistants onboarding, /workspace chat
  (auth)/sign-in        Google sign-in
  api/                  Eden AI chat, Stripe checkout/webhook/topup, sync
components/
  landing/              marketing sections
  ui/                   shadcn primitives (New York)
  magicui/              animated marketing components
convex/                 schema.ts, users.ts, userAiAssistants.ts, chatThreads.ts
context/                Auth, Assistant, Thread React context
services/               client API wrappers (GlobalApi, AiModelOptions, AiAssistantsList)
hooks/, lib/            shared client helpers
```

### Data model (Convex)

| Table              | Purpose                                                           |
| ------------------ | ----------------------------------------------------------------- |
| `users`            | profile, `credits`, `topupCredits`, `stripeCustomerId`, `orderId` |
| `userAiAssistants` | companion: name, title, image, instruction, model, `userId`       |
| `chatThreads`      | messages per user + assistant, indexed by `by_user_assistant`     |
| `stripeSessions`   | processed Stripe sessions, unique by `sessionId`                  |

All user-owned rows carry `userId`. Every query and mutation must filter by the authenticated user. Never trust a `userId` sent from the client.

### Credits and billing invariants

- A user starts with **5,000** credits. Pro is **10,000** credits ($10/month).
- Chat deducts credits per assistant reply. Do not allow a reply to land without a successful deduction.
- Stripe webhook handling must be **idempotent**: `stripeSessions.sessionId` is the dedupe key. Never grant credits twice for one session.
- Never trust a client-sent amount or plan. Read the Stripe session server-side.
- Never trigger a real payment, top-up, or subscription change to test a flow. Use Stripe test mode and fixtures.

### API routes

`app/api/**` are serverless handlers. Keep secrets server-side only. Validate the incoming body before touching Stripe, Convex, or Eden AI. Return typed JSON and a correct status code.

## Conventions

- **TypeScript strict.** No `any` in new code. Prefer `type`/`interface` at module scope; no default exports for components.
- **Server vs client.** Add `'use client'` only where state, effects, or browser APIs are needed. Keep marketing pages server-rendered.
- **Convex.** Schema changes go in `convex/schema.ts`; add an index for every new query shape. Use `v.*` validators for every argument. Prefer one mutation per intent over a generic `update`.
- **Styling.** Tailwind utilities plus shadcn primitives. Reuse `cn()` and existing tokens; no raw hex values, no gradients unless the existing design already uses them.
- **Secrets.** `.env.local` only, never committed. Never log tokens, API keys, or full user records.
- **Copy.** Prefer no extra UI prose. When text is required: short, plain, no AI tells, no em dashes.
- **Docs.** The README is the product source of truth. Update it when behavior, env vars, routes, or scripts change.

## Don'ts

- Do not add a second backend, ORM, or database. Convex is the data layer.
- Do not add tRPC, Drizzle, Prisma, Supabase, or a Python service.
- Do not move auth off Google OAuth without an explicit decision.
- Do not store access tokens anywhere except the existing client storage path.
- Do not send a Stripe price, amount, or customer id from the client and trust it.
- **Production deploys and migrations without unlock.** Never run or recommend `vercel --prod`, `convex deploy`, or a production Stripe operation unless the user said **`crewwave`** in the same message.
- Do not attribute commits to Cursor, Claude, Codex, OpenCode, or any AI tool.

## Agent tooling

| Provider    | Entry point                                           |
| ----------- | ----------------------------------------------------- |
| Codex       | this file + `.codex/README.md`                        |
| Cursor      | this file + `.cursor/rules/README.md`                 |
| Claude Code | `CLAUDE.md` (imports this file) + `.claude/README.md` |
| OpenCode    | this file + `.opencode/README.md`                     |

Setup: `npm run setup:ai-tooling`. Drift: `npm run check:ai-tooling-sync`.

Prove UI and flow changes with skill `verify-kame-crew` (`.agent/skills/verify-kame-crew/`): it launches this worktree on its own local Convex backend, signs in with the local test account, drives the app and captures screenshots. Its self-test: `node --test .agent/skills/verify-kame-crew/control.test.mjs`.

MCP servers: `context7`, `markitdown`, `playwright`.

## Global agent skills

This machine has a shared library at `~/.agents/skill-library` that every provider reads. Only five behaviour skills are always visible. For anything else, open `~/.agents/skill-library/agent-skills-index/SKILL.md`, find the skill, then read it. Repo skills and rules always win.
