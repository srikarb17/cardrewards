## What I found

The current `hdfc-swiggy-ornge` entry in `src/data/cards.ts` (lines 1911–1924) actually has `defaultRate: 1` — not `100` as described. But the substance of your concern still holds: it is a placeholder.

```ts
{
  id: 'hdfc-swiggy-ornge',
  name: 'Swiggy Ornge HDFC',
  issuer: 'HDFC',
  type: 'cashback',
  annualFee: 500,
  categoryRates: {},          // ← nothing here
  defaultRate: 1,
  cashbackCap: 500,
  excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
  needsLiveMITCFetch: true,    // ← flagged as unverified
  warningNote: 'Pending issuer T&C verification',
  lastVerified: '2026-04-30',
}
```

Because `categoryRates` is empty, the engine will quote a flat 1% for Swiggy, online, dining — every spend type — for a card that actually pays 5% on Swiggy + select online. That's wrong in a different direction than 100%, but still misleading.

The card is not referenced anywhere else (no UI, no tests, no merchant rule, no landing page) — only the dataset entry exists.

## Verification I did do

Official HDFC product page and the Swiggy KFS confirm at a high level:
- ₹500 joining + ₹500 annual
- 5% cashback on Swiggy and "select online" merchants
- 1% on other spends
- 12-month complimentary Swiggy One on activation

What I am **not** confident about without a fresh MITC fetch:
- Exact cap amounts per tier (₹1,500/cycle is likely but not confirmed by primary source in my fetch)
- The precise list of "select online" MCCs
- Whether the new ≥₹249/txn minimum (applied to the parent Swiggy HDFC card on 17 April 2026) also applies here
- Exclusion list specifics (wallet, EMI, jewellery, gift cards)

Per your rule — "If you're not confident in the values, delete it" — I should delete rather than ship half-verified numbers.

## Plan

**Delete the `hdfc-swiggy-ornge` entry entirely** from `src/data/cards.ts` (lines 1909–1924, including the preceding comment block).

That's the only change. No other files reference this id, so no follow-up cleanup is needed.

### When we want to re-add it

Re-add only when we have the official MITC PDF in hand and can populate, at minimum:
- `categoryRates` with the verified Swiggy / select-online rates
- Per-tier caps in `categoryCaps`
- `warningNote` covering min-txn rules, excluded MCCs, and Swiggy-app-only gating (mirroring the pattern we just applied to `hdfc-swiggy`)
- A matching merchant rule in `merchantRewardRules.ts` for `merchantId: 'swiggy'` → `hdfc-swiggy-ornge`

Until then, the card simply won't appear in selectors or rankings — which is safer than quoting wrong numbers.