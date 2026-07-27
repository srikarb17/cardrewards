import type { CreditCard, Category } from '@/data/cards';
import { calculateReward, type CardResult } from './rewardEngine';
import type { PreferencesMap } from './userPreferences';
import { describeVerification } from './verification';

export interface UpgradeSuggestion {
  result: CardResult;
  delta: number;
}

export interface UpgradeSuggestionsResult {
  suggestions: UpgradeSuggestion[];
  /**
   * True when at least one unowned card beat the user's best owned reward,
   * but none of those cards were suggestion-eligible (unverified/stale/etc).
   * Lets the UI distinguish "no better card" from "better card exists but unverified".
   */
  hasUnverifiedBetter: boolean;
}

/**
 * Predicate: is this unowned card eligible to be surfaced as an upgrade suggestion?
 * Requires recently verified data, and for wholesale spends, an explicit
 * wholesaleVerified flag on the card.
 */
export function isSuggestionEligible(
  card: CreditCard,
  category: Category,
  now: Date = new Date(),
): boolean {
  if (card.discontinued) return false;
  if (card.needsLiveMITCFetch) return false;

  const v = describeVerification(
    card.lastVerified,
    { needsLiveMITCFetch: card.needsLiveMITCFetch, discontinued: card.discontinued },
    now,
  );
  if (v.freshness !== 'fresh' && v.freshness !== 'recent') return false;

  if (category === 'wholesale' && card.wholesaleVerified !== true) return false;

  return true;
}

/**
 * Compute the top unowned cards that would beat the user's best owned reward
 * for a given spend. Only suggests cards with recently verified data.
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
  now: Date = new Date(),
): UpgradeSuggestion[] {
  return computeUpgradeSuggestionsDetailed(
    amount,
    category,
    ownedIds,
    cards,
    bestOwnedReward,
    merchantId,
    preferences,
    limit,
    now,
  ).suggestions;
}

/**
 * Same as computeUpgradeSuggestions but also reports whether unverified better
 * cards existed (Case A vs Case B in the UI).
 */
export function computeUpgradeSuggestionsDetailed(
  amount: number,
  category: Category,
  ownedIds: Set<string>,
  cards: CreditCard[],
  bestOwnedReward: number,
  merchantId?: string,
  preferences?: PreferencesMap,
  limit = 3,
  now: Date = new Date(),
): UpgradeSuggestionsResult {
  if (!Number.isFinite(amount) || amount <= 0) {
    return { suggestions: [], hasUnverifiedBetter: false };
  }
  if (!Array.isArray(cards) || cards.length === 0) {
    return { suggestions: [], hasUnverifiedBetter: false };
  }

  const unowned = cards.filter(
    (c) => !ownedIds.has(c.id) && !c.discontinued && !c.needsLiveMITCFetch,
  );

  const beating = unowned
    .map((c) => ({ card: c, result: calculateReward(c, amount, category, merchantId, preferences) }))
    .filter(({ result }) => !result.excluded && result.rewardValue > bestOwnedReward);

  const eligible = beating.filter(({ card }) => isSuggestionEligible(card, category, now));

  const suggestions = eligible
    .sort((a, b) => b.result.rewardValue - a.result.rewardValue)
    .slice(0, Math.max(0, limit))
    .map(({ result }) => ({ result, delta: result.rewardValue - bestOwnedReward }));

  const hasUnverifiedBetter = beating.length > 0 && suggestions.length === 0;

  return { suggestions, hasUnverifiedBetter };
}
