import { CreditCard, Category, allCards, categoryLabels } from '@/data/cards';
import { getBestTransferValue, transferPartnerMap } from '@/data/transferPartners';

// ─── TYPES ───────────────────────────────────────────────
export interface TransferRedemption {
  partnerName: string;
  ratio: [number, number];
  valuePerPoint: number;
  totalValue: number;
  tip: string;
  bestFor: string;
}

export interface RewardBreakdown {
  baseReward: number;
  baseExplanation: string;
  travelValue?: number;
  travelExplanation?: string;
  milestoneBonus?: number;
  milestoneExplanation?: string;
  transferRedemption?: TransferRedemption;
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

    // Use highest redemption value
    baseReward = Math.max(cashbackVal, travelVal);
    redeemViaTravelBetter = travelVal > cashbackVal;

    if (redeemViaTravelBetter) {
      baseExplanation = `₹${amount.toLocaleString('en-IN')} ÷ ₹${spendRatio}/pt = ${Math.round(points).toLocaleString('en-IN')} pts × ₹${card.travelConversion}/pt (travel) = ₹${Math.round(travelVal).toLocaleString('en-IN')}`;
      travelValue = Math.round(travelVal);
      travelExplanation = `${Math.round(points).toLocaleString('en-IN')} points redeemed via travel partners for ₹${Math.round(travelVal).toLocaleString('en-IN')} — worth ₹${Math.round(travelVal - cashbackVal).toLocaleString('en-IN')} more than cashback`;
    } else {
      baseExplanation = `₹${amount.toLocaleString('en-IN')} ÷ ₹${spendRatio}/pt = ${Math.round(points).toLocaleString('en-IN')} pts × ₹${card.pointConversion ?? 0.25}/pt = ₹${Math.round(cashbackVal).toLocaleString('en-IN')}`;
    }

  } else {
    // ── B. Reward Point Cards ──
    const spendRatio = hasSpecificRate ? categoryRate : card.defaultRate;
    const points = amount / spendRatio;
    const cashbackVal = points * (card.pointConversion ?? 0.25);

    baseReward = cashbackVal;
    baseExplanation = `₹${amount.toLocaleString('en-IN')} ÷ ₹${spendRatio}/pt = ${Math.round(points).toLocaleString('en-IN')} pts × ₹${card.pointConversion ?? 0.25}/pt = ₹${Math.round(cashbackVal).toLocaleString('en-IN')}`;

    // Check if travel redemption is better
    if (card.travelConversion) {
      const travelVal = points * card.travelConversion;
      travelValue = Math.round(travelVal);
      travelExplanation = `${Math.round(points).toLocaleString('en-IN')} pts × ₹${card.travelConversion}/pt (travel) = ₹${Math.round(travelVal).toLocaleString('en-IN')}`;

      if (travelVal > cashbackVal) {
        redeemViaTravelBetter = true;
        baseReward = travelVal; // Use highest value
        travelExplanation += ` — worth ₹${Math.round(travelVal - cashbackVal).toLocaleString('en-IN')} more than cashback`;
      }
    }
  }

  // ── D. Milestone Cards ──
  let totalValue = Math.round(baseReward);

  if (card.milestone) {
    const periodLabel = card.milestone.period === 'quarterly' ? 'quarter' : card.milestone.period === 'yearly' ? 'year' : 'month';
    const effectiveRate = card.milestone.benefit / card.milestone.spendRequired;
    milestoneBonus = Math.round(amount * effectiveRate);
    milestoneExplanation = `Spend ₹${card.milestone.spendRequired.toLocaleString('en-IN')}/${periodLabel} → earn ₹${card.milestone.benefit.toLocaleString('en-IN')} bonus (effective ${(effectiveRate * 100).toFixed(2)}%). Pro-rated: ₹${milestoneBonus.toLocaleString('en-IN')}`;
    totalValue += milestoneBonus;
  }

  // ── E. Transfer Partner Redemption ──
  let transferRedemption: TransferRedemption | undefined;
  if (card.type !== 'cashback') {
    const bestTransfer = getBestTransferValue(card.id);
    if (bestTransfer) {
      // Calculate points earned from this spend
      const spendRatio = hasSpecificRate ? categoryRate : card.defaultRate;
      const points = amount / spendRatio;
      const transferValue = Math.round(points * bestTransfer.valuePerPoint);

      if (transferValue > totalValue) {
        transferRedemption = {
          partnerName: bestTransfer.partner.program,
          ratio: bestTransfer.partner.ratio,
          valuePerPoint: bestTransfer.valuePerPoint,
          totalValue: transferValue,
          tip: bestTransfer.tip,
          bestFor: bestTransfer.partner.bestFor,
        };
        // Update total to reflect best possible value
        totalValue = transferValue + (milestoneBonus ?? 0);
      }
    }
  }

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
      transferRedemption,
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
