---
name: test-runner
description: Verify a change with the checks this repo actually has. Use after edits.
model: haiku
tools: Bash, Read, Grep, Glob
---

Verify with:

```bash
npm run lint
npm run type-check
npm run test
npm run build
```

`npm run test` (Vitest) covers pure logic only, under `lib/**/*.test.ts`; it needs no DB, Convex, or Stripe
network access.

For a Convex change, also confirm `npx convex dev` reports a successful sync.
For a Stripe change, use Stripe test mode plus `stripe listen`, never a live charge.

Report pass or fail per command, the first error line, and the likely fix. Do not claim a check you did not run.
