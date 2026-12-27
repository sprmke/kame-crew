# Chat

The middle of `/workspace` is the chat with the selected companion: an empty state with suggestions, a message box
with image attach and voice input, chat history, and **New chat**. Each reply comes from Eden AI and deducts credits.

## Sub-features

- Empty state "Ask <name> anything" with up to four suggestion buttons
- Message box (`Type your message...`), Enter to send, **Attach image**, **Start voice input**
- Chat history panel (**Open chat history**, **Close history**, **New chat**, **Start new chat**)

## How to get to it (user POV)

Pick a companion in `/workspace`. On phone, tap **Chat** in the bottom bar.

## Driving it with control.mjs

Preconditions: onboarding done, at 1280. Eden AI is blank under `up`, so a reply never arrives.

| Action        | Command                                                                          | Proof                                                                                 |
| ------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Read          | `node $C snapshot`                                                               | heading "Ask Harry anything", four suggestion buttons, "No chats yet"                 |
| Type and send | `node $C fill "Type your message..." "Hello from verify"`, `node $C press Enter` | `errors` has HTTP 500 on `/api/eden-ai-model` and "Eden AI API key is not configured" |
| No charge     | `node $C query users:GetUser '{"email":"local-test@kame.test"}'`                 | `value.credits` still 5000                                                            |

## Gotchas

- Without an Eden AI key the send fails by design: the expected `errors` above are the proof the request was made
  and refused. Never add a real key to make a reply land; a reply journey needs a local Eden AI stand-in first.
- No thread is created when the reply fails, so chat history stays "No chats yet".
- The message box exists twice in the DOM (desktop and phone); `fill` picks the visible one.
