# Landing page

`/` is the marketing page: hero, a companion picker with a sample chat, and links into the app.

## Sub-features

- Hero with **Continue to Workspace** (signed in) and **Watch Demo** (`#video`); companion picker ("Select Harry" and others) with a sample reply; header menu below 1024 wide (**Toggle menu**; from 768 the theme toggle stays in the header)

## How to get to it (user POV)

Open the site root.

## Driving it with control.mjs

Preconditions: `up`.

| Action  | Command                                                                                  | Proof                                                                              |
| ------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Open    | `node $C open /`                                                                         | `"url"` ends `/`, `errors` empty                                                   |
| Read    | `node $C snapshot`                                                                       | heading "Your personal companions for every journey", link "Continue to Workspace" |
| Capture | `node $C screenshot --name landing --width 1280`, then `--width 768`, then `--width 375` | three PNGs                                                                         |

## Gotchas

- Signed in, the CTA and the logo point at the app home: `/assistants` until the account has companions (a fresh
  `up`), `/workspace` after onboarding, whatever the CTA label says. Signed-out links are not mapped yet, since `up`
  signs in.
- The hero animates: take screenshots after the command reports `"settled": true`.
