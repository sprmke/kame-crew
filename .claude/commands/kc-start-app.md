# Start the app

Run Next.js and Convex together, in two terminals.

```bash
npx convex dev     # terminal 1: schema and function sync
npm run dev        # terminal 2: Next.js on http://localhost:3000
```

Requires `.env.local` from `env.example` with `NEXT_PUBLIC_CONVEX_URL`,
`NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `EDEN_AI_API_KEY`, and the Stripe keys.

Routes: `/` public landing, `/sign-in`, `/assistants`, `/workspace`.
