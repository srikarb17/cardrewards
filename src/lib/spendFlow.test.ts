import { describe, it, expect } from 'vitest';
import { allCards } from '@/data/cards';
import { evaluate } from './rewardEngine';
import { canEvaluate, effectiveOwnedIds, parseMonthlyTotals, relevantTierCards } from './spendFlow';

const allCardIds = allCards.map((c) => c.id);

describe('effectiveOwnedIds', () => {
  it('ranks the full catalog when the wallet filter is off (first run, nothing saved)', () => {
    const ids = effectiveOwnedIds(new Set(), allCardIds, false);
    expect(ids.size).toBe(allCardIds.length);
  });

  it('falls back to the catalog when the filter is on but no cards are saved yet', () => {
    const ids = effectiveOwnedIds(new Set(), allCardIds, true);
    expect(ids.size).toBe(allCardIds.length);
  });

  it('narrows the ranking to the saved wallet when the filter is on', () => {
    const owned = new Set(['axis-atlas', 'hdfc-millennia']);
    const ids = effectiveOwnedIds(owned, allCardIds, true);
    expect(ids).toBe(owned);
    expect(ids.size).toBe(2);
  });
});

describe('canEvaluate', () => {
  it('is false until both an amount and a category exist', () => {
    expect(canEvaluate(0, 'dining')).toBe(false);
    expect(canEvaluate(2000, '')).toBe(false);
    expect(canEvaluate(NaN, 'dining')).toBe(false);
    expect(canEvaluate(2000, 'dining')).toBe(true);
  });

  it('ignores negative amounts', () => {
    expect(canEvaluate(-500, 'dining')).toBe(false);
  });
});

describe('parseMonthlyTotals', () => {
  it('keeps valid positive totals for the current calculation', () => {
    expect(parseMonthlyTotals({ 'axis-magnus': '140000' })).toEqual({ 'axis-magnus': 140000 });
  });

  it('drops empty, negative and non-numeric drafts but keeps an explicit zero (blank = unknown)', () => {
    expect(
      parseMonthlyTotals({
        'axis-magnus': '',
        a: '0',
        b: '-10',
        c: 'abc',
        d: '2500',
      }),
    ).toEqual({ a: 0, d: 2500 });
  });

  it('returns an empty record when nothing is typed', () => {
    expect(parseMonthlyTotals({})).toEqual({});
  });
});

describe('relevantTierCards', () => {
  it('only returns tier cards that appear in the current result', () => {
    const tierCards = relevantTierCards(new Set(['axis-magnus']), allCards);
    expect(tierCards.length).toBeGreaterThan(0);
    expect(tierCards.every((c) => !!c.monthlySpendTier)).toBe(true);
    expect(relevantTierCards(new Set(['hdfc-millennia']), allCards)).toEqual([]);
  });
});

describe('answer-first evaluation without a wallet', () => {
  it('ranks every supported card from just an amount and a category', () => {
    const ids = new Set(allCardIds);
    const out = evaluate(2000, 'dining', ids, allCards);
    expect(out.allOwned.length).toBe(allCards.length);
    const best = out.allOwned.find((r) => !r.excluded);
    expect(best).toBeTruthy();
    expect(best!.rewardValue).toBeGreaterThan(0);
  });
});
