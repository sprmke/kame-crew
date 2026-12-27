# KameCrew feature map

`C=.agent/skills/verify-kame-crew/control.mjs`. Baseline: `node $C up` (it signs in once), `node $C doctor` ok.
`down` wipes the database, so `up` after `down` starts from an empty one; an `up` that reuses a running one
(`"reused": true`) keeps its data.

Data after the first sign-in: **Local Test Admin** (`local-test@kame.test`), 5,000 credits, Free plan, no
companions. The ten curated companions (Jack, Emma, Olivia, Liam, Harry, James, William, Mia, Ava, Ethan) come from
`services/AiAssistantsList`, not the database. Get the user id for `query` with:

```bash
U=$(node $C query users:GetUser '{"email":"local-test@kame.test"}' | node -e 'process.stdin.on("data",d=>console.log(JSON.parse(d).value._id))')
```

Conventions: find names with `snapshot`; 1280, 768 and 375 render different layouts (phone has a bottom bar with
Companions, Chat and Settings), so prove a UI change at all three; a screenshot width stays set until the next `--width`.
Journeys build on each other in this order: sign in, onboarding, then the rest.

| Feature                         | Route         | File                                           |
| ------------------------------- | ------------- | ---------------------------------------------- |
| Landing page                    | `/`           | [landing.md](landing.md)                       |
| Sign in with the test account   | `/sign-in`    | [sign-in.md](sign-in.md)                       |
| Onboarding: choose companions   | `/assistants` | [onboarding.md](onboarding.md)                 |
| Companions list, add and delete | `/workspace`  | [companions.md](companions.md)                 |
| Companion settings              | `/workspace`  | [companion-settings.md](companion-settings.md) |
| Chat                            | `/workspace`  | [chat.md](chat.md)                             |
| Profile, credits and plan       | `/workspace`  | [profile.md](profile.md)                       |

Not mapped yet: chat history threads (need a chat reply, so Eden AI), image attach, voice input, Pro checkout,
top-up and the payment success modal (need Stripe test mode).
