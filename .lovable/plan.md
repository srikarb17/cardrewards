
# Merchant-Gated Rate Migration Plan

## Goal
Move merchant-restricted rates out of `categoryRates`/`defaultRate` (which the Spend Optimizer treats as category-wide) and into `merchantRewardRules.ts`, so the elevated rate only fires when the user picks a covered merchant. Follow the pattern already used for `hdfc-swiggy`, `hdfc-phonepe-uno/ultimo`, `hdfc-irctc`.

Non-goals: no schema changes to `merchantRewardRules.ts`, no refactor of `rewardEngine.ts` core, no redemption changes, no `pointConversion` changes.

---

## a) Per-card before → after

### 1. `hdfc-moneyback-plus` (type: `rewards`, 1 CP = ₹0.25)

| Field | Before | After |
|---|---|---|
| `categoryRates` | `{ online: 7.5 }` (10X best-case, ~3.3%) | `{}` (remove `online`) |
| `defaultRate` | `75` (2X, ~0.67%) | `75` (unchanged) |
| No-merchant "online" rate | ~3.3% overstated | ~0.67% base — correct |

Merchant rules to add (all `cardId: 'hdfc-moneyback-plus'`, `mccBasis: 'merchant_specific'`, `rewardType: 'reward_points'`, `pointsPerSpend: { points: 10, spendAmount: 150 }`, `pointValue: 0.25`, `cap: { amount: 2500, period: 'monthly', type: 'reward_points' }`, `confidence: 'official'`):
- `amazon` (category `online`)
- `flipkart` (category `online`)
- `swiggy` (category `dining`) — need to ensure resolver checks 'dining' when merchant Swiggy chosen; current rules pattern for HDFC Swiggy uses category `dining`, matches
- `bigbasket` (category `groceries`)
- **New merchant**: `reliance-smart` (category `groceries`) — see (d)

`warningNote` reworded: strike "best-case" and describe the base rate as default.

### 2. `hdfc-freedom` (type: `rewards`, 1 CP = ₹0.15)

| Field | Before | After |
|---|---|---|
| `categoryRates` | `{ online: 15 }` (10X, ~1%) | `{}` |
| `defaultRate` | `150` | `150` (1 CP/₹150, ~0.1%) |

Merchant rules (`pointsPerSpend: { points: 10, spendAmount: 150 }`, `pointValue: 0.15`, no explicit cap in HDFC terms beyond the general ₹2,000 CP/month cap already in note — keep note, do not model the ambiguous cap here):
- `bigbasket` (groceries)
- `bookmyshow` (online)
- `swiggy` (dining)
- `uber` (travel)
- **New merchant**: `oyo` (travel) — see (d)

### 3. `hdfc-pixel-play` & `hdfc-pixel-go` — SPECIAL CASE, see (c)

### 4. `jupiter-edge-plus` (type: `cashback`)

| Field | Before | After |
|---|---|---|
| `categoryRates` | `{ online: 10, travel: 5, upi: 1 }` | `{ upi: 1 }` (UPI 1% appears to be genuinely category-wide via Jupiter; keep) |
| `defaultRate` | `1` | `1` |

Rules to add (`rewardType: 'cashback'`, `confidence: 'cross_checked'`, `paymentChannels: ['in_app']` for the Jupiter-app travel path, cap shared with card `cashbackCap: 2000` — model an explicit `cap: { amount: 2000, period: 'monthly', type: 'rupee_value' }` per rule):
- Top-brand online 10%: apply to `amazon`, `flipkart`, `myntra` (category `online`, `cashbackPercent: 10`). Mark `confidence: 'needs_verification'` if we can't cite an official partner list; add `warningNote` telling user to confirm partner eligibility.
- Travel-via-Jupiter-app 5%: create a new source-based rule via `sourceId: 'jupiter-app'` (category `travel`, `cashbackPercent: 5`, `mccBasis: 'source_specific'`) OR skip if `sourceId` is not wired for travel. **Assumption:** rather than invent a source, add rules for `makemytrip-hotels`, `makemytrip-flights`, `easemytrip`, `cleartrip`, `ixigo` at 5% category `travel`. Confirm before I commit which OTA set Jupiter supports.

### 5. `sbi-ola` (type: `cashback`) — partial migration only

The `sbi-ola__ola` rule already exists (7% on Ola app, ₹1,000 cap). The card still incorrectly advertises 7% travel + 5% online at category level.

| Field | Before | After |
|---|---|---|
| `categoryRates` | `{ travel: 7, online: 5 }` | `{}` |
| `defaultRate` | `1` | `1` |

Rules to add:
- Keep existing `sbi-ola__ola` (verified).
- Add 5% `online` rules for `amazon` and `flipkart` with `confidence: 'needs_verification'` (SBI Ola Money partner list not officially published post-Ola-Postpaid transition). `warningNote`: "SBI has not published a current online-partner list post-Ola Money → Ola Postpaid transition — verify eligibility." Or, more conservatively, **drop the 5% online claim entirely** and reflect that in the card `warningNote`. **Assumption:** drop it. Confirm.

### 6. `axis-samsung` (type: `cashback`)

| Field | Before | After |
|---|---|---|
| `categoryRates` | `{ electronics: 5, online: 5 }` | `{}` |
| `defaultRate` | `1` | `1` |

Rules to add:
- **New merchant** `samsung-shop` (see d), category `electronics`, `cashbackPercent: 10`, `cap: { amount: 2500, period: 'monthly', type: 'rupee_value' }`, `warningNote` includes ₹5,000 min-txn requirement and the SRP-only redemption caveat.
- Optionally partner rules at 5% — only if we can name specific verified partner sites. **Assumption:** we can't, so omit and note in `warningNote`.

### 7. `icici-amazon-pay` (type: `cashback`)

The `icici-amazonpay__amazon` rule (3% non-Prime) already exists in `merchantRewardRules.ts`, and `resolvePreferenceOverride` handles Prime = 5%. The category defaults are still overstating rewards for non-Amazon online/travel.

| Field | Before | After |
|---|---|---|
| `categoryRates` | `{ online: 3, travel: 3 }` | `{}` |
| `defaultRate` | `1` | `1` |

Rules to add:
- Add a second `icici-amazonpay__amazon` rule for category `travel` (Amazon Pay travel bookings) — same 3% cashback, `merchantId: 'amazon'`, `category: 'travel'` — because current rule is category `online` only.
- Keep the Prime preference logic. See (f) below.

---

## b) UX impact — preserve discovery

When we drop `categoryRates.online = 15` on Freedom (etc.), that card falls in generic-category rankings. To keep it discoverable:

Reuse the existing `preferenceHint?: string` field on `CardResult` (already surfaced in the UI for Amazon Prime / Tata Neu UPI / Kiwi Neon). Extend `rewardEngine.ts`:

- After computing the fallback rate for a card, check `getActiveRules().filter(r => r.cardId === card.id && r.category === category && r.merchantId)`. If any rules exist and the current computation used the fallback (no merchant chosen), attach a `preferenceHint` like: `"Earns up to 10X at Amazon, Flipkart, Swiggy, BigBasket & Reliance Smart — pick a merchant to see the higher rate."` Cap the list at 3 merchant display names + "& more" to keep the line short.

This centralises the hint generation instead of hard-coding per card. One helper: `buildMerchantHint(cardId, category)` in `rewardEngine.ts`.

## c) Pixel Play / Pixel Go — packs, not merchants

The elevated rates depend on user-chosen packs at issuance, not merchants. Merchant rules are the wrong tool.

**Proposal:** treat packs as per-card preferences (like `amazon_prime_member`).

New `PreferenceKey`s in `src/lib/userPreferences.ts`:
- `pixel_play_pack_1: 'dining' | 'travel' | 'groceries' | 'electronics' | 'fashion'`
- `pixel_play_pack_2: same enum`
- `pixel_play_ecom: 'amazon' | 'flipkart' | 'payzapp'`
- `pixel_go_pack: 'travel' | 'dining'` (or whatever Go's actual pack set is — verify)

Preference values are strings, not booleans — the current `PreferenceDefs` schema will need to accept string-typed preferences. Two ways:
1. Extend `CardPreferenceDef` with an optional `options: string[]` and a `valueType: 'boolean' | 'enum'` discriminator, and update `ResultPreferenceDialog.tsx` to render a `<Select>` for enum prefs. (Preferred — small dialog change.)
2. Keep them boolean and encode one boolean per pack (`pixel_play_dining_pack`, ...). Simpler but noisier UI.

**Assumption:** go with option 1.

Conservative no-preference default:
- Pixel Play: `categoryRates` → `{}`; `defaultRate: 1`. `preferenceHint`: "Rate depends on your chosen packs — set preferences to see up to 5%." (Also fine to keep a single conservative floor like `defaultRate: 1` and let user opt in.)
- Pixel Go: same treatment.

In `resolvePreferenceOverride`, add branches:
- If category matches the user's chosen pack, return `{ rate: 5, appliedNote: '5% ${pack} pack applied — capped 500 CP/mo.' }`.
- If merchant matches chosen ecom + category `online`, return `{ rate: 3, appliedNote: ... }`.
- The existing merchant caveat pattern applies.

Existing `warningNote` on both cards can shorten now that the "best-case" caveat is replaced by explicit prefs.

## d) Merchants to add to `src/data/merchants.ts`

Existing (reuse as-is): `amazon`, `flipkart`, `swiggy`, `bigbasket`, `bookmyshow`, `uber`, `ola`, `myntra`, `easemytrip`, `makemytrip-hotels`, `makemytrip-flights`, `cleartrip`, `ixigo`, `tatacliq`.

Add:
- `reliance-smart` — displayName "Reliance Smart / SmartBazaar", category `groceries`, aliases `['reliance smart superstore','smart bazaar','smartbazaar','reliance retail']`. Warning: rewards depend on payment path (POS vs online).
- `oyo` — displayName "OYO", category `travel`, aliases `['oyo rooms','oyo.com']`.
- `samsung-shop` — displayName "Samsung Shop (Samsung.com / app / Exclusive Stores)", category `electronics`, aliases `['samsung.com','samsung shop','samsung exclusive store']`. Warning: buying Samsung products via Amazon/Flipkart/Croma does NOT qualify.

Dedupe concerns: none — none of these ids exist. Keep `active: true`, `warningNote` conservative.

## e) Test plan (`src/lib/rewardEngine.test.ts`)

Add:
1. `hdfc-freedom` — ₹10,000 category `online`, **no merchant** → rate = 1 CP/₹150 (~₹10, not ~₹100). Asserts 10X does not leak.
2. `hdfc-freedom` — ₹10,000 category `dining` merchant `swiggy` → 10X CP applied, value ≈ ₹100.
3. `hdfc-moneyback-plus` — ₹10,000 online no merchant → base 2X; same category merchant `amazon` → 10X.
4. `hdfc-moneyback-plus` — 10X monthly cap 2,500 CP applied when spend high enough.
5. `jupiter-edge-plus` — ₹10,000 online no merchant → 1% default; merchant `amazon` → 10%.
6. `sbi-ola` — ₹5,000 travel no merchant → 1% (not 7%); merchant `ola` → 7%. (Rule already exists — this is a regression guard on the categoryRates removal.)
7. `axis-samsung` — ₹10,000 electronics no merchant → 1%; merchant `samsung-shop` → 10% capped ₹2,500.
8. `icici-amazon-pay` — ₹5,000 online no merchant, no Prime pref → 1% (was 3%); merchant `amazon` no Prime → 3% (existing rule).
9. `icici-amazon-pay` — merchant `amazon` **with** `amazon_prime_member=true` → 5% (Prime pref wins over merchant rule — regression guard for (f)).
10. `hdfc-pixel-play` — no preference, ₹10,000 dining → 1%; with `pixel_play_pack_1='dining'` → 5% capped 500 CP.
11. `buildMerchantHint` — Freedom generic online returns hint mentioning ≥3 merchants.

Update: any existing tests that assert 7.5%/15%/10%/7%/5%/3% at category-only inputs for these cards must be revised to the new base rates.

## f) Precedence: `resolvePreferenceOverride` vs merchant rules

Confirmed from `rewardEngine.ts` line 206:
```ts
if (merchantResolution.kind === 'apply' && prefOverride?.rate === undefined) { ... }
```
Preference override with an explicit `rate` short-circuits the merchant-rule branch. So for `icici-amazon-pay`:
- No Prime pref + merchant Amazon → `prefOverride.rate = 3` (from resolver line 125) → the merchant rule (also 3%) is skipped; note & value are consistent.
- Prime pref true + merchant Amazon → `prefOverride.rate = 5` → merchant rule 3% skipped; correct Prime rate applied.
- No merchant + Prime true → `prefOverride.rate = 5`, but now `categoryRates` is empty, so if the preference doesn't fire (e.g. category not online/travel) the fallback is `defaultRate = 1`. Currently `resolvePreferenceOverride` fires for `!merchantId && (category === 'online' || category === 'travel')` — behaviour preserved.

**Risk:** none introduced. Add test #9 above as a lock.

Small cleanup: the existing `icici-amazonpay__amazon` rule is `category: 'online'` only. After we drop `categoryRates.travel = 3`, add a mirror rule for `category: 'travel'` so Amazon Pay travel bookings without Prime still show 3%.

---

## Technical/order of implementation

1. `src/data/merchants.ts` — add 3 new merchants.
2. `src/data/merchantRewardRules.ts` — add rules per (a).
3. `src/data/cards.ts` — trim `categoryRates` for 7 cards; tighten `warningNote`s.
4. `src/lib/userPreferences.ts` — add pixel-pack preference defs (enum-valued).
5. `src/components/ResultPreferenceDialog.tsx` — render `<Select>` when `valueType==='enum'`.
6. `src/lib/rewardEngine.ts` — pixel-pack branches in `resolvePreferenceOverride`; add `buildMerchantHint` helper and attach to `CardResult.preferenceHint` when fallback is used and merchant rules exist.
7. `src/lib/rewardEngine.test.ts` — 11 new/updated tests.
8. Run `bunx vitest run` — must be all green.

## Open questions to confirm before build

- Jupiter Edge+ travel path: OTA-partner set vs "any travel via Jupiter app". Which OTAs?
- SBI Ola online 5%: drop entirely, or keep at `confidence: needs_verification` with Amazon/Flipkart?
- Pixel Play pack UI: confirm option 1 (enum Select in the preference dialog) vs one-boolean-per-pack.
- Pixel Go pack set: is it really just `travel` + `dining`, or a wider list?
