# Companion settings

The right panel of `/workspace` (and the **Edit companion** dialog, and **Settings** on phone) shows the selected
companion's model, instructions and up to four quick suggestions, with **Save** and **Delete**.

## Sub-features

- Model picker (Free plan: "Upgrade to change AI model", locked)
- Instructions (rich text: Bold, Italic, Underline, Strikethrough, Heading, lists, Quote, Link)
- Quick suggestions: edit, remove, **Add suggestion** (max 4), **Reset**; they show on the empty chat screen
- **Save** (toast "Saved <name>'s settings"), **Delete**, **Cancel**
- Dialog edits stay in the dialog until its **Save**. **Cancel**, Escape, the X and a click outside discard them

## How to get to it (user POV)

Pick a companion in `/workspace`; the right panel shows its settings. Click the instructions text to open the
**Edit companion** dialog. On phone, tap **Settings** in the bottom bar.

## Driving it with control.mjs

Preconditions: onboarding done, Harry selected (the default first companion), at 1280.

| Action      | Command                                                                     | Proof                                                       |
| ----------- | --------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Open editor | `node $C click button "Generate code snippets"`                             | `dialog "Edit companion"` with `textbox "Suggestion 1"`     |
| Edit        | `node $C fill "Suggestion 1" "Review my verify script"`                     | the textbox shows the text                                  |
| Capture     | `node $C screenshot --name edit-companion`                                  | PNG of the dialog                                           |
| Discard     | `node $C click button Cancel` (instead of Save)                             | chat and panel keep the saved suggestion; so does reopening |
| Save        | `node $C click button Save`                                                 | no dialog; toast "Saved Harry's settings"                   |
| The row     | `node $C query userAiAssistants:getAllUserAssistants "{\"userId\":\"$U\"}"` | Harry's `sampleQuestions[0]` is the new text                |
| Shown       | `node $C snapshot`                                                          | `button "Review my verify script"` on the empty chat screen |

## Gotchas

- The editor button's name is the instruction text; `click button "Generate code snippets"` matches Harry's by
  substring. Use another companion's instruction text for other companions.
- Changing the model needs the Pro plan; on Free the picker only offers an upgrade.
