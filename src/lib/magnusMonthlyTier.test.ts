import { describe, it, expect } from 'vitest';
import { allCards as cards } from '@/data/cards';
import { calculateReward } from './rewardEngine';
import { computeCardTracker } from './capTracking';
import type { SpendLogEntry } from './spendLog';

const magnus = cards.find((c) => c.id === 'axis-magnus')!;
const PV = magnus.pointConversion!;          // ₹0.20 per RP
const BASE = magnus.defaultRate;             // ₹16.67 per RP
const ABOVE = 200 / 35;                      // ₹ per RP above the threshold

const value = (amount: number, prior = 0) =>
  calculateReward(magnus, amount, 'other', undefined, undefined, prior).rewardValue;

describe('Axis Magnus progressive monthly spend tier', () => {
  it('card data carries the ₹1,50,000 threshold at 35 RP per ₹200', () => {
    expect(magnus.monthlySpendTier?.thresholdSpend).toBe(150000);
    expect(magnus.monthlySpendTier?.spendPerPoint).toBeCloseTo(ABOVE, 6);
  });

  it('exactly ₹1,50,000 stays entirely on the base rate', () => {
    expect(value(150000)).toBe(Math.round((150000 / BASE) * PV));
  });

  it('₹1,50,001 applies the accelerated rate to ₹1 only', () => {
    const expected = Math.round(((150000 / BASE) + (1 / ABOVE)) * PV);
    expect(value(150001)).toBe(expected);
  });

  it('₹1,50,200 earns 35 extra RP on the ₹200 excess', () => {
    const points = (150000 / BASE) + (200 / ABOVE);
    expect(points - 150000 / BASE).toBeCloseTo(35, 6);
    expect(value(150200)).toBe(Math.round(points * PV));
  });

  it('a mixed transaction crossing the threshold splits, and is never retroactive', () => {
    // ₹1,40,000 already spent this month, then a ₹20,000 transaction.
    const reward = value(20000, 140000);
    const expected = Math.round(((10000 / BASE) + (10000 / ABOVE)) * PV);
    expect(reward).toBe(expected);
    // Not retroactive: strictly less than valuing the whole txn at the high rate.
    expect(reward).toBeLessThan(Math.round((20000 / ABOVE) * PV));
  });

  it('excluded categories still earn nothing above the threshold', () => {
    const r = calculateReward(magnus, 500000, 'fuel', undefined, undefined, 200000);
    expect(r.excluded).toBe(true);
    expect(r.rewardValue).toBe(0);
  });

  it('other cards are unaffected by the tier logic', () => {
    const atlas = cards.find((c) => c.id === 'axis-atlas')!;
    expect(atlas.monthlySpendTier).toBeUndefined();
    expect(calculateReward(atlas, 300000, 'other').rewardValue).toBe(
      calculateReward(atlas, 300000, 'other', undefined, undefined, 500000).rewardValue,
    );
  });
});

describe('tracker matches the engine for the Magnus tier', () => {
  const entry = (id: string, amount: number, loggedAt: string): SpendLogEntry => ({
    id,
    cardId: 'axis-magnus',
    category: 'travel',
    amount,
    loggedAt,
    cycleKey: '2026-09',
  });

  it('accumulates calendar-month spend across logged entries', () => {
    const card = { ...magnus, categoryCaps: [{ category: 'travel', cap: 1000000, period: 'monthly' as const, unit: 'rupees' as const }] };
    const entries = [entry('a', 140000, '2026-09-01T00:00:00Z'), entry('b', 20000, '2026-09-05T00:00:00Z')];
    const summary = computeCardTracker(card, entries, '2026-09');
    const used = summary.caps.find((c) => c.categoryScope === 'travel')!.used;
    const expected =
      calculateReward(card, 140000, 'travel').rewardValue +
      calculateReward(card, 20000, 'travel', undefined, undefined, 140000).rewardValue;
    expect(used).toBe(expected);
  });
});
