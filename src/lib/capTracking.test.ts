import { describe, it, expect } from 'vitest';
import { computeCardTracker, statusFor, relevantCycleKeys } from './capTracking';
import type { CreditCard } from '@/data/cards';
import type { SpendLogEntry } from './spendLog';

const baseCashback: CreditCard = {
  id: 'test-cashback',
  name: 'Test Cashback',
  issuer: 'Test',
  type: 'cashback',
  annualFee: 0,
  categoryRates: { dining: 5, groceries: 5 },
  defaultRate: 1,
  cashbackCap: 1000,
};

const withCategoryCap: CreditCard = {
  ...baseCashback,
  id: 'test-catcap',
  cashbackCap: undefined,
  categoryCaps: [
    { category: 'dining', cap: 500, period: 'monthly', unit: 'rupees' },
  ],
};

const withMilestone: CreditCard = {
  ...baseCashback,
  id: 'test-milestone',
  cashbackCap: undefined,
  milestone: { spendRequired: 10000, benefit: 500, period: 'monthly' },
};

const withMultiMilestone: CreditCard = {
  ...baseCashback,
  id: 'test-multi',
  cashbackCap: undefined,
  milestones: [
    { spendRequired: 5000, benefit: 100, period: 'monthly' },
    { spendRequired: 20000, benefit: 500, period: 'monthly' },
  ],
};

const nothingCard: CreditCard = {
  ...baseCashback,
  id: 'test-nothing',
  cashbackCap: undefined,
};

function entry(cardId: string, category: string, amount: number, cycleKey = '2026-07'): SpendLogEntry {
  return {
    id: `${cardId}-${category}-${amount}-${Math.random()}`,
    cardId,
    category: category as SpendLogEntry['category'],
    amount,
    loggedAt: '2026-07-15T00:00:00Z',
    cycleKey,
  };
}

describe('statusFor', () => {
  it('classifies ok/warn/reached at boundaries', () => {
    expect(statusFor(0)).toBe('ok');
    expect(statusFor(0.79)).toBe('ok');
    expect(statusFor(0.8)).toBe('warn');
    expect(statusFor(0.99)).toBe('warn');
    expect(statusFor(1)).toBe('reached');
    expect(statusFor(2)).toBe('reached');
  });
});

describe('relevantCycleKeys', () => {
  it('monthly = just the current cycle', () => {
    expect(Array.from(relevantCycleKeys('2026-07', 'monthly'))).toEqual(['2026-07']);
  });
  it('quarterly spans the calendar quarter', () => {
    expect(Array.from(relevantCycleKeys('2026-08', 'quarterly')).sort()).toEqual(['2026-07', '2026-08', '2026-09']);
  });
  it('yearly spans all 12 months', () => {
    expect(relevantCycleKeys('2026-07', 'yearly').size).toBe(12);
  });
});

describe('computeCardTracker', () => {
  it('flags hasNothingToTrack when there are no caps/milestones', () => {
    const s = computeCardTracker(nothingCard, [], '2026-07');
    expect(s.hasNothingToTrack).toBe(true);
    expect(s.caps).toHaveLength(0);
    expect(s.milestones).toHaveLength(0);
  });

  it('sums overall cap from reward values', () => {
    const entries = [entry('test-cashback', 'dining', 4000), entry('test-cashback', 'dining', 4000)];
    const s = computeCardTracker(baseCashback, entries, '2026-07');
    // 5% of 8000 = 400 vs cap 1000
    const overall = s.caps.find((c) => c.key === 'overall')!;
    expect(overall.used).toBe(400);
    expect(overall.pct).toBeCloseTo(0.4, 5);
    expect(overall.status).toBe('ok');
    expect(overall.over).toBe(false);
  });

  it('marks reached when cap is exceeded and clamps pct', () => {
    const entries = [entry('test-cashback', 'dining', 100000)];
    const s = computeCardTracker(baseCashback, entries, '2026-07');
    const overall = s.caps.find((c) => c.key === 'overall')!;
    expect(overall.status).toBe('reached');
    expect(overall.over).toBe(true);
    expect(overall.pct).toBe(1);
  });

  it('per-category cap only counts matching-category entries', () => {
    const entries = [
      entry('test-catcap', 'dining', 4000),
      entry('test-catcap', 'groceries', 4000),
    ];
    const s = computeCardTracker(withCategoryCap, entries, '2026-07');
    const dining = s.caps.find((c) => c.categoryScope === 'dining')!;
    expect(dining.used).toBe(200); // 5% of 4000 dining only
    expect(dining.cap).toBe(500);
  });

  it('milestone progress sums spend and picks the next unmet tier', () => {
    const entries = [entry('test-multi', 'dining', 6000)];
    const s = computeCardTracker(withMultiMilestone, entries, '2026-07');
    expect(s.milestones).toHaveLength(2);
    expect(s.milestones[0].unlocked).toBe(true);
    expect(s.milestones[1].unlocked).toBe(false);
    expect(s.nextMilestone?.required).toBe(20000);
    expect(s.nextMilestone?.remaining).toBe(14000);
    expect(s.nextMilestone?.pct).toBeCloseTo(0.3, 5);
  });

  it('single milestone tracking', () => {
    const entries = [entry('test-milestone', 'dining', 3000)];
    const s = computeCardTracker(withMilestone, entries, '2026-07');
    expect(s.milestones).toHaveLength(1);
    expect(s.milestones[0].spent).toBe(3000);
    expect(s.milestones[0].pct).toBeCloseTo(0.3, 5);
  });
});

describe('capTracking - milestone precedence matches the reward engine', () => {
  const bothFields: CreditCard = {
    ...baseCashback,
    id: 'test-both-milestones',
    cashbackCap: undefined,
    milestone: { spendRequired: 5000, benefit: 100, period: 'monthly' },
    milestones: [
      { spendRequired: 5000, benefit: 100, period: 'monthly' },
      { spendRequired: 20000, benefit: 500, period: 'monthly' },
    ],
  };

  const entry = (id: string, amount: number): SpendLogEntry => ({
    id,
    sessionId: 's',
    cardId: 'test-both-milestones',
    category: 'dining',
    amount,
    loggedAt: '2026-09-17T00:00:00.000Z',
    cycleKey: '2026-09',
  });

  it('uses milestones[] only and does not double count the legacy milestone field', () => {
    const summary = computeCardTracker(bothFields, [entry('a', 6000)], '2026-09');
    expect(summary.milestones).toHaveLength(2);
    expect(summary.milestones.map((m) => m.required)).toEqual([5000, 20000]);
    expect(summary.milestones.filter((m) => m.unlocked)).toHaveLength(1);
    expect(summary.nextMilestone?.required).toBe(20000);
  });
});
