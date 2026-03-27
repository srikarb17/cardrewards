import { CreditCard, Category, allCards } from '@/data/cards';

export interface CardResult {
  card: CreditCard;
  rewardValue: number;
  reason: string;
  travelValue?: number;
  milestoneBonus?: number;
}

export interface EngineOutput {
  bestOwned: CardResult | null;
  bestMarket: CardResult | null;
  insight: string;
}

function calculateReward(card: CreditCard, amount: number, category: Category): CardResult | null {
  if (card.excludedCategories?.includes(category)) return null;

  let rewardValue = 0;
  let travelValue: number | undefined;
  let milestoneBonus: number | undefined;
  let reason = '';

  if (card.type === 'cashback') {
    const rate = card.categoryRates[category] ?? card.defaultRate;
    rewardValue = amount * (rate / 100);
    if (card.cashbackCap && rewardValue > card.cashbackCap) rewardValue = card.cashbackCap;
    reason = `${rate}% cashback on ${category}`;
  } else {
    const spendRatio = card.categoryRates[category] ?? card.defaultRate;
    const points = amount / spendRatio;
    rewardValue = points * (card.pointConversion ?? 0.25);
    reason = `${points.toFixed(0)} pts (₹${spendRatio}/pt)`;
    if (card.travelConversion) {
      travelValue = points * card.travelConversion;
      if (travelValue > rewardValue) reason += ` • ₹${travelValue.toFixed(0)} via travel`;
    }
  }

  if (card.milestone) {
    const monthlySpend = card.milestone.period === 'quarterly'
      ? card.milestone.spendRequired / 3 : card.milestone.spendRequired;
    milestoneBonus = Math.round(card.milestone.benefit * (amount / monthlySpend));
    if (milestoneBonus > 0) {
      rewardValue += milestoneBonus;
      reason += ` + ₹${milestoneBonus} milestone`;
    }
  }

  return { card, rewardValue: Math.round(rewardValue), reason, travelValue, milestoneBonus };
}

export function evaluate(amount: number, category: Category, ownedIds: Set<string>): EngineOutput {
  const ownedCards = allCards.filter(c => ownedIds.has(c.id));
  const marketCards = allCards.filter(c => !ownedIds.has(c.id));

  const ownedResults = ownedCards.map(c => calculateReward(c, amount, category)).filter(Boolean) as CardResult[];
  const marketResults = marketCards.map(c => calculateReward(c, amount, category)).filter(Boolean) as CardResult[];

  ownedResults.sort((a, b) => b.rewardValue - a.rewardValue);
  marketResults.sort((a, b) => b.rewardValue - a.rewardValue);

  const bestOwned = ownedResults[0] ?? null;
  let bestMarket: CardResult | null = null;

  if (marketResults[0] && bestOwned) {
    if (marketResults[0].rewardValue > bestOwned.rewardValue * 1.3) bestMarket = marketResults[0];
  } else if (marketResults[0] && !bestOwned) {
    bestMarket = marketResults[0];
  }

  let insight = '';
  if (bestMarket && bestOwned) {
    const loss = bestMarket.rewardValue - bestOwned.rewardValue;
    insight = `You're leaving ₹${loss} on the table with this transaction.`;
    if (bestMarket.travelValue && bestMarket.travelValue > bestMarket.rewardValue)
      insight += ` The ${bestMarket.card.name} gives even more value via travel redemption.`;
  } else if (bestOwned?.travelValue && bestOwned.travelValue > bestOwned.rewardValue * 1.2) {
    insight = `Tip: Redeem points via travel for ₹${Math.round(bestOwned.travelValue)} instead of ₹${bestOwned.rewardValue}.`;
  } else if (bestOwned) {
    insight = `${bestOwned.card.name} is your best bet here. You're maximizing rewards.`;
  } else {
    insight = `None of your cards earn rewards on this category. Consider a card that covers ${category}.`;
  }

  return { bestOwned, bestMarket, insight };
}
