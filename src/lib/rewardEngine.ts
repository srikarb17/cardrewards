import { CreditCard, Category, categoryLabels } from '@/data/cards';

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
}

export interface CardResult {
  card: CreditCard;
  rewardValue: number;
  breakdown: RewardBreakdown;
  excluded: boolean;
  unverifiedForCategory?: boolean;  // true when the card has no verified rule for this category (e.g. giftCards)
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
  'gift cards': 'giftCards',
  'gift card': 'giftCards',
  'vouchers': 'giftCards',
  'voucher': 'giftCards',
  'gift cards / vouchers': 'giftCards',
  'giftcards': 'giftCards',
  'gift_cards': 'giftCards',
  'prepaid': 'giftCards',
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
        baseExplanation: category === 'giftCards'
          ? 'Gift-card/voucher purchases are excluded for this card.'
          : `This card does not earn rewards on ${catLabel} transactions.`,
        totalValue: 0,
      },
    };
  }

  // STEP 2b: Determine reward rate — category-specific > default
  const categoryRate = card.categoryRates[category];
  const hasSpecificRate = categoryRate !== undefined;

  // STRICT CATEGORY: gift cards require an explicit verified rule. Without one,
  // we do NOT fall back to defaultRate (issuers commonly exclude vouchers/MCCs
  // even when nothing is in excludedCategories). Surface as "needs verification"
  // so the UI can keep it out of ranked recommendations.
  if (category === 'giftCards' && !hasSpecificRate) {
    return {
      card,
      rewardValue: 0,
      excluded: false,
      unverifiedForCategory: true,
      breakdown: {
        baseReward: 0,
        baseExplanation:
          'Gift-card eligibility not verified for this card. Issuers often exclude vouchers, prepaid instruments and wallet loads. Confirm with the issuer before purchasing.',
        totalValue: 0,
        warning: 'Gift-card eligibility not verified',
      },
    };
  }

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
      capApplied = `Capped at ${matchingCap.unit === 'points' ? `${matchingCap.cap.toLocaleString('en-IN')} pts` : `₹${matchingCap.cap.toLocaleString('en-IN')}`}/${periodLabel} on ${catLabel}`;
      baseReward = capInRupees;
      baseExplanation += ` · ${capApplied}`;
    }
  }

  // ── E. Milestone Cards ──
  // Milestones are CONDITIONAL bonuses tied to total period spend (e.g. ₹1L/quarter).
  // We must NOT pro-rate them into a single transaction's reward — that overstates value.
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
  if (card.discontinued) warning = card.warningNote ?? 'Discontinued — no longer issued';
  else if (card.needsLiveMITCFetch) warning = card.warningNote ?? 'Pending issuer T&C verification — values may be stale';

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
      totalValue,
      redeemViaTravelBetter,
      warning,
      capApplied,
    },
  };
}

// ─── STEP 5–7: EVALUATE & RANK ──────────────────────────
export function evaluate(amount: number, category: Category, ownedIds: Set<string>, cards: CreditCard[]): EngineOutput {
  const ownedCards = cards.filter(c => ownedIds.has(c.id));
  const marketCards = cards.filter(c => !ownedIds.has(c.id));

  // Calculate for all owned cards
  const allOwned = ownedCards.map(c => calculateReward(c, amount, category));
  allOwned.sort((a, b) => b.rewardValue - a.rewardValue);

  // Calculate for market cards — exclude discontinued / unverified cards from recommendations.
  const marketResults = marketCards
    .filter(c => !c.discontinued && !c.needsLiveMITCFetch)
    .map(c => calculateReward(c, amount, category))
    .filter(r => !r.excluded && !r.unverifiedForCategory);
  marketResults.sort((a, b) => b.rewardValue - a.rewardValue);

  const bestOwned = allOwned.find(r => !r.excluded && !r.unverifiedForCategory) ?? null;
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
    const anyUnverified = allOwned.some(r => r.unverifiedForCategory);
    if (category === 'giftCards' && anyUnverified) {
      insight = `None of your selected cards have verified gift-card rules. SpendSmart won't recommend a winner here until issuer terms are confirmed.`;
    } else {
      insight = `None of your cards earn rewards on ${categoryLabels[category]}. Consider adding a card that covers this category.`;
    }
  }

  return { allOwned, bestMarket, insight };
}
