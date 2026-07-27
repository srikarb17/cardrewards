import type { CreditCard, Category } from '@/data/cards';
import { calculateReward, type CardResult } from './rewardEngine';
import type { PreferencesMap } from './userPreferences';

export interface UpgradeSuggestion {
  result: CardResult;
  delta: number;
}

/**
 * Compute the top unowned cards that would beat the user's best owned reward
 * for a given spend. Filters out discontinued cards and cards flagged as
 * needing a live MITC re-fetch. Uses the same engine so no logic is duplicated.
 */
export function computeUpgradeSuggestions(
  amount: number,
  category: Category,
  ownedIds: Set<string>,
  cards: CreditCard[],
  bestOwnedReward: number,
  merchantId?: string,
  preferences?: PreferencesMap,
  limit = 3,
): UpgradeSuggestion[] {
  if (!Number.isFinite(amount) || amount <= 0) return [];
  if (!Array.isArray(cards) || cards.length === 0) return [];

  const candidates = cards.filter(
    (c) => !ownedIds.has(c.id) && !c.discontinued && !c.needsLiveMITCFetch,
  );

  return candidates
    .map((c) => calculateReward(c, amount, category, merchantId, preferences))
    .filter((r) => !r.excluded && r.rewardValue > bestOwnedReward)
    .sort((a, b) => b.rewardValue - a.rewardValue)
    .slice(0, Math.max(0, limit))
    .map((r) => ({ result: r, delta: r.rewardValue - bestOwnedReward }));
}
