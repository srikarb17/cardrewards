// ────────────────────────────────────────────────────────────────
//  Merchant-specific reward rules
//
//  These rules override card.categoryRates when a verified
//  merchant-specific rate is known. Only add rules that are
//  explicitly source-backed in cards.ts / official issuer terms.
//
//  When in doubt, leave it OUT — the resolver will fall back to
//  category/default reward logic, which is safer than guessing.
// ────────────────────────────────────────────────────────────────

export type MerchantRewardRule = {
  ruleId: string;
  cardId: string;
  merchantId?: string;
  sourceId?: string;
  category: string;
  rewardType: 'cashback' | 'reward_points' | 'excluded';
  cashbackPercent?: number;
  pointsPerSpend?: {
    points: number;
    spendAmount: number;
  };
  pointValue?: number;
  mccBasis:
    | 'merchant_specific'
    | 'mcc_specific'
    | 'source_specific'
    | 'issuer_category';
  applicableMccs?: string[];
  excludedMccs?: string[];
  paymentChannels?: Array<
    'online' | 'pos' | 'in_app' | 'issuer_portal' | 'wallet' | 'upi' | 'unknown'
  >;
  excludedPaymentChannels?: Array<
    'wallet' | 'upi' | 'cash' | 'emi' | 'unknown'
  >;
  cap?: {
    amount: number;
    period: 'monthly' | 'quarterly' | 'yearly' | 'statement_cycle';
    type: 'rupee_value' | 'reward_points' | 'transaction_amount';
  };
  requiresKnownMcc: boolean;
  unknownMccPolicy:
    | 'do_not_apply'
    | 'apply_with_warning'
    | 'fallback_to_category';
  sourceUrl: string;
  lastVerified: string;
  confidence: 'official' | 'cross_checked' | 'needs_verification';
  warningNote?: string;
  active: boolean;
};

export const merchantRewardRules: MerchantRewardRule[] = [
  // Amazon Pay ICICI on Amazon — 3% non-Prime baseline (Prime tier requires
  // Prime membership signal which we don't have, so we model the safer floor).
  {
    ruleId: 'icici-amazonpay__amazon',
    cardId: 'icici-amazon-pay',
    merchantId: 'amazon',
    category: 'online',
    rewardType: 'cashback',
    cashbackPercent: 3,
    mccBasis: 'merchant_specific',
    excludedPaymentChannels: ['wallet'],
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.icicibank.com/personal-banking/cards/credit-card/amazon-pay-credit-card',
    lastVerified: '2026-05-03',
    confidence: 'official',
    warningNote: 'Amazon Prime members earn 5% instead of 3%. Amazon Pay balance loads, gift cards / vouchers do not earn cashback.',
    active: true,
  },
  // HDFC Swiggy on Swiggy — 10% across Swiggy Food/Instamart/Dineout/Genie,
  // capped at ₹1,500/cycle.
  {
    ruleId: 'hdfc-swiggy__swiggy',
    cardId: 'hdfc-swiggy',
    merchantId: 'swiggy',
    category: 'dining',
    rewardType: 'cashback',
    cashbackPercent: 10,
    mccBasis: 'merchant_specific',
    cap: { amount: 1500, period: 'monthly', type: 'rupee_value' },
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.hdfcbank.com/personal/pay/cards/credit-cards/swiggy-credit-card',
    lastVerified: '2026-04-30',
    confidence: 'official',
    warningNote: '10% applies on Swiggy Food, Instamart, Dineout and Genie. Capped at ₹1,500 / billing cycle.',
    active: true,
  },
  // Axis Flipkart on Flipkart — 5% cashback, capped at ₹4,000/quarter.
  {
    ruleId: 'axis-flipkart__flipkart',
    cardId: 'axis-flipkart',
    merchantId: 'flipkart',
    category: 'online',
    rewardType: 'cashback',
    cashbackPercent: 5,
    mccBasis: 'merchant_specific',
    cap: { amount: 4000, period: 'quarterly', type: 'rupee_value' },
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.axisbank.com/retail/cards/credit-card/flipkart-credit-card',
    lastVerified: '2026-04-30',
    confidence: 'official',
    warningNote: 'Cashback excludes wallet loads, gift cards, EMI, fuel, rent, utilities, insurance and a few other MCCs.',
    active: true,
  },
  // ICICI MakeMyTrip card on MMT app — 6% myCash on hotels, 3% on flights.
  // Split across two merchant entries so the resolver can return the correct
  // rate per booking type. myCash is redeemable only on MakeMyTrip.
  {
    ruleId: 'icici-makemytrip__mmt-hotels',
    cardId: 'icici-makemytrip',
    merchantId: 'makemytrip-hotels',
    category: 'travel',
    rewardType: 'cashback',
    cashbackPercent: 6,
    mccBasis: 'merchant_specific',
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.icicibank.com/personal-banking/cards/credit-card/makemytrip-icici-bank-credit-card',
    lastVerified: '2026-05-21',
    confidence: 'official',
    warningNote: '6% MMT myCash on hotel bookings via the MakeMyTrip app/website. myCash is redeemable only on MakeMyTrip.',
    active: true,
  },
  {
    ruleId: 'icici-makemytrip__mmt-flights',
    cardId: 'icici-makemytrip',
    merchantId: 'makemytrip-flights',
    category: 'travel',
    rewardType: 'cashback',
    cashbackPercent: 3,
    mccBasis: 'merchant_specific',
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.icicibank.com/personal-banking/cards/credit-card/makemytrip-icici-bank-credit-card',
    lastVerified: '2026-05-21',
    confidence: 'official',
    warningNote: '3% MMT myCash on flight bookings via the MakeMyTrip app/website. myCash is redeemable only on MakeMyTrip.',
    active: true,
  },
];

export function getActiveRules(): MerchantRewardRule[] {
  return merchantRewardRules.filter((r) => r.active);
}
