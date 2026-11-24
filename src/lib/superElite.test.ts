import { describe, it, expect } from 'vitest';
import { allCards } from '@/data/cards';
import { calculateReward } from './rewardEngine';
import { getResultVerification, getCardVerification } from './resultVerification';
import { cardRedemptions } from '@/data/redemptions';
import { getCardProvenance } from '@/data/provenance';

const card = allCards.find((c) => c.id === 'axis-flipkart-super-elite')!;
const amazonPay = allCards.find((c) => c.id === 'icici-amazon-pay')!;
const plus = { 'axis-flipkart-super-elite': { flipkart_plus_member: true } };
const nonPlus = { 'axis-flipkart-super-elite': { flipkart_plus_member: false } };

describe('Flipkart Axis SuperElite', () => {
  it('Amazon online spend earns 2 SuperCoins per ₹100, not the Flipkart rate', () => {
    expect(calculateReward(card, 10000, 'online', 'amazon').rewardValue).toBe(200);
    expect(calculateReward(card, 10000, 'online').rewardValue).toBe(200);
  });

  it('Myntra does not inherit the Flipkart rate', () => {
    expect(calculateReward(card, 1000, 'online', 'myntra').rewardValue).toBe(20);
  });

  it('Plus on Flipkart: 12 card-earned coins per ₹100', () => {
    const r = calculateReward(card, 1000, 'online', 'flipkart', plus);
    expect(r.rewardValue).toBe(120);
    expect(r.breakdown.conditionalOptions).toBeUndefined();
  });

  it('Non-Plus on Flipkart: 6 card-earned coins per ₹100', () => {
    expect(calculateReward(card, 1000, 'online', 'flipkart', nonPlus).rewardValue).toBe(60);
  });

  it('Unknown Plus status is conditional, not exact', () => {
    const r = calculateReward(card, 1000, 'online', 'flipkart');
    expect(r.rewardValue).toBe(60);
    expect(r.breakdown.conditionalOptions?.map((o) => o.value)).toEqual([120, 60]);
    expect(r.breakdown.unresolvedFields).toContain('flipkart_plus_status');
    const v = getResultVerification({ card, category: 'online', merchant: 'flipkart', result: r });
    expect(v.status).not.toBe('verified');
  });

  it('Plus per-order cap: 300 card-earned coins', () => {
    expect(calculateReward(card, 2500, 'online', 'flipkart', plus).rewardValue).toBe(300);
    expect(calculateReward(card, 50000, 'online', 'flipkart', plus).rewardValue).toBe(300);
  });

  it('Non-Plus per-order cap: 150 card-earned coins', () => {
    expect(calculateReward(card, 50000, 'online', 'flipkart', nonPlus).rewardValue).toBe(150);
  });

  it('large order total including Flipkart coins stays within 400 / 200', () => {
    const p = calculateReward(card, 100000, 'online', 'flipkart', plus).breakdown.baseExplanation;
    expect(p).toContain('400 in total');
    const n = calculateReward(card, 100000, 'online', 'flipkart', nonPlus).breakdown.baseExplanation;
    expect(n).toContain('200 in total');
  });

  it('annual fee ₹500 and waiver at ₹2,00,000', () => {
    expect(card.annualFee).toBe(500);
    expect(card.feeWaiver?.spendRequired).toBe(200000);
  });

  it('rent is not a reward exclusion; fuel is', () => {
    expect(card.excludedCategories).not.toContain('rent');
    expect(calculateReward(card, 10000, 'rent').rewardValue).toBe(200);
    expect(calculateReward(card, 5000, 'fuel').excluded).toBe(true);
  });

  it('reward destination is SuperCoins, not cashback', () => {
    expect(card.type).not.toBe('cashback');
    expect(getCardProvenance(card.id)?.rewardDestination).toMatch(/SuperCoins/);
    expect(calculateReward(card, 1000, 'online', 'flipkart', plus).breakdown.rewardCurrency?.name).toBe('Flipkart SuperCoins');
  });

  it('Redeem shows no Axis points options', () => {
    const r = cardRedemptions.find((x) => x.cardId === card.id)!;
    expect(r.options.some((o) => /EDGE/i.test(o.method + o.description))).toBe(false);
    expect(r.options.every((o) => o.officialVpp === null)).toBe(true);
  });

  it('ranking: on Amazon the card no longer beats Amazon Pay ICICI', () => {
    const se = calculateReward(card, 10000, 'online', 'amazon').rewardValue;
    const ap = calculateReward(amazonPay, 10000, 'online', 'amazon').rewardValue;
    expect(se).toBeLessThan(ap);
  });

  it('verification stays below Verified', () => {
    // Freshness is time-based: evidence older than the 30-day high-priority window
    // drops from partially_verified to recheck_due. Both are correctly below Verified
    // while the SuperCoin rupee value stays unsourced.
    const belowVerified = ['partially_verified', 'recheck_due'];
    expect(belowVerified).toContain(getCardVerification(card).status);
    const r = calculateReward(card, 1000, 'online', 'flipkart', plus);
    expect(belowVerified).toContain(getResultVerification({ card, category: 'online', merchant: 'flipkart', result: r }).status);
  });
});
