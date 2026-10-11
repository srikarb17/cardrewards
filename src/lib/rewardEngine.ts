import { CreditCard, Category, categoryLabels, type CapPeriodBasis } from '@/data/cards';
import { getResultVerification, STATUS_TRUST_RANK } from './resultVerification';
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
  conditionalUpTo?: number;     // dynamic-cap reward that depends on context the user has not supplied
  conditionalOptions?: { label: string; value: number }[]; // result depends on how/where the spend was made
  conditionalHeading?: string;  // overrides the default "depends on where you book" heading
  /** Non-rupee reward currency (e.g. SuperCoins) with the estimated rupee value per unit used for ranking. */
  rewardCurrency?: { name: string; units: number; estimatedRupeesPerUnit: number };
  unresolvedFields?: string[];  // result-specific rules not confirmed by an official source (lowers verification)
  indicative?: boolean;
  rewardDestination?: string;   // partner wallet name when the reward is NOT statement cashback
  statementCashback?: number;   // statement cashback on this spend, kept separate from partner-wallet value back         // result depends on unknown prior usage; shown with an uncertainty note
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
    // ICICI announcement (effective 11 Oct 2025): flights and hotels booked through
    // Amazon Pay earn 5% (Prime) / 3% (non-Prime). Travel with no merchant is NOT
    // assumed to be Amazon; it is shown as a conditional result instead.
    const isAmazonContext =
      merchantId === 'amazon' || (!merchantId && category === 'online');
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

export const CAP_UNKNOWN_USAGE_NOTE =
  "SpendSmart applies the issuer's published cap to this estimate. It cannot know how much of your current statement-cycle or monthly cap you have already used unless you enter your cycle-to-date spending.";

const PERIOD_BASIS_LABELS: Record<CapPeriodBasis, string> = {
  statement_cycle: 'statement cycle',
  calendar_month: 'calendar month',
  calendar_quarter: 'calendar quarter',
  cardmember_year: 'cardmember year',
  calendar_year: 'calendar year',
};

/** Human-readable issuer period, e.g. "statement cycle" or "month (period requires verification)". */
export function capPeriodLabel(
  basis: CapPeriodBasis | undefined,
  fallback: 'monthly' | 'quarterly' | 'yearly' = 'monthly',
): string {
  if (basis) return PERIOD_BASIS_LABELS[basis];
  const f = fallback === 'quarterly' ? 'quarter' : fallback === 'yearly' ? 'year' : 'month';
  return `${f} (period requires verification)`;
}

/** Progressive online slab cashback: each slice earns only its own slab rate. */
export function computeSlabCashback(
  slabs: { upTo: number | null; rate: number }[],
  amount: number,
  prior: number,
): { cashback: number; parts: { amount: number; rate: number }[] } {
  let start = Math.max(0, prior);
  let remaining = amount;
  let floor = 0;
  let cashback = 0;
  const parts: { amount: number; rate: number }[] = [];
  for (const slab of slabs) {
    if (remaining <= 0) break;
    const ceil = slab.upTo ?? Infinity;
    if (start < ceil) {
      const slice = Math.min(remaining, ceil - Math.max(start, floor));
      if (slice > 0) {
        parts.push({ amount: slice, rate: slab.rate });
        cashback += (slice * slab.rate) / 100;
        remaining -= slice;
        start += slice;
      }
    }
    floor = ceil;
  }
  return { cashback, parts };
}

export function calculateReward(
  card: CreditCard,
  amount: number,
  category: Category,
  merchantId?: string,
  preferences?: PreferencesMap,
  priorMonthlySpend?: number,
): CardResult {
  const r = calculateRewardCore(card, amount, category, merchantId, preferences, priorMonthlySpend);
  return applyChannelContext(r, amount, category, merchantId, preferences);
}

function paymentChannelPref(cardId: string, preferences?: PreferencesMap) {
  const ch = preferences?.[cardId]?.payment_channel;
  return typeof ch === 'string' ? (ch as 'online' | 'pos' | 'in_app' | 'upi') : undefined;
}

function addNote(existing: string | undefined, note: string) {
  return existing ? `${existing} ${note}` : note;
}

// Result-specific channel/service context that the base calculation cannot know.
function applyChannelContext(
  r: CardResult,
  amount: number,
  category: Category,
  merchantId: string | undefined,
  preferences: PreferencesMap | undefined,
): CardResult {
  if (r.excluded || !isValidAmount(amount)) return r;
  const id = r.card.id;
  const prefs = preferences?.[id] ?? {};
  const b = { ...r.breakdown };
  const unresolved = new Set(b.unresolvedFields ?? []);
  let rewardValue = r.rewardValue;

  if (id === 'icici-amazon-pay' && category === 'travel' && !merchantId) {
    // Booking channel unknown: show every outcome instead of assuming Amazon Pay.
    b.conditionalOptions = [
      { label: 'Booked through Amazon Pay, Prime member', value: Math.round(amount * 0.05) },
      { label: 'Booked through Amazon Pay, not Prime', value: Math.round(amount * 0.03) },
      { label: 'Eligible domestic booking outside Amazon', value: rewardValue },
    ];
    b.merchantNote = addNote(b.merchantNote, 'Booking channel not selected. Shown at the outside-Amazon rate; flights and hotels booked through Amazon Pay earn 5% (Prime) or 3%. Pick Amazon to see that rate.');
    unresolved.add('booking_channel');
  }

  if (id === 'hdfc-swiggy') {
    if (merchantId === 'swiggy-genie') {
      b.merchantNote = addNote(b.merchantNote, 'Swiggy Genie is not one of the 10% services (Food, Instamart, Dineout) in the current terms. Shown at the 1% other-spend rate; the exact bucket for Genie is not stated.');
      unresolved.add('swiggy_service');
    } else if (merchantId === 'swiggy' && r.breakdown.merchantApplied) {
      b.merchantNote = addNote(b.merchantNote, 'Assumes Swiggy Food, Instamart or Dineout. Swiggy Genie does not get 10%.');
    }
  }

  if (id === 'axis-airtel') {
    const channel = paymentChannelPref(id, preferences);
    const isAirtelBucket = category === 'telecom' || category === 'utilities';
    if (isAirtelBucket && prefs.airtel_thanks_channel === false) {
      rewardValue = 0;
      b.baseReward = 0;
      b.totalValue = 0;
      b.conditionalUpTo = undefined;
      b.capApplied = undefined;
      b.baseExplanation = 'Paid outside the Airtel Thanks app, so the Airtel and utility cashback does not apply.';
    } else if (isAirtelBucket && channel === 'upi') {
      if (prefs.vpa_mid_recognised === true) {
        b.merchantNote = addNote(b.merchantNote, 'UPI through Airtel Thanks counts when Axis recognises the merchant ID or VPA.');
      } else {
        b.merchantNote = addNote(b.merchantNote, 'Paid by UPI: eligibility depends on Axis recognising the Airtel Thanks merchant ID or VPA. Not confirmed for this payment.');
        unresolved.add('vpa_classification');
      }
    } else if (isAirtelBucket) {
      b.merchantNote = addNote(b.merchantNote, 'Assumes payment through the Airtel Thanks app; eligibility depends on Axis recognising the merchant ID or VPA.');
    } else if (channel === 'upi' || category === 'upi') {
      unresolved.add('upi_treatment');
      b.merchantNote = addNote(b.merchantNote, 'UPI treatment for this spend is not stated in the current Axis terms. Shown at the underlying rate.');
    }
  }

  if (id === SUPER_ELITE_ID) {
    const perCoin = r.card.pointConversion || 1;
    b.rewardCurrency = {
      name: 'Flipkart SuperCoins',
      units: Math.round(rewardValue / perCoin),
      estimatedRupeesPerUnit: perCoin,
    };
  }

  if (unresolved.size) b.unresolvedFields = Array.from(unresolved);
  return { ...r, rewardValue, breakdown: b };
}

// ─── Flipkart Axis Bank SuperElite ───────────────────────
// Sources (checked 11 Oct 2026): Axis product page, Flipkart card benefits page and
// SuperElite FAQ. Card-earned coins on Flipkart are "additional" coins with a
// per-transaction cap; Flipkart's own coins are issued separately and are not a
// card benefit, so they are shown but never counted in the card's reward value.
export const SUPER_ELITE_ID = 'axis-flipkart-super-elite';
export const SUPER_ELITE_FLIPKART = {
  plus: { cardPer100: 12, cardCap: 300, flipkartPer100: 4, flipkartCap: 100, totalCap: 400 },
  nonPlus: { cardPer100: 6, cardCap: 150, flipkartPer100: 2, flipkartCap: 50, totalCap: 200 },
} as const;

export function superEliteFlipkartCoins(amount: number, tier: 'plus' | 'nonPlus') {
  const t = SUPER_ELITE_FLIPKART[tier];
  const rawCard = (amount / 100) * t.cardPer100;
  const cardCoins = Math.min(rawCard, t.cardCap);
  const flipkartCoins = Math.min((amount / 100) * t.flipkartPer100, t.flipkartCap);
  const total = Math.min(cardCoins + flipkartCoins, t.totalCap);
  return { cardCoins: Math.round(cardCoins), flipkartCoins: Math.round(flipkartCoins), total: Math.round(total), capped: rawCard > t.cardCap };
}

function superEliteFlipkartResult(
  card: CreditCard,
  amount: number,
  preferences: PreferencesMap | undefined,
  cardNote: string | undefined,
  merchantDisplay: string | undefined,
): CardResult {
  const pref = preferences?.[card.id]?.flipkart_plus_member;
  const perCoin = card.pointConversion || 1;
  const plus = superEliteFlipkartCoins(amount, 'plus');
  const nonPlus = superEliteFlipkartCoins(amount, 'nonPlus');
  const describe = (c: ReturnType<typeof superEliteFlipkartCoins>, tier: 'plus' | 'nonPlus') => {
    const t = SUPER_ELITE_FLIPKART[tier];
    const who = tier === 'plus' ? 'Flipkart Plus' : 'Non-Plus';
    return `${who}: ${t.cardPer100} card-earned SuperCoins per ₹100 = ${c.cardCoins.toLocaleString('en-IN')} card-earned coins` +
      (c.capped ? ` (capped at ${t.cardCap} per order)` : ` (cap ${t.cardCap} per order)`) +
      `. Flipkart also issues ${c.flipkartCoins.toLocaleString('en-IN')} of its own coins (cap ${t.flipkartCap}), ${c.total.toLocaleString('en-IN')} in total (max ${t.totalCap}). Only card-earned coins count here. Value assumes ₹${perCoin} per coin, an estimate.`;
  };
  const known = pref === true ? 'plus' : pref === false ? 'nonPlus' : undefined;
  const chosen = known === 'plus' ? plus : nonPlus;
  const value = Math.round(chosen.cardCoins * perCoin);
  const breakdown: RewardBreakdown = {
    baseReward: value,
    baseExplanation: known ? describe(chosen, known) : `${describe(nonPlus, 'nonPlus')} Flipkart Plus status not selected, so the lower Non-Plus rate is shown.`,
    totalValue: value,
    capApplied: chosen.capped ? `${SUPER_ELITE_FLIPKART[known ?? 'nonPlus'].cardCap} card-earned SuperCoins per Flipkart order` : undefined,
    merchantApplied: merchantDisplay,
    merchantNote: 'SuperCoins are credited in the Flipkart app, not as statement cashback.',
    cardNote,
  };
  if (!known) {
    breakdown.conditionalHeading = 'Conditional, depends on Flipkart Plus status:';
    breakdown.conditionalOptions = [
      { label: 'You are a Flipkart Plus member', value: Math.round(plus.cardCoins * perCoin) },
      { label: 'You are not a Plus member', value },
    ];
    breakdown.unresolvedFields = ['flipkart_plus_status'];
  }
  return { card, rewardValue: value, excluded: false, breakdown };
}

function calculateRewardCore(
  card: CreditCard,
  amount: number,
  category: Category,
  merchantId?: string,
  preferences?: PreferencesMap,
  // Context the user supplied for this card: prior eligible spend this period, or
  // base cashback earned this month (cards with contextInput.kind 'base_cashback').
  // undefined = unknown.
  priorMonthlySpend?: number,
): CardResult {
  const knownContext = Number.isFinite(priorMonthlySpend) && (priorMonthlySpend as number) >= 0 ? (priorMonthlySpend as number) : undefined;
  const priorSpendForTier = card.contextInput?.kind === 'base_cashback' ? 0 : (knownContext ?? 0);
  let indicative = false;
  let conditionalUpTo: number | undefined;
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
  let merchantResolution: ReturnType<typeof resolveMerchantRule> = merchantId
    ? resolveMerchantRule({ cardId: card.id, category, merchantId, paymentChannel: paymentChannelPref(card.id, preferences) })
    : { kind: 'fallback' as const };
  // A payment-channel exclusion removes only the merchant benefit (e.g. Airtel Axis
  // partner value back on UPI); the card's own category/base rule still applies.
  let channelNote: string | undefined;
  if (merchantResolution.kind === 'exclude' && merchantResolution.channelOnly) {
    channelNote = merchantResolution.reason;
    merchantResolution = { kind: 'fallback' };
  }
  const merchantDisplay = merchantId ? getMerchant(merchantId)?.displayName : undefined;

  // STEP 2a: Check exclusions (card-level OR merchant-level)
  if (card.excludedCategories?.includes(category)) {
    return {
      card,
      rewardValue: 0,
      excluded: true,
      breakdown: {
        baseReward: 0,
        baseExplanation: card.type === 'cashback'
          ? `${catLabel} is excluded from cashback.`
          : `This card does not earn rewards on ${catLabel} transactions.`,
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

  // Flipkart Axis SuperElite on Flipkart: Plus-dependent bonus with a per-order cap.
  if (card.id === SUPER_ELITE_ID && merchantId === 'flipkart') {
    return superEliteFlipkartResult(card, amount, preferences, cardNote, merchantDisplay);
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
      capApplied = `₹${rule.cap.amount.toLocaleString('en-IN')} total per ${periodWord} for this merchant - not a per-transaction cap. Assumes cap is still available`;
      baseReward = rule.cap.amount;
      baseExplanation += ` · ${capApplied}`;
    } else if (rule.cap && rule.cap.type === 'reward_points' && rule.pointValue) {
      const capRupees = rule.cap.amount * rule.pointValue;
      if (baseReward > capRupees) {
        const periodWord = periodNoun(rule.cap.period);
        capApplied = `${rule.cap.amount.toLocaleString('en-IN')} pts total per ${periodWord} (≈₹${Math.round(capRupees).toLocaleString('en-IN')}) for this merchant - not a per-transaction cap. Assumes cap is still available`;
        baseReward = capRupees;
        baseExplanation += ` · ${capApplied}`;
      }
    }

    let warning: string | undefined;
    if (card.discontinued) warning = card.warningNote ?? 'Discontinued - no longer issued';
    else if (card.needsLiveMITCFetch) warning = card.warningNote ?? 'Pending issuer T&C verification - values may be stale';

    const merchantNote = rule.rewardDestination
      ? `This benefit is credited to your partner wallet, not as statement cashback. Offer applies only on eligible app/website card payments.${merchantResolution.warning ? ` ${merchantResolution.warning}` : ''}`
      : merchantResolution.warning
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
        rewardDestination: rule.rewardDestination,
        statementCashback: rule.rewardDestination ? 0 : undefined,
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
    let rate = hasSpecificRate ? categoryRate : card.defaultRate;
    let rawCashback = amount * (rate / 100);
    let slabNote: string | undefined;
    if (category === 'online' && card.onlineCashbackSlabs?.length && prefOverride?.rate === undefined) {
      const prior = knownContext ?? 0;
      const { cashback, parts } = computeSlabCashback(card.onlineCashbackSlabs, amount, prior);
      rawCashback = cashback;
      rate = amount > 0 ? Math.round((cashback / amount) * 10000) / 100 : rate;
      const partsText = parts.map((p) => `₹${Math.round(p.amount).toLocaleString('en-IN')} at ${p.rate}%`).join(', ');
      slabNote = knownContext !== undefined
        ? `Estimated using ₹${prior.toLocaleString('en-IN')} of eligible online spending already made this month: ${partsText}, subject to the card's cashback cap`
        : `Indicative: assumes no eligible online spending yet this month: ${partsText}, subject to the card's cashback cap. Enter spending already made this cycle for an exact figure`;
      if (knownContext === undefined) indicative = true;
    }
    baseReward = rawCashback;
    const capPeriod = capPeriodLabel(card.capPeriodBasis);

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
        subCapNote = `capped at ₹${sub.cap.toLocaleString('en-IN')} per ${capPeriod} on the ${bucketLabel} sub-cap. Assumes cap is still available`;
      }
    }

    // STEP 4b: Apply overall cap
    if (card.cashbackCap && baseReward > card.cashbackCap) {
      const uncappedRupees = Math.round(rawCashback);
      baseReward = card.cashbackCap;
      baseExplanation = `₹${amount.toLocaleString('en-IN')} × ${rate}% = ₹${uncappedRupees.toLocaleString('en-IN')} cashback on ${catLabel} - clipped to the ₹${card.cashbackCap.toLocaleString('en-IN')} per ${capPeriod} cap. Assumes cap is still available`;
      if (slabNote) baseExplanation += ` · ${slabNote}`;
    } else {
      baseExplanation = `₹${amount.toLocaleString('en-IN')} × ${rate}% = ₹${Math.round(rawCashback).toLocaleString('en-IN')} cashback on ${catLabel}`;
      if (slabNote) baseExplanation += ` · ${slabNote}`;
      if (subCapNote) {
        baseExplanation += ` · ${subCapNote}`;
      } else if (!card.cashbackCap && !(card.cashbackSubCaps && card.cashbackSubCaps.length > 0)) {
        baseExplanation += ' (uncapped)';
      } else if (card.cashbackCap && rawCashback > card.cashbackCap * 0.5) {
        baseExplanation += ` (uses most of the ₹${card.cashbackCap.toLocaleString('en-IN')} per ${capPeriod} cap; assumes cap is still available)`;
      }
    }

  } else if (card.type === 'travel') {
    // ── C. Travel Cards ──
    // Travel cards use spend_ratio (defaultRate/categoryRates = ₹ per point)
    if (card.pointConversion === undefined && typeof console !== 'undefined' && import.meta.env?.DEV) {
      console.warn(`[rewardEngine] Card "${card.id}" (${card.type}) is missing pointConversion - falling back to ₹0.25/pt. Set an explicit conservative value in cards.ts.`);
    }
    const spendRatio = hasSpecificRate ? categoryRate : card.defaultRate;
    const tiered = computeTieredPoints(card, amount, spendRatio, priorSpendForTier);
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
    const tiered = computeTieredPoints(card, amount, spendRatio, priorSpendForTier);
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
  if (matchingCap?.dynamicMultipleOfBaseCashback !== undefined) {
    const mult = matchingCap.dynamicMultipleOfBaseCashback;
    const uncapped = baseReward;
    if (knownContext !== undefined) {
      const dynCap = mult * knownContext;
      if (baseReward > dynCap) baseReward = dynCap;
      capApplied = `Dynamic cap: ${mult}× your ₹${knownContext.toLocaleString('en-IN')} base cashback this month = ₹${dynCap.toLocaleString('en-IN')}`;
    } else {
      conditionalUpTo = Math.round(uncapped);
      baseReward = 0;
      capApplied = `Conditional: up to ₹${Math.round(uncapped).toLocaleString('en-IN')} if your base cashback this month is at least ₹${Math.ceil(uncapped / mult).toLocaleString('en-IN')} (cap is ${mult}× base cashback). Enter base cashback earned this month to calculate it; counted as ₹0 until then`;
    }
    baseExplanation += ` · ${capApplied}`;
  } else if (matchingCap) {
    // Convert cap to rupees for comparison.
    const pointVal = card.pointConversion ?? 0.25;
    const capInRupees = matchingCap.unit === 'points' ? matchingCap.cap * pointVal : matchingCap.cap;
    if (baseReward > capInRupees) {
      const periodLabel = capPeriodLabel(matchingCap.periodBasis, matchingCap.period);
      const capLabel = matchingCap.unit === 'points' ? `${matchingCap.cap.toLocaleString('en-IN')} pts` : `₹${matchingCap.cap.toLocaleString('en-IN')}`;
      capApplied = `${capLabel} total per ${periodLabel} on ${catLabel} - this is a running ${periodLabel} limit across all your transactions in this category, not a per-transaction cap. Assumes cap is still available`;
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
    const isPartnerOffer = getActiveRules().some((r) => r.cardId === card.id && r.merchantId === merchantId && !!r.rewardDestination);
    if (isPartnerOffer && channelNote && paymentChannelPref(card.id, preferences) === 'upi') {
      merchantNote = 'UPI payments are not eligible for the preferred-partner value-back offer, so only the card\'s normal reward is shown.';
    } else if (isPartnerOffer && (merchantResolution.kind === 'do_not_apply' || channelNote)) {
      merchantNote = 'This spend does not qualify for the preferred-partner offer, so only the card\'s normal reward is shown.';
    } else if (merchantResolution.kind === 'do_not_apply') {
      merchantNote = `${merchantResolution.reason} Using category/default reward.`;
    } else if (channelNote) {
      merchantNote = `${channelNote} Using the card's category/base rate instead.`;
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
      conditionalUpTo,
      indicative: indicative || undefined,
    },
  };
}


// ─── STEP 5–7: EVALUATE & RANK ──────────────────────────
/**
 * Exact reward ties only: prefer the result with better source evidence.
 * Never overrides a higher reward.
 */
export function trustTieBreak(a: CardResult, b: CardResult, category: Category, merchantId?: string): number {
  const rank = (r: CardResult) =>
    STATUS_TRUST_RANK[getResultVerification({ card: r.card, category, merchant: merchantId, result: r }).status];
  return rank(a) - rank(b);
}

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
    calculateReward(c, amount, category, merchantId, preferences, priorMonthlySpendByCard?.[c.id]),
  );
  allOwned.sort((a, b) => b.rewardValue - a.rewardValue || trustTieBreak(a, b, category, merchantId));

  // Calculate for market cards - exclude discontinued cards from recommendations.
  const marketResults = marketCards
    .filter(c => !c.discontinued && !c.needsLiveMITCFetch)
    .map(c => calculateReward(c, amount, category, merchantId))
    .filter(r => !r.excluded);
  marketResults.sort((a, b) => b.rewardValue - a.rewardValue || trustTieBreak(a, b, category, merchantId));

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
