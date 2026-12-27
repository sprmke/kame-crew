# Companions list, add and delete

The left sidebar of `/workspace` lists the user's companions with a search box, **+ Add Companion**, and the token
usage card. Picking one opens its chat and settings. Delete lives in the settings panel.

## Sub-features

- Search companions (filters the list as you type); select a companion
- Add Companion dialog: pick a suggested companion or **Start from scratch**, name, title, model (Free: locked), instructions
- Delete with a confirm dialog ("Delete this companion?") that also removes its chat history

## How to get to it (user POV)

Finish onboarding, or open `/workspace`. On phone, tap **Companions** in the bottom bar.

## Driving it with control.mjs

Preconditions: onboarding done (Harry and Emma), `open /workspace` at 1280.

| Action   | Command                                                                                                                                 | Proof                                                                                    |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Search   | `node $C fill "Search companions" Emma`                                                                                                 | snapshot: only `button "Emma Emma Grammar Fixer"` after the search box                   |
| Clear    | `node $C fill "Search companions" ""`                                                                                                   | Harry is back                                                                            |
| Open add | `node $C click button "+ Add Companion"`                                                                                                | `dialog "Add Companion"`                                                                 |
| Pick     | `node $C click button "Mia Personal Tutor"`                                                                                             | name and title filled from Mia                                                           |
| Rename   | `node $C fill "Companion name" "Mia Verify"`                                                                                            | textbox shows the name                                                                   |
| Save     | `node $C click button "Add Companion"`                                                                                                  | no dialog; `button "Mia Verify Mia Verify Personal Tutor"` in the list                   |
| The row  | `node $C query userAiAssistants:getAllUserAssistants "{\"userId\":\"$U\"}"`                                                             | `Mia Verify` first, title `Personal Tutor`                                               |
| Delete   | `node $C click button "Mia Verify Mia Verify Personal Tutor"`, `node $C click button Delete`, `node $C click button "Delete companion"` | `alertdialog "Delete this companion?"` then gone; the query no longer lists `Mia Verify` |

## Gotchas

- With the dialog open, the page behind it is hidden from the accessibility tree, so `click button "Add Companion"`
  hits the dialog's button, not the sidebar's `+ Add Companion`.
- The selected companion also appears in the right panel, so its name shows twice in a snapshot.
- The instructions editor (Tiptap) has no accessible name; `fill` cannot reach it yet.
