import { describe, it, expect } from 'vitest';
import type { CreditCard } from '@/data/cards';
import { computeUpgradeSuggestions } from './upgradeSuggestions';

const ownedWeak: CreditCard = {
  id: 'weak-owned',
  name: 'Weak Owned',
  issuer: 'Test',
  type: 'cashback',
  annualFee: 0,
  categoryRates: {},
  defaultRate: 0.5, // 0.5% flat
};

const strongUnowned: CreditCard = {
  id: 'strong-unowned',
  name: 'Strong Unowned',
  issuer: 'Test',
  type: 'cashback',
  annualFee: 0,
  categoryRates: { dining: 5 }, // 5% on dining
  defaultRate: 1,
};

const worseUnowned: CreditCard = {
  id: 'worse-unowned',
  name: 'Worse Unowned',
  issuer: 'Test',
  type: 'cashback',
  annualFee: 0,
  categoryRates: {},
  defaultRate: 0.25, // beats nothing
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
};

describe('computeUpgradeSuggestions', () => {
  it('includes an unowned card that beats the best owned reward with a positive delta', () => {
    const owned = new Set([ownedWeak.id]);
    const cards = [ownedWeak, strongUnowned, worseUnowned];
    // Best owned on dining ₹1000 = 0.5% = 5
    const suggestions = computeUpgradeSuggestions(1000, 'dining', owned, cards, 5);
    expect(suggestions.length).toBe(1);
    expect(suggestions[0].result.card.id).toBe('strong-unowned');
    expect(suggestions[0].delta).toBeGreaterThan(0);
    // 5% of 1000 = 50, delta vs 5 = 45
    expect(suggestions[0].result.rewardValue).toBe(50);
    expect(suggestions[0].delta).toBe(45);
  });

  it('excludes cards that do not beat the best owned reward', () => {
    const owned = new Set([ownedWeak.id]);
    const cards = [ownedWeak, worseUnowned];
    const suggestions = computeUpgradeSuggestions(1000, 'dining', owned, cards, 5);
    expect(suggestions).toEqual([]);
  });

  it('excludes discontinued and needsLiveMITCFetch cards', () => {
    const owned = new Set([ownedWeak.id]);
    const cards = [ownedWeak, discontinuedGreat, pendingGreat];
    const suggestions = computeUpgradeSuggestions(1000, 'dining', owned, cards, 5);
    expect(suggestions).toEqual([]);
  });

  it('returns empty array for zero or invalid amount', () => {
    const owned = new Set<string>();
    const cards = [strongUnowned];
    expect(computeUpgradeSuggestions(0, 'dining', owned, cards, 0)).toEqual([]);
    expect(computeUpgradeSuggestions(NaN, 'dining', owned, cards, 0)).toEqual([]);
  });

  it('caps the result list at the requested limit', () => {
    const owned = new Set<string>();
    const cards = Array.from({ length: 6 }).map((_, i) => ({
      ...strongUnowned,
      id: `c-${i}`,
      name: `Card ${i}`,
      defaultRate: 1 + i, // varying rates
    })) as CreditCard[];
    const suggestions = computeUpgradeSuggestions(1000, 'other', owned, cards, 0, undefined, undefined, 3);
    expect(suggestions.length).toBe(3);
  });
});
