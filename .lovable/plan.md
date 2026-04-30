## ChatGPT material audit — execution plan

ChatGPT flagged **35 cards** (34 high-confidence, 1 medium) in `spendsmart_cards_material_audit.xlsx`. Issues fall into 5 buckets:

1. **Stale point values** — HDFC `pointConversion 0.30 → 0.20` (Nov 2025 cashback redemption update) on Regalia, Regalia Gold, BizPower
2. **Wrong base earn rates** — IDFC family (`defaultRate 200 → 66.67` for 3X), HSBC Premier (`50 → 33.33`), SBI IRCTC Premier, Amex Platinum/Reserve, etc.
3. **Wrong card type / wrong model shape** — HDFC MoneyBack+, Freedom, Swiggy, Axis Flipkart Super Elite (cashback → rewards); Axis Flipkart, ICICI Amazon Pay (generic categories should be merchant-specific)
4. **Missing/stale exclusions & milestones** — HDFC family insurance should be *capped* not blanket-excluded; Amex MRCC/Gold monthly transaction milestones missing; Scapia 27-Feb-2026 devaluation; HSBC Live+ utilities; etc.
5. **Discontinued / live-fetch needed** — RBL Zomato (discontinued May 2023), HDFC Swiggy Ornge (impossible 100% baseYield), Axis Vistara (Air India migration), HDFC Tata Neu Infinity/Plus (UPI cap)

### Schema gap

The current `CreditCard` interface has no way to express:
- Per-category monthly point/cashback caps (e.g. "insurance: 10,000 RP/month")
- Multiple milestones per card (Amex Platinum Travel has 3, Regalia has 2)
- Merchant-specific accelerators (Axis Flipkart: Myntra 7.5% / Flipkart 5% / Cleartrip 5%)

I'll extend the interface minimally and have the engine respect the new fields. Cards we don't touch remain unaffected.

### Schema additions to `src/data/cards.ts`

```ts
export interface CategoryCap {
  category: string;
  cap: number;               // points or rupees per period
  period: 'monthly' | 'quarterly' | 'yearly';
  unit: 'points' | 'rupees';
}

export interface CreditCard {
  // ...existing fields
  categoryCaps?: CategoryCap[];
  milestones?: Milestone[];        // multi-milestone (existing `milestone` stays for back-compat)
  needsLiveMITCFetch?: boolean;    // for HDFC Swiggy Ornge, Axis Vistara
  discontinued?: boolean;          // for RBL Zomato
}
```

`src/lib/rewardEngine.ts`: when calculating reward, if a `categoryCaps` entry matches the txn category, cap the points/cashback. When `needsLiveMITCFetch` or `discontinued` is true, the card is excluded from market recommendations and shown with a warning badge in owned-card results.

### Tiered execution

**Tier A — pure value updates (safe, 18 cards)** — only touch `defaultRate`, `pointConversion`, `travelConversion`, `categoryRates`, `excludedCategories`, `milestone`, `lastVerified`:

- hdfc-regalia, hdfc-regalia-gold, hdfc-bizpower (pointConversion 0.30 → 0.20)
- hdfc-moneyback-plus, hdfc-freedom (cashback → rewards model)
- icici-amazon-pay (merchant-specific categoryRates)
- sbi-prime (replace travel=10 with dining/groceries/dept_stores=10, add utilities=5)
- sbi-irctc-premier (defaultRate 50 → 125, pointConversion 0.50 → 1.0)
- amex-platinum-travel, amex-mrcc, amex-gold, amex-smartearn, amex-platinum-charge, amex-plat-reserve (base earn + exclusions)
- idfc-classic, idfc-select, idfc-millennia, idfc-wealth, idfc-mayura (3X base = 66.67)
- hsbc-live-plus (add utilities to exclusions)
- hsbc-premier (defaultRate 50 → 33.33)
- scapia-federal (expand exclusions for Feb 2026 devaluation)

**Tier B — needs new schema fields (12 cards)**:

- hdfc-infinia, hdfc-infinia-metal — remove insurance from exclusions, add `categoryCaps: [{insurance, 10000 RP, monthly}, {utilities, ..., monthly}, {telecom, ..., monthly}]`
- hdfc-diners-black, hdfc-diners-black-metal — same pattern, insurance cap=5,000 RP/month
- hdfc-swiggy — caps for Swiggy 10% (₹1,500/cycle), online 5% (₹1,500/cycle), other 1% (₹500)
- hdfc-tata-neu-infinity, hdfc-tata-neu-plus — UPI NeuCoins cap=500/month
- hsbc-travelone — accelerated 50,000 RP/month cap + annual milestone
- amex-platinum-travel, amex-mrcc, amex-gold — `milestones[]` array for multi-tier monthly/annual bonuses
- hdfc-regalia, hdfc-regalia-gold — annual 2-tier milestones (₹5L/₹8L)

**Tier C — flag, don't fix (3 cards)**:

- hdfc-swiggy-ornge → set `needsLiveMITCFetch: true`, keep current values inert
- axis-vistara → set `needsLiveMITCFetch: true` pending Air India migration
- rbl-zomato → set `discontinued: true`, exclude from market recommendations
- axis-flipkart, axis-flipkart-super-elite → flag with `needsLiveMITCFetch: true` (merchant-specific quarterly caps need confirmation before encoding)

### Engine changes (`src/lib/rewardEngine.ts`)

1. After computing `baseReward` for cashback cards or `points` for reward cards, check `card.categoryCaps` for a matching category and cap accordingly. Surface the cap in `baseExplanation`.
2. In `evaluate()`, exclude cards where `card.discontinued || card.needsLiveMITCFetch` from `marketResults` (best-market suggestions).
3. For owned cards with those flags, return them in `allOwned` but tag the result with a new `breakdown.warning` string that the UI surfaces.

### UI touch (`SpendResultPanel.tsx`, `RedeemResultPanel.tsx`)

Render `breakdown.warning` as a small amber chip under the card name when present ("Pending issuer T&C verification" / "Discontinued — migrated to RBL Shoprite").

### Files touched

- `src/data/cards.ts` — schema + 33 card edits
- `src/lib/rewardEngine.ts` — categoryCap enforcement + discontinued/live-fetch handling
- `src/components/SpendResultPanel.tsx` — warning chip
- `src/components/RedeemResultPanel.tsx` — warning chip
- `.lovable/plan.md` — append Tier 4 audit results
- `/mnt/documents/spendsmart_cards_audit_v2.csv` — refreshed export after fixes (so you can re-run the dual-LLM check)

### Out of scope (not changing)

- Adding new cards
- Tier 4 cohort from previous round (the 25 "confirmed correct" entry cards)
- Disclaimer / legal text (per memory)
- Hardcoded "merchant-specific" splits where ChatGPT itself said live-fetch is required (parked behind `needsLiveMITCFetch`)

### Order of operations

1. Schema extension + engine changes + UI chip (one batch)
2. Tier A value-only edits to `cards.ts` (one batch)
3. Tier B + Tier C edits using new schema fields (one batch)
4. Regenerate audit CSV → confirm
5. Append results to `.lovable/plan.md`

Estimated 4 turns total. Approve and I'll start with step 1.