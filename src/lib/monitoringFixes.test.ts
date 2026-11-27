import { describe, it, expect } from 'vitest';
import { getRedemptionForCard } from '@/data/redemptions';

describe('HDFC cashback option scope', () => {
  it.each(['hdfc-diners-privilege', 'hdfc-bizpower', 'hdfc-6e-rewards-xl'])('%s has no Regalia cashback rate', (id) => {
    const r = getRedemptionForCard(id)!;
    expect(r.options.some((o) => o.method === 'Statement Credit (cashback)')).toBe(false);
  });
  it('Regalia keeps 15 paise cashback', () => {
    const o = getRedemptionForCard('hdfc-regalia')!.options.find((o) => o.method === 'Statement Credit (cashback)');
    expect(o?.valuePerPoint).toBe(0.15);
  });
});
