# v3 Audit Reconciliation Plan

ChatGPT confirmed our schema interpretation (₹ per point) and confirmed 10 cards as correct. Below is the triage of its proposed fixes.

## Engine reality check

The `Category` enum is fixed at 18 values. Strings outside it (e.g. `wallet`, `emi`, `jewellery`, `accelerated`, `flipkart`, `myntra`, `other`) compile fine but **never match a user's selected transaction category**, so adding them to `excludedCategories` or `categoryCaps` has zero runtime effect on reward math. We use them only when they're genuinely informational (kept as `warningNote`), or apply as cap/exclude entries when they map to an existing enum category.

## Tier A — Apply (high-impact, real fixes)

1. **hdfc-diners-black / hdfc-diners-black-metal** — milestone `spendRequired: 800000 → 400000` (still 10,000 RP, quarterly). Currently overstates threshold 2×.
2. **hdfc-infinia / hdfc-infinia-metal** — set `needsLiveMITCFetch: true` **scoped via warningNote** ("quarterly milestone of 15k RP @ ₹10L unverified; base earn/caps verified"). Keep card recommendable. *Decision needed below.*
3. **hdfc-tata-neu-plus** — remove `insurance` from `excludedCategories` (it's capped, not excluded); add caps for `groceries` (1000), `insurance/utilities/telecom` (2000 each), unit `rupees`, monthly. Currently zeroes out insurance entirely.
4. **axis-vistara** — `defaultRate: 200 → 100` (post-migration: 2 Maharaja Points / ₹200 = ₹100/pt). Keeps `needsLiveMITCFetch: true` and existing warning. Currently understates earn 2×.
5. **hdfc-swiggy** — add `jewellery` to `excludedCategories` (string-only, documentation). Other-spend ₹500 cap is already in `warningNote`.
6. **rbl-shoprite** — add `utilities`, `education`, `government` to `excludedCategories` (real enum values, takes effect). `wallet` added as documentation string.
7. **scapia-federal** — add `creditCardRepayment`, `cash`, `moneyTransfer`, `forex`, `giftCards`, `cryptoDigitalAssets` as documentation strings in `excludedCategories`. Already covers all enum-matched exclusions.
8. **hsbc-live-plus** — already has `cashbackCap: 1000` (the ₹1k/mo cap on the 10% bucket). The proposed `categoryCaps` entry would be redundant and fire on a non-enum string. **Skip — already correct.**

## Tier B — Apply as documentation only (no engine effect, but useful for transparency)

9. **icici-amazon-pay** — swap `insurance` → `international` in `excludedCategories`. ChatGPT couldn't verify insurance exclusion from current MITC; international is officially excluded.
10. **sbi-prime** — add `wallet` (string-only) to exclusions. Add `warningNote`: "10X categories capped 7,500 pts/mo; SI utilities capped 3,000 pts/mo; birthday 5X capped 1,800 pts/yr." (Cap entries on `accelerated`/`birthday` would never fire — note is the honest representation.)
11. **sbi-simplysave / sbi-simplysave-rupay** — add `warningNote`: "Accelerated category points capped at 5,000 pts/month."
12. **hdfc-diners-privilege** — add `categoryCaps` for `insurance/utilities/telecom/groceries` @ 2000 pts/month each (these are real enum categories — will fire).
13. **axis-flipkart** — add `wallet` (string), `government` already present, add `financialInstitutions` (string). Existing per-merchant caps already approximate the structure.

## Tier C — Reject

- **hdfc-tata-neu-infinity categoryRates rewrite** to `{tataPartnerBrands, nonTataEligible, tataNeuUpi}`: would require a new merchant taxonomy. Current `{online, travel, groceries, pharmacy: 5}` is a reasonable approximation of the Tata partner overlap with our enum. Keep, add `warningNote`: "5% rate applies only to Tata-brand partners (Croma, BigBasket, Westside, etc.), not generic merchants in these categories."
- **axis-flipkart categoryRates rewrite** to merchant keys (`flipkart`, `myntra`, `cleartrip`, `preferredMerchants`, `otherEligible`): same reason — requires merchant taxonomy. Current category mapping is the closest approximation available. Add a `warningNote` clarifying merchant-specificity.
- **axis-vistara pointConversion variability**: keep current 0.20/0.50 since `needsLiveMITCFetch=true` already excludes from market recommendations.
- **hdfc-infinia/diners-black education exclusion removal**: the audit suggests dropping blanket `education` and using a warning. Keep `education` exclusion — for the typical user transaction, third-party education apps are how `education` spend lands; the conservative model is correct.

## Decision needed

For **hdfc-infinia/infinia-metal**, ChatGPT wants `needsLiveMITCFetch=true` scoped *only* to the milestone field. Our schema doesn't support per-field flags. Two options:

- **A:** Set `needsLiveMITCFetch=true` on the whole card → it gets excluded from market recommendations. Conservative but penalizes a flagship card whose base earn is verified.
- **B:** Keep `needsLiveMITCFetch=false`, just remove the milestone (or add a `warningNote` saying milestone unverified). Card stays recommendable; users see a transparency note.

I recommend **B** (remove milestone, add warningNote). I'll proceed with B unless you say otherwise.

## Files touched

- `src/data/cards.ts` — ~13 card edits
- `.lovable/plan.md` — append v4 reconciliation notes

No engine, schema, or UI changes.

---

## v4 reconciliation (2026-04-30)

ChatGPT v3 audit triaged into 3 tiers; applied 13 changes to `src/data/cards.ts`:

**Tier A — high-impact corrections:**
1. hdfc-diners-black / hdfc-diners-black-metal — milestone ₹8L→₹4L quarterly (HDFC overstated 2×)
2. hdfc-infinia / hdfc-infinia-metal — removed unverified ₹10L quarterly milestone, added warningNote
3. hdfc-tata-neu-plus — removed `insurance` exclusion (it's capped, not zero); added groceries 1k + insurance/utilities/telecom 2k caps
4. axis-vistara — defaultRate 200→100 (post-migration: 2 MP / ₹200 = ₹100/pt)
5. hdfc-swiggy — added `jewellery` to exclusions
6. rbl-shoprite — added utilities/education/government/wallet exclusions
7. scapia-federal — added cash/moneyTransfer/forex/giftCards/creditCardRepayment/cryptoDigitalAssets exclusions

**Tier B — documentation/transparency:**
8. icici-amazon-pay — swapped `insurance` for `international` in exclusions (insurance unverified)
9. sbi-prime — added `wallet` exclusion + warningNote on 10X/SI/birthday caps
10. sbi-simply-save / sbi-simply-save-rupay — warningNote on 5k pts/mo accelerated cap
11. hdfc-diners-privilege — added utilities/telecom/groceries 2k pts/mo caps
12. axis-flipkart — added wallet/financialInstitutions/jewellery exclusion strings + warningNote on merchant-specific rates
13. hdfc-tata-neu-infinity — warningNote clarifying 5% applies only to Tata partner brands

**Tier C — rejected:**
- Merchant-keyed `categoryRates` rewrites for axis-flipkart and hdfc-tata-neu-infinity (would require new merchant taxonomy outside the 18-value Category enum; current bucketing is closest approximation; warningNotes added for transparency)
- axis-vistara variable pointConversion (already gated by needsLiveMITCFetch)
- hdfc-infinia/diners-black education exclusion removal (conservative model is correct for typical user txns)
- hsbc-live-plus extra cap entry (already covered by existing cashbackCap: 1000)

**Engine constraint documented:** `Category` enum is fixed at 18 values; non-enum strings in `excludedCategories`/`categoryCaps` compile but never match runtime transactions. They serve as documentation only.
