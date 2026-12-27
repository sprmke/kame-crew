# Check before PR

Run the checks this repo actually has, in order. Stop at the first failure.

```bash
npm run lint
npm run type-check
npm run test
npm run build
npm run check:ai-tooling-sync
```

Then confirm the change is reflected in `AGENTS.md` or `README.md` if behavior,
env vars, routes, or scripts changed.

Report pass or fail per command. Do not claim a check you did not run.
