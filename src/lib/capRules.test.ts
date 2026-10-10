import { describe, it, expect } from 'vitest';
import { allCards } from '@/data/cards';
import { calculateReward, computeSlabCashback, capPeriodLabel } from './rewardEngine';

const axis = allCards.find((c) => c.id === 'axis-cashback')!;
const airtel = allCards.find((c) => c.id === 'axis-airtel')!;
const sbi = allCards.find((c) => c.id === 'sbi-cashback')!;

describe('Axis Bank Cashback progressive online slabs', () => {
  it('entirely inside the first slab earns 2%', () => {
    expect(calculateReward(axis, 3000, 'online', undefined, undefined, 0).rewardValue).toBe(60);
  });
  it('crossing from first into second slab', () => {
    // 2000 at 2% + 3000 at 5% = 40 + 150
    expect(calculateReward(axis, 5000, 'online', undefined, undefined, 3000).rewardValue).toBe(190);
  });
  it('crossing into the highest slab matches the Axis ₹70,000 example', () => {
    // 5000@2 + 35000@5 + 30000@7 = 100 + 1750 + 2100
    expect(computeSlabCashback(axis.onlineCashbackSlabs!, 70000, 0).cashback).toBe(3950);
    expect(calculateReward(axis, 10000, 'online', undefined, undefined, 35000).rewardValue).toBe(600);
  });
  it('reaching the ₹4,000 cashback cap', () => {
    expect(calculateReward(axis, 200000, 'online', undefined, undefined, 0).rewardValue).toBe(4000);
  });
  it('unknown prior spending is labelled indicative', () => {
    const r = calculateReward(axis, 3000, 'online');
    expect(r.breakdown.indicative).toBe(true);
    expect(calculateReward(axis, 3000, 'online', undefined, undefined, 0).breakdown.indicative).toBeUndefined();
  });
  it('excluded categories still earn nothing', () => {
    expect(calculateReward(axis, 5000, 'fuel', undefined, undefined, 0).excluded).toBe(true);
  });
  it('no user-facing representative 5% text remains', () => {
    expect(axis.warningNote).not.toMatch(/representative 5%/);
  });
});

describe('Airtel Axis dynamic caps', () => {
  const telecom = (base?: number) => calculateReward(airtel, 2000, 'telecom', undefined, undefined, base);
  it('zero base cashback means zero Airtel cashback', () => expect(telecom(0).rewardValue).toBe(0));
  it('₹50 base cashback caps Airtel at ₹100', () => expect(telecom(50).rewardValue).toBe(100));
  it('₹125 base cashback caps Airtel at ₹250', () => expect(telecom(125).rewardValue).toBe(250));
  it('₹250 base cashback leaves 25% of ₹2,000 = ₹500 uncapped', () => expect(telecom(250).rewardValue).toBe(500));
  it('missing base cashback never assumes ₹250 and shows a conditional figure', () => {
    const r = telecom(undefined);
    expect(r.rewardValue).toBe(0);
    expect(r.breakdown.conditionalUpTo).toBe(500);
  });
  it('utility cap is 1× base cashback', () => {
    expect(calculateReward(airtel, 5000, 'utilities', undefined, undefined, 125).rewardValue).toBe(125);
  });
});

describe('SBI Cashback statement-cycle caps', () => {
  it('online bucket capped at ₹2,000 per statement cycle', () => {
    const r = calculateReward(sbi, 100000, 'online');
    expect(r.rewardValue).toBe(2000);
    expect(r.breakdown.baseExplanation).toMatch(/statement cycle/);
  });
  it('offline earns 1%', () => expect(calculateReward(sbi, 10000, 'dining').rewardValue).toBe(100));
  it('unknown cap period is labelled as requiring verification', () => {
    expect(capPeriodLabel(undefined)).toMatch(/requires verification/);
    expect(capPeriodLabel('statement_cycle')).toBe('statement cycle');
  });
});
