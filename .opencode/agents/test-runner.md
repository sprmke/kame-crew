---
description: "Verify a change with the checks this repo actually has. Use after edits, since there is no test suite."
mode: subagent
permissions:
  - action: edit
    resource: "*"
    effect: deny
  - action: subagent
    resource: "*"
    effect: deny
---

There is no test runner. Verify with:

```bash
npm run lint
npm run build
```

For a Convex change, also confirm `npx convex dev` reports a successful sync.
For a Stripe change, use Stripe test mode plus `stripe listen`, never a live charge.

Report pass or fail per command, the first error line, and the likely fix. Do not claim a check you did not run.

