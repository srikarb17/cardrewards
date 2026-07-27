import { describe, it, expect } from 'vitest';
import type { CreditCard } from '@/data/cards';
import {
  computeUpgradeSuggestions,
  computeUpgradeSuggestionsDetailed,
  isSuggestionEligible,
} from './upgradeSuggestions';

const NOW = new Date('2026-07-20T00:00:00Z');
const FRESH = '2026-07-15'; // 5 days ago
const STALE = '2024-01-01'; // >2 years ago

const ownedWeak: CreditCard = {
  id: 'weak-owned',
  name: 'Weak Owned',
  issuer: 'Test',
  type: 'cashback',
  annualFee: 0,
  categoryRates: {},
  defaultRate: 0.5,
  lastVerified: FRESH,
};

const strongUnowned: CreditCard = {
  id: 'strong-unowned',
  name: 'Strong Unowned',
  issuer: 'Test',
  type: 'cashback',
  annualFee: 0,
  categoryRates: { dining: 5 },
  defaultRate: 1,
  lastVerified: FRESH,
};

const worseUnowned: CreditCard = {
  id: 'worse-unowned',
  name: 'Worse Unowned',
  issuer: 'Test',
  type: 'cashback',
  annualFee: 0,
  categoryRates: {},
  defaultRate: 0.25,
  lastVerified: FRESH,
};

const discontinuedGreat: CreditCard = {
  id: 'discontinued-great',
  name: 'Discontinued Great',
  issuer: 'Test',
  type: 'cashback',
  annualFee: 0,
  categoryRates: { dining: 10 },
  defaultRate: 1,
  discontinued: true,
  lastVerified: FRESH,
};

const pendingGreat: CreditCard = {
  id: 'pending-great',
  name: 'Pending Great',
  issuer: 'Test',
  type: 'cashback',
  annualFee: 0,
  categoryRates: { dining: 10 },
  defaultRate: 1,
  needsLiveMITCFetch: true,
  lastVerified: FRESH,
};

const staleGreat: CreditCard = {
  id: 'stale-great',
  name: 'Stale Great',
  issuer: 'Test',
  type: 'cashback',
  annualFee: 0,
  categoryRates: { dining: 8 },
  defaultRate: 1,
  lastVerified: STALE,
};

const unverifiedGreat: CreditCard = {
  id: 'unverified-great',
  name: 'Unverified Great',
  issuer: 'Test',
  type: 'cashback',
  annualFee: 0,
  categoryRates: { dining: 8 },
  defaultRate: 1,
  // no lastVerified
};

const wholesaleFreshUnflagged: CreditCard = {
  id: 'wholesale-fresh-unflagged',
  name: 'WS Fresh Unflagged',
  issuer: 'Test',
  type: 'cashback',
  annualFee: 0,
  categoryRates: {},
  defaultRate: 5,
  lastVerified: FRESH,
};

const wholesaleFreshFlagged: CreditCard = {
  id: 'wholesale-fresh-flagged',
  name: 'WS Fresh Flagged',
  issuer: 'Test',
  type: 'cashback',
  annualFee: 0,
  categoryRates: {},
  defaultRate: 5,
  lastVerified: FRESH,
  wholesaleVerified: true,
};

describe('isSuggestionEligible', () => {
  it('rejects cards with no lastVerified', () => {
    expect(isSuggestionEligible(unverifiedGreat, 'dining', NOW)).toBe(false);
  });
  it('rejects stale cards', () => {
    expect(isSuggestionEligible(staleGreat, 'dining', NOW)).toBe(false);
  });
  it('accepts fresh cards', () => {
    expect(isSuggestionEligible(strongUnowned, 'dining', NOW)).toBe(true);
  });
  it('rejects discontinued and pending cards', () => {
    expect(isSuggestionEligible(discontinuedGreat, 'dining', NOW)).toBe(false);
    expect(isSuggestionEligible(pendingGreat, 'dining', NOW)).toBe(false);
  });
  it('for wholesale, requires wholesaleVerified flag', () => {
    expect(isSuggestionEligible(wholesaleFreshUnflagged, 'wholesale', NOW)).toBe(false);
    expect(isSuggestionEligible(wholesaleFreshFlagged, 'wholesale', NOW)).toBe(true);
  });
});

describe('computeUpgradeSuggestions', () => {
  it('includes a fresh unowned card that beats the best owned reward', () => {
    const owned = new Set([ownedWeak.id]);
    const cards = [ownedWeak, strongUnowned, worseUnowned];
    const suggestions = computeUpgradeSuggestions(1000, 'dining', owned, cards, 5, undefined, undefined, 3, NOW);
    expect(suggestions.length).toBe(1);
    expect(suggestions[0].result.card.id).toBe('strong-unowned');
    expect(suggestions[0].result.rewardValue).toBe(50);
    expect(suggestions[0].delta).toBe(45);
  });

  it('excludes cards that do not beat the best owned reward', () => {
    const owned = new Set([ownedWeak.id]);
    const cards = [ownedWeak, worseUnowned];
    const suggestions = computeUpgradeSuggestions(1000, 'dining', owned, cards, 5, undefined, undefined, 3, NOW);
    expect(suggestions).toEqual([]);
  });

  it('excludes discontinued and needsLiveMITCFetch cards', () => {
    const owned = new Set([ownedWeak.id]);
    const cards = [ownedWeak, discontinuedGreat, pendingGreat];
    const suggestions = computeUpgradeSuggestions(1000, 'dining', owned, cards, 5, undefined, undefined, 3, NOW);
    expect(suggestions).toEqual([]);
  });

  it('excludes stale/unverified cards even if they beat best owned', () => {
    const owned = new Set([ownedWeak.id]);
    const cards = [ownedWeak, staleGreat, unverifiedGreat];
    const suggestions = computeUpgradeSuggestions(1000, 'dining', owned, cards, 5, undefined, undefined, 3, NOW);
    expect(suggestions).toEqual([]);
  });

  it('returns empty array for zero or invalid amount', () => {
    const owned = new Set<string>();
    const cards = [strongUnowned];
    expect(computeUpgradeSuggestions(0, 'dining', owned, cards, 0, undefined, undefined, 3, NOW)).toEqual([]);
    expect(computeUpgradeSuggestions(NaN, 'dining', owned, cards, 0, undefined, undefined, 3, NOW)).toEqual([]);
  });

  it('caps the result list at the requested limit', () => {
    const owned = new Set<string>();
    const cards = Array.from({ length: 6 }).map((_, i) => ({
      ...strongUnowned,
      id: `c-${i}`,
      name: `Card ${i}`,
      defaultRate: 1 + i,
    })) as CreditCard[];
    const suggestions = computeUpgradeSuggestions(1000, 'other', owned, cards, 0, undefined, undefined, 3, NOW);
    expect(suggestions.length).toBe(3);
  });

  it('for wholesale, excludes fresh cards without wholesaleVerified and includes flagged ones', () => {
    const owned = new Set<string>();
    const cards = [wholesaleFreshUnflagged, wholesaleFreshFlagged];
    const suggestions = computeUpgradeSuggestions(1000, 'wholesale', owned, cards, 0, undefined, undefined, 3, NOW);
    expect(suggestions.length).toBe(1);
    expect(suggestions[0].result.card.id).toBe('wholesale-fresh-flagged');
  });
});

describe('computeUpgradeSuggestionsDetailed hasUnverifiedBetter signal', () => {
  it('is true when better cards exist but all are unverified/stale', () => {
    const owned = new Set([ownedWeak.id]);
    const cards = [ownedWeak, staleGreat, unverifiedGreat];
    const detailed = computeUpgradeSuggestionsDetailed(1000, 'dining', owned, cards, 5, undefined, undefined, 3, NOW);
    expect(detailed.suggestions).toEqual([]);
    expect(detailed.hasUnverifiedBetter).toBe(true);
  });

  it('is false when a verified upgrade exists', () => {
    const owned = new Set([ownedWeak.id]);
    const cards = [ownedWeak, strongUnowned, staleGreat];
    const detailed = computeUpgradeSuggestionsDetailed(1000, 'dining', owned, cards, 5, undefined, undefined, 3, NOW);
    expect(detailed.suggestions.length).toBe(1);
    expect(detailed.hasUnverifiedBetter).toBe(false);
  });

  it('is false when no card beats the best owned reward', () => {
    const owned = new Set([ownedWeak.id]);
    const cards = [ownedWeak, worseUnowned];
    const detailed = computeUpgradeSuggestionsDetailed(1000, 'dining', owned, cards, 5, undefined, undefined, 3, NOW);
    expect(detailed.hasUnverifiedBetter).toBe(false);
  });
});
