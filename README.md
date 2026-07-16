# SpendSmart

**Best Indian credit card for every spend.**

SpendSmart is a free research tool for Indian credit card holders. Pick the cards you own, enter your spend amount and category, and SpendSmart ranks your cards by real estimated rupee return — caps, exclusions and category rates included.

Live: [www.bsrikar.com](https://www.bsrikar.com)

## Features

- **Spend Optimizer** — best card for a specific transaction across your wallet.
- **Redeem Optimizer** — best redemption path (cashback, transfer partner, voucher) for any rewards balance.
- **150+ Indian credit cards** from HDFC, ICICI, Axis, SBI, Amex, IDFC and more.
- **Real engine** — category MCCs, monthly caps, exclusions, milestone bonuses, point conversion, travel uplift.
- **Editorial design** — warm off-white, DM Serif Display + Inter, dual light/dark theme.
- **Persistence** — selected cards saved to your browser's localStorage. Nothing leaves your device.

## Stack

- Vite + React 18 + TypeScript
- Tailwind CSS v3, shadcn/ui, Framer Motion
- Lovable Cloud (managed Supabase) for auth, card-override storage and the devaluation scanner edge function
- Vitest for unit tests

## Run locally

```bash
bun install
bun dev
```

Open <http://localhost:8080>. Hot reload, dark mode and the full card database all work offline against the seed dataset; live overrides require backend credentials.

### Env vars

Lovable Cloud auto-populates `.env`. For a standalone checkout, copy `.env.example` to `.env` and fill in:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_PROJECT_ID`

## Tests

```bash
bunx vitest run
```

Reward engine, audit, feedback validation and card discovery all have unit coverage.

## Deploy

This project is built and hosted via [Lovable](https://lovable.dev). Pushing changes in the Lovable editor publishes automatically. The custom domain `www.bsrikar.com` is wired through Lovable's domain settings.

If migrating elsewhere: standard Vite build (`bun run build`) outputs a static `dist/` folder. Pair with any static host (Vercel, Netlify, Cloudflare Pages). The Supabase edge functions in `supabase/functions/` deploy via the Supabase CLI.

## Legal

Reward rates are **estimates** based on published MITC. Actual rewards depend on MCC, billing cycle, exclusions, caps and regional offers. Always verify with your issuer. See [/terms](https://www.bsrikar.com/terms) and [/privacy](https://www.bsrikar.com/privacy).
