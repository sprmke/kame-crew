# Onboarding: choose companions

`/assistants` shows the ten curated companions as selectable cards. **Continue** stays disabled until at least one
is picked, then saves them as the user's companions and opens `/workspace`.

## Sub-features

- Companion cards with checkbox, image, name and title; **Continue** (disabled with nothing picked)

## How to get to it (user POV)

First sign-in with no companions lands here. The **KameCrew** logo in the app header also links here.

## Driving it with control.mjs

Preconditions: `login local` on a fresh `up` (no companions yet).

| Action   | Command                                                                          | Proof                                                            |
| -------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Read     | `node $C snapshot`                                                               | heading "Choose your companions", `button "Continue" [disabled]` |
| Pick     | `node $C click button "Emma Emma Grammar Fixer"`, then `"Harry Harry Developer"` | snapshot: Continue no longer `[disabled]`                        |
| Continue | `node $C click button Continue`, then `node $C wait-settle --path /workspace`    | `"url"` ends `/workspace`                                        |
| The rows | `node $C query userAiAssistants:getAllUserAssistants "{\"userId\":\"$U\"}"`      | `value[].name` is `Harry`, `Emma` (newest first)                 |

## Gotchas

- Card names repeat the name (image alt plus heading): `"Emma Emma Grammar Fixer"`.
