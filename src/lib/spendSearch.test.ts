import { describe, it, expect } from 'vitest';
import { searchSpend } from './spendSearch';

describe('searchSpend', () => {
  it('resolves "metro" to Metro Cash & Carry with wholesale category', () => {
    const results = searchSpend('metro');
    const first = results[0];
    expect(first.kind).toBe('merchant');
    if (first.kind === 'merchant') {
      expect(first.merchant.merchantId).toBe('metro-cash-carry');
      expect(first.category).toBe('wholesale');
    }
  });

  it('resolves "petrol" to the fuel category', () => {
    const results = searchSpend('petrol');
    expect(results.length).toBeGreaterThan(0);
    const cats = results.map((r) => r.category);
    expect(cats).toContain('fuel');
  });

  it('resolves "kirana" to groceries', () => {
    const results = searchSpend('kirana');
    const cats = results.map((r) => r.category);
    expect(cats).toContain('groceries');
  });

  it('resolves "swiggy" to a merchant with dining category', () => {
    const results = searchSpend('swiggy');
    const first = results[0];
    expect(first.kind).toBe('merchant');
    expect(first.category).toBe('dining');
  });

  it('resolves "flight" to travel', () => {
    const results = searchSpend('flight');
    const cats = results.map((r) => r.category);
    expect(cats).toContain('travel');
  });

  it('returns [] for empty query', () => {
    expect(searchSpend('')).toEqual([]);
    expect(searchSpend('   ')).toEqual([]);
  });

  it('respects the limit', () => {
    const results = searchSpend('a', 3);
    expect(results.length).toBeLessThanOrEqual(3);
  });

  it('resolves "movie" to entertainment', () => {
    const results = searchSpend('movie');
    const cats = results.map((r) => r.category);
    expect(cats).toContain('entertainment');
  });
});
