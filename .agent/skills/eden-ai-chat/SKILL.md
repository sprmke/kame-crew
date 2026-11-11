---
name: eden-ai-chat
description: Chat request path through Eden AI in kame-crew. Use when changing the model list, the chat API route, message persistence, or credit deduction around an assistant reply.
---

# Eden AI chat

Path: client → `services/GlobalApi` → `app/api/eden-ai-model` → Eden AI → credit deduction → `chatThreads` message.

## Invariants

- `EDEN_AI_API_KEY` stays server-side. Never expose it via `NEXT_PUBLIC_*`.
- Validate the body: assistant id, model id, message list.
- Reject the turn when the user has no credit. Do not deliver a reply without a successful deduction.
- Persist user and assistant messages to the same `chatThreads` row, in order.
- Provider errors return a typed error body, not the raw upstream response.
- Never log prompt or completion text that may contain personal data.

## Changing the model list

1. Update `services/AiModelOptions.tsx`.
2. Confirm the provider id exists in Eden AI.
3. Update the README model list if it is user-visible.

## Verify

- `npm run build` passes.
- A chat turn with zero credits is rejected.
- A chat turn with credits decrements the balance once, not twice.
