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
    expect(r.allOwned[0].breakdown.baseExplanation).toMatch(/cap/i);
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
    expect(r.allOwned[0].breakdown.capApplied).toMatch(/cap/i);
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

describe('rewardEngine — merchant-based rewards', () => {
  it('leaves category-only behavior unchanged when no merchantId is passed', () => {
    const card = baseCard({ id: 'cat-only', type: 'cashback', defaultRate: 2 });
    const r = evaluate(1000, 'online', new Set(['cat-only']), [card]);
    expect(r.allOwned[0].rewardValue).toBe(20);
    expect(r.allOwned[0].breakdown.merchantApplied).toBeUndefined();
    expect(r.allOwned[0].breakdown.merchantNote).toBeUndefined();
  });

  it('applies a verified merchant rule overriding categoryRates', () => {
    // ICICI Amazon Pay → Amazon: 3% non-Prime baseline (via preference override).
    // Prime members get 5%; here we model the non-Prime floor.
    const card = baseCard({
      id: 'icici-amazon-pay',
      name: 'Amazon Pay ICICI',
      type: 'cashback',
      defaultRate: 1,
      categoryRates: { online: 1 }, // would be 1% category, override should give 3%
    });
    const r = evaluate(1000, 'online', new Set(['icici-amazon-pay']), [card], 'amazon');
    expect(r.allOwned[0].rewardValue).toBe(30);
    expect(r.allOwned[0].breakdown.merchantApplied).toBe('Amazon');
    expect(r.allOwned[0].breakdown.preferenceHint).toMatch(/Prime member/);
  });

  it('falls back to existing category/default reward when no merchant rule exists', () => {
    const card = baseCard({
      id: 'icici-amazon-pay',
      type: 'cashback',
      defaultRate: 1,
      categoryRates: { online: 3 },
    });
    // No rule for icici-amazon-pay + flipkart → fallback to category 3%
    const r = evaluate(1000, 'online', new Set(['icici-amazon-pay']), [card], 'flipkart');
    expect(r.allOwned[0].rewardValue).toBe(30);
    expect(r.allOwned[0].breakdown.merchantNote).toMatch(/No verified merchant-specific rule/);
  });

  it('applies merchant cap when present', () => {
    // HDFC Swiggy → Swiggy: 10% capped ₹1,500/month
    const card = baseCard({
      id: 'hdfc-swiggy',
      name: 'HDFC Swiggy',
      type: 'cashback',
      defaultRate: 1,
      categoryRates: { dining: 10 },
    });
    // ₹50,000 × 10% = ₹5,000 → capped at ₹1,500
    const r = evaluate(50000, 'dining', new Set(['hdfc-swiggy']), [card], 'swiggy');
    expect(r.allOwned[0].rewardValue).toBe(1500);
    expect(r.allOwned[0].breakdown.capApplied).toMatch(/Capped at ₹1,500/);
  });

  it('best card uses merchant rule when available', () => {
    const winner = baseCard({
      id: 'hdfc-swiggy',
      name: 'HDFC Swiggy',
      type: 'cashback',
      defaultRate: 1,
      categoryRates: { dining: 1 }, // category-only would only earn 1%
    });
    const other = baseCard({ id: 'other', type: 'cashback', defaultRate: 5 });
    // Without merchant: other (5%) wins; with Swiggy: hdfc-swiggy (10%) wins
    const r = evaluate(1000, 'dining', new Set(['hdfc-swiggy', 'other']), [winner, other], 'swiggy');
    expect(r.allOwned[0].card.id).toBe('hdfc-swiggy');
    expect(r.allOwned[0].rewardValue).toBe(100);
  });

  it('does not affect normal categories for cards without merchant rules', () => {
    const card = baseCard({ id: 'unrelated', type: 'cashback', defaultRate: 2 });
    // No rule exists for this cardId at all → fallback path
    const r = evaluate(1000, 'online', new Set(['unrelated']), [card], 'amazon');
    expect(r.allOwned[0].rewardValue).toBe(20);
    expect(r.allOwned[0].breakdown.merchantNote).toMatch(/No verified merchant-specific rule/);
  });
});

describe('rewardEngine — per-card preferences', () => {
  it('uses conservative default when no preferences passed (backward-compat)', () => {
    const card = baseCard({
      id: 'icici-amazon-pay', type: 'cashback', defaultRate: 1,
      categoryRates: { online: 3 },
    });
    const r = evaluate(10000, 'online', new Set(['icici-amazon-pay']), [card]);
    // 10000 × 3% = 300 (no preference → conservative default)
    expect(r.allOwned[0].rewardValue).toBe(300);
    expect(r.allOwned[0].breakdown.baseExplanation).toMatch(/Prime member/i);
  });

  it('lifts ICICI Amazon Pay rate to 5% when amazon_prime_member = true', () => {
    const card = baseCard({
      id: 'icici-amazon-pay', type: 'cashback', defaultRate: 1,
      categoryRates: { online: 3 },
    });
    const r = evaluate(10000, 'online', new Set(['icici-amazon-pay']), [card], undefined, {
      'icici-amazon-pay': { amazon_prime_member: true },
    });
    expect(r.allOwned[0].rewardValue).toBe(500);
    expect(r.allOwned[0].breakdown.baseExplanation).toMatch(/Amazon Prime member rate applied/);
  });

  it('lifts ICICI Amazon Pay travel rate to 5% with Prime, 3% without', () => {
    const card = baseCard({
      id: 'icici-amazon-pay', type: 'cashback', defaultRate: 1,
      categoryRates: { online: 3, travel: 3 },
    });
    const prime = evaluate(70000, 'travel', new Set(['icici-amazon-pay']), [card], undefined, {
      'icici-amazon-pay': { amazon_prime_member: true },
    });
    expect(prime.allOwned[0].rewardValue).toBe(3500);
    expect(prime.allOwned[0].breakdown.baseExplanation).toMatch(/Amazon Prime member rate applied/);

    const nonPrime = evaluate(70000, 'travel', new Set(['icici-amazon-pay']), [card]);
    expect(nonPrime.allOwned[0].rewardValue).toBe(2100);
    expect(nonPrime.allOwned[0].breakdown.preferenceHint).toMatch(/Prime member/);
  });

  it('lifts HDFC Tata Neu Infinity UPI rate to 1.5% when tata_neu_upi_id = true', () => {
    const card = baseCard({
      id: 'hdfc-tata-neu-infinity', type: 'cashback', defaultRate: 1.5,
      categoryRates: { upi: 0 },
    });
    const r = evaluate(10000, 'upi', new Set(['hdfc-tata-neu-infinity']), [card], undefined, {
      'hdfc-tata-neu-infinity': { tata_neu_upi_id: true },
    });
    expect(r.allOwned[0].rewardValue).toBe(150);
    expect(r.allOwned[0].breakdown.baseExplanation).toMatch(/Tata Neu UPI ID/);
  });

  it('lifts Kiwi RuPay UPI rate to 5% when kiwi_neon_member = true', () => {
    const card = baseCard({
      id: 'kiwi-rupay', type: 'cashback', defaultRate: 0.5,
      categoryRates: { upi: 1.5 },
    });
    const r = evaluate(10000, 'upi', new Set(['kiwi-rupay']), [card], undefined, {
      'kiwi-rupay': { kiwi_neon_member: true },
    });
    expect(r.allOwned[0].rewardValue).toBe(500);
    expect(r.allOwned[0].breakdown.baseExplanation).toMatch(/Kiwi Neon member rate applied/);
  });

  it('empty preferences object behaves like no preferences', () => {
    const card = baseCard({
      id: 'icici-amazon-pay', type: 'cashback', defaultRate: 1,
      categoryRates: { online: 3 },
    });
    const r = evaluate(10000, 'online', new Set(['icici-amazon-pay']), [card], undefined, {});
    expect(r.allOwned[0].rewardValue).toBe(300);
  });
});


describe('rewardEngine — defensive input guards', () => {
  it('returns safe empty result for negative amount via evaluate()', () => {
    const card = baseCard({ id: 'c1', type: 'cashback', defaultRate: 5 });
    const r = evaluate(-500, 'online', new Set(['c1']), [card]);
    expect(r.allOwned).toEqual([]);
    expect(r.bestMarket).toBeNull();
    expect(r.insight).toMatch(/valid amount/i);
  });

  it('returns finite zero results for amount = 0', () => {
    const card = baseCard({ id: 'c2', type: 'cashback', defaultRate: 5 });
    const r = evaluate(0, 'online', new Set(['c2']), [card]);
    // amount 0 is valid; reward is naturally 0 and finite
    expect(r.allOwned[0].rewardValue).toBe(0);
    expect(Number.isFinite(r.allOwned[0].rewardValue)).toBe(true);
  });

  it('returns safe empty result for empty card list', () => {
    const r = evaluate(1000, 'online', new Set(), []);
    expect(r.allOwned).toEqual([]);
    expect(r.bestMarket).toBeNull();
  });

  it('returns finite zero for rewards card with defaultRate = 0 (no divide-by-zero)', () => {
    const card = baseCard({
      id: 'zero-rate',
      type: 'rewards',
      defaultRate: 0,
      pointConversion: 0.25,
    });
    const r = evaluate(10000, 'online', new Set(['zero-rate']), [card]);
    const v = r.allOwned[0].rewardValue;
    expect(Number.isFinite(v)).toBe(true);
    expect(v).toBe(0);
  });

  it('returns finite zero for NaN amount via evaluate()', () => {
    const card = baseCard({ id: 'c3', type: 'cashback', defaultRate: 5 });
    const r = evaluate(NaN, 'online', new Set(['c3']), [card]);
    expect(r.allOwned).toEqual([]);
  });

  it('returns finite zero for Infinity amount via evaluate()', () => {
    const card = baseCard({ id: 'c4', type: 'cashback', defaultRate: 5 });
    const r = evaluate(Infinity, 'online', new Set(['c4']), [card]);
    expect(r.allOwned).toEqual([]);
  });
});
