// ─────────────────────────────────────────────────────────────────────────────
// Gift Card Deal Optimizer (Batch 16).
//
// Core formula (per project spec):
//   platformDiscountValue   = giftCardValue × discountPct  (capped by maxDiscountAmount)
//   amountPayable           = giftCardValue − platformDiscountValue + processingFee + gst
//   cardRewardValue         = (cashback OR points × pointValue) on amountPayable, capped
//   netBenefit              = platformDiscountValue + cardRewardValue − processingFee − gst
//   effectiveBenefitPercent = netBenefit / giftCardValue × 100
//
// Ranking: highest netBenefit first. Ties broken by effectiveBenefitPercent.
//
// We deliberately do NOT touch rewardEngine.ts — gift-card purchases follow
// a different model (platform-side discount + verified card-side rule).
// ─────────────────────────────────────────────────────────────────────────────

import type { CreditCard } from '@/data/cards';
import { giftCardDeals, type GiftCardDeal, getActiveDealsForBrand } from '@/data/giftCardDeals';
import {
  giftCardPaymentRules,
  type GiftCardPaymentRule,
  findApplicableRule,
} from '@/data/giftCardPaymentRules';
import { giftCardPlatforms, type GiftCardPlatform, getPlatform } from '@/data/giftCardPlatforms';

const GST_RATE = 0.18; // GST on payment-gateway / processing fees in India.

export interface GiftCardOptimizerInput {
  giftCardBrand: string;
  giftCardValue: number;
  ownedCardIds: string[];
  /** Optional category for category-level rules. */
  giftCardCategory?: string;
}

export interface GiftCardCombination {
  platform: GiftCardPlatform;
  deal: GiftCardDeal;
  card: CreditCard | null;
  rule: GiftCardPaymentRule | null;

  giftCardValue: number;
  platformDiscountValue: number;
  processingFee: number;
  gstOnProcessingFee: number;
  amountPayable: number;
  cardRewardValue: number;
  cardRewardVerified: boolean;
  netBenefit: number;
  effectiveBenefitPercent: number;

  warnings: string[];
  sourceUrl: string;
  lastVerified: string;
}

export interface GiftCardOptimizerResult {
  combinations: GiftCardCombination[];
  /** Platforms we know about for this brand but where no verified deal exists. */
  unverifiedSources: GiftCardPlatform[];
  /** True when no platform has a verified live deal for the requested brand. */
  noVerifiedDeals: boolean;
  emptyMessage?: string;
}

const NO_VERIFIED_DEAL_MESSAGE =
  'We do not have a verified live deal for this gift card source yet. We won’t guess because platform discounts, processing fees, and card rewards change frequently.';

function computeDiscount(deal: GiftCardDeal, value: number): number {
  let discount = 0;
  if (typeof deal.platformDiscountPercent === 'number') {
    discount += value * (deal.platformDiscountPercent / 100);
  }
  if (typeof deal.platformDiscountFlatAmount === 'number') {
    discount += deal.platformDiscountFlatAmount;
  }
  if (typeof deal.maxDiscountAmount === 'number' && discount > deal.maxDiscountAmount) {
    discount = deal.maxDiscountAmount;
  }
  return Math.max(0, discount);
}

function computeProcessingFee(deal: GiftCardDeal, value: number): number {
  let fee = 0;
  if (typeof deal.processingFeePercent === 'number') {
    fee += value * (deal.processingFeePercent / 100);
  }
  if (typeof deal.processingFeeFlatAmount === 'number') {
    fee += deal.processingFeeFlatAmount;
  }
  return Math.max(0, fee);
}

function computeCardReward(
  rule: GiftCardPaymentRule | null,
  amountPayable: number,
): { value: number; verified: boolean; warning?: string } {
  if (!rule) {
    return {
      value: 0,
      verified: false,
      warning: 'Card reward not verified for this platform.',
    };
  }
  if (rule.excluded || rule.cardRewardType === 'none') {
    return {
      value: 0,
      verified: true,
      warning:
        rule.warningNote ?? 'Issuer excludes this category from rewards on this platform.',
    };
  }

  let value = 0;
  if (rule.cardRewardType === 'cashback' && typeof rule.cardRewardPercent === 'number') {
    value = amountPayable * (rule.cardRewardPercent / 100);
  } else if (
    rule.cardRewardType === 'reward_points' &&
    typeof rule.pointsPerSpend === 'number' &&
    typeof rule.pointValue === 'number'
  ) {
    // pointsPerSpend is documented as points-per-rupee for simplicity at the rule level.
    // If a rule needs per-₹100 or per-₹150 semantics, encode the equivalent per-₹1 fraction.
    value = amountPayable * rule.pointsPerSpend * rule.pointValue;
  }

  if (typeof rule.cardRewardCap === 'number' && value > rule.cardRewardCap) {
    value = rule.cardRewardCap;
  }
  return { value, verified: true, warning: rule.warningNote };
}

export function evaluateGiftCardDeals(
  input: GiftCardOptimizerInput,
  cards: CreditCard[],
): GiftCardOptimizerResult {
  const { giftCardBrand, giftCardValue, ownedCardIds, giftCardCategory } = input;

  if (!giftCardBrand || giftCardValue <= 0) {
    return {
      combinations: [],
      unverifiedSources: giftCardPlatforms,
      noVerifiedDeals: true,
      emptyMessage: 'Enter a gift card brand and a positive voucher value.',
    };
  }

  const deals = getActiveDealsForBrand(giftCardBrand).filter((d) => {
    if (typeof d.minVoucherAmount === 'number' && giftCardValue < d.minVoucherAmount) return false;
    if (typeof d.maxVoucherAmount === 'number' && giftCardValue > d.maxVoucherAmount) return false;
    return true;
  });

  const ownedCards = cards.filter((c) => ownedCardIds.includes(c.id));

  if (deals.length === 0) {
    return {
      combinations: [],
      unverifiedSources: giftCardPlatforms,
      noVerifiedDeals: true,
      emptyMessage: NO_VERIFIED_DEAL_MESSAGE,
    };
  }

  const combos: GiftCardCombination[] = [];

  for (const deal of deals) {
    const platform = getPlatform(deal.platformId);
    if (!platform) continue;

    const discount = computeDiscount(deal, giftCardValue);
    const fee = computeProcessingFee(deal, giftCardValue);
    const gst = deal.gstOnProcessingFee ? fee * GST_RATE : 0;
    const amountPayable = giftCardValue - discount + fee + gst;

    const cardCandidates: (CreditCard | null)[] = ownedCards.length > 0 ? ownedCards : [null];

    for (const card of cardCandidates) {
      const rule = card
        ? findApplicableRule(platform.platformId, card.id, giftCardBrand, giftCardCategory) ?? null
        : null;
      const { value: cardReward, verified, warning } = computeCardReward(rule, amountPayable);
      const netBenefit = discount + cardReward - fee - gst;
      const effective = giftCardValue > 0 ? (netBenefit / giftCardValue) * 100 : 0;

      const warnings: string[] = [];
      if (deal.warningNote) warnings.push(deal.warningNote);
      if (warning) warnings.push(warning);
      if (!card) warnings.push('Add a card to estimate the card-side reward.');

      combos.push({
        platform,
        deal,
        card,
        rule,
        giftCardValue,
        platformDiscountValue: round2(discount),
        processingFee: round2(fee),
        gstOnProcessingFee: round2(gst),
        amountPayable: round2(amountPayable),
        cardRewardValue: round2(cardReward),
        cardRewardVerified: verified,
        netBenefit: round2(netBenefit),
        effectiveBenefitPercent: round2(effective),
        warnings,
        sourceUrl: deal.sourceUrl,
        lastVerified: deal.lastVerified,
      });
    }
  }

  combos.sort(
    (a, b) =>
      b.netBenefit - a.netBenefit ||
      b.effectiveBenefitPercent - a.effectiveBenefitPercent,
  );

  const dealPlatformIds = new Set(deals.map((d) => d.platformId));
  const unverifiedSources = giftCardPlatforms.filter((p) => !dealPlatformIds.has(p.platformId));

  return {
    combinations: combos,
    unverifiedSources,
    noVerifiedDeals: false,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export const __testing = { computeDiscount, computeProcessingFee, computeCardReward, GST_RATE };
export { giftCardPaymentRules };
