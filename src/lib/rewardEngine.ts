import { CreditCard, Category, allCards, categoryLabels } from '@/data/cards';

// ─── TYPES ───────────────────────────────────────────────
export interface RewardBreakdown {
  baseReward: number;
  baseExplanation: string;
  travelValue?: number;
  travelExplanation?: string;
  milestoneBonus?: number;
  milestoneExplanation?: string;
  welcomeBonus?: number;
  welcomeExplanation?: string;
  feeWaiverHint?: string;
  effectiveAnnualFee?: number;
  firstYearValue?: number;
  totalValue: number;
  redeemViaTravelBetter?: boolean;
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
  'others': 'online', // fallback to general-purpose
};

export function normalizeCategory(input: string): Category {
  const lower = input.toLowerCase().trim();
  if (categoryAliases[lower]) return categoryAliases[lower];
  // Direct match
  if ((Object.keys(categoryLabels) as Category[]).includes(lower as Category)) return lower as Category;
  return 'online'; // safe fallback
}

// ─── STEP 2–4: CALCULATE REWARD FOR A SINGLE CARD ───────
function calculateReward(card: CreditCard, amount: number, category: Category): CardResult {
  const catLabel = categoryLabels[category];

  // STEP 2a: Check exclusions
  if (card.excludedCategories?.includes(category)) {
    return {
      card,
      rewardValue: 0,
      excluded: true,
      breakdown: {
        baseReward: 0,
        baseExplanation: `This card does not earn rewards on ${catLabel} transactions.`,
        totalValue: 0,
      },
    };
  }

  // STEP 2b: Determine reward rate — category-specific > default
  const categoryRate = card.categoryRates[category];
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
    baseReward = amount * (rate / 100);

    // STEP 4: Apply cap
    if (card.cashbackCap && baseReward > card.cashbackCap) {
      baseReward = card.cashbackCap;
      baseExplanation = `₹${amount.toLocaleString('en-IN')} × ${rate}% = ₹${Math.round(amount * rate / 100).toLocaleString('en-IN')} cashback on ${catLabel} (capped at ₹${card.cashbackCap.toLocaleString('en-IN')}/month)`;
    } else {
      baseExplanation = `₹${amount.toLocaleString('en-IN')} × ${rate}% = ₹${Math.round(baseReward).toLocaleString('en-IN')} cashback on ${catLabel}`;
      if (!card.cashbackCap) baseExplanation += ' (uncapped)';
    }

  } else if (card.type === 'travel') {
    // ── C. Travel Cards ──
    // Travel cards use spend_ratio (defaultRate/categoryRates = ₹ per point)
    const spendRatio = hasSpecificRate ? categoryRate : card.defaultRate;
    const points = amount / spendRatio;
    const cashbackVal = points * (card.pointConversion ?? 0.25);
    const travelVal = points * (card.travelConversion ?? card.pointConversion ?? 0.25);

    // Headline value = cashback floor. Travel shown as upside.
    baseReward = cashbackVal;
    baseExplanation = `₹${amount.toLocaleString('en-IN')} ÷ ₹${spendRatio}/pt = ${Math.round(points).toLocaleString('en-IN')} pts × ₹${card.pointConversion ?? 0.25}/pt = ₹${Math.round(cashbackVal).toLocaleString('en-IN')}`;

    if (card.travelConversion && travelVal > cashbackVal) {
      redeemViaTravelBetter = true;
      travelValue = Math.round(travelVal);
      travelExplanation = `${Math.round(points).toLocaleString('en-IN')} pts × ₹${card.travelConversion}/pt (travel) = ₹${Math.round(travelVal).toLocaleString('en-IN')} — worth ₹${Math.round(travelVal - cashbackVal).toLocaleString('en-IN')} more than cashback`;
    }

  } else {
    // ── B. Reward Point Cards ──
    const spendRatio = hasSpecificRate ? categoryRate : card.defaultRate;
    const points = amount / spendRatio;
    const cashbackVal = points * (card.pointConversion ?? 0.25);

    baseReward = cashbackVal;
    baseExplanation = `₹${amount.toLocaleString('en-IN')} ÷ ₹${spendRatio}/pt = ${Math.round(points).toLocaleString('en-IN')} pts × ₹${card.pointConversion ?? 0.25}/pt = ₹${Math.round(cashbackVal).toLocaleString('en-IN')}`;

    // Surface travel redemption as upside — do NOT inflate headline reward.
    if (card.travelConversion) {
      const travelVal = points * card.travelConversion;
      travelValue = Math.round(travelVal);
      travelExplanation = `${Math.round(points).toLocaleString('en-IN')} pts × ₹${card.travelConversion}/pt (travel) = ₹${Math.round(travelVal).toLocaleString('en-IN')}`;

      if (travelVal > cashbackVal) {
        redeemViaTravelBetter = true;
        travelExplanation += ` — worth ₹${Math.round(travelVal - cashbackVal).toLocaleString('en-IN')} more than cashback`;
      }
    }
  }

  // ── D. Milestone Cards ──
  // Milestones are CONDITIONAL bonuses tied to total period spend (e.g. ₹1L/quarter).
  // We must NOT pro-rate them into a single transaction's reward — that overstates value.
  // Surface them separately as informational context only.
  const totalValue = Math.round(baseReward);

  if (card.milestone) {
    const periodLabel = card.milestone.period === 'quarterly' ? 'quarter' : card.milestone.period === 'yearly' ? 'year' : 'month';
    milestoneBonus = card.milestone.benefit;
    milestoneExplanation = `Conditional: spend ₹${card.milestone.spendRequired.toLocaleString('en-IN')} this ${periodLabel} to unlock ₹${card.milestone.benefit.toLocaleString('en-IN')} bonus. Not included in this transaction's value.`;
  }

  // ── E. Welcome Bonus ── one-time, surfaced for first-year context (not added to txn reward).
  let welcomeBonus: number | undefined;
  let welcomeExplanation: string | undefined;
  if (card.welcomeBonus) {
    welcomeBonus = card.welcomeBonus.value;
    welcomeExplanation = card.welcomeBonus.description;
  }

  // ── F. Fee Waiver ── conditional; we show the hint and assume waiver met for first-year math.
  let feeWaiverHint: string | undefined;
  let effectiveAnnualFee = card.annualFee;
  if (card.feeWaiver && card.annualFee > 0) {
    feeWaiverHint = card.feeWaiver.description;
    effectiveAnnualFee = 0;
  }

  // ── G. First-Year Value (informational) ── welcome bonus minus net annual fee.
  const firstYearValue = (welcomeBonus ?? 0) - (card.feeWaiver ? 0 : card.annualFee);

  return {
    card,
    rewardValue: totalValue,
    excluded: false,
    breakdown: {
      baseReward: Math.round(baseReward),
      baseExplanation,
      travelValue,
      travelExplanation,
      milestoneBonus,
      milestoneExplanation,
      welcomeBonus,
      welcomeExplanation,
      feeWaiverHint,
      effectiveAnnualFee,
      firstYearValue: Math.round(firstYearValue),
      totalValue,
      redeemViaTravelBetter,
    },
  };
}

// ─── STEP 5–7: EVALUATE & RANK ──────────────────────────
export function evaluate(amount: number, category: Category, ownedIds: Set<string>): EngineOutput {
  const ownedCards = allCards.filter(c => ownedIds.has(c.id));
  const marketCards = allCards.filter(c => !ownedIds.has(c.id));

  // Calculate for all owned cards
  const allOwned = ownedCards.map(c => calculateReward(c, amount, category));
  allOwned.sort((a, b) => b.rewardValue - a.rewardValue);

  // Calculate for market cards
  const marketResults = marketCards.map(c => calculateReward(c, amount, category)).filter(r => !r.excluded);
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
    insight = `${bestOwned.card.name} is your best bet — you're maximizing rewards on this ${categoryLabels[category]} transaction.`;
  } else {
    insight = `None of your cards earn rewards on ${categoryLabels[category]}. Consider adding a card that covers this category.`;
  }

  return { allOwned, bestMarket, insight };
}
