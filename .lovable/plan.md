Yes — **approve this plan**, with one small wording correction.

The plan is right because the v2 audit response incorrectly assumed a changed schema. Your actual project still uses `defaultRate/categoryRates` as **₹ per point for rewards/travel cards**, confirmed by the note and engine logic in your reconciliation file. So the full “points per ₹100” rewrite should be rejected.

Apply these 9 genuine fixes:

1. `icici-amazon-pay` — add `fuel`, `utilities`, `insurance` exclusions.
2. `axis-flipkart` — add missing exclusions and set `needsLiveMITCFetch=false`.
3. `axis-vistara` — keep `needsLiveMITCFetch=true`; update warning note for Maharaja Points migration.
4. `amex-gold` — add `fuel` exclusion and utilities monthly cap.
5. `amex-platinum-travel`, `amex-plat-reserve`, `amex-platinum-charge` — add Travel With Points pause warning.
6. `hdfc-swiggy` — add other-spend ₹500/month cap.
7. HDFC premium cards — add grocery cap; add Regalia/Regalia Gold insurance/utilities/telecom caps if missing.
8. `hdfc-tata-neu-infinity` — add grocery/insurance/utilities/telecom caps.
9. `idfc-select`, `idfc-wealth`, `idfc-millennia` — remove fake ₹20k milestone and use a warning note instead.

Small correction: for `hdfc-swiggy`, don’t use `category: 'online'` for the ₹500 cap if `online` already represents the 5% online bucket. Use a clearer internal key if supported, like `other`, `base`, or `eligibleOtherSpends`. Otherwise the app may confuse the ₹1,500 online cap with the ₹500 general-spend cap.

Best implementation wording:

```ts
{ category: 'other', cap: 500, period: 'monthly', unit: 'rupees' }

```

or, if your category enum does not support `other`, keep it in `warningNote` until the schema supports base-category caps.

Also yes: update the export header/prompt to clearly say:

```txt
For rewards/travel cards, defaultRate and categoryRates are ₹ spent per 1 point.
For cashback cards, they are cashback percentages.

```

That will prevent the same false-premise audit error next time.
---

## v3 reconciliation (2026-04-30)

ChatGPT's v2 audit was based on a false premise: it assumed `defaultRate` had been changed to "points per ₹100", but the schema in `src/data/cards.ts` (line 75 header, plus engine `points = amount / spendRatio`) is and always has been **₹ per point** for rewards/travel cards. The "STILL WRONG (Tier A)" global rewrite would have inflated yields by ~5×; rejected entirely.

Strengthened the schema header comment so future audit prompts can't misread it.

Applied 9 genuine fixes:

1. icici-amazon-pay → exclusions: +fuel, +utilities, +insurance
2. axis-flipkart → exclusions: +utilities, +telecom, +insurance, +government, +education; dropped needsLiveMITCFetch (T&C is public)
3. axis-vistara → updated warningNote with Maharaja Points (2/4/6 per ₹200 across Base/Sig/Inf); kept needsLiveMITCFetch
4. amex-gold → +fuel exclusion (Jun 2025); +utilities cap 10k MR/mo
5. amex-platinum-travel / amex-platinum-charge / amex-plat-reserve → warningNote for Travel With Points pause (27 Jan 2026)
6. hdfc-swiggy → warningNote for 1% other-spend ₹500/mo cap (no `other` category in taxonomy, kept as note per user feedback)
7. hdfc-infinia / hdfc-infinia-metal / hdfc-diners-black / hdfc-diners-black-metal → +grocery cap 2k pts/mo
8. hdfc-regalia / hdfc-regalia-gold → +insurance/utilities/telecom/groceries caps (2k pts/mo each)
9. hdfc-tata-neu-infinity → +grocery/insurance/utilities/telecom caps (2k NeuCoins/mo each)
   idfc-select / idfc-wealth / idfc-millennia → removed misleading ₹20k "milestone" entries (it's a tier flip, not a bonus); replaced with warningNote so users understand engine models the lower 3X tier.

Items deferred (out of scope for this pass):
- Adding axis-vistara-signature, axis-vistara-infinite, idfc-wow rows
- New `tieredEarn` schema field + engine logic (would more accurately model IDFC ₹20k threshold)
- Splitting education into `education_third_party_apps` (requires Category enum + UI changes)
