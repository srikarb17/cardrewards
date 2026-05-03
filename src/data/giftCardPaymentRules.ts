// ─────────────────────────────────────────────────────────────────────────────
// Gift-card payment reward rules (Batch 16).
//
// IMPORTANT:
//   Many issuers explicitly exclude wallets, vouchers, gift cards, prepaid
//   instruments, or specific MCCs from earning rewards. We must NOT assume a
//   card earns its normal rate on a gift-card purchase.
//
//   A rule lives here only when it has been verified against the issuer's
//   MITC/T&C, the platform's own page, or an admin screenshot showing the
//   eligible card + earn rate. Until then, the optimizer surfaces the
//   platform discount only and tags the card-reward column as
//   "not verified for this platform".
//
//   File ships intentionally empty. Append rules as they are verified.
// ─────────────────────────────────────────────────────────────────────────────

export type CardRewardType = 'cashback' | 'reward_points' | 'none';

export interface GiftCardPaymentRule {
  ruleId: string;
  platformId: string;
  /** When set, rule applies only to this brand. Otherwise applies to whole platform / category. */
  giftCardBrand?: string;
  giftCardCategory?: string;
  /** Card IDs that this rule applies to. Use ['*'] only if the platform truly grants the same earn to ANY card. */
  eligibleCardIds: string[];
  cardRewardType: CardRewardType;
  cardRewardPercent?: number;
  pointsPerSpend?: number;
  /** ₹ value per point for the redemption path the user is most likely to take. */
  pointValue?: number;
  /** Absolute ₹ cap on the card-side reward for one transaction (or one cycle, see warningNote). */
  cardRewardCap?: number;
  excluded?: boolean;
  sourceUrl: string;
  lastVerified: string;
  warningNote?: string;
}

export const giftCardPaymentRules: GiftCardPaymentRule[] = [
  // No officially-verified card reward rules at this time.
];

export function findApplicableRule(
  platformId: string,
  cardId: string,
  brand?: string,
  category?: string,
): GiftCardPaymentRule | undefined {
  return giftCardPaymentRules.find((r) => {
    if (r.platformId !== platformId) return false;
    if (r.giftCardBrand && brand && r.giftCardBrand.toLowerCase() !== brand.toLowerCase()) return false;
    if (r.giftCardCategory && category && r.giftCardCategory.toLowerCase() !== category.toLowerCase()) return false;
    return r.eligibleCardIds.includes('*') || r.eligibleCardIds.includes(cardId);
  });
}
