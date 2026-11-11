---
name: convex-data
description: Convex schema, query, and mutation changes in kame-crew. Use when adding a table, field, index, query, or mutation, or when a Convex read is slow or returns the wrong user's rows.
---

# Convex data

Read `AGENTS.md` § Data model first.

## Checklist

1. Schema change in `convex/schema.ts`, using `v.*` validators.
2. Index for every new query shape (`.index('by_user', ['userId'])`).
3. `userId` filter on every user-owned read and write. Never accept it from the client.
4. Regenerate types by running `npx convex dev` while Next.js is running.
5. Update the data model table in `AGENTS.md` if a table or field is added or removed.

## Rules

- One mutation per intent. No generic partial update.
- Optional field additions are safe. Removing or renaming a field needs a plan for existing rows.
- No external HTTP inside a mutation. Use an action.
- Never grant credits without an idempotency key.

## Verify

- `npm run build` passes.
- The Convex dashboard shows the new index.
- A second user's rows are not visible in the query result.
