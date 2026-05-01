
# SpendSmart Improvement Plan

This plan tackles your roadmap in your stated priority order. **Batch 1** (Phases 1–4) is the recommended first implementation pass — it fixes the must-have technical issues and ships the highest-impact UX improvements. Phases 5–9 are scoped here as follow-up batches so you can approve them later one at a time.

---

## Batch 1 — Ship now (Phases 1–4)

### 1. Persist selected cards (Phase 1.1)

**New file:** `src/hooks/useOwnedCards.ts`

A small hook that:
- Reads `ownedCardIds` from `localStorage` on mount, parses as `Set<string>`.
- Exposes `{ ownedIds, toggle, clearAll, setOwnedIds }`.
- On every change, writes back to `localStorage` (key: `spendsmart.ownedCards.v1`).
- Takes the merged `cards` list from `useMergedCards` and **filters out IDs that no longer exist** (cleanup when DB changes).
- Filtering runs once cards finish loading (`!loading`) so we don't wipe valid IDs during the initial fetch.

**Edit:** `src/pages/SpendFlow.tsx`
- Replace local `useState<Set<string>>` with `useOwnedCards(cards, cardsLoading)`.
- No change to `toggleCard` / `clearAll` call sites.

### 2. Replace raw amber Tailwind classes with semantic `reward` token (Phase 1.2)

The `reward` token (`hsl(var(--reward-gold))`) already exists in `tailwind.config.ts` and works in light + dark.

**Edit:** `src/components/RedeemResultPanel.tsx`
- Lines 9–10 (`valueTypeBadge` for `estimated` and `partial`): change `bg-amber-500/10 text-amber-600 border-amber-500/30 dark:text-amber-400` → `bg-reward/10 text-reward border-reward/30`.
- Line 184 (`AlertTriangle` inline icon): `text-amber-500` → `text-reward`.
- Line 227 (`Best-use estimate` label): `text-amber-600 dark:text-amber-400` → `text-reward`.
- Lines 251–252 (warning callout): `border-amber-500/30 bg-amber-500/5` → `border-reward/30 bg-reward/5`; `text-amber-700 dark:text-amber-400` → `text-reward`.

**Edit:** `src/pages/RedeemFlow.tsx`
- Line 58 disclaimer banner: same swap (`amber-*` → `reward`).

No new tokens added.

### 3. Fix typography inconsistency (Phase 1.3)

**Edit:** `src/pages/Auth.tsx` line 54 — `font-serif` → `font-display`.
**Edit:** `src/pages/Admin.tsx` lines 169, 182 — `font-serif` → `font-display`.

### 4. Rename "Also worth considering" → "Full ranked comparison" (Phase 3.4)

**Edit:** `src/components/SpendResultPanel.tsx` line 197.

### 5. Homepage hero rewrite (Phase 2)

**Edit:** `src/pages/Home.tsx`
- Headline → **"Find the best credit card for every Indian spend."**
- Subtext → **"Select the cards you own, enter your spend amount and category, and SpendSmart ranks your cards by real estimated reward value."**
- Replace the two ModeCards' CTA text with **"Check best card for a spend"** (primary) and **"Compare redemption value"** (secondary). Keep the existing two-card layout — it already maps cleanly to primary/secondary.
- Replace footer line with the trust line: **"Built for Indian credit cards. Rewards are estimates and should be verified with the issuer."**
- Keep section-label, italic styling, motion, and existing semantic tokens.

### 6. Spend Optimizer UX upgrades (Phase 3)

**Edit:** `src/pages/SpendFlow.tsx`

- **"Change selected cards" button** on the evaluate step: small `premium-btn-outline` near the steps indicator that calls `setStep('cards')`. Visible only when `step === 'evaluate'`.
- **Indian-format amount input:** convert the amount field from `<input type="number">` to a text input that:
  - Stores raw digits in `amount` state.
  - Displays `Number(raw).toLocaleString('en-IN')` (which produces `1,00,000`).
  - Keeps `inputMode="numeric"` for mobile keypads.
  - Strips non-digits on input.
  - Mirror the same pattern already used in `RedeemFlow.tsx` for points.

**Edit:** `src/components/SpendResultPanel.tsx`

- **Reason labels per card:** add a small inline tag below the card name in `CardBreakdown`'s collapsed header showing one of:
  - `Best because <category> multiplier applies` — when `breakdown.baseReward` reflects a category-specific rate higher than `card.defaultRate`.
  - `Lower because monthly cashback cap may apply` — when `breakdown.warning` exists or the card has a `cashbackCap` and `baseReward` is at the cap.
  - `Excluded for this category` — when `excluded`.
  - Otherwise: omit.
  - Style: `text-[10px] uppercase tracking-wide text-muted-foreground`.
  - Logic lives in a small helper inside `SpendResultPanel.tsx`; it reads from existing `CardResult` fields (no engine changes).

### 7. Redeem Optimizer UX upgrades (Phase 4)

**Edit:** `src/components/RedeemResultPanel.tsx`
- Update `valueTypeBadge` labels:
  - `verified` → "Bank-confirmed value"
  - `estimated` → "Estimated"
  - `partial` → "Partially verified"
  - `needs_verification` → "Needs verification"
  - `unavailable` → "Avoid — paused"
- Add `bestValuePerPoint` quick-label above the hero number: **"Best value"** (already implied — make it explicit as a `section-label`).
- The "Avoid" block (lines 117–132) keeps its label; copy already says "Avoid".

**Edit:** `src/pages/RedeemFlow.tsx`
- **Cashback empty state** (lines around current cashback block): replace copy with:
  > "This is a cashback card. Your reward is usually credited directly to the statement, so there are no points to redeem."
- **No-redemption-data state**: replace with:
  > "Redemption data is not available yet for this card. SpendSmart can still calculate spend rewards, but redemption guidance will be added after verification."

---

## Batch 2 — Trust + mobile + tests (Phases 5, 6, 9)

Will be implemented after Batch 1 is approved and live. Scope:

- **Trust signals:** "Last verified" chip on each card row in `SpendCardSelector`; "Issuer terms vary by MCC, monthly cap, billing cycle and exclusions" line under spend results; clearer source/confidence row on each redemption option (most plumbing already exists).
- **Mobile polish:**
  - Sticky bottom "Reveal best card" button on `SpendFlow` evaluate step (mobile only).
  - Persistent selected-card count chip while scrolling the selector.
  - Larger category buttons on `<sm` breakpoints.
  - Issuer filter chips above the search inside `SpendCardSelector`.
  - Sticky search bar inside the card list dropdown.
- **Tests:** create `src/lib/rewardEngine.test.ts` (vitest already configured) covering: cashback calc, point calc, category multiplier, excluded category, monthly cap, travel uplift, best owned ranking, best market suggestion.

## Batch 3 — Admin polish (Phase 8)

UI-only changes to `src/pages/Admin.tsx`: pending-reports counter, last-scan timestamp, applied-changes count, cleaner devaluation cards, manual card-link control for unmatched scans, before/after rate diff preview. **No changes to `user_roles`, `has_role()`, RLS policies, or server-side admin checks.**

## Batch 4 — SEO + landing pages (Phase 7)

Deferred until core flow is polished. Will add `<title>`/`<meta>` per route, JSON-LD, and the five `/best-credit-card-for-*` landing pages. Not started until you give the go-ahead.

---

## Technical notes

- `rewardEngine.ts` and `cards.ts` are **not modified** in Batch 1. Reason labels are derived from existing `CardResult.breakdown` fields in the UI layer only — keeps engine behavior frozen until tests land in Batch 2.
- localStorage key is versioned (`.v1`) so we can safely change the shape later.
- Auto-generated files (`src/integrations/supabase/client.ts`, `src/integrations/supabase/types.ts`, `.env`) are not touched.
- No new design tokens, no new dependencies.

---

## Files touched in Batch 1

- New: `src/hooks/useOwnedCards.ts`
- Edited: `src/pages/SpendFlow.tsx`, `src/pages/RedeemFlow.tsx`, `src/pages/Home.tsx`, `src/pages/Auth.tsx`, `src/pages/Admin.tsx`, `src/components/RedeemResultPanel.tsx`, `src/components/SpendResultPanel.tsx`

Approve to start Batch 1, or tell me which batch to do first / which items to drop.
