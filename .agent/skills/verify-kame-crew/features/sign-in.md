# Sign in with the local test account

`/sign-in` offers **Continue with Google** and, only in a non-production build, **Use local test account**, which
creates or reuses **Local Test Admin** (`local-test@kame.test`) and lands on `/assistants`, or on `/workspace` once
the user has companions.

## Sub-features

- Local test account button; Google button (never drive it); a signed-in visit to `/sign-in` redirects to the app home

## How to get to it (user POV)

Open `/sign-in` (the landing footer links to it).

## Driving it with control.mjs

Preconditions: `doctor` ok ("app answers" proves the button is offered).

| Action           | Command                                                          | Proof                                                      |
| ---------------- | ---------------------------------------------------------------- | ---------------------------------------------------------- |
| Sign in          | `node $C login local`                                            | `"url"` ends `/assistants` (no companions) or `/workspace` |
| Who is signed in | `node $C snapshot`                                               | `button "Local Test Admin"` in the header                  |
| The row          | `node $C query users:GetUser '{"email":"local-test@kame.test"}'` | `value.credits` is 5000 on a fresh `up`                    |

## Gotchas

- `up` already signs in once; `login local` again is harmless.
- `down` deletes the browser profile and the database; sign in again after `up`.
- The test user has an empty picture, so opening Profile logs errors about an empty `src` (#12, see profile.md).
