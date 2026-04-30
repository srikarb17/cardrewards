# Fix card data flow — admin overrides reach the live calculator

## Problem

`useMergedCards()` merges Supabase `card_overrides` onto the static `allCards` seed, but several live screens still import `allCards` directly. So when an admin changes a rate, cap, exclusion, milestone, or warning note, the calculators keep showing the stale seed values.

Direct `allCards` consumers found in the live flow:
- `src/lib/rewardEngine.ts` — `evaluate()` filters from `allCards` for both owned and market cards.
- `src/pages/RedeemFlow.tsx` — filters and looks up the selected card from `allCards`.
- `src/components/CardSelector.tsx` — issuer list, filtering, selected list from `allCards`.
- `src/components/SpendCardSelector.tsx` — same as above.

(`src/pages/Admin.tsx` legitimately uses raw `allCards` as the seed reference for diffing — it should stay on `allCards`.)

## Changes

### 1. Reward engine — accept cards as input
File: `src/lib/rewardEngine.ts`
- Remove the `allCards` import.
- Change `evaluate(amount, category, ownedIds)` to `evaluate(amount, category, ownedIds, cards: CreditCard[])`.
- Use the passed `cards` array to derive `ownedCards` and `marketCards`. Logic for ranking, 1.5× market threshold, insight strings stays identical.

### 2. SpendFlow — use merged cards
File: `src/pages/SpendFlow.tsx`
- Call `const { cards, loading } = useMergedCards()`.
- Pass `cards` into `evaluate(num, category, ownedIds, cards)`.
- While `loading` and no cached data is available, show a small inline `Skeleton` in the card-select panel (top of step 1) and disable the "Continue" / "Reveal best card" buttons. Because `useMergedCards` already returns the seed immediately as a fallback, the UI stays interactive — the skeleton is only for the very first cold load.

### 3. RedeemFlow — use merged cards
File: `src/pages/RedeemFlow.tsx`
- Replace `import { allCards }` with `useMergedCards()`.
- Use `cards` for the issuer card list and `cards.find(...)` for `selectedCard`.
- Same lightweight loading skeleton treatment as SpendFlow.

### 4. Card selectors — use merged cards
Files: `src/components/CardSelector.tsx`, `src/components/SpendCardSelector.tsx`
- Replace top-level `allCards` import with `useMergedCards()` inside the component.
- Move the `issuers` derivation inside the component (memoized via `useMemo` on `cards`) so it reflects merged data.
- Use `cards` in `filter`/`selected` computations.
- If `loading` (and no cards yet — defensive), render a short list of skeleton rows.

### 5. Fallback + no-crash behavior
Already partially handled in `useCardOverrides.ts`: on Supabase error it returns `seedCards`. Two small hardening tweaks:
- Wrap the `supabase.from("card_overrides").select` call in a `try/catch` so a thrown network error also falls back to `seedCards` (today only `error` is checked).
- Keep the module-level `cached` so subsequent screens get instant data — current behavior preserved.

No console errors, no UI crash, no blocking on Supabase.

### 6. Admin page — unchanged
`src/pages/Admin.tsx` keeps using static `allCards` as the seed reference for diff computation and report linking. That is the correct behavior (admin compares overrides against the immutable seed).

## Technical details

- `evaluate` signature change is the only breaking API change; only one caller (`SpendFlow.handleEvaluate`) needs updating.
- `useMergedCards` already returns `seedCards` synchronously on first render via its initial state, so passing its `cards` into `evaluate` is always safe — no null guards needed in the engine.
- Loading skeleton uses the existing `@/components/ui/skeleton` component to stay consistent with the design system.
- No database, RLS, or edge function changes required.

## Files touched

- `src/lib/rewardEngine.ts` (signature change, drop static import)
- `src/pages/SpendFlow.tsx` (wire `useMergedCards`, pass to `evaluate`, loading state)
- `src/pages/RedeemFlow.tsx` (wire `useMergedCards`, loading state)
- `src/components/CardSelector.tsx` (wire `useMergedCards`)
- `src/components/SpendCardSelector.tsx` (wire `useMergedCards`)
- `src/hooks/useCardOverrides.ts` (try/catch hardening)

## Expected result

Editing a card's rate / cap / exclusion / `warningNote` / redemption fields via the Admin page (which writes to `card_overrides`) is reflected on the next load of SpendFlow or RedeemFlow without a code change. If Supabase is unreachable, the app keeps working off the static seed and shows no error.
