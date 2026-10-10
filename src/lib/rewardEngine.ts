import { CreditCard, Category, categoryLabels } from '@/data/cards';
import { resolveMerchantRule } from './merchantRuleResolver';
import { getMerchant, merchants } from '@/data/merchants';
import { getActiveRules } from '@/data/merchantRewardRules';

// ─── TYPES ───────────────────────────────────────────────
export interface RewardBreakdown {
  baseReward: number;
  baseExplanation: string;
  travelValue?: number;
  travelExplanation?: string;
  milestoneBonus?: number;
  milestoneExplanation?: string;
  totalValue: number;
  redeemViaTravelBetter?: boolean;
  warning?: string;             // surfaced in UI as amber chip (discontinued / pending T&C)
  capApplied?: string;          // human-readable note when a per-category cap clipped the reward
  merchantApplied?: string;     // display name when a verified merchant-specific rule was used
  merchantNote?: string;        // explanation for merchant rule status (applied / fallback / warning)
  cardNote?: string;            // card-level informational note (e.g. on-app vs off-app earning rules)
  preferenceHint?: string;      // surfaced when user has NOT set a rate-elevating preference
  preferenceApplied?: string;   // surfaced when user HAS set a rate-elevating preference (quiet ack)
}


export interface CardResult {
  card: CreditCard;
  rewardValue: number;
  breakdown: RewardBreakdown;
  excluded: boolean;
}

export interface EngineOutput {
  allOwned: CardResult[];
  bestMarket: CardResult | null;
  insight: string;
}

// ─── STEP 1: CATEGORY NORMALIZATION ──────────────────────
const categoryAliases: Record<string, Category> = {
  'online shopping': 'online',
  'grocery offline': 'groceries',
  'grocery online': 'online',
  'grocery_online': 'online',
  'subscriptions': 'online',
  'others': 'other', // neutral fallback - do NOT map to 'online'
};

export function normalizeCategory(input: string): Category {
  const lower = input.toLowerCase().trim();
  if (categoryAliases[lower]) return categoryAliases[lower];
  // Direct match
  if ((Object.keys(categoryLabels) as Category[]).includes(lower as Category)) return lower as Category;
  return 'other'; // neutral fallback (was 'online' - inflated rates on unknown categories)
}

// ─── STEP 2–4: CALCULATE REWARD FOR A SINGLE CARD ───────
// Safe divide helper - returns 0 when divisor is invalid (0, NaN, negative, Infinity).
// Prevents NaN/Infinity from propagating into reward math.
function safeDivide(numerator: number, divisor: number): number {
  if (!Number.isFinite(divisor) || divisor <= 0) return 0;
  if (!Number.isFinite(numerator)) return 0;
  return numerator / divisor;
}

// Validates a transaction amount. Rejects negatives, NaN, Infinity, and non-numbers.
// Zero is allowed (rewards correctly compute to 0) but treated as a valid input.
function isValidAmount(amount: number): boolean {
  return typeof amount === 'number' && Number.isFinite(amount) && amount >= 0;
}

function buildInvalidAmountResult(card: CreditCard, amount: number): CardResult {
  const reason = !Number.isFinite(amount)
    ? (Number.isNaN(amount) ? 'amount is not a number' : 'amount is infinite')
    : 'amount is negative';
  return {
    card,
    rewardValue: 0,
    excluded: true,
    breakdown: {
      baseReward: 0,
      baseExplanation: `Invalid transaction amount (${reason}). Enter a positive ₹ value to calculate rewards.`,
      totalValue: 0,
    },
  };
}

export type PreferencesMap = Record<string, Record<string, unknown>>;

// Per-card preference overrides: when the user opts in to a membership/variant,
// the engine should apply the elevated rate instead of the conservative default.
// Returns { rate, note } when a preference applies for (card, category); otherwise null.
// Also returns a "hint" when no preference is set but one is available - surfaced
// so the user discovers the upside.
interface PreferenceRateOverride {
  rate?: number;
  appliedNote?: string;
  hint?: string;
}
function resolvePreferenceOverride(
  cardId: string,
  category: Category,
  preferences: PreferencesMap | undefined,
  merchantId?: string,
): PreferenceRateOverride | null {
  const prefs = preferences?.[cardId] ?? {};
  if (cardId === 'icici-amazon-pay') {
    // ICICI Amazon Pay earns 5% (Prime) / 3% (non-Prime) on Amazon.in shopping
    // AND travel bookings (flights/hotels) made via Amazon Pay. Fire whenever
    // the user picked Amazon as the merchant, or when no merchant is set and
    // the category is 'online' or 'travel' (legacy default behaviour).
    const isAmazonContext =
      merchantId === 'amazon' || (!merchantId && (category === 'online' || category === 'travel'));
    if (isAmazonContext) {
      // Only add the "assumes Amazon" caveat on the legacy no-merchant path.
      // When the user explicitly picked Amazon, the caveat is redundant.
      const merchantCaveat = !merchantId
        ? ' Assumes this is an Amazon.in / Amazon Pay transaction - other merchants earn 1%.'
        : '';
      if (prefs.amazon_prime_member === true) {
        return {
          rate: 5,
          appliedNote: 'Amazon Prime member rate applied - 5% on Amazon.in shopping & travel via Amazon Pay.' + merchantCaveat,
        };
      }
      return {
        rate: 3,
        hint: "Get 5% if you're a Prime member - set preferences on your card." + merchantCaveat,
      };
    }
  }
  if (cardId === 'hdfc-tata-neu-infinity' && category === 'upi') {
    if (prefs.tata_neu_upi_id === true) {
      return { rate: 1.5, appliedNote: 'Tata Neu UPI ID rate applied - 1.5% NeuCoins (capped 500/mo).' };
    }
    return { hint: 'Pay via the Tata Neu UPI ID to earn 1.5% - set preferences on your card.' };
  }
  if (cardId === 'kiwi-rupay' && category === 'upi') {
    if (prefs.kiwi_neon_member === true) {
      return {
        rate: 5,
        appliedNote: 'Kiwi Neon member rate applied - 5% on UPI scans. Monthly cashback cap = 1% of your total credit limit (not modeled here).',
      };
    }
    return { hint: 'Kiwi Neon members earn 5% on UPI - set preferences on your card.' };
  }
  if (cardId === 'hdfc-pixel-play') {
    // Pixel Play packs - 5% on any 2 of 5 the user picked, 3% on 1 of 3 e-comm.
    // Each 5%/3% bucket is capped at 500 CashPoints/month (1 CP = ₹1).
    const packMap: Array<{ pref: string; label: string; matches: (c: Category, m?: string) => boolean }> = [
      {
        pref: 'pixel_play_pack_dining_entertainment',
        label: 'Dining & Entertainment',
        matches: (c) => c === 'dining' || c === 'entertainment',
      },
      { pref: 'pixel_play_pack_fashion', label: 'Fashion', matches: (c) => c === 'fashion' },
      { pref: 'pixel_play_pack_electronics', label: 'Electronics', matches: (c) => c === 'electronics' },
      { pref: 'pixel_play_pack_travel', label: 'Travel', matches: (c) => c === 'travel' },
      { pref: 'pixel_play_pack_grocery', label: 'Grocery', matches: (c) => c === 'groceries' },
    ];
    for (const p of packMap) {
      if (prefs[p.pref] === true && p.matches(category, merchantId)) {
        return {
          rate: 5,
          appliedNote: `5% ${p.label} pack applied - capped 500 CashPoints/month.`,
        };
      }
    }
    // E-comm 3% (Amazon / Flipkart).
    if (category === 'online' && merchantId === 'amazon' && prefs.pixel_play_ecom_amazon === true) {
      return { rate: 3, appliedNote: '3% Amazon e-comm choice applied - capped 500 CashPoints/month.' };
    }
    if (category === 'online' && merchantId === 'flipkart' && prefs.pixel_play_ecom_flipkart === true) {
      return { rate: 3, appliedNote: '3% Flipkart e-comm choice applied - capped 500 CashPoints/month.' };
    }
    // No matching pack/ecom preference - hint only when category is a possible pack.
    const anyPref = Object.values(prefs).some((v) => v === true);
    if (!anyPref) {
      return { hint: 'Rate depends on your chosen Pixel packs - set preferences on your card to see up to 5%.' };
    }
  }
  return null;
}

// Build a discovery hint when the user has no merchant selected but the card
// has verified merchant-specific rules that would elevate the rate.
function buildMerchantHint(cardId: string, category: Category, merchantId?: string): string | undefined {
  if (merchantId) return undefined;
  const rules = getActiveRules().filter(
    (r) => r.cardId === cardId && r.category === category && r.merchantId,
  );
  if (rules.length === 0) return undefined;
  const names = rules
    .map((r) => merchants.find((m) => m.merchantId === r.merchantId)?.displayName ?? r.merchantId!)
    .filter((n, i, arr) => arr.indexOf(n) === i);
  const top = names.slice(0, 3).join(', ');
  const suffix = names.length > 3 ? ' & more' : '';
  return `Earns an accelerated rate at ${top}${suffix} - pick a merchant to see the higher rate.`;
}

// Progressive calendar-month spend tier (e.g. Axis Magnus: 35 RP per ₹200 on
// monthly spend above ₹1,50,000). Only the portion of this transaction that sits
// above the threshold earns the accelerated rate; it is never retroactive.
function computeTieredPoints(
  card: CreditCard,
  amount: number,
  spendRatio: number,
  priorMonthlySpend: number,
): { points: number; tierNote?: string } {
  const tier = card.monthlySpendTier;
  const prior = Number.isFinite(priorMonthlySpend) && priorMonthlySpend > 0 ? priorMonthlySpend : 0;
  if (!tier || prior + amount <= tier.thresholdSpend) {
    return { points: safeDivide(amount, spendRatio) };
  }
  const belowAmount = Math.max(0, Math.min(amount, tier.thresholdSpend - prior));
  const aboveAmount = amount - belowAmount;
  const points = safeDivide(belowAmount, spendRatio) + safeDivide(aboveAmount, tier.spendPerPoint);
  const tierNote = `₹${Math.round(aboveAmount).toLocaleString('en-IN')} of this spend sits above the ₹${tier.thresholdSpend.toLocaleString('en-IN')} monthly threshold and earns the accelerated rate (₹${tier.spendPerPoint.toFixed(2)}/pt); the rest earns the base rate`;
  return { points, tierNote };
}

export function calculateReward(
  card: CreditCard,
  amount: number,
  category: Category,
  merchantId?: string,
  preferences?: PreferencesMap,
  priorMonthlySpend: number = 0,
): CardResult {
  // ── Guard: reject invalid amounts before any math ──
  if (!isValidAmount(amount)) {
    return buildInvalidAmountResult(card, amount);
  }
  const prefOverride = resolvePreferenceOverride(card.id, category, preferences, merchantId);
  const catLabel = categoryLabels[category];
  const cardNote = !card.discontinued && !card.needsLiveMITCFetch ? card.warningNote : undefined;

  // ── Merchant-specific rule resolution (optional, conservative) ──
  // If merchantId is not provided, this returns { kind: 'fallback' } and the
  // existing category/default logic runs unchanged.
  const merchantResolution = merchantId
    ? resolveMerchantRule({ cardId: card.id, category, merchantId })
    : { kind: 'fallback' as const };
  const merchantDisplay = merchantId ? getMerchant(merchantId)?.displayName : undefined;

  // STEP 2a: Check exclusions (card-level OR merchant-level)
  if (card.excludedCategories?.includes(category)) {
    return {
      card,
      rewardValue: 0,
      excluded: true,
      breakdown: {
        baseReward: 0,
        baseExplanation: `This card does not earn rewards on ${catLabel} transactions.`,
        totalValue: 0,
        cardNote,
      },
    };
  }
  if (merchantResolution.kind === 'exclude') {
    return {
      card,
      rewardValue: 0,
      excluded: true,
      breakdown: {
        baseReward: 0,
        baseExplanation: merchantResolution.reason,
        totalValue: 0,
        merchantApplied: merchantDisplay,
        merchantNote: 'Excluded for this merchant/source.',
        cardNote,
      },
    };
  }

  // ── Apply merchant rule directly when verified ──
  // Skip when a preference override has produced an explicit rate (e.g. Amazon
  // Prime on ICICI Amazon Pay) so the user-specific rate wins over the generic
  // merchant-level rule.
  if (merchantResolution.kind === 'apply' && prefOverride?.rate === undefined) {
    const rule = merchantResolution.rule;
    let baseReward = 0;
    let baseExplanation = '';
    if (rule.rewardType === 'cashback' && rule.cashbackPercent !== undefined) {
      baseReward = amount * (rule.cashbackPercent / 100);
      baseExplanation = `₹${amount.toLocaleString('en-IN')} × ${rule.cashbackPercent}% = ₹${Math.round(baseReward).toLocaleString('en-IN')} cashback at ${merchantDisplay ?? 'this merchant'}`;
    } else if (rule.rewardType === 'reward_points' && rule.pointsPerSpend && rule.pointValue) {
      const pts = safeDivide(amount, rule.pointsPerSpend.spendAmount) * rule.pointsPerSpend.points;
      baseReward = pts * rule.pointValue;
      baseExplanation = `₹${amount.toLocaleString('en-IN')} → ${Math.round(pts).toLocaleString('en-IN')} pts × ₹${rule.pointValue}/pt = ₹${Math.round(baseReward).toLocaleString('en-IN')} at ${merchantDisplay ?? 'this merchant'}`;
    }

    let capApplied: string | undefined;
    const periodNoun = (p: string) =>
      p === 'monthly' ? 'month' :
      p === 'quarterly' ? 'quarter' :
      p === 'yearly' ? 'year' :
      p === 'per_transaction' ? 'transaction' :
      p.replace('_', ' ');
    if (rule.cap && rule.cap.type === 'rupee_value' && baseReward > rule.cap.amount) {
      const periodWord = periodNoun(rule.cap.period);
      capApplied = `₹${rule.cap.amount.toLocaleString('en-IN')} total per ${periodWord} for this merchant - running ${periodWord} limit across all your transactions, not a per-transaction cap (assumes unused so far this ${periodWord})`;
      baseReward = rule.cap.amount;
      baseExplanation += ` · ${capApplied}`;
    } else if (rule.cap && rule.cap.type === 'reward_points' && rule.pointValue) {
      const capRupees = rule.cap.amount * rule.pointValue;
      if (baseReward > capRupees) {
        const periodWord = periodNoun(rule.cap.period);
        capApplied = `${rule.cap.amount.toLocaleString('en-IN')} pts total per ${periodWord} (≈₹${Math.round(capRupees).toLocaleString('en-IN')}) for this merchant - running ${periodWord} limit across all your transactions, not a per-transaction cap (assumes unused so far this ${periodWord})`;
        baseReward = capRupees;
        baseExplanation += ` · ${capApplied}`;
      }
    }

    let warning: string | undefined;
    if (card.discontinued) warning = card.warningNote ?? 'Discontinued - no longer issued';
    else if (card.needsLiveMITCFetch) warning = card.warningNote ?? 'Pending issuer T&C verification - values may be stale';

    const merchantNote = merchantResolution.warning
      ? `Merchant-specific reward applied for ${merchantDisplay ?? 'merchant'}. ${merchantResolution.warning}`
      : `Merchant-specific reward applied for ${merchantDisplay ?? 'merchant'}.`;

    return {
      card,
      rewardValue: Math.round(baseReward),
      excluded: false,
      breakdown: {
        baseReward: Math.round(baseReward),
        baseExplanation,
        totalValue: Math.round(baseReward),
        warning,
        capApplied,
        merchantApplied: merchantDisplay,
        merchantNote,
        cardNote,
      },
    };
  }

  // STEP 2b: Determine reward rate - preference override > category-specific > default
  const baseCategoryRate = card.categoryRates[category];
  const categoryRate =
    prefOverride?.rate !== undefined ? prefOverride.rate : baseCategoryRate;
  const hasSpecificRate = categoryRate !== undefined;

  let baseReward = 0;
  let baseExplanation = '';
  let travelValue: number | undefined;
  let travelExplanation: string | undefined;
  let milestoneBonus: number | undefined;
  let milestoneExplanation: string | undefined;
  let redeemViaTravelBetter = false;

  // ─── STEP 3: HANDLE CARD TYPES ────────────────────────

  if (card.type === 'cashback') {
    // ── A. Cashback Cards ──
    const rate = hasSpecificRate ? categoryRate : card.defaultRate;
    const rawCashback = amount * (rate / 100);
    baseReward = rawCashback;

    // STEP 4a: Apply cashback SUB-CAP (online/accelerated vs offline/base bucket) BEFORE overall cap.
    // Categories that resolve to 'online' fall into the online/accelerated bucket; everything
    // else falls into the offline/base bucket.
    let subCapNote: string | undefined;
    if (card.cashbackSubCaps && card.cashbackSubCaps.length > 0) {
      const isOnlineBucket = category === 'online';
      const wantedBuckets = isOnlineBucket
        ? new Set(['online', 'accelerated'])
        : new Set(['offline', 'base']);
      const bucketLabel = isOnlineBucket ? 'online' : 'offline';
      const sub = card.cashbackSubCaps.find(s => wantedBuckets.has(s.bucket));
      if (sub && baseReward > sub.cap) {
        baseReward = sub.cap;
        subCapNote = `₹${sub.cap.toLocaleString('en-IN')} monthly total on the ${bucketLabel} sub-cap - running limit across all txns this month, not per-transaction (assumes unused so far)`;
      }
    }

    // STEP 4b: Apply overall cap
    if (card.cashbackCap && baseReward > card.cashbackCap) {
      const uncappedRupees = Math.round(rawCashback);
      baseReward = card.cashbackCap;
      baseExplanation = `₹${amount.toLocaleString('en-IN')} × ${rate}% = ₹${uncappedRupees.toLocaleString('en-IN')} cashback on ${catLabel} - clipped to the ₹${card.cashbackCap.toLocaleString('en-IN')} monthly total cap (running limit across all txns this month, not per-transaction; assumes unused so far)`;
    } else {
      baseExplanation = `₹${amount.toLocaleString('en-IN')} × ${rate}% = ₹${Math.round(rawCashback).toLocaleString('en-IN')} cashback on ${catLabel}`;
      if (subCapNote) {
        baseExplanation += ` · ${subCapNote}`;
      } else if (!card.cashbackCap && !(card.cashbackSubCaps && card.cashbackSubCaps.length > 0)) {
        baseExplanation += ' (uncapped)';
      } else if (card.cashbackCap && rawCashback > card.cashbackCap * 0.5) {
        baseExplanation += ` (uses most of the ₹${card.cashbackCap.toLocaleString('en-IN')}/month cap)`;
      }
    }

  } else if (card.type === 'travel') {
    // ── C. Travel Cards ──
    // Travel cards use spend_ratio (defaultRate/categoryRates = ₹ per point)
    if (card.pointConversion === undefined && typeof console !== 'undefined' && import.meta.env?.DEV) {
      console.warn(`[rewardEngine] Card "${card.id}" (${card.type}) is missing pointConversion - falling back to ₹0.25/pt. Set an explicit conservative value in cards.ts.`);
    }
    const spendRatio = hasSpecificRate ? categoryRate : card.defaultRate;
    const tiered = computeTieredPoints(card, amount, spendRatio, priorMonthlySpend);
    const points = tiered.points;
    const cashbackVal = points * (card.pointConversion ?? 0.25);
    const travelVal = points * (card.travelConversion ?? card.pointConversion ?? 0.25);

    // Headline value = cashback floor. Travel shown as upside.
    baseReward = cashbackVal;
    baseExplanation = `₹${amount.toLocaleString('en-IN')} ÷ ₹${spendRatio}/pt = ${Math.round(points).toLocaleString('en-IN')} pts × ₹${card.pointConversion ?? 0.25}/pt = ₹${Math.round(cashbackVal).toLocaleString('en-IN')}`;
    if (tiered.tierNote) baseExplanation += ` · ${tiered.tierNote}`;


    if (card.travelConversion && travelVal > cashbackVal) {
      redeemViaTravelBetter = true;
      travelValue = Math.round(travelVal);
      travelExplanation = `${Math.round(points).toLocaleString('en-IN')} pts × ₹${card.travelConversion}/pt (travel) = ₹${Math.round(travelVal).toLocaleString('en-IN')} - worth ₹${Math.round(travelVal - cashbackVal).toLocaleString('en-IN')} more than cashback`;
    }

  } else {
    // ── B. Reward Point Cards ──
    if (card.pointConversion === undefined && typeof console !== 'undefined' && import.meta.env?.DEV) {
      console.warn(`[rewardEngine] Card "${card.id}" (${card.type}) is missing pointConversion - falling back to ₹0.25/pt. Set an explicit conservative value in cards.ts.`);
    }
    const spendRatio = hasSpecificRate ? categoryRate : card.defaultRate;
    const tiered = computeTieredPoints(card, amount, spendRatio, priorMonthlySpend);
    const points = tiered.points;
    const cashbackVal = points * (card.pointConversion ?? 0.25);

    baseReward = cashbackVal;
    baseExplanation = `₹${amount.toLocaleString('en-IN')} ÷ ₹${spendRatio}/pt = ${Math.round(points).toLocaleString('en-IN')} pts × ₹${card.pointConversion ?? 0.25}/pt = ₹${Math.round(cashbackVal).toLocaleString('en-IN')}`;
    if (tiered.tierNote) baseExplanation += ` · ${tiered.tierNote}`;


    // Surface travel redemption as upside - do NOT inflate headline reward.
    if (card.travelConversion) {
      const travelVal = points * card.travelConversion;
      travelValue = Math.round(travelVal);
      travelExplanation = `${Math.round(points).toLocaleString('en-IN')} pts × ₹${card.travelConversion}/pt (travel) = ₹${Math.round(travelVal).toLocaleString('en-IN')}`;

      if (travelVal > cashbackVal) {
        redeemViaTravelBetter = true;
        travelExplanation += ` - worth ₹${Math.round(travelVal - cashbackVal).toLocaleString('en-IN')} more than cashback`;
      }
    }
  }

  // ── D. Per-category caps (HDFC insurance, Swiggy 10%, Tata Neu UPI, etc.) ──
  // Apply AFTER computing baseReward but BEFORE milestone surfacing. We can only enforce
  // the cap on this single transaction's contribution; the cap itself is monthly/quarterly,
  // so we surface a note when the per-txn reward already exceeds the cap.
  let capApplied: string | undefined;
  const matchingCap = card.categoryCaps?.find(c => c.category === category);
  if (matchingCap) {
    // Convert cap to rupees for comparison.
    const pointVal = card.pointConversion ?? 0.25;
    const capInRupees = matchingCap.unit === 'points' ? matchingCap.cap * pointVal : matchingCap.cap;
    if (baseReward > capInRupees) {
      const periodLabel = matchingCap.period === 'quarterly' ? 'quarter' : matchingCap.period === 'yearly' ? 'year' : 'month';
      const capLabel = matchingCap.unit === 'points' ? `${matchingCap.cap.toLocaleString('en-IN')} pts` : `₹${matchingCap.cap.toLocaleString('en-IN')}`;
      capApplied = `${capLabel} total per ${periodLabel} on ${catLabel} - this is a running ${periodLabel} limit across all your transactions in this category, not a per-transaction cap (assumes unused so far this ${periodLabel})`;
      baseReward = capInRupees;
      baseExplanation += ` · ${capApplied}`;
    }
  }

  // ── E. Milestone Cards ──
  // Milestones are CONDITIONAL bonuses tied to total period spend (e.g. ₹1L/quarter).
  // We must NOT pro-rate them into a single transaction's reward - that overstates value.
  // Surface them separately as informational context only.
  const totalValue = Math.round(baseReward);

  // Prefer milestones[] (multi-tier) when present; fall back to legacy single milestone.
  const milestoneList: typeof card.milestones = card.milestones ?? (card.milestone ? [card.milestone] : undefined);
  if (milestoneList && milestoneList.length > 0) {
    milestoneBonus = milestoneList.reduce((sum, m) => sum + m.benefit, 0);
    milestoneExplanation = milestoneList.map(m => {
      const periodLabel = m.period === 'quarterly' ? 'quarter' : m.period === 'yearly' ? 'year' : 'month';
      const benefitLabel = m.benefit > 0 ? `₹${m.benefit.toLocaleString('en-IN')}` : 'voucher';
      const note = m.note ? ` (${m.note})` : '';
      return `Spend ₹${m.spendRequired.toLocaleString('en-IN')} this ${periodLabel} → ${benefitLabel}${note}`;
    }).join(' · ') + '. Not included in this transaction\'s value.';
  }

  // ── F. Card-level warnings (discontinued / pending live MITC) ──
  let warning: string | undefined;
  if (card.discontinued) warning = card.warningNote ?? 'Discontinued - no longer issued';
  else if (card.needsLiveMITCFetch) warning = card.warningNote ?? 'Pending issuer T&C verification - values may be stale';

  // Merchant fallback note (only when user picked a merchant but no rule matched)
  let merchantNote: string | undefined;
  if (merchantId) {
    if (merchantResolution.kind === 'do_not_apply') {
      merchantNote = `${merchantResolution.reason} Using category/default reward.`;
    } else if (merchantResolution.kind === 'fallback') {
      merchantNote = 'No verified merchant-specific rule found; using category/default reward.';
    }
  }

  // Append preference-driven note to baseExplanation so the user sees why the
  // number is higher than the default, or what the upside would be if they opted in.
  let baseExplanationWithPref = baseExplanation;
  if (prefOverride?.appliedNote) {
    baseExplanationWithPref += ` · ${prefOverride.appliedNote}`;
  } else if (prefOverride?.hint) {
    baseExplanationWithPref += ` · ${prefOverride.hint}`;
  }

  return {
    card,
    rewardValue: totalValue,
    excluded: false,
    breakdown: {
      baseReward: Math.round(baseReward),
      baseExplanation: baseExplanationWithPref,
      travelValue,
      travelExplanation,
      milestoneBonus,
      milestoneExplanation,
      totalValue,
      redeemViaTravelBetter,
      warning,
      capApplied,
      merchantApplied: merchantId ? merchantDisplay : undefined,
      merchantNote,
      cardNote,
      preferenceHint: prefOverride?.hint ?? buildMerchantHint(card.id, category, merchantId),
      preferenceApplied: prefOverride?.appliedNote,
    },
  };
}


// ─── STEP 5–7: EVALUATE & RANK ──────────────────────────
export function evaluate(
  amount: number,
  category: Category,
  ownedIds: Set<string>,
  cards: CreditCard[],
  merchantId?: string,
  preferences?: PreferencesMap,
  // Optional calendar-month spend already made on each owned card, used by cards
  // with a progressive monthly spend tier (e.g. Axis Magnus above ₹1,50,000).
  priorMonthlySpendByCard?: Record<string, number>,
): EngineOutput {
  // ── Guard: invalid amount or empty card list → safe empty result ──
  if (!Number.isFinite(amount) || amount < 0 || !Array.isArray(cards) || cards.length === 0) {
    return {
      allOwned: [],
      bestMarket: null,
      insight: 'Enter a valid amount to see recommendations.',
    };
  }

  const ownedCards = cards.filter(c => ownedIds.has(c.id));
  const marketCards = cards.filter(c => !ownedIds.has(c.id));

  // Calculate for all owned cards
  const allOwned = ownedCards.map(c =>
    calculateReward(c, amount, category, merchantId, preferences, priorMonthlySpendByCard?.[c.id] ?? 0),
  );
  allOwned.sort((a, b) => b.rewardValue - a.rewardValue);

  // Calculate for market cards - exclude discontinued cards from recommendations.
  const marketResults = marketCards
    .filter(c => !c.discontinued && !c.needsLiveMITCFetch)
    .map(c => calculateReward(c, amount, category, merchantId))
    .filter(r => !r.excluded);
  marketResults.sort((a, b) => b.rewardValue - a.rewardValue);

  const bestOwned = allOwned.find(r => !r.excluded) ?? null;
  let bestMarket: CardResult | null = null;

  // STEP 6: Only show market card if ≥1.5x better
  if (marketResults[0] && bestOwned) {
    if (marketResults[0].rewardValue >= bestOwned.rewardValue * 1.5) {
      bestMarket = marketResults[0];
    }
  } else if (marketResults[0] && !bestOwned) {
    bestMarket = marketResults[0];
  }

  // STEP 7: Generate insight
  let insight = '';
  if (bestMarket && bestOwned) {
    const loss = bestMarket.rewardValue - bestOwned.rewardValue;
    if (loss > 200) {
      insight = `You're losing ₹${loss.toLocaleString('en-IN')} on this transaction. The ${bestMarket.card.name} would earn significantly more.`;
    } else {
      insight = `The ${bestMarket.card.name} could earn ₹${loss.toLocaleString('en-IN')} more, but your ${bestOwned.card.name} is a solid pick.`;
    }
  } else if (bestOwned?.breakdown.redeemViaTravelBetter && bestOwned.breakdown.travelValue) {
    insight = `Tip: Redeem via travel partners for ₹${bestOwned.breakdown.travelValue.toLocaleString('en-IN')} instead of cashback.`;
  } else if (bestOwned) {
    insight = `${bestOwned.card.name} is your best bet - you're maximizing rewards on this ${categoryLabels[category]} transaction.`;
  } else {
    insight = `None of your cards earn rewards on ${categoryLabels[category]}. Consider adding a card that covers this category.`;
  }

  return { allOwned, bestMarket, insight };
}
