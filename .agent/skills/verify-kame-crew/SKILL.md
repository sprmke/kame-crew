---
name: verify-kame-crew
description: Launch this worktree's KameCrew on its own local Convex backend, sign in with the local test account, drive it like a user (onboarding, companions, settings, chat, profile), read the rows it wrote and capture screenshots. Use to prove a UI or flow change works in the real app before review.
---

# verify-kame-crew

`control.mjs` is a small CLI on `playwright-core` (the browsers are already installed on this Mac; never run
`playwright install`). Each command prints one JSON object; `"ok": false` exits 1 with `error` and `hint`. From the
worktree root: `C=.agent/skills/verify-kame-crew/control.mjs`, then `node $C --help`. Feature map:
[features/README.md](features/README.md). Self-test: `node --test .agent/skills/verify-kame-crew/control.test.mjs`.

## Launch

`node $C up` needs Docker Desktop running and refuses while your own `next dev` serves from this worktree (both
would write `.next`). It:

1. starts a self-hosted Convex backend (`ghcr.io/convex/convex-backend`, pinned digest) in a container named
   `kame-crew-verify-<hash of the worktree path>`, on free loopback ports, with an empty database;
2. pushes `convex/` with `convex dev` run from `.local/verify/convex-cwd`, so it never reads or rewrites
   `.env.local` and never touches a hosted deployment;
3. starts `next dev` on this worktree's port (`npm run ui:port`, 3400 to 3499) with `NEXT_PUBLIC_CONVEX_URL` set to
   that backend and the Eden AI and Stripe keys blank for that process only;
4. waits until `/sign-in` offers **Use local test account**, checks the served bundle points at the local backend,
   then signs in once and checks the browser's only Convex socket is the local one.

First run: up to 10 minutes (image pull, first compile). Later runs: about 15 seconds. Running `up` again while
everything is healthy reuses it (`"reused": true`). Logs: `.local/verify/next.log`, `.local/verify/convex.log`;
state (PIDs with start times, container id, ports, width): `.local/verify/state.json`.

The database starts empty on a fresh `up` (after `down`; a reused `up` keeps the data): there is no seed script.
The first sign-in creates **Local Test Admin** (`local-test@kame.test`, 5,000 credits, Free plan) with no companions,
so the app opens on onboarding. When a journey needs an empty account, run `down`, then `up`.

## Doctor

`node $C doctor` is read-only. Drive only when `ok` is true. Checks: the `next dev` and `convex dev` PIDs are the
ones `up` started (start time and folder); the port's listener is in next's process group; the container is the one
`up` started (id, start time, worktree label); the backend answers `/version`; `users:GetUser` runs (functions are
pushed); `/sign-in` answers 200 with the local button; the served bundle's Convex URL is the local backend. It also
prints `head`, `dirty` and `testUserExists`.

## Drive

```bash
node $C login local                     # Use local test account: local-test@kame.test
node $C open /workspace                 # paths only, on this worktree's origin
node $C snapshot                        # accessibility tree: roles and names for click and fill
node $C click button "Continue"         # exact name first, then a unique substring
node $C fill "Search companions" Emma   # label, placeholder or textbox name
node $C press Escape
node $C wait-settle --path /workspace   # wait for a redirect to land
node $C query users:GetUser '{"email":"local-test@kame.test"}'   # read a row
```

- Each command checks the page is on this worktree's exact origin, then waits until requests finish and the layout
  stops changing (`"settled": true`; when false, `pending` lists open requests).
- `click` and `fill` only match visible elements: the app renders some inputs twice (desktop and phone layouts).
- `errors` lists console errors, page errors and HTTP 4xx/5xx seen during the command; `console` lists all of them
  since `up`. Any entry is a finding unless the feature's Gotchas name it.
- `query` runs a Convex **query** on the local backend only; mutations are refused by the backend.
- One headless Chromium per worktree stays open between commands, so a dialog opened by one command is still open.
- The test session lives only in the page's memory: a full reload or a new browser (`doctor` says
  `browser: stopped`) signs it out. `open` then fails with `the test session is gone`; run `login local` again.
- `open` fails when the app redirects somewhere else (`open /workspace landed on /assistants` on an account with no
  companions): open the page it landed on, or check the feature map for that route.
- The Next.js dev badge is hidden while `click`, `fill` and `press` run, so it never takes a click from the app.
  An app element that covers the target still fails the command.
- Never Google OAuth or a real account; never coordinates.

## Evidence

`node $C screenshot [--name <slug>] [--pr <n>] [--width 375|768|1280] [--full] [--allow-unsettled]` writes
`~/Projects/personal-projects/kame-ops/state/evidence/kame-crew-<pr|local>/<HEAD>/<name>-<width>.png`, where
`st-agent evidence upload` finds it. The width stays for later commands. The Next.js dev badge is hidden in
screenshots. A page that did not settle is refused unless `--allow-unsettled` (a loading state on purpose). Never
commit media.

- Drive the real user path (links, buttons, forms), not internal setters or test-only endpoints.
- Capture the action and the resulting state with `errors` empty, and check the side effect with `query` (the
  companion row written, the credits left), not only a toast.
- Eden AI and Stripe are blank on purpose: never paste real keys to make chat or checkout pass. A journey that needs
  them proves the request is sent and refused, and that no credits move.
- When a journey needs data the empty database lacks, it fails and the reason goes in that feature's Gotchas. Never
  weaken a journey to make it pass.

## Cleanup

`node $C down` (try `--dry-run` first) stops the browser, `next dev` and `convex dev` process groups `up` started,
each only after its PID, start time and folder still match, and removes the container only when its id, start time
and worktree label match. It deletes the database, browser profile and the backend admin key with them, and keeps
the logs and evidence. Run it after every failed attempt too, and before you end the task.
