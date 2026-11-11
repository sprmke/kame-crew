---
name: stripe-credits
description: Stripe checkout, subscriptions, top-ups, and credit grants in kame-crew. Use when touching app/api/webhook, create-checkout-session, create-subscription, create-topup-checkout, cancel-subscription, or any credit balance change.
---

# Stripe and credits

## Invariants

- The webhook grants credits. The success page only reads.
- Idempotent by `stripeSessions.sessionId`. Check, write, and record in one operation.
- Verify `STRIPE_WEBHOOK_SECRET`. Reject unsigned or stale requests.
- Read price, amount, and customer server-side. Never trust the client.
- Credits never go negative.
- Never run a live payment, subscription change, or customer mutation to test. Use test mode and the Stripe CLI.

## Flow

```text
checkout complete -> Stripe -> /api/webhook
  -> verify signature
  -> dedupe by sessionId
  -> update credits or subscription
  -> record stripeSessions row
```

## Verify

- Replaying the same webhook event twice grants credits once.
- A forged signature is rejected.
- `npm run build` passes.
