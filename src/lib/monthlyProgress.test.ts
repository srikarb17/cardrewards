import { describe, it, expect, beforeEach } from 'vitest';
import { allCards } from '@/data/cards';
import { calculateReward, evaluate } from './rewardEngine';
import { cardsWithMonthlyTier, monthlySpendByCard, tierProgress } from './monthlyProgress';
import {
  addEntry,
  getMonthlyTotal,
  isMonthlyTotalEntry,
  loadSpendLog,
  monthlyTotalId,
  setMonthlyTotal,
  type SpendLogEntry,
} from './spendLog';
import { computeCardTracker } from './capTracking';

const magnus = allCards.find((c) => c.id === 'axis-magnus')!;
const CYCLE = '2026-09';

describe('monthly totals replace transaction logging', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('stores exactly one entry per card per cycle and overwrites on update', () => {
    setMonthlyTotal('axis-magnus', 100000, CYCLE);
    let log = setMonthlyTotal('axis-magnus', 140000, CYCLE);
    expect(log.filter((e) => e.cardId === 'axis-magnus')).toHaveLength(1);
    expect(getMonthlyTotal(log, 'axis-magnus', CYCLE)).toBe(140000);
    expect(isMonthlyTotalEntry(log[0])).toBe(true);
    expect(log[0].id).toBe(monthlyTotalId(CYCLE, 'axis-magnus'));

    log = setMonthlyTotal('axis-magnus', 0, CYCLE);
    expect(getMonthlyTotal(log, 'axis-magnus', CYCLE)).toBe(0);
    expect(loadSpendLog()).toHaveLength(0);
  });

  it('keeps manually logged swipes working alongside a monthly total', () => {
    setMonthlyTotal('axis-magnus', 140000, CYCLE);
    addEntry('axis-magnus', 'travel', 5000, new Date(`${CYCLE}-10T00:00:00.000Z`));
    const log = loadSpendLog();
    expect(log).toHaveLength(2);
    expect(monthlySpendByCard(log, CYCLE)['axis-magnus']).toBe(145000);
  });

  it('ignores other cycles and non positive amounts', () => {
    const entries: SpendLogEntry[] = [
      { id: 'a', cardId: 'x', category: 'other', amount: 100, loggedAt: '', cycleKey: CYCLE },
      { id: 'b', cardId: 'x', category: 'other', amount: 100, loggedAt: '', cycleKey: '2026-08' },
      { id: 'c', cardId: 'x', category: 'other', amount: 0, loggedAt: '', cycleKey: CYCLE },
    ];
    expect(monthlySpendByCard(entries, CYCLE)).toEqual({ x: 100 });
  });
});

describe('progressive threshold awareness', () => {
  it('only lists cards that actually have a monthly tier', () => {
    const owned = new Set(['axis-magnus', 'axis-atlas']);
    expect(cardsWithMonthlyTier(allCards, owned).map((c) => c.id)).toEqual(['axis-magnus']);
  });

  it('reports remaining spend before the threshold', () => {
    expect(tierProgress(magnus, 140000)).toEqual({
      threshold: 150000,
      spent: 140000,
      remaining: 10000,
      crossed: false,
    });
    expect(tierProgress(magnus, 150000)?.crossed).toBe(true);
  });

  it('evaluate splits a new spend using the supplied monthly total', () => {
    const owned = new Set(['axis-magnus']);
    const withProgress = evaluate(20000, 'other', owned, allCards, undefined, undefined, {
      'axis-magnus': 140000,
    });
    const withoutProgress = evaluate(20000, 'other', owned, allCards);
    const expected = calculateReward(magnus, 20000, 'other', undefined, undefined, 140000);

    expect(withProgress.allOwned[0].rewardValue).toBeCloseTo(expected.rewardValue, 6);
    expect(withProgress.allOwned[0].rewardValue).toBeGreaterThan(withoutProgress.allOwned[0].rewardValue);
  });

  it('monthly totals feed the tracker the same way logged swipes did', () => {
    const entries: SpendLogEntry[] = [
      {
        id: monthlyTotalId(CYCLE, 'axis-magnus'),
        cardId: 'axis-magnus',
        category: 'travel',
        amount: 160000,
        loggedAt: `${CYCLE}-01T00:00:00.000Z`,
        cycleKey: CYCLE,
      },
    ];
    const summary = computeCardTracker(magnus, entries, CYCLE);
    const milestone = summary.milestones[0];
    if (milestone) expect(milestone.spent).toBe(160000);
    expect(summary.cardId).toBe('axis-magnus');
  });
});
