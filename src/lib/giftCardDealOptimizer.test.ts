import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { CreditCard } from '@/data/cards';

// Mock the data modules so tests are deterministic regardless of live deals.
vi.mock('@/data/giftCardPlatforms', async () => {
  const platforms = [
    {
      platformId: 'test-platform-a',
      platformName: 'Test Platform A',
      platformType: 'marketplace',
      sourceUrl: 'https://example.com/a',
      lastChecked: '2026-05-03',
      verificationStatus: 'verified_source',
    },
    {
      platformId: 'test-platform-b',
      platformName: 'Test Platform B',
      platformType: 'wallet_app',
      sourceUrl: 'https://example.com/b',
      lastChecked: '2026-05-03',
      verificationStatus: 'verified_source',
    },
    {
      platformId: 'test-platform-c',
      platformName: 'Test Platform C',
      platformType: 'rewards_app',
      sourceUrl: 'https://example.com/c',
      lastChecked: '2026-05-03',
      verificationStatus: 'needs_deal_verification',
    },
  ];
  return {
    giftCardPlatforms: platforms,
    getPlatform: (id: string) => platforms.find((p) => p.platformId === id),
  };
});

vi.mock('@/data/giftCardDeals', async () => {
  const deals = [
    {
      dealId: 'd-a-amazon',
      platformId: 'test-platform-a',
      giftCardBrand: 'Amazon',
      platformDiscountPercent: 10,
      maxDiscountAmount: 500,
      processingFeePercent: 1,
      gstOnProcessingFee: true,
      sourceUrl: 'https://example.com/a/amazon',
      lastVerified: '2026-05-03',
      active: true,
    },
    {
      dealId: 'd-b-amazon',
      platformId: 'test-platform-b',
      giftCardBrand: 'Amazon',
      platformDiscountPercent: 5,
      sourceUrl: 'https://example.com/b/amazon',
      lastVerified: '2026-05-03',
      active: true,
    },
  ];
  return {
    giftCardDeals: deals,
    getActiveDealsForBrand: (brand: string) =>
      deals.filter((d) => d.active && d.giftCardBrand.toLowerCase() === brand.toLowerCase()),
    listVerifiedBrands: () => ['Amazon'],
  };
});

vi.mock('@/data/giftCardPaymentRules', async () => {
  const rules = [
    {
      ruleId: 'r-card1-a',
      platformId: 'test-platform-a',
      eligibleCardIds: ['card-1'],
      cardRewardType: 'cashback',
      cardRewardPercent: 1.5,
      sourceUrl: 'https://example.com/r1',
      lastVerified: '2026-05-03',
    },
    {
      ruleId: 'r-card2-a-capped',
      platformId: 'test-platform-a',
      eligibleCardIds: ['card-2'],
      cardRewardType: 'cashback',
      cardRewardPercent: 5,
      cardRewardCap: 50,
      sourceUrl: 'https://example.com/r2',
      lastVerified: '2026-05-03',
    },
  ];
  return {
    giftCardPaymentRules: rules,
    findApplicableRule: (platformId: string, cardId: string) =>
      rules.find((r) => r.platformId === platformId && r.eligibleCardIds.includes(cardId)),
  };
});

import { evaluateGiftCardDeals } from './giftCardDealOptimizer';

const card1: CreditCard = {
  id: 'card-1',
  name: 'Test Card 1',
  issuer: 'Bank',
  type: 'cashback',
  annualFee: 0,
  categoryRates: {},
  defaultRate: 1,
} as CreditCard;

const card2: CreditCard = {
  id: 'card-2',
  name: 'Test Card 2',
  issuer: 'Bank',
  type: 'cashback',
  annualFee: 0,
  categoryRates: {},
  defaultRate: 1,
} as CreditCard;

const card3: CreditCard = {
  id: 'card-3',
  name: 'Unverified Card',
  issuer: 'Bank',
  type: 'cashback',
  annualFee: 0,
  categoryRates: {},
  defaultRate: 1,
} as CreditCard;

describe('giftCardDealOptimizer', () => {
  beforeEach(() => vi.clearAllMocks());

  it('calculates platform discount on face value', () => {
    const r = evaluateGiftCardDeals(
      { giftCardBrand: 'Amazon', giftCardValue: 1000, ownedCardIds: [] },
      [],
    );
    const a = r.combinations.find((c) => c.platform.platformId === 'test-platform-a')!;
    expect(a.platformDiscountValue).toBe(100); // 10% of 1000
  });

  it('caps platform discount at maxDiscountAmount', () => {
    const r = evaluateGiftCardDeals(
      { giftCardBrand: 'Amazon', giftCardValue: 10000, ownedCardIds: [] },
      [],
    );
    const a = r.combinations.find((c) => c.platform.platformId === 'test-platform-a')!;
    // 10% of 10,000 = 1,000 → capped at 500
    expect(a.platformDiscountValue).toBe(500);
  });

  it('subtracts processing fee and GST on fee from net benefit', () => {
    const r = evaluateGiftCardDeals(
      { giftCardBrand: 'Amazon', giftCardValue: 1000, ownedCardIds: [] },
      [],
    );
    const a = r.combinations.find((c) => c.platform.platformId === 'test-platform-a')!;
    // fee = 1% of 1000 = 10. GST = 18% of 10 = 1.80
    expect(a.processingFee).toBe(10);
    expect(a.gstOnProcessingFee).toBeCloseTo(1.8, 2);
    // amountPayable = 1000 − 100 + 10 + 1.80 = 911.80
    expect(a.amountPayable).toBeCloseTo(911.8, 2);
  });

  it('applies card cashback on amount actually paid', () => {
    const r = evaluateGiftCardDeals(
      { giftCardBrand: 'Amazon', giftCardValue: 1000, ownedCardIds: ['card-1'] },
      [card1],
    );
    const a = r.combinations.find(
      (c) => c.platform.platformId === 'test-platform-a' && c.card?.id === 'card-1',
    )!;
    // 1.5% of 911.80 ≈ 13.677
    expect(a.cardRewardValue).toBeCloseTo(13.68, 2);
    expect(a.cardRewardVerified).toBe(true);
    // netBenefit = 100 + 13.68 − 10 − 1.80 = 101.88
    expect(a.netBenefit).toBeCloseTo(101.88, 2);
    expect(a.effectiveBenefitPercent).toBeCloseTo(10.19, 1);
  });

  it('honours cardRewardCap', () => {
    const r = evaluateGiftCardDeals(
      { giftCardBrand: 'Amazon', giftCardValue: 10000, ownedCardIds: ['card-2'] },
      [card2],
    );
    const a = r.combinations.find(
      (c) => c.platform.platformId === 'test-platform-a' && c.card?.id === 'card-2',
    )!;
    // 5% of large payable would be huge — capped at 50.
    expect(a.cardRewardValue).toBe(50);
  });

  it('marks card reward as not verified when no rule exists', () => {
    const r = evaluateGiftCardDeals(
      { giftCardBrand: 'Amazon', giftCardValue: 1000, ownedCardIds: ['card-3'] },
      [card3],
    );
    const a = r.combinations.find(
      (c) => c.platform.platformId === 'test-platform-a' && c.card?.id === 'card-3',
    )!;
    expect(a.cardRewardVerified).toBe(false);
    expect(a.cardRewardValue).toBe(0);
    expect(a.warnings.some((w) => /not verified/i.test(w))).toBe(true);
  });

  it('returns ranked list ordered by net benefit', () => {
    const r = evaluateGiftCardDeals(
      { giftCardBrand: 'Amazon', giftCardValue: 1000, ownedCardIds: ['card-1'] },
      [card1],
    );
    expect(r.combinations.length).toBeGreaterThan(1);
    for (let i = 1; i < r.combinations.length; i++) {
      expect(r.combinations[i - 1].netBenefit).toBeGreaterThanOrEqual(
        r.combinations[i].netBenefit,
      );
    }
  });

  it('returns no-verified-deal message when brand has no active deals', () => {
    const r = evaluateGiftCardDeals(
      { giftCardBrand: 'NonexistentBrand', giftCardValue: 1000, ownedCardIds: [] },
      [],
    );
    expect(r.noVerifiedDeals).toBe(true);
    expect(r.combinations).toEqual([]);
    expect(r.emptyMessage).toMatch(/do not have a verified live deal/i);
    expect(r.unverifiedSources.length).toBeGreaterThan(0);
  });
});
