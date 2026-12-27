# Profile, credits and plan

The token usage card at the bottom of the left sidebar opens the **Profile** dialog: user, token usage against the
plan's limit, current plan, and the Pro offer (10,000 tokens a month, $10 per month).

## Sub-features

- Token usage card (`0 / 5,000`, progress bar, current plan) in the sidebar
- Profile dialog: name, email, usage, plan, **Upgrade to Pro**, **Close**; header **Free** plan badge

## How to get to it (user POV)

Click the token usage card in the workspace sidebar (on phone, tap **Companions** in the bottom bar first), or open
the user menu in the header and pick **Profile**.

## Driving it with control.mjs

Preconditions: onboarding done, `open /workspace` at 1280.

| Action  | Command                                                                     | Proof                                                               |
| ------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Open    | `node $C click button "Token usage"`                                        | `dialog "Profile"` with `local-test@kame.test`, `0 / 5,000`, "Free" |
| Or      | `node $C click button "Local Test Admin"`, `node $C click menuitem Profile` | the same dialog                                                     |
| Capture | `node $C screenshot --name profile-plan`                                    | PNG of the dialog                                                   |
| Close   | `node $C press Escape`                                                      | no dialog                                                           |

## Gotchas

- Opening the dialog logs three console errors because the test user's picture is empty (`src=""`); they are a
  known app issue (#12), not a regression from your change.
- Never click **Upgrade to Pro** expecting a checkout: Stripe keys are blank under `up`, and a real checkout is
  never allowed. Pro and top-up journeys wait for Stripe test mode.
- At 375 the header user button has no accessible name when the user has no picture (#13). Open the profile with
  `click button Companions`, then `click button "Token usage"`.
