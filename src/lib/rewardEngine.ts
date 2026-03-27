import { CreditCard, Category, allCards, categoryLabels } from '@/data/cards';

export interface RewardBreakdown {
  baseReward: number;
  baseExplanation: string;
  travelValue?: number;
  travelExplanation?: string;
  milestoneBonus?: number;
  milestoneExplanation?: string;
  totalValue: number;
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

function calculateReward(card: CreditCard, amount: number, category: Category): CardResult {
  const catLabel = categoryLabels[category];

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

  let baseReward = 0;
  let baseExplanation = '';
  let travelValue: number | undefined;
  let travelExplanation: string | undefined;
  let milestoneBonus: number | undefined;
  let milestoneExplanation: string | undefined;

  if (card.type === 'cashback') {
    const rate = card.categoryRates[category] ?? card.defaultRate;
    baseReward = amount * (rate / 100);
    const capped = card.cashbackCap && baseReward > card.cashbackCap;
    if (capped) baseReward = card.cashbackCap!;
    baseExplanation = `₹${amount.toLocaleString('en-IN')} × ${rate}% = ₹${Math.round(amount * rate / 100).toLocaleString('en-IN')} cashback on ${catLabel}`;
    if (capped) baseExplanation += ` (capped at ₹${card.cashbackCap!.toLocaleString('en-IN')}/month)`;
  } else {
    const spendRatio = card.categoryRates[category] ?? card.defaultRate;
    const points = amount / spendRatio;
    const conversionRate = card.pointConversion ?? 0.25;
    baseReward = points * conversionRate;
    baseExplanation = `₹${amount.toLocaleString('en-IN')} ÷ ₹${spendRatio} per point = ${Math.round(points).toLocaleString('en-IN')} reward points × ₹${conversionRate}/pt = ₹${Math.round(baseReward).toLocaleString('en-IN')}`;

    if (card.travelConversion) {
      travelValue = points * card.travelConversion;
      travelExplanation = `${Math.round(points).toLocaleString('en-IN')} points × ₹${card.travelConversion}/pt (travel redemption) = ₹${Math.round(travelValue).toLocaleString('en-IN')}`;
      if (travelValue > baseReward) {
        travelExplanation += ` — worth ₹${Math.round(travelValue - baseReward).toLocaleString('en-IN')} more than cashback redemption`;
      }
    }
  }

  let totalValue = Math.round(baseReward);

  if (card.milestone) {
    const periodLabel = card.milestone.period === 'quarterly' ? 'quarter' : card.milestone.period === 'yearly' ? 'year' : 'month';
    const periodMonths = card.milestone.period === 'quarterly' ? 3 : card.milestone.period === 'yearly' ? 12 : 1;
    const monthlyTarget = card.milestone.spendRequired / periodMonths;
    milestoneBonus = Math.round(card.milestone.benefit * (amount / card.milestone.spendRequired));
    milestoneExplanation = `Spend ₹${card.milestone.spendRequired.toLocaleString('en-IN')}/${periodLabel} to earn ₹${card.milestone.benefit.toLocaleString('en-IN')} bonus. This ₹${amount.toLocaleString('en-IN')} transaction contributes ${((amount / card.milestone.spendRequired) * 100).toFixed(1)}% toward the milestone → pro-rated bonus ≈ ₹${milestoneBonus.toLocaleString('en-IN')}`;
    totalValue += milestoneBonus;
  }

  return {
    card,
    rewardValue: totalValue,
    excluded: false,
    breakdown: {
      baseReward: Math.round(baseReward),
      baseExplanation,
      travelValue: travelValue ? Math.round(travelValue) : undefined,
      travelExplanation,
      milestoneBonus,
      milestoneExplanation,
      totalValue,
    },
  };
}

export function evaluate(amount: number, category: Category, ownedIds: Set<string>): EngineOutput {
  const ownedCards = allCards.filter(c => ownedIds.has(c.id));
  const marketCards = allCards.filter(c => !ownedIds.has(c.id));

  const allOwned = ownedCards.map(c => calculateReward(c, amount, category));
  allOwned.sort((a, b) => b.rewardValue - a.rewardValue);

  const marketResults = marketCards.map(c => calculateReward(c, amount, category)).filter(r => !r.excluded);
  marketResults.sort((a, b) => b.rewardValue - a.rewardValue);

  const bestOwned = allOwned.find(r => !r.excluded) ?? null;
  let bestMarket: CardResult | null = null;

  if (marketResults[0] && bestOwned) {
    if (marketResults[0].rewardValue > bestOwned.rewardValue * 1.3) bestMarket = marketResults[0];
  } else if (marketResults[0] && !bestOwned) {
    bestMarket = marketResults[0];
  }

  let insight = '';
  if (bestMarket && bestOwned) {
    const loss = bestMarket.rewardValue - bestOwned.rewardValue;
    insight = `You're leaving ₹${loss.toLocaleString('en-IN')} on the table. The ${bestMarket.card.name} would earn significantly more on this transaction.`;
  } else if (bestOwned?.breakdown.travelValue && bestOwned.breakdown.travelValue > bestOwned.breakdown.baseReward * 1.2) {
    insight = `Tip: Redeem your points via travel partners for ₹${bestOwned.breakdown.travelValue.toLocaleString('en-IN')} instead of ₹${bestOwned.breakdown.baseReward.toLocaleString('en-IN')} as cashback.`;
  } else if (bestOwned) {
    insight = `${bestOwned.card.name} is your best bet. You're maximizing rewards on this transaction.`;
  } else {
    insight = `None of your cards earn rewards on ${categoryLabels[category]}. Consider adding a card that covers this category.`;
  }

  return { allOwned, bestMarket, insight };
}
