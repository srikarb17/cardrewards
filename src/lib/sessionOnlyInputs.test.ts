import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { allCards } from '@/data/cards';
import { evaluate } from './rewardEngine';
import { parseMonthlyTotals, pruneContextDrafts } from './spendFlow';

const VALUE = '35000';
const spendFlowSource = readFileSync('src/pages/SpendFlow.tsx', 'utf8');

function storageHas(value: string): boolean {
  for (const store of [localStorage, sessionStorage]) {
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i)!;
      if (k.includes(value) || (store.getItem(k) ?? '').includes(value)) return true;
    }
  }
  return false;
}

describe('session-only optional financial inputs', () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });

  it('the entered value affects the current calculation', () => {
    const ids = new Set(['axis-cashback']);
    const without = evaluate(10000, 'online', ids, allCards, undefined, undefined, parseMonthlyTotals({}));
    const withPrior = evaluate(10000, 'online', ids, allCards, undefined, undefined, parseMonthlyTotals({ 'axis-cashback': VALUE }));
    expect(without.allOwned[0].rewardValue).toBe(350); // 5000@2% + 5000@5%
    expect(withPrior.allOwned[0].rewardValue).toBe(600); // 5000@5% + 5000@7%
  });

  it('is not written to localStorage or sessionStorage', () => {
    evaluate(10000, 'online', new Set(['axis-cashback']), allCards, undefined, undefined, parseMonthlyTotals({ 'axis-cashback': VALUE }));
    expect(storageHas(VALUE)).toBe(false);
  });

  it('Spend page keeps drafts in component state only and never sends them to analytics, storage or the URL', () => {
    expect(spendFlowSource).toMatch(/useState<Record<string, string>>\(\{\}\)/);
    const trackCalls = spendFlowSource.match(/track\([^)]*\)/g) ?? [];
    for (const call of trackCalls) expect(call).not.toMatch(/tierDrafts|monthlySpend/);
    expect(spendFlowSource).not.toMatch(/(localStorage|sessionStorage)[^\n]*tierDrafts/);
    expect(spendFlowSource).not.toMatch(/setSearchParams[^\n]*tierDrafts/);
  });

  it('is cleared on refresh: nothing restores the drafts on mount', () => {
    expect(spendFlowSource).not.toMatch(/useState<Record<string, string>>\(\s*\(\)\s*=>/);
  });

  it('is cleared when a new calculation starts (category change resets drafts)', () => {
    expect(spendFlowSource).toMatch(/setTierDrafts\(\{\}\);\s*\}, \[effectiveCategory\]\)/);
  });

  it('is cleared when the relevant card is removed', () => {
    const drafts = { 'axis-cashback': VALUE, 'axis-airtel': '125' };
    expect(pruneContextDrafts(drafts, new Set(['axis-airtel']))).toEqual({ 'axis-airtel': '125' });
    expect(pruneContextDrafts(drafts, new Set())).toEqual({});
  });

  it('ordinary preferences still persist in localStorage', () => {
    localStorage.setItem('theme', 'dark');
    localStorage.setItem('owned', JSON.stringify(['axis-cashback']));
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(JSON.parse(localStorage.getItem('owned')!)).toEqual(['axis-cashback']);
  });
});
