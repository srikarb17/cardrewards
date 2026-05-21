# SpendSmart Rewards & Redemption Verification Report

**Date:** May 21, 2026
**Scope:** Engine logic review + Tier-1 verification (5 marquee cards) + redemption breakdown for 4 major programs
**Trust level:** Sources are reputable Indian credit-card aggregators (CardExpert, Cardinsider, LiveFromALounge, Paisabazaar, CardMaven, SaveSage, Business Standard) cross-checked against issuer pages where available. Treat findings as "high-confidence but not legally definitive" — always verify against the issuer's current MITC before any specific transaction.

---

## Part 1 — Engine logic review

Read `src/lib/rewardEngine.ts` end to end. The architecture is sound. Five things worth knowing:

### 1.1 ✅ Caps math is correct for the simple case
The single-cap path (cashback `cashbackCap`, rewards `categoryCaps[].cap`) is implemented correctly. Cap is applied to the current transaction; cap message is surfaced. Good.

### 1.2 ⚠️ **Bug: SBI Cashback has TWO sub-caps, schema only models ONE**
SBI Cashback's real structure as of April 2026: ₹2,000/cycle online + ₹2,000/cycle offline + ₹4,000 overall cap. Your schema models only the total ₹4,000 cap. **Impact:** A user spending ₹40,000 online would see "₹2,000 cashback" predicted — correct number, but the engine wouldn't say "you've hit the ₹2,000 online sub-cap." A user spending ₹50,000 online would see ₹2,500 predicted vs. actual ₹2,000.

**This is the same shape as HDFC Millennia's separate online/offline caps.** Not a one-off.

**Fix options (in order of effort):**
- **Quick:** Add `warningNote` to SBI Cashback + Millennia: "₹2,000 online + ₹2,000 offline sub-caps within the ₹4,000 monthly cap." Users at least see the constraint.
- **Better:** Add a `cashbackSubCaps?: { category: 'online' | 'offline'; cap: number; period: 'monthly' }[]` field to the `CreditCard` interface and have `calculateReward` apply it after computing the headline cashback.
- **Best:** Generalize. Many cards have sub-caps (HDFC Tata Neu, IDFC FIRST Wealth, etc.). Worth a proper schema refactor — but post-launch, after user feedback tells you which sub-caps actually matter.

### 1.3 ⚠️ **Bug: Cap in points unit ignores monthly cap on a single transaction**
Looking at lines 215-226 — when `categoryCap.unit === 'points'`, you compute `capInRupees = cap × pointConversion`. That's the *monthly* point cap converted to rupees. Then you compare it to *this single transaction's* baseReward. So if HDFC Infinia has a 10,000-RP/month insurance cap (₹5,000 in rupees), the engine will only kick in the cap when ONE transaction exceeds ₹1.5L on insurance (10,000 pts × ₹150/pt earn rate). That's wrong — it should treat the cap as the upper bound on the cumulative monthly reward, and the engine has no way to know cumulative spend.

The honest fix here is a UI text change, not an engine change: explain to users that "this cap is per-month — across all transactions in this category, you can earn at most X." The current behavior is forgivable because the engine genuinely can't know prior-month spend, but the wording is misleading. Audit each category cap's `capApplied` message — it currently reads as if it applies to *this transaction*, which understates the protection.

### 1.4 ✅ Milestones handled correctly
Lines 230-244 — milestones are surfaced as informational, not pro-rated into the transaction reward. Good. This was a subtle decision and the comment in the code explains it well.

### 1.5 ⚠️ Travel-vs-cashback comparison floor uses `?? 0.25` default
Lines 175-176, 192 — when `pointConversion` is undefined, you default to ₹0.25/pt. This is wrong for cards like SBI Cashback where there are no points at all (it's a cashback card and never hits this branch, so it's fine), but for any rewards card without `pointConversion` set explicitly, you'll silently produce ₹0.25/pt numbers that the user thinks are official. **Audit:** grep for rewards/travel cards in `cards.ts` that omit `pointConversion`. Either fix the defaults or throw a console.error in dev mode when the field is missing on a rewards card.

```bash
# Quick check command
grep -B1 -A8 "type: 'rewards'\|type: 'travel'" src/data/cards.ts | grep -L "pointConversion"
```

---

## Part 2 — Tier-1 card audit (5 cards, deep verification)

### 2.1 HDFC Infinia — your data: ✅ mostly current, but missing big changes
**Your file:** 5 RP per ₹150 = `defaultRate: 30` (₹150/5), `pointConversion: 0.50`, `travelConversion: 1.00`. Caps: insurance 10k/mo, utilities/telecom/groceries 2k each. Excluded: rent, government, fuel.

**Verified against Cardinsider, CardExpert, HDFC.bank.in (April 2026 page):**
- ✅ Earn rate: 5 RP / ₹150 — correct.
- ✅ Insurance cap: 10,000 RP/month — correct (was 5k earlier, raised to 10k July 2025 per CardExpress).
- ✅ Utilities cap: 2,000 RP/month — correct.
- ✅ Statement credit / cashback: ₹0.30/pt — **your `redemptions.ts` has this as ₹0.30, correct.**
- ❌ **Missing: Per-cycle redemption cap of 2,00,000 RP** (effective Feb 1, 2026). Your data file doesn't flag this. Add a `warningNote` and ideally a top-level note in the redemption options that says "Redemption capped at 2,00,000 RP per statement cycle."
- ❌ **Missing: Travel/airmile redemption capped at 1,50,000 RP per month** via SmartBuy. Your redemption entry says "Monthly cap: Infinia 15,000 RP" in the conditions — **this is wrong by an order of magnitude.** Should be 1,50,000 RP for travel category. The 15,000 RP/month is the SmartBuy 10X *accelerated points cap*, not the redemption cap. You've confused two different caps.
- ⚠️ **Missing: Apple/Tanishq voucher caps** (70% of bill, plus quarterly limits). Worth at least a warning note.
- ⚠️ **Missing: ₹18L annual spend / ₹50L relationship-value continuation rule** (effective April 1, 2026, per Cardinsider). Cards may be closed/downgraded if not met. Not a reward-rate issue but a major user-impact issue. Add to `warningNote`.

**Critical fix for redemption file:**
```
// Current (WRONG):
'Monthly cap: Infinia 15,000 RP; Diners Black Metal/BizBlack Metal 10,000 RP; Diners Black 7,500 RP'

// Should be:
'Monthly cap (flights/hotels/airmiles): Infinia 1,50,000 RP; Diners Black 75,000 RP'
// And separately note the SmartBuy *earning* cap: 15,000 RP/month accelerated bonus.
```

### 2.2 Axis Atlas — your data: ❌ **HEAVILY OUT OF DATE** (most urgent fix)
**Your file:** 2 EM/₹100 base = `defaultRate: 50`, 5 EM/₹100 travel = `categoryRates: { travel: 20 }`, `pointConversion: 1.00`, `travelConversion: 1.00`, last verified 2026-04-01.

**Verified against CardTrail, CardMaven, SaveSage, LiveFromALounge, Magnify (April-May 2026):**

The April 2, 2026 Axis devaluation is **the single most significant Indian credit-card change in your verification window**, and your data does not reflect it. Specifically:
- ❌ **Accor Live Limitless, Marriott Bonvoy, Qatar Airways Privilege Club — removed entirely** from EDGE Miles transfer partners.
- ❌ **British Airways / Finnair / Vietnam Airlines added at 2:1 ratio for Atlas** (inverted from the normal 1:2 — i.e., 2 EDGE Miles → 1 partner mile, the *opposite* direction). 75% per-mile devaluation vs. the prior expectation.
- ❌ **Annual transfer caps introduced:** Atlas Group A (KrisFlyer, Aeroplan, JAL) = 30,000 EDGE Miles/year; Group B (Air India, ITC, IHG, Flying Blue) = 1,20,000 EM/year.
- ⚠️ Card still earns at the same rate (5 EM/₹100 travel, 2 EM/₹100 base), but the *value* of those miles has dropped sharply because Accor's "fixed ₹2.2/pt" floor is gone. Realistic value-per-point now ~₹1.00-1.30 for best-effort travel redemptions, vs. ~₹2/pt pre-devaluation.

**Recommended changes:**
- Set `needsLiveMITCFetch: true` until you can re-audit
- Update `warningNote` to summarize the April 2, 2026 devaluation
- Bump `lastVerified` honestly to a "needs re-verification" marker (or remove it)
- In `redemptions.ts`, remove Accor/Marriott/Qatar as transfer options for Atlas; add caveats to remaining partners

### 2.3 Amex Platinum Travel — your data: ⚠️ correct milestones, missing bonus
**Your file:** `defaultRate: 50` (1 MR/₹50), `pointConversion: 0.50`, `travelConversion: 1.00`, three milestones at ₹1.9L/₹4L/₹7L with benefits 7500/10000/0.

**Verified against Cardinsider, LiveFromALounge, Amex India official page (March 2026 devaluation):**
- ✅ Earn rate correct (1 MR / ₹50, excluding fuel/insurance/utilities/EMI).
- ✅ ₹1.9L milestone = 7,500 bonus MR — correct.
- ✅ ₹4L milestone = 10,000 bonus MR — correct.
- ❌ **₹7L milestone is 22,500 bonus MR + ₹10,000 Taj voucher** — your data has `benefit: 0` with just the Taj voucher in the note. Should be `benefit: 22500, note: '+ ₹10,000 Taj voucher'`.
- ⚠️ Note: Amex paused new applications in early 2026, but this is an acquisition issue, not a rewards-data issue. Doesn't need to be in the card data file.

**The ₹0 benefit is a visible bug** — users seeing the third milestone will think "spend ₹7L for a Taj voucher worth ₹10k" rather than the actual "₹7L for 22,500 MR points (~₹11,250 at travel value) + ₹10k Taj voucher = ~₹21k."

### 2.4 Amazon Pay ICICI — your data: ✅ structurally correct
**Your file:** 3% online, 1% default, excluded: rent, education, government, fuel, utilities, international, wallet. Warning note covers the gift-card/wallet exclusion.

**Verified against ICICI Bank page, Business Standard April 2026, Trade Brains February 2026:**
- ✅ 3% on Amazon for non-Prime — correct as the modeled baseline.
- ⚠️ **Modeling decision:** Card is *5% for Prime members, 3% for non-Prime*. Your code uses 3% with a warning, which is a defensible "conservative default" choice — but most users on the card *are* Prime members (Prime is roughly free to most users via promos). Consider either:
  - (a) Adding a "Prime member?" toggle in the SpendFlow UI that bumps the rate
  - (b) Defaulting to 5% with a warning that 3% applies without Prime
  
  Either is fine. The current 3% baseline is the most defensive choice but undersells the card.
- ✅ Excluded categories — match the issuer page.
- ⚠️ **Newer info:** Forex markup is now 1.99% (was 3.5%) — this isn't in your engine but it affects "international" category math. If users do international spend on this card, your current model (`international` excluded) is too conservative — they DO earn 1% on international, just with a forex markup. Consider: either remove `international` from `excludedCategories` and keep 1% default, or add `international` rate of 1% explicitly.

### 2.5 SBI Cashback — your data: ✅ current (post-April 2026 cap)
**Your file:** 5% online, 1% default, cap ₹4000/cycle, plus extensive exclusions. lastVerified 2026-05-03.

**Verified against Business Standard March 2026, Paisabazaar April 2026, official SBI page:**
- ✅ 5% online — correct.
- ✅ ₹4,000/cycle cap — correct (was ₹5,000 pre-April 2026, you've already updated).
- ✅ Extended exclusions (gaming, tolls, government) — correct.
- ❌ **As noted in 1.2 above: missing the ₹2,000 online sub-cap + ₹2,000 offline sub-cap.** This means a ₹40k+ online spend gets predicted ₹2,000 (correct ceiling), but a ₹50k online spend gets predicted ₹2,500 (overstates by ₹500). At the ₹2,000 ceiling and beyond, your prediction matches reality coincidentally for online spends because the overall cap matches. For mixed online+offline spend, the math diverges.

---

## Part 3 — Redemption breakdown by program

### 3.1 HDFC Premium (Infinia, Diners Black, Diners Black Metal)

| Method | Value/point | Confidence | Best for |
|---|---|---|---|
| SmartBuy Flights/Hotels | **₹1.00** | High (verified) | Default best option for travel spend |
| Airline / Marriott transfer | **₹0.80-1.20** | Medium (varies wildly) | International premium cabin, Marriott (note: Marriott still works for HDFC, only Axis dropped it) |
| Tanishq / Apple vouchers | ₹1.00 (capped at 70% of bill, plus quarterly cap of 50k pts for Tanishq) | High | Specific lifestyle purchases |
| Brand vouchers (SmartBuy) | ₹0.50 | High | Easy liquidity, but ~50% of travel value |
| Statement credit | **₹0.30** | High (verified) | Last resort — wipes out half your earn rate |
| Product catalog | ₹0.20 (indicative ceiling — most items worse) | Medium | Avoid |

**Your current data in `redemptions.ts`:** Mostly right. **The single most important fix is the monthly cap number** (1,50,000 RP for flights/hotels, not 15,000). Also add the 2,00,000 RP per cycle ceiling as a top-level note.

### 3.2 Axis EDGE Miles (Atlas, Olympus) — POST-DEVALUATION

| Method | Value/point | Confidence | Best for |
|---|---|---|---|
| Travel EDGE portal | **₹1.00** | High | Now the most reliable redemption since transfers got nerfed |
| Singapore KrisFlyer transfer (1:2) | ~₹1.20-1.50 | Medium | Best remaining sweet spot for international travel |
| Air India Maharaja Club (1:2) | ~₹1.20 | Medium | Domestic + select international |
| Flying Blue (1:2) | ~₹1.50 (good Promo Rewards) | Medium | Europe via Air France/KLM |
| ITC One Green (1:2) | ~₹1.00 | Medium | Domestic hotel stays |
| ~~Accor ALL~~ | **REMOVED April 2, 2026** | — | No longer available |
| ~~Marriott Bonvoy~~ | **REMOVED April 2, 2026** | — | No longer available |
| British Airways / Finnair / Vietnam (Atlas: 2:1) | ~₹0.50 | Medium | **AVOID — 75% worse than other partners on Atlas** |
| Brand vouchers (Edge Rewards portal) | ~₹0.20-0.40 | Medium | Liquidity, not value |
| Statement credit | ~₹0.20 (varies by card) | High | Last resort |

**Your current `redemptions.ts`:** Needs surgery. Specifically:
- Remove Accor and Marriott from Atlas/Olympus/Magnus entries
- Add Group A vs Group B caps (30k EM/year, 1.2L EM/year)
- Flag BA/Finnair/VN as 2:1 (worse ratio) for Atlas
- Travel EDGE portal becomes the primary recommendation, not transfers

### 3.3 Amex Membership Rewards (Platinum Travel, MRCC, Gold)

| Method | Value/point | Confidence | Best for |
|---|---|---|---|
| Marriott Bonvoy (3 MR : 2 MB) | **₹0.50-0.70** | Medium (Bonvoy itself varies) | Hotels worldwide |
| Hilton Honors (1 MR : 2 HH at 5,000 minimums) | ~₹0.40 | Low (Hilton points devaluing) | Hilton-specific stays |
| Singapore KrisFlyer (1 MR : 0.5 KF) | ~₹0.50-1.00 | Medium | Premium cabin awards |
| British Airways Avios (1 MR : 0.5 Avios) | ~₹0.40-0.60 | Medium | Short-haul Asia/Europe |
| Taj vouchers (Plat Travel catalog) | **₹0.40** | High | Best fixed-value option for Plat Travel |
| Postcard Hotel voucher | ₹0.50 (20k MR = ₹10k) | High | Solid fixed-value |
| 18K Gold Collection (Amazon, etc., via Gold/MRCC) | ₹0.25-0.50 | High | Liquidity if you hold a co-card |
| Statement credit | ₹0.25 | High | Last resort |

**Important:** Amex MR Travel With Points portal was **paused 27 Jan 2026** — your data correctly notes this in the Plat Travel `warningNote`. Good. Travel value now requires transfer partners, which adds friction.

### 3.4 SmartBuy vs Direct Redemption vs Statement Credit — general principle

A useful framing for users (worth surfacing on the Redeem page if it's not already):

> **Hierarchy of value (Indian cards, May 2026):**
> 1. **Issuer travel portal (SmartBuy / Travel EDGE / Amex Travel)** — ₹1/pt territory, near-cash, low friction. Usually the right answer unless you have a specific transfer sweet spot.
> 2. **Hotel/airline transfer** — *can* be ₹1.50-3+/pt for premium-cabin or off-peak hotel sweet spots, but realistically ~₹1.00-1.20/pt for most users. High variance.
> 3. **Brand vouchers / Apple / Tanishq** — ₹0.40-1.00/pt depending on card, capped tightly.
> 4. **Cashback / Statement credit** — ₹0.20-0.50/pt. The "instant gratification" tax.
> 5. **Product catalog** — usually ₹0.10-0.25/pt. Almost always the worst option.

Most users should treat anything below ₹0.50/pt as "redeem only if your points are about to expire." Above ₹0.75/pt is a fair deal. Above ₹1.00/pt is a sweet spot.

---

## Part 4 — Priority workflow for the remaining ~75 cards

I've verified 5 cards deeply. The other ~75 in your dataset need attention but not all at once. Here's how to prioritize:

### Tier A — verify within 2 weeks (high-traffic, high-impact)
These are cards most users actually hold, and where data errors will hurt most:
1. HDFC Millennia (cashback caps, exclusions) — popular, recent changes
2. HDFC Regalia / Regalia Gold (mid-tier, devaluations possible)
3. HDFC Marriott Bonvoy (transfer ratio, Marriott devaluation)
4. HDFC Swiggy (10% cap behavior)
5. HDFC Tata Neu Infinity (NeuCoins, UPI rewards)
6. ICICI Sapphiro (verify 4 RP/₹100, redemption value)
7. ICICI Emeralde (verify ₹1500 voucher milestone)
8. SBI SimplyCLICK (online accelerator)
9. SBI Card Elite (5x dining/groceries, ₹0.25 redemption)
10. Axis Magnus (already flagged `needsLiveMITCFetch` — re-verify or remove)
11. Axis Magnus for Burgundy
12. Axis Flipkart (merchant-specific quarterly caps)
13. IDFC FIRST Wealth / Private (10x reward tiers, recent changes)
14. American Express MRCC (monthly milestones)
15. Amex Gold Charge (catalog values)

### Tier B — verify within 1 month (medium-traffic)
Lower-volume cards. Worth a spot-check of headline rate + exclusions, not a full audit.

Examples: HDFC Diners Privilege, HDFC Pixel Play, ICICI Rubyx, ICICI Coral, SBI Cashback (already done), SBI Prime, Yes Marquee, RBL World Safari, IndusInd Pinnacle, Kotak White, Standard Chartered Smart, AU Bank LIT, BPCL co-brands, fuel cards.

### Tier C — verify when a user complains or quarterly
Niche / business / sub-scale cards. Let your `reward_feedback` table drive this. If 0 users mention a card in 90 days, you don't need to spend time on it.

### Workflow (for each card)

For Tier A and B, follow this exact sequence:

1. **Open issuer page** (e.g., hdfcbank.com → card page). Note the headline reward rate and the MITC link.
2. **Open MITC PDF**. Search for: "reward", "cashback", "capping", "exclusion", "rent", "wallet", "fuel". Note all caps and exclusion lists.
3. **Cross-check with one aggregator**: CardExpert, Cardinsider, or LiveFromALounge. Prefer posts from the last 6 months.
4. **Cross-check with one user community**: r/CreditCardsIndia or TechnoFino. Search the card name. Read the most-upvoted post from the last 90 days for "devaluation" / "changes" mentions.
5. **Compare against `cards.ts`**. Note discrepancies. Update fields.
6. **Bump `lastVerified` to today's date.**
7. **Add `sourceUrl`** if missing.

Budget ~20 min per card for Tier A, ~10 min for Tier B. Tier A is ~5 hours of work, Tier B is another ~5 hours.

### Where to surface this in the product

Your admin already has a "Verification queue" tab. Use it. Order the Tier A cards by `lastVerified` ASC and work top-down. The feedback table will tell you which Tier B cards need bumping up.

---

## Part 5 — Concrete fixes to apply immediately

These are the changes I'd push to Lovable first (in this order):

1. **Fix the Infinia redemption cap** (`redemptions.ts`):
   - "Monthly cap (flights/hotels/airmiles): Infinia 1,50,000 RP" — not 15,000
   - Add per-cycle cap note: "2,00,000 RP per statement cycle"

2. **Fix Amex Platinum Travel third milestone** (`cards.ts`):
   ```ts
   { spendRequired: 700000, benefit: 22500, period: 'yearly', note: '+ ₹10,000 Taj voucher' }
   ```

3. **Flag Axis Atlas** (`cards.ts`):
   ```ts
   needsLiveMITCFetch: true,
   warningNote: 'Axis Bank removed Accor, Marriott Bonvoy and Qatar Airways from EDGE Miles transfer partners (April 2, 2026). New transfer caps of 30k EM/yr Group A, 1.2L EM/yr Group B. Realistic point value has dropped from ~₹2 to ~₹1-1.3.',
   ```
   Also remove Accor/Marriott from Axis transfer entries in `redemptions.ts`.

4. **Add a warning note for HDFC Infinia continuation rules** (`cards.ts`):
   ```ts
   // Append to existing warningNote
   '... Effective April 1, 2026: card may be closed/downgraded if annual spend < ₹18L or relationship value < ₹50L.'
   ```

5. **Audit cap-message wording** in `rewardEngine.ts` lines 220-225 — the `capApplied` string should make clear this is a *monthly* cap, not a per-transaction one. Change "Capped at X/month on Y" to "X/month total — this transaction would exceed it on its own."

6. **Run the grep from §1.5** to find rewards/travel cards without `pointConversion` and either fix them or add a dev-mode warning.

These 6 fixes will materially improve accuracy without requiring a full 80-card audit.

---

## Part 6 — Honest disclaimers

**What this report is:** A point-in-time snapshot of where your dataset diverges from publicly-stated issuer terms as of mid-May 2026, based on reputable aggregators and a few issuer pages. Most accurate for the 5 marquee cards I verified.

**What this report isn't:** A legal document, an exhaustive audit, or a substitute for issuer MITC. I read aggregator posts more carefully than I read MITC PDFs (which I can only see fragments of via search results, not in full). For any card with `lastVerified` older than 60 days, you should treat the data as suspect and re-confirm before publishing claims about it.

**On copyright:** I quoted very sparingly. Specific values (rates, caps) are facts and not copyrightable; the rest is paraphrased.

**On Anthropic/Claude:** This audit was generated by Claude (Anthropic). Claude's training cutoff is January 2026, but I used live web search for everything time-sensitive. Any facts later than January 2026 came from the search results cited above, not from my prior knowledge. If a finding looks off, please verify the source URL.
