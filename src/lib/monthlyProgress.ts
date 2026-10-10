// Lightweight monthly progress helpers.
//
// The product no longer asks users to log every transaction. Instead a user can
// state one running total per card per calendar month (stored by spendLog as a
// single synthetic entry). These pure helpers turn a spend log into the
// per-card monthly totals that the reward engine needs for cards with a
// progressive monthly spend tier, such as Axis Magnus above ₹1,50,000.

import type { CreditCard } from '@/data/cards';
import type { SpendLogEntry } from './spendLog';

/** Total spend recorded on each card within the given calendar month. */
export function monthlySpendByCard(
  entries: SpendLogEntry[],
  cycleKey: string,
): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const e of entries) {
    if (e.cycleKey !== cycleKey) continue;
    if (!Number.isFinite(e.amount) || e.amount <= 0) continue;
    totals[e.cardId] = (totals[e.cardId] ?? 0) + e.amount;
  }
  return totals;
}

/** Owned cards whose reward changes once a monthly spend threshold is crossed. */
export function cardsWithMonthlyTier(cards: CreditCard[], ownedIds: Set<string>): CreditCard[] {
  return cards.filter((c) => ownedIds.has(c.id) && (!!c.monthlySpendTier || !!c.contextInput));
}

export interface TierProgress {
  threshold: number;
  spent: number;
  remaining: number;
  crossed: boolean;
}

export function tierProgress(card: CreditCard, spent: number): TierProgress | null {
  const tier = card.monthlySpendTier;
  if (!tier) return null;
  const safeSpent = Number.isFinite(spent) && spent > 0 ? spent : 0;
  return {
    threshold: tier.thresholdSpend,
    spent: safeSpent,
    remaining: Math.max(0, tier.thresholdSpend - safeSpent),
    crossed: safeSpent >= tier.thresholdSpend,
  };
}
