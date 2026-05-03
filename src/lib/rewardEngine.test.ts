import { describe, it, expect } from 'vitest';
import { evaluate, normalizeCategory } from './rewardEngine';
import type { CreditCard } from '@/data/cards';

// ─── Fixture builders ────────────────────────────────────
const baseCard = (overrides: Partial<CreditCard>): CreditCard => ({
  id: 'test-card',
  name: 'Test Card',
  issuer: 'TestBank',
  type: 'cashback',
  annualFee: 0,
  categoryRates: {},
  defaultRate: 1,
  ...overrides,
});

describe('rewardEngine — normalizeCategory', () => {
  it('maps known aliases to canonical categories', () => {
    expect(normalizeCategory('Online Shopping')).toBe('online');
    expect(normalizeCategory('grocery offline')).toBe('groceries');
    expect(normalizeCategory('Subscriptions')).toBe('online');
  });

  it('falls back to "online" for unknown inputs', () => {
    expect(normalizeCategory('martian-purchases')).toBe('online');
  });

  it('passes through direct category matches', () => {
    expect(normalizeCategory('travel')).toBe('travel');
    expect(normalizeCategory('FUEL')).toBe('fuel');
    expect(normalizeCategory('giftCards')).toBe('giftCards');
  });

  it('maps gift-card aliases to giftCards', () => {
    expect(normalizeCategory('Gift Cards')).toBe('giftCards');
    expect(normalizeCategory('voucher')).toBe('giftCards');
    expect(normalizeCategory('Gift Cards / Vouchers')).toBe('giftCards');
    expect(normalizeCategory('prepaid')).toBe('giftCards');
  });
});

describe('rewardEngine — giftCards category', () => {
  it('marks card excluded when giftCards is in excludedCategories', () => {
    const owned = baseCard({
      id: 'excl', type: 'cashback', defaultRate: 5,
      excludedCategories: ['giftCards'],
    });
    const r = evaluate(2000, 'giftCards', new Set(['excl']), [owned]);
    expect(r.allOwned[0].excluded).toBe(true);
    expect(r.allOwned[0].rewardValue).toBe(0);
  });

  it('uses categoryRates.giftCards when present', () => {
    const owned = baseCard({
      id: 'gc', type: 'cashback', defaultRate: 1,
      categoryRates: { giftCards: 3 },
    });
    const r = evaluate(1000, 'giftCards', new Set(['gc']), [owned]);
    // 3% of 1000 = 30
    expect(r.allOwned[0].rewardValue).toBe(30);
    expect(r.allOwned[0].excluded).toBeFalsy();
  });

  it('does NOT fall back to defaultRate — flags as unverified instead', () => {
    const owned = baseCard({
      id: 'def', type: 'cashback', defaultRate: 1,
    });
    const r = evaluate(1000, 'giftCards', new Set(['def']), [owned]);
    expect(r.allOwned[0].rewardValue).toBe(0);
    expect(r.allOwned[0].excluded).toBe(false);
    expect(r.allOwned[0].unverifiedForCategory).toBe(true);
    expect(r.allOwned[0].breakdown.warning).toMatch(/not verified/i);
  });

  it('does not pick an unverified card as bestMarket', () => {
    const owned = baseCard({ id: 'owned', type: 'cashback', defaultRate: 1, categoryRates: { giftCards: 1 } });
    const market = baseCard({ id: 'market', type: 'cashback', defaultRate: 10 }); // would dominate but no giftCards rate
    const r = evaluate(5000, 'giftCards', new Set(['owned']), [owned, market]);
    expect(r.bestMarket).toBeNull();
  });

  it('ranks verified card above unverified card in full owned list', () => {
    const a = baseCard({ id: 'a', type: 'cashback', defaultRate: 5 }); // unverified
    const b = baseCard({ id: 'b', type: 'cashback', defaultRate: 1, categoryRates: { giftCards: 2 } });
    const c = baseCard({ id: 'c', type: 'cashback', defaultRate: 3 }); // unverified
    const r = evaluate(1000, 'giftCards', new Set(['a', 'b', 'c']), [a, b, c]);
    expect(r.allOwned).toHaveLength(3);
    // verified card 'b' must rank first
    expect(r.allOwned[0].card.id).toBe('b');
    expect(r.allOwned[0].unverifiedForCategory).toBeFalsy();
    // remaining are unverified (rewardValue 0)
    expect(r.allOwned[1].unverifiedForCategory).toBe(true);
    expect(r.allOwned[2].unverifiedForCategory).toBe(true);
  });
});

describe('rewardEngine — verified giftCards exclusions in dataset', () => {
  it('excludes verified cards (Millennia, Swiggy, Ace, Flipkart, SBI Cashback, Amazon Pay) on giftCards', async () => {
    const { allCards } = await import('@/data/cards');
    const ids = ['hdfc-millennia', 'hdfc-swiggy', 'axis-ace', 'axis-flipkart', 'sbi-cashback', 'icici-amazon-pay'];
    for (const id of ids) {
      const card = allCards.find(c => c.id === id);
      expect(card, `${id} present`).toBeTruthy();
      expect(card!.excludedCategories, `${id} has giftCards excluded`).toContain('giftCards');
    }
  });

  it('best card on giftCards never comes from an unverified card', async () => {
    const { allCards } = await import('@/data/cards');
    const owned = new Set(allCards.map(c => c.id));
    const r = evaluate(5000, 'giftCards', owned, allCards);
    const best = r.allOwned.find(x => !x.excluded && !x.unverifiedForCategory);
    if (best) {
      expect(typeof best.card.categoryRates.giftCards).toBe('number');
    }
    if (r.bestMarket) {
      expect(typeof r.bestMarket.card.categoryRates.giftCards).toBe('number');
    }
  });
});

describe('rewardEngine — cashback calculation', () => {
  it('uses category-specific rate when present', () => {
    const card = baseCard({
      id: 'cash-cat',
      type: 'cashback',
      defaultRate: 1,
      categoryRates: { groceries: 5 },
    });
    const r = evaluate(2000, 'groceries', new Set(['cash-cat']), [card]);
    // 2000 × 5% = 100
    expect(r.allOwned[0].rewardValue).toBe(100);
    expect(r.allOwned[0].excluded).toBe(false);
  });

  it('falls back to defaultRate when no category rate', () => {
    const card = baseCard({
      id: 'cash-def',
      type: 'cashback',
      defaultRate: 1.5,
      categoryRates: {},
    });
    const r = evaluate(1000, 'online', new Set(['cash-def']), [card]);
    // 1000 × 1.5% = 15
    expect(r.allOwned[0].rewardValue).toBe(15);
  });

  it('applies cashbackCap (monthly cap)', () => {
    const card = baseCard({
      id: 'cash-cap',
      type: 'cashback',
      defaultRate: 5,
      cashbackCap: 200,
    });
    // 10,000 × 5% = 500, but capped at 200
    const r = evaluate(10000, 'online', new Set(['cash-cap']), [card]);
    expect(r.allOwned[0].rewardValue).toBe(200);
    expect(r.allOwned[0].breakdown.baseExplanation).toMatch(/capped/i);
  });
});

describe('rewardEngine — reward point cards', () => {
  it('computes points × pointConversion as base reward', () => {
    const card = baseCard({
      id: 'pts-card',
      type: 'rewards',
      defaultRate: 100,        // ₹100 / point
      pointConversion: 0.25,   // ₹0.25 per point
    });
    // 10,000 ÷ 100 = 100 pts × 0.25 = 25
    const r = evaluate(10000, 'online', new Set(['pts-card']), [card]);
    expect(r.allOwned[0].rewardValue).toBe(25);
  });

  it('surfaces travel uplift when travelConversion > pointConversion', () => {
    const card = baseCard({
      id: 'pts-travel',
      type: 'rewards',
      defaultRate: 100,
      pointConversion: 0.25,
      travelConversion: 1,
    });
    const r = evaluate(10000, 'online', new Set(['pts-travel']), [card]);
    const b = r.allOwned[0].breakdown;
    // headline reward stays at cashback floor (25), travel uplift is informational
    expect(r.allOwned[0].rewardValue).toBe(25);
    expect(b.travelValue).toBe(100);
    expect(b.redeemViaTravelBetter).toBe(true);
  });
});

describe('rewardEngine — exclusions', () => {
  it('marks card as excluded for blocked categories with ₹0 reward', () => {
    const card = baseCard({
      id: 'no-rent',
      type: 'cashback',
      defaultRate: 5,
      excludedCategories: ['rent'],
    });
    const r = evaluate(50000, 'rent', new Set(['no-rent']), [card]);
    expect(r.allOwned[0].excluded).toBe(true);
    expect(r.allOwned[0].rewardValue).toBe(0);
  });
});

describe('rewardEngine — per-category caps', () => {
  it('clips reward when categoryCaps (rupees) is exceeded', () => {
    const card = baseCard({
      id: 'cat-cap-rupees',
      type: 'cashback',
      defaultRate: 10,
      categoryCaps: [{ category: 'dining', cap: 500, period: 'monthly', unit: 'rupees' }],
    });
    // 10,000 × 10% = 1,000 → capped to 500
    const r = evaluate(10000, 'dining', new Set(['cat-cap-rupees']), [card]);
    expect(r.allOwned[0].rewardValue).toBe(500);
    expect(r.allOwned[0].breakdown.capApplied).toMatch(/Capped/);
  });

  it('clips points-denominated category caps using pointConversion', () => {
    const card = baseCard({
      id: 'cat-cap-pts',
      type: 'rewards',
      defaultRate: 100,            // ₹100/pt
      pointConversion: 0.25,       // ₹0.25/pt → cap of 1000 pts = ₹250
      categoryCaps: [{ category: 'insurance', cap: 1000, period: 'monthly', unit: 'points' }],
    });
    // 200,000 ÷ 100 = 2,000 pts × 0.25 = ₹500 → capped at ₹250
    const r = evaluate(200000, 'insurance', new Set(['cat-cap-pts']), [card]);
    expect(r.allOwned[0].rewardValue).toBe(250);
  });
});

describe('rewardEngine — milestone surfacing', () => {
  it('lists milestone bonus separately, not added to transaction reward', () => {
    const card = baseCard({
      id: 'milestone',
      type: 'cashback',
      defaultRate: 1,
      milestone: { spendRequired: 100000, benefit: 2000, period: 'quarterly' },
    });
    const r = evaluate(5000, 'online', new Set(['milestone']), [card]);
    // Reward stays at 5000 × 1% = 50
    expect(r.allOwned[0].rewardValue).toBe(50);
    expect(r.allOwned[0].breakdown.milestoneBonus).toBe(2000);
    expect(r.allOwned[0].breakdown.milestoneExplanation).toMatch(/Not included/);
  });
});

describe('rewardEngine — ranking and best-owned selection', () => {
  it('ranks owned cards by rewardValue descending', () => {
    const lowCard = baseCard({ id: 'low', type: 'cashback', defaultRate: 1 });
    const highCard = baseCard({ id: 'high', type: 'cashback', defaultRate: 5 });
    const r = evaluate(1000, 'online', new Set(['low', 'high']), [lowCard, highCard]);
    expect(r.allOwned[0].card.id).toBe('high');
    expect(r.allOwned[1].card.id).toBe('low');
  });

  it('only excludes cards from "best owned" — still keeps them in the list', () => {
    const okCard = baseCard({ id: 'ok', type: 'cashback', defaultRate: 2 });
    const exCard = baseCard({
      id: 'ex', type: 'cashback', defaultRate: 5, excludedCategories: ['rent'],
    });
    const r = evaluate(1000, 'rent', new Set(['ok', 'ex']), [okCard, exCard]);
    expect(r.allOwned).toHaveLength(2);
    const bestOwned = r.allOwned.find((c) => !c.excluded);
    expect(bestOwned?.card.id).toBe('ok');
  });
});

describe('rewardEngine — best market suggestion', () => {
  it('suggests a market card only when ≥1.5x better than best owned', () => {
    const owned = baseCard({ id: 'owned', type: 'cashback', defaultRate: 1 });   // 1%
    const market = baseCard({ id: 'market', type: 'cashback', defaultRate: 2 }); // 2% = 2x
    const r = evaluate(10000, 'online', new Set(['owned']), [owned, market]);
    expect(r.bestMarket?.card.id).toBe('market');
  });

  it('does NOT suggest a market card when uplift is below 1.5x', () => {
    const owned = baseCard({ id: 'owned', type: 'cashback', defaultRate: 2 });   // 2%
    const market = baseCard({ id: 'market', type: 'cashback', defaultRate: 2.5 }); // 1.25x
    const r = evaluate(10000, 'online', new Set(['owned']), [owned, market]);
    expect(r.bestMarket).toBeNull();
  });

  it('excludes discontinued and needsLiveMITCFetch from market recommendations', () => {
    const owned = baseCard({ id: 'owned', type: 'cashback', defaultRate: 1 });
    const stale = baseCard({
      id: 'stale', type: 'cashback', defaultRate: 10, needsLiveMITCFetch: true,
    });
    const dead = baseCard({
      id: 'dead', type: 'cashback', defaultRate: 10, discontinued: true,
    });
    const r = evaluate(5000, 'online', new Set(['owned']), [owned, stale, dead]);
    expect(r.bestMarket).toBeNull();
  });
});
