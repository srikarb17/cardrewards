// Airtel Axis UPI/VPA and partner value back, Swiggy Genie classification.
import { describe, it, expect } from 'vitest';
import { allCards } from '@/data/cards';
import { calculateReward } from '@/lib/rewardEngine';
import { getResultVerification } from '@/lib/resultVerification';
import { searchSpend } from '@/lib/spendSearch';

const NOW = new Date('2026-10-11T12:00:00Z');
const card = (id: string) => allCards.find((c) => c.id === id)!;
const run = (id: string, amt: number, cat: string, m?: string, p?: Record<string, unknown>, ctx?: number) => {
  const c = card(id);
  const r = calculateReward(c, amt, cat as never, m, p ? { [id]: p } : undefined, ctx);
  return { r, v: getResultVerification({ card: c, category: cat, merchant: m, result: r, calculationDate: NOW }) };
};

describe('Airtel Axis: no global UPI = zero rule', () => {
  it('Airtel bill via Airtel Thanks with recognised UPI VPA earns 25%', () => {
    const { r, v } = run('axis-airtel', 1000, 'telecom', undefined, { payment_channel: 'upi', vpa_mid_recognised: true }, 300);
    expect(r.rewardValue).toBe(250);
    expect(v.status).toBe('verified');
  });
  it('utility via Airtel Thanks with recognised UPI VPA earns 10%', () => {
    expect(run('axis-airtel', 2000, 'utilities', undefined, { payment_channel: 'upi', vpa_mid_recognised: true }, 300).r.rewardValue).toBe(200);
  });
  it('Airtel bill outside Airtel Thanks earns nothing', () => {
    expect(run('axis-airtel', 1000, 'telecom', undefined, { airtel_thanks_channel: false }, 300).r.rewardValue).toBe(0);
  });
  it('utility outside Airtel Thanks earns nothing', () => {
    expect(run('axis-airtel', 2000, 'utilities', undefined, { airtel_thanks_channel: false }, 300).r.rewardValue).toBe(0);
  });
  it('Zomato value back paid by UPI is not eligible; base rate applies', () => {
    const { r, v } = run('axis-airtel', 1000, 'dining', 'zomato', { payment_channel: 'upi' });
    expect(r.rewardValue).toBe(10);
    expect(r.breakdown.merchantNote).toMatch(/UPI payments are not eligible/);
    expect(v.status).toBe('partially_verified');
  });
  it('Zomato value back with an online card payment earns 10%', () => {
    expect(run('axis-airtel', 1000, 'dining', 'zomato', { payment_channel: 'online' }).r.rewardValue).toBe(100);
  });
  it('generic UPI merchant spend earns the underlying rate, not zero', () => {
    const { r, v } = run('axis-airtel', 10000, 'groceries', undefined, { payment_channel: 'upi' });
    expect(r.rewardValue).toBe(100);
    expect(r.excluded).toBe(false);
    expect(v.status).toBe('partially_verified');
    expect(run('axis-airtel', 10000, 'upi').r.excluded).toBe(false);
  });
  it('unknown VPA/MID classification keeps the rate but is Partially verified', () => {
    const { r, v } = run('axis-airtel', 1000, 'telecom', undefined, { payment_channel: 'upi' }, 300);
    expect(r.rewardValue).toBe(250);
    expect(v.missingFields).toEqual(['vpa_classification']);
  });
});

describe('Swiggy Genie never gets the 10% Food/Instamart/Dineout rate', () => {
  it('Genie maps to its own merchant', () => {
    const top = searchSpend('genie')[0] as { kind: string; merchant?: { merchantId: string } };
    expect(top.kind).toBe('merchant');
    expect(top.merchant?.merchantId).toBe('swiggy-genie');
  });
  for (const cat of ['dining', 'other', 'groceries']) {
    it(`Genie in ${cat} earns below 10% and is Partially verified`, () => {
      const { r, v } = run('hdfc-swiggy', 1000, cat, 'swiggy-genie');
      expect(r.rewardValue).toBeLessThan(100);
      expect(v.fieldsUsed).not.toContain('merchant:swiggy');
      expect(v.status).toBe('partially_verified');
    });
  }
  it('Swiggy (Food/Instamart/Dineout) still earns 10% with the assumption stated', () => {
    const { r } = run('hdfc-swiggy', 1000, 'dining', 'swiggy');
    expect(r.rewardValue).toBe(100);
    expect(r.breakdown.merchantNote).toMatch(/Genie does not get 10%/);
  });
});

describe('Amazon Pay travel reward destination', () => {
  it('stays Amazon Pay balance', async () => {
    const { CARD_PROVENANCE } = await import('@/data/provenance');
    expect(CARD_PROVENANCE['icici-amazon-pay'].rewardDestination).toBe('Amazon Pay balance');
  });
});

describe('Airtel Axis District Movies partner value back', () => {
  it('online card payment earns 10% partner-wallet value back', () => {
    const { r, v } = run('axis-airtel', 1000, 'entertainment', 'district', { payment_channel: 'online' });
    expect(r.rewardValue).toBe(100);
    expect(r.breakdown.rewardDestination).toBe('District wallet');
    expect(r.breakdown.statementCashback).toBe(0);
    expect(r.breakdown.merchantNote).toMatch(/partner wallet, not as statement cashback/);
    expect(v.fieldsUsed).toContain('merchant:district');
    expect(v.sources.some((s) => s.id === 'rule:axis-airtel__district')).toBe(true);
  });
  it('UPI gets no value back and falls back to the 1% base, statement cashback', () => {
    const { r } = run('axis-airtel', 1000, 'entertainment', 'district', { payment_channel: 'upi' });
    expect(r.rewardValue).toBe(10);
    expect(r.breakdown.rewardDestination).toBeUndefined();
    expect(r.breakdown.merchantNote).toMatch(/UPI payments are not eligible for the preferred-partner/);
    expect(r.breakdown.statementCashback).toBeUndefined();
  });
  it('outside the partner app falls back with the not-qualify note', () => {
    const { r } = run('axis-airtel', 1000, 'entertainment', 'district', { payment_channel: 'pos' });
    expect(r.rewardValue).toBe(10);
    expect(r.breakdown.merchantNote).toMatch(/does not qualify for the preferred-partner offer/);
  });
  for (const [m, cat, w] of [['zomato', 'dining', 'Zomato wallet'], ['blinkit', 'groceries', 'Blinkit wallet']]) {
    it(`${m} online card payment reports ${w}`, () => {
      const { r } = run('axis-airtel', 1000, cat, m, { payment_channel: 'online' });
      expect(r.rewardValue).toBe(100);
      expect(r.breakdown.rewardDestination).toBe(w);
    });
  }
  it('verification matches the Zomato treatment', () => {
    const d = run('axis-airtel', 1000, 'entertainment', 'district', { payment_channel: 'online' }).v;
    const z = run('axis-airtel', 1000, 'dining', 'zomato', { payment_channel: 'online' }).v;
    expect(d.status).toBe(z.status);
  });
  it('appears in merchant search', () => {
    for (const q of ['district', 'district movies']) {
      const top = searchSpend(q)[0] as { kind: string; merchant?: { merchantId: string } };
      expect(top.merchant?.merchantId).toBe('district');
    }
  });
});
