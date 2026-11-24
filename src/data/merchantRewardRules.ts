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
  /** Where the reward lands when it is not the card statement (e.g. a partner wallet). */
  rewardDestination?: string;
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
    lastVerified: '2026-10-10',
    confidence: 'official',
    warningNote: 'Amazon Prime members earn 5% instead of 3%. Gold coins are excluded from these rates. Non-Prime digital products and gift cards earn 2%. Amazon Pay balance loads do not earn.',
    active: true,
  },
  // HDFC Swiggy on Swiggy — 10% on Swiggy Food/Instamart/Dineout only (Genie is a separate merchant),
  // capped ₹1,500/cycle. Min ₹100/txn for any cashback (per HDFC product page).
  {
    ruleId: 'hdfc-swiggy__swiggy',
    cardId: 'hdfc-swiggy',
    merchantId: 'swiggy',
    category: 'dining',
    rewardType: 'cashback',
    cashbackPercent: 10,
    mccBasis: 'merchant_specific',
    cap: { amount: 1500, period: 'statement_cycle', type: 'rupee_value' },
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.hdfc.bank.in/credit-cards/swiggy-hdfc-bank-credit-card',
    lastVerified: '2026-10-10',
    confidence: 'official',
    warningNote: '10% applies on Swiggy Food, Instamart and Dineout in the Swiggy app, minimum ₹249 per transaction since 21 Apr 2026. Capped at ₹1,500 per billing cycle. Swiggy Money wallet, Swiggy Liquor and Swiggy Minis are excluded.',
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
  // Flipkart Axis Bank SuperElite on Flipkart: extra SuperCoins (12/₹100 Plus, max 300
  // per order; 6/₹100 Non-Plus, max 150 per order). The engine computes this in
  // superEliteFlipkartResult because it depends on Plus status and a per-order cap;
  // this record documents the rule and anchors its source evidence. Flipkart only:
  // Myntra and Cleartrip are not treated as Flipkart.
  {
    ruleId: 'axis-flipkart-super-elite__flipkart',
    cardId: 'axis-flipkart-super-elite',
    merchantId: 'flipkart',
    category: 'online',
    rewardType: 'reward_points',
    pointsPerSpend: { points: 6, spendAmount: 100 },
    pointValue: 1,
    mccBasis: 'merchant_specific',
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.axis.bank.in/cards/credit-card/flipkart-axis-bank-super-elite-credit-card',
    lastVerified: '2026-10-11',
    confidence: 'official',
    warningNote: 'Plus members earn 12 extra SuperCoins per ₹100 on Flipkart (max 300 per order); Non-Plus earn 6 (max 150 per order). SuperCoin rupee value is an estimate.',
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
  // HDFC Tata Neu Infinity — 5% NeuCoins on Tata brands via Tata Neu app/website.
  {
    ruleId: 'hdfc-tataneu-infinity__tata-neu',
    cardId: 'hdfc-tata-neu-infinity',
    merchantId: 'tata-neu',
    category: 'online',
    rewardType: 'cashback',
    cashbackPercent: 5,
    mccBasis: 'merchant_specific',
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.tataneu.com/creditcard',
    lastVerified: '2026-05-22',
    confidence: 'official',
    warningNote: '5% NeuCoins only when paying via the Tata Neu app/website on Tata brand partners (Croma, BigBasket, Westside, Tata CLiQ, AirAsia, 1mg, etc.). Direct purchases on partner sites earn the base 1.5%.',
    active: true,
  },
  // HDFC Tata Neu Plus — 1.5% NeuCoins on Tata brands via Tata Neu app/website.
  {
    ruleId: 'hdfc-tataneu-plus__tata-neu',
    cardId: 'hdfc-tata-neu-plus',
    merchantId: 'tata-neu',
    category: 'online',
    rewardType: 'cashback',
    cashbackPercent: 1.5,
    mccBasis: 'merchant_specific',
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.tataneu.com/creditcard',
    lastVerified: '2026-05-22',
    confidence: 'official',
    warningNote: '1.5% NeuCoins on Tata brand purchases via the Tata Neu app/website. Direct purchases on partner sites earn 1%.',
    active: true,
  },
  // IndiGo IDFC FIRST — 5% effective 6E Rewards on goindigo.in / 6E app.
  {
    ruleId: 'indigo-idfc__indigo',
    cardId: 'indigo-idfc',
    merchantId: 'indigo',
    category: 'travel',
    rewardType: 'cashback',
    cashbackPercent: 5,
    mccBasis: 'merchant_specific',
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.idfcfirstbank.com/credit-card/indigo',
    lastVerified: '2026-05-22',
    confidence: 'cross_checked',
    warningNote: 'Accelerated 6E Rewards on IndiGo flight bookings via goindigo.in or the 6E app. OTA bookings earn the base rate. 6E Rewards redeemable only on IndiGo.',
    active: true,
  },
  // HDFC 6E Rewards XL — 3% 6E Rewards on IndiGo direct.
  {
    ruleId: 'hdfc-6e-xl__indigo',
    cardId: 'hdfc-6e-rewards-xl',
    merchantId: 'indigo',
    category: 'travel',
    rewardType: 'cashback',
    cashbackPercent: 3,
    mccBasis: 'merchant_specific',
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.hdfcbank.com/personal/pay/cards/credit-cards/6e-rewards-xl',
    lastVerified: '2026-05-22',
    confidence: 'cross_checked',
    warningNote: '3% 6E Rewards on IndiGo flight bookings via goindigo.in or the 6E app. OTA bookings earn the base rate.',
    active: true,
  },
  // SBI Ola Money — DISCONTINUED (SBI withdrew this card post Dec 23, 2025;
  // existing holders migrated to SimplyCLICK / SimplySAVE). Rule kept for
  // history but disabled so the engine never returns 7% for new lookups.
  {
    ruleId: 'sbi-ola__ola',
    cardId: 'sbi-ola',
    merchantId: 'ola',
    category: 'travel',
    rewardType: 'cashback',
    cashbackPercent: 7,
    mccBasis: 'merchant_specific',
    cap: { amount: 1000, period: 'monthly', type: 'rupee_value' },
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.sbicard.com/en/personal/credit-cards/travel/ola-money-sbi-card.page',
    lastVerified: '2026-07-12',
    confidence: 'cross_checked',
    warningNote: 'DISCONTINUED — SBI Ola Money card was withdrawn post Dec 23, 2025 and holders migrated to SimplyCLICK / SimplySAVE. Retained inactive for historical reference only.',
    active: false,
  },
  // SBI Yatra — accelerated 6 RP/₹100 on Yatra.
  {
    ruleId: 'sbi-yatra__yatra',
    cardId: 'sbi-yatra',
    merchantId: 'yatra',
    category: 'travel',
    rewardType: 'reward_points',
    pointsPerSpend: { points: 6, spendAmount: 100 },
    pointValue: 0.25,
    mccBasis: 'merchant_specific',
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.sbicard.com/en/personal/credit-cards/travel/yatra-sbi-card.page',
    lastVerified: '2026-05-22',
    confidence: 'cross_checked',
    warningNote: 'Accelerated 6 RP/₹100 on Yatra bookings via yatra.com or the Yatra app. Plus complimentary Yatra vouchers worth ₹8,250 on activation.',
    active: true,
  },
  // SBI IRCTC Premier — 10% Value Back as RP on AC1/AC2/AC3 rail bookings via IRCTC.
  {
    ruleId: 'sbi-irctc-premier__irctc',
    cardId: 'sbi-irctc-premier',
    merchantId: 'irctc',
    category: 'travel',
    rewardType: 'reward_points',
    pointsPerSpend: { points: 10, spendAmount: 100 },
    pointValue: 1.0,
    mccBasis: 'merchant_specific',
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.sbicard.com/en/personal/credit-cards/travel/irctc-sbi-card-premier.page',
    lastVerified: '2026-05-22',
    confidence: 'cross_checked',
    warningNote: '10% Value Back as Reward Points (1 RP = ₹1) on AC1/AC2/AC3/EC rail bookings via IRCTC website or Rail Connect app. Non-AC classes earn the base rate.',
    active: true,
  },
  // SBI IRCTC Platinum — 10% Value Back as RP on AC1/AC2/AC3/CC/EC train tickets via IRCTC.
  {
    ruleId: 'sbi-irctc__irctc',
    cardId: 'sbi-irctc',
    merchantId: 'irctc',
    category: 'travel',
    rewardType: 'reward_points',
    pointsPerSpend: { points: 10, spendAmount: 100 },
    pointValue: 1.0,
    mccBasis: 'merchant_specific',
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.sbicard.com/en/personal/credit-cards/travel/irctc-sbi-platinum-card.page',
    lastVerified: '2026-07-12',
    confidence: 'official',
    warningNote: '10% Value Back as Reward Points (1 RP = ₹1) on AC1/AC2/AC3/CC/EC train ticket bookings via the IRCTC website or Rail Connect app. Non-AC classes and non-IRCTC spends earn only the base 1 RP per ₹125 (~0.8%). Points redeemable solely against IRCTC train tickets. Note: the 10% rate applies in off-peak season; SBI reduces it to ~5% during peak periods.',
    active: true,
  },
  // HDFC Marriott Bonvoy — 8 MB points per ₹150 on Marriott direct stays.
  {
    ruleId: 'hdfc-marriott__marriott',
    cardId: 'hdfc-marriott-bonvoy',
    merchantId: 'marriott',
    category: 'travel',
    rewardType: 'reward_points',
    pointsPerSpend: { points: 8, spendAmount: 150 },
    pointValue: 0.50,
    mccBasis: 'merchant_specific',
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.hdfcbank.com/personal/pay/cards/credit-cards/marriott-bonvoy-credit-card',
    lastVerified: '2026-05-22',
    confidence: 'cross_checked',
    warningNote: '8 Marriott Bonvoy points per ₹150 on participating Marriott properties booked direct. OTA bookings earn the base 4 MB/₹150. Realistic MB point value ~₹0.50–0.70.',
    active: true,
  },
  // HDFC Pixel Go — 5% cashback on EaseMyTrip travel bookings.
  {
    ruleId: 'hdfc-pixel-go__easemytrip',
    cardId: 'hdfc-pixel-go',
    merchantId: 'easemytrip',
    category: 'travel',
    rewardType: 'cashback',
    cashbackPercent: 5,
    mccBasis: 'merchant_specific',
    cap: { amount: 1000, period: 'monthly', type: 'rupee_value' },
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.hdfcbank.com/personal/pay/cards/credit-cards/pixel-credit-card',
    lastVerified: '2026-05-22',
    confidence: 'cross_checked',
    warningNote: '5% cashback on travel bookings via easemytrip.com or the EaseMyTrip app. Overall cashback capped at ₹1,000/month.',
    active: true,
  },
  // Axis super.money RuPay — 3% on UPI scans via super.money app,
  // capped at total cashback from other spends in same cycle (min ₹100).
  {
    ruleId: 'axis-supermoney-rupay__supermoney',
    cardId: 'axis-supermoney-rupay',
    merchantId: 'supermoney',
    category: 'upi',
    rewardType: 'cashback',
    cashbackPercent: 3,
    mccBasis: 'merchant_specific',
    cap: { amount: 100, period: 'statement_cycle', type: 'rupee_value' }, // min cap; actual is dynamic
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.axisbank.com/',
    lastVerified: '2026-05-26',
    confidence: 'cross_checked',
    warningNote: '3% cashback on UPI scans via the super.money app, but capped at the total cashback earned from OTHER UPI + non-UPI spends in the same cycle (minimum ₹100). Practical effective rate is 1-2% for most users.',
    active: true,
  },
  // HDFC Millennia — 5% CashBack on 10 specific online partners only.
  // Cap: ₹1,000 CashPoints/cycle (shared with the 1% base bucket).
  // Source: HDFC Millennia FAQ PDF (Apr 2025).
  ...(['amazon', 'flipkart', 'myntra', 'tatacliq', 'bookmyshow', 'sonyliv', 'cultfit'].map((m) => ({
    ruleId: `hdfc-millennia__${m}`,
    cardId: 'hdfc-millennia',
    merchantId: m,
    category: 'online' as const,
    rewardType: 'cashback' as const,
    cashbackPercent: 5,
    mccBasis: 'merchant_specific' as const,
    cap: { amount: 1000, period: 'monthly' as const, type: 'rupee_value' as const },
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning' as const,
    sourceUrl: 'https://www.hdfcbank.com/content/bbp/repositories/723fb80a-2dde-42a3-9793-7ae1be57c87f/?path=%2FPersonal%2FPay%2FCards%2FMillennia+Cards%2FCashBack+Credit+Card%2FMillennia-Credit-Card-FAQs.pdf',
    lastVerified: '2026-05-26',
    confidence: 'official' as const,
    warningNote: '5% CashBack on this partner via Millennia. Capped at ₹1,000 CashPoints/cycle (shared with 1% base bucket).',
    active: true,
  }))),
  {
    ruleId: 'hdfc-millennia__swiggy',
    cardId: 'hdfc-millennia',
    merchantId: 'swiggy',
    category: 'dining',
    rewardType: 'cashback',
    cashbackPercent: 5,
    mccBasis: 'merchant_specific',
    cap: { amount: 1000, period: 'monthly', type: 'rupee_value' },
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.hdfcbank.com/content/bbp/repositories/723fb80a-2dde-42a3-9793-7ae1be57c87f/?path=%2FPersonal%2FPay%2FCards%2FMillennia+Cards%2FCashBack+Credit+Card%2FMillennia-Credit-Card-FAQs.pdf',
    lastVerified: '2026-05-26',
    confidence: 'official',
    warningNote: '5% CashBack on Swiggy via Millennia. Capped at ₹1,000 CashPoints/cycle.',
    active: true,
  },
  {
    ruleId: 'hdfc-millennia__zomato',
    cardId: 'hdfc-millennia',
    merchantId: 'zomato',
    category: 'dining',
    rewardType: 'cashback',
    cashbackPercent: 5,
    mccBasis: 'merchant_specific',
    cap: { amount: 1000, period: 'monthly', type: 'rupee_value' },
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.hdfcbank.com/content/bbp/repositories/723fb80a-2dde-42a3-9793-7ae1be57c87f/?path=%2FPersonal%2FPay%2FCards%2FMillennia+Cards%2FCashBack+Credit+Card%2FMillennia-Credit-Card-FAQs.pdf',
    lastVerified: '2026-05-26',
    confidence: 'official',
    warningNote: '5% CashBack on Zomato via Millennia. Capped at ₹1,000 CashPoints/cycle.',
    active: true,
  },
  {
    ruleId: 'hdfc-millennia__uber',
    cardId: 'hdfc-millennia',
    merchantId: 'uber',
    category: 'travel',
    rewardType: 'cashback',
    cashbackPercent: 5,
    mccBasis: 'merchant_specific',
    cap: { amount: 1000, period: 'monthly', type: 'rupee_value' },
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.hdfcbank.com/content/bbp/repositories/723fb80a-2dde-42a3-9793-7ae1be57c87f/?path=%2FPersonal%2FPay%2FCards%2FMillennia+Cards%2FCashBack+Credit+Card%2FMillennia-Credit-Card-FAQs.pdf',
    lastVerified: '2026-05-26',
    confidence: 'official',
    warningNote: '5% CashBack on Uber via Millennia. Capped at ₹1,000 CashPoints/cycle.',
    active: true,
  },

  // ─── Swiggy BLCK HDFC — 10% on Swiggy app, 5% on 7 listed online merchants ───
  {
    ruleId: 'hdfc-swiggy-blck__swiggy',
    cardId: 'hdfc-swiggy-blck',
    merchantId: 'swiggy',
    category: 'dining',
    rewardType: 'cashback',
    cashbackPercent: 10,
    mccBasis: 'merchant_specific',
    cap: { amount: 1500, period: 'monthly', type: 'rupee_value' },
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.hdfc.bank.in/credit-cards/swiggy-blck-hdfc-bank-credit-card',
    lastVerified: '2026-05-26',
    confidence: 'official',
    warningNote: '10% on Swiggy (Food/Instamart/Dineout) via the Swiggy app, ≥₹249/txn, capped ₹1,500/cycle.',
    active: true,
  },
  ...(['amazon', 'flipkart', 'myntra', 'nykaa', 'ajio', 'cleartrip', 'bookmyshow'].map((m) => ({
    ruleId: `hdfc-swiggy-blck__${m}`,
    cardId: 'hdfc-swiggy-blck',
    merchantId: m,
    category: 'online' as const,
    rewardType: 'cashback' as const,
    cashbackPercent: 5,
    mccBasis: 'merchant_specific' as const,
    cap: { amount: 1500, period: 'monthly' as const, type: 'rupee_value' as const },
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning' as const,
    sourceUrl: 'https://www.hdfc.bank.in/credit-cards/swiggy-blck-hdfc-bank-credit-card',
    lastVerified: '2026-05-26',
    confidence: 'official' as const,
    warningNote: '5% on this partner via Swiggy BLCK, ≥₹100/txn, shared ₹1,500/cycle cap with other 5% online merchants.',
    active: true,
  }))),

  // ─── PhonePe HDFC Ultimo — 5% RP on 7 listed online brands (shared 500 RP/mo) ───
  ...(['amazon', 'flipkart', 'myntra', 'ajio', 'swiggy', 'zomato', 'uber'].map((m) => ({
    ruleId: `hdfc-phonepe-ultimo__${m}`,
    cardId: 'hdfc-phonepe-ultimo',
    merchantId: m,
    category: (['swiggy', 'zomato'].includes(m) ? 'dining' : m === 'uber' ? 'travel' : 'online') as 'online' | 'dining' | 'travel',
    rewardType: 'reward_points' as const,
    pointsPerSpend: { points: 5, spendAmount: 100 },
    pointValue: 1.0,
    mccBasis: 'merchant_specific' as const,
    cap: { amount: 500, period: 'monthly' as const, type: 'reward_points' as const },
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning' as const,
    sourceUrl: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/phonepe-hdfc-bank-ultimo-credit-card/phonepe-hdfc-bank-ultimo-cc-faqs.pdf',
    lastVerified: '2026-07-16',
    confidence: 'official' as const,
    warningNote: '5 RP per ₹100 (5%) on direct spends at this brand via PhonePe Ultimo. Works on both UPI and card number (3DS) transactions and is MCC gated (4121, 4214, 5137, 5262, 5311, 5399, 5691, 5699, 5732, 5811, 5812, 5814). 1 RP = ₹1. Shared 500 RP per month cap across all seven listed brands (Amazon, Flipkart, Myntra, Ajio, Swiggy, Zomato, Uber). Per FAQ v2.1.4.',
    active: true,
  }))),

  // ─── PhonePe HDFC Ultimo — 10 RP per ₹100 on PhonePe in-app spends (shared 1,000 RP/mo) ───
  ...(
    [
      { category: 'utilities' as const, note: 'Recharges and Bills (utility, mobile and DTH recharges, bill payments) via the PhonePe app' },
      { category: 'telecom' as const, note: 'mobile and DTH recharges under Recharges and Bills via the PhonePe app' },
      { category: 'travel' as const, note: 'Travel and Stays (flights, bus, trains and hotels) via the PhonePe app' },
    ].map(({ category, note }) => ({
      ruleId: `hdfc-phonepe-ultimo__phonepe-${category}`,
      cardId: 'hdfc-phonepe-ultimo',
      merchantId: 'phonepe',
      category,
      rewardType: 'reward_points' as const,
      pointsPerSpend: { points: 10, spendAmount: 100 },
      pointValue: 1.0,
      mccBasis: 'merchant_specific' as const,
      cap: { amount: 1000, period: 'monthly' as const, type: 'reward_points' as const },
      paymentChannels: ['in_app' as const],
      requiresKnownMcc: false,
      unknownMccPolicy: 'apply_with_warning' as const,
      sourceUrl: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/phonepe-hdfc-bank-ultimo-credit-card/phonepe-hdfc-bank-ultimo-cc-faqs.pdf',
      lastVerified: '2026-07-16',
      confidence: 'official' as const,
      warningNote: `10 RP per ₹100 (10%, 1 RP = ₹1) on ${note}. The bucket is MCC gated (4111, 4112, 4511, 4722, 4784, 4814, 4899, 4900) and works for both UPI and card number (3DS) transactions initiated inside the PhonePe app. Shared 1,000 RP per month cap across all PhonePe in app categories. Same spends made outside the PhonePe app earn ZERO on this card. Minimum ₹100 per transaction. Overall card earnings capped 2,000 RP per month. Per FAQ v2.1.4.`,
      active: true,
    }))
  ),

  // ─── PhonePe HDFC Uno — 2 RP per ₹100 on PhonePe in-app spends (shared 500 RP/mo) ───
  // Insurance is fully excluded on this card so no insurance rule.
  ...(
    [
      { category: 'utilities' as const, note: 'recharges, utility bills, bill payments and Pincode via the PhonePe app' },
      { category: 'telecom' as const, note: 'mobile / DTH recharges via the PhonePe app' },
      { category: 'travel' as const, note: 'flight and hotel bookings via the PhonePe app' },
    ].map(({ category, note }) => ({
      ruleId: `hdfc-phonepe-uno__phonepe-${category}`,
      cardId: 'hdfc-phonepe-uno',
      merchantId: 'phonepe',
      category,
      rewardType: 'reward_points' as const,
      pointsPerSpend: { points: 2, spendAmount: 100 },
      pointValue: 1.0,
      mccBasis: 'merchant_specific' as const,
      cap: { amount: 500, period: 'monthly' as const, type: 'reward_points' as const },
      paymentChannels: ['in_app' as const],
      requiresKnownMcc: false,
      unknownMccPolicy: 'apply_with_warning' as const,
      sourceUrl: 'https://www.hdfc.bank.in/credit-cards/phonepe-hdfc-bank-uno-credit-card',
      lastVerified: '2026-07-16',
      confidence: 'official' as const,
      warningNote: `2 RP per ₹100 (2%, 1 RP = ₹1) on ${note}. Shared 500 RP per month cap across all PhonePe in-app categories. Same spends made outside the PhonePe app earn ZERO on this card. RuPay only.`,
      active: true,
    }))
  ),

  // ─── PhonePe SBI Card SELECT BLACK — 10 RP per ₹100 on PhonePe in-app spends ───
  // Post July 1 2026: insurance-via-PhonePe capped at 500 RP/month; all other
  // PhonePe in-app spends (recharges, utility bills, bill payments, travel)
  // share a combined 1,500 RP/month cap. 1 RP = ₹1. The schema expresses caps
  // per rule only, so each of the shared-bucket rules carries the 1,500 RP cap
  // and the warningNote makes the shared nature explicit.
  ...(
    [
      { category: 'utilities' as const, note: 'recharges, utility bills, bill payments via the PhonePe app' },
      { category: 'telecom' as const, note: 'mobile / DTH recharges via the PhonePe app' },
      { category: 'travel' as const, note: 'flight and hotel bookings via the PhonePe app' },
    ].map(({ category, note }) => ({
      ruleId: `sbi-phonepe-select-black__phonepe-${category}`,
      cardId: 'sbi-phonepe-select-black',
      merchantId: 'phonepe',
      category,
      rewardType: 'reward_points' as const,
      pointsPerSpend: { points: 10, spendAmount: 100 },
      pointValue: 1.0,
      mccBasis: 'merchant_specific' as const,
      cap: { amount: 1500, period: 'monthly' as const, type: 'reward_points' as const },
      paymentChannels: ['in_app' as const],
      requiresKnownMcc: false,
      unknownMccPolicy: 'apply_with_warning' as const,
      sourceUrl: 'https://www.sbicard.com/en/personal/credit-cards/phonepe-sbi-card-select-black.html',
      lastVerified: '2026-07-16',
      confidence: 'official' as const,
      warningNote: `10% back as Reward Points (10 RP per ₹100, 1 RP = ₹1) on ${note}. From July 1 2026 this shares a combined 1,500 RP per month cap with all other non-insurance PhonePe in-app categories (recharges, utilities, bill payments, travel). Insurance via PhonePe is capped separately at 500 RP per month. The same spends made outside the PhonePe app earn ZERO on this card. Minimum ₹100 per transaction.`,
      active: true,
    }))
  ),
  {
    ruleId: 'sbi-phonepe-select-black__phonepe-insurance',
    cardId: 'sbi-phonepe-select-black',
    merchantId: 'phonepe',
    category: 'insurance',
    rewardType: 'reward_points',
    pointsPerSpend: { points: 10, spendAmount: 100 },
    pointValue: 1.0,
    mccBasis: 'merchant_specific',
    cap: { amount: 500, period: 'monthly', type: 'reward_points' },
    paymentChannels: ['in_app'],
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.sbicard.com/en/personal/credit-cards/phonepe-sbi-card-select-black.html',
    lastVerified: '2026-07-16',
    confidence: 'official',
    warningNote: '10% back as Reward Points (10 RP per ₹100, 1 RP = ₹1) on insurance premiums paid via the PhonePe app. From July 1 2026 insurance-via-PhonePe is capped separately at 500 RP per month (not shared with the 1,500 RP bucket for other PhonePe in-app spends). Insurance paid outside PhonePe earns ZERO on this card. Minimum ₹100 per transaction.',
    active: true,
  },

  // ─── IRCTC HDFC — 5 RP per ₹100 on IRCTC site/Rail Connect app, 1 RP = ₹1 redemption ───
  {
    ruleId: 'hdfc-irctc__irctc',
    cardId: 'hdfc-irctc',
    merchantId: 'irctc',
    category: 'travel',
    rewardType: 'reward_points',
    pointsPerSpend: { points: 5, spendAmount: 100 },
    pointValue: 1.0,
    mccBasis: 'merchant_specific',
    cap: { amount: 1000, period: 'monthly', type: 'reward_points' },
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.hdfc.bank.in/credit-cards/irctc-credit-card',
    lastVerified: '2026-05-26',
    confidence: 'official',
    warningNote: '5 RP per ₹100 (≈5%) on IRCTC ticketing website / Rail Connect app only. 1 RP = ₹1 when redeemed for IRCTC railway bookings (0.30 elsewhere). Capped 1,000 RP/mo accelerated.',
    active: true,
  },

  // ─── HDFC MoneyBack+ — 10X CashPoints (20 CP/₹150 = ~3.33%) at 5 partners ───
  // Shared cap 2,500 CP/mo across the 10X bucket. 1 CP = ₹0.25.
  ...(
    [
      { m: 'amazon', category: 'online' as const },
      { m: 'flipkart', category: 'online' as const },
      { m: 'swiggy', category: 'dining' as const },
      { m: 'bigbasket', category: 'groceries' as const },
      { m: 'reliance-smart', category: 'groceries' as const },
    ].map(({ m, category }) => ({
      ruleId: `hdfc-moneyback-plus__${m}`,
      cardId: 'hdfc-moneyback-plus',
      merchantId: m,
      category,
      rewardType: 'reward_points' as const,
      pointsPerSpend: { points: 20, spendAmount: 150 },
      pointValue: 0.25,
      mccBasis: 'merchant_specific' as const,
      cap: { amount: 2500, period: 'monthly' as const, type: 'reward_points' as const },
      requiresKnownMcc: false,
      unknownMccPolicy: 'apply_with_warning' as const,
      sourceUrl: 'https://www.hdfcbank.com/personal/pay/cards/credit-cards/moneyback-plus',
      lastVerified: '2026-07-12',
      confidence: 'official' as const,
      warningNote: '10X CashPoints (~3.33%) on this partner via HDFC MoneyBack+. Shared 2,500 CP/month cap across the 10X bucket. Other online merchants earn only the 2X base rate (~0.67%).',
      active: true,
    }))
  ),

  // ─── HDFC Freedom — 10X CashPoints (10 CP/₹150 = ~1%) at 5 partners ───
  // Base 1 CP/₹150 (~0.1%). 1 CP = ₹0.15.
  ...(
    [
      { m: 'bigbasket', category: 'groceries' as const },
      { m: 'bookmyshow', category: 'online' as const },
      { m: 'swiggy', category: 'dining' as const },
      { m: 'uber', category: 'travel' as const },
      { m: 'oyo', category: 'travel' as const },
    ].map(({ m, category }) => ({
      ruleId: `hdfc-freedom__${m}`,
      cardId: 'hdfc-freedom',
      merchantId: m,
      category,
      rewardType: 'reward_points' as const,
      pointsPerSpend: { points: 10, spendAmount: 150 },
      pointValue: 0.15,
      mccBasis: 'merchant_specific' as const,
      requiresKnownMcc: false,
      unknownMccPolicy: 'apply_with_warning' as const,
      sourceUrl: 'https://www.hdfcbank.com/personal/pay/cards/credit-cards/freedom-credit-card',
      lastVerified: '2026-07-12',
      confidence: 'official' as const,
      warningNote: '10X CashPoints (~1%) on this partner via HDFC Freedom. Other merchants earn only the 1 CP/₹150 base rate (~0.1%). 1 CP ≈ ₹0.15 for statement credit.',
      active: true,
    }))
  ),

  // ─── Jupiter Edge+ — 10% (as Jewels) at 10 listed shopping brands ───
  // Category-level cap: ₹2,000/month. Per-merchant sub-cap: ₹600/month.
  // Per-txn cap: ₹200. From Jun 1 2026 statement credit devalues to ₹0.14/Jewel.
  ...(
    [
      { m: 'amazon', category: 'online' as const },
      { m: 'flipkart', category: 'online' as const },
      { m: 'myntra', category: 'online' as const },
      { m: 'tatacliq', category: 'online' as const },
      { m: 'ajio', category: 'online' as const },
      { m: 'nykaa', category: 'online' as const },
      { m: 'croma', category: 'electronics' as const },
      { m: 'reliance-digital', category: 'electronics' as const },
    ].map(({ m, category }) => ({
      ruleId: `jupiter-edge-plus__${m}`,
      cardId: 'jupiter-edge-plus',
      merchantId: m,
      category,
      rewardType: 'cashback' as const,
      cashbackPercent: 10,
      mccBasis: 'merchant_specific' as const,
      cap: { amount: 600, period: 'monthly' as const, type: 'rupee_value' as const },
      requiresKnownMcc: false,
      unknownMccPolicy: 'apply_with_warning' as const,
      sourceUrl: 'https://jupiter.money/edge-plus/',
      lastVerified: '2026-07-12',
      confidence: 'official' as const,
      warningNote: '10% (as Jupiter Jewels) on this partner. Per-merchant cap ₹600/month; shopping-bucket category cap ₹2,000/month; per-txn cap ₹200. From Jun 1 2026, statement-credit redemption devalued to ₹0.14/Jewel (vouchers/gold/Jupiter Flights still ₹0.20/Jewel).',
      active: true,
    }))
  ),
  // Jupiter Edge+ travel — 5% at 4 listed OTAs, ₹1,000/mo cap.
  ...(
    ['makemytrip-hotels', 'makemytrip-flights', 'easemytrip', 'cleartrip'].map((m) => ({
      ruleId: `jupiter-edge-plus__${m}`,
      cardId: 'jupiter-edge-plus',
      merchantId: m,
      category: 'travel' as const,
      rewardType: 'cashback' as const,
      cashbackPercent: 5,
      mccBasis: 'merchant_specific' as const,
      cap: { amount: 1000, period: 'monthly' as const, type: 'rupee_value' as const },
      requiresKnownMcc: false,
      unknownMccPolicy: 'apply_with_warning' as const,
      sourceUrl: 'https://jupiter.money/edge-plus/',
      lastVerified: '2026-07-12',
      confidence: 'official' as const,
      warningNote: '5% (as Jupiter Jewels) on this OTA via Jupiter Edge+. Travel bucket capped ₹1,000/month. Jupiter Flights (in-app) earns 7% instead — not modeled per-merchant.',
      active: true,
    }))
  ),

  // ─── Axis Samsung Infinite — 10% on Samsung Shop only, ₹5,000 min txn ───
  {
    ruleId: 'axis-samsung__samsung-shop',
    cardId: 'axis-samsung',
    merchantId: 'samsung-shop',
    category: 'electronics',
    rewardType: 'cashback',
    cashbackPercent: 10,
    mccBasis: 'merchant_specific',
    cap: { amount: 2500, period: 'monthly', type: 'rupee_value' },
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.axisbank.com/retail/cards/credit-card/samsung-axis-bank-credit-card',
    lastVerified: '2026-07-12',
    confidence: 'official',
    warningNote: '10% cashback (as Samsung Rewards Points, 1 SRP = ₹1) ONLY on Samsung.com / Samsung Shop app / Samsung Exclusive Stores. Requires minimum ₹5,000 per transaction. Capped ₹2,500/month. Points redeemable solely on Samsung.com. Samsung products bought via Amazon/Flipkart/Croma do NOT qualify.',
    active: true,
  },

  // ─── ICICI Amazon Pay — mirror the Amazon rule for the 'travel' category ───
  // (Amazon Pay flight/hotel bookings) so the removal of categoryRates.travel
  // still surfaces 3% non-Prime for travel booked via Amazon Pay. Prime uplift
  // is handled by resolvePreferenceOverride.
  {
    ruleId: 'icici-amazonpay__amazon-travel',
    cardId: 'icici-amazon-pay',
    merchantId: 'amazon',
    category: 'travel',
    rewardType: 'cashback',
    cashbackPercent: 3,
    mccBasis: 'merchant_specific',
    excludedPaymentChannels: ['wallet'],
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.icicibank.com/about-us/news-room/2025/amazon-pay-and-icici-bank-renew-partnership-enhance-indias-most-adopted-co-branded-credit-card',
    lastVerified: '2026-10-11',
    confidence: 'official',
    warningNote: 'Flights and hotels booked through Amazon Pay earn 3%, or 5% for Prime members, with no cap (ICICI announcement, effective 11 Oct 2025). Credited to Amazon Pay balance. Travel booked outside Amazon earns the outside-Amazon rate.',
    active: true,
  },

  // ─── Axis Airtel — post Apr 12 2026 devaluation: 10% value-back on Zomato ───
  // and Blinkit, credited to the PARTNER'S WALLET (not statement), capped
  // ₹200/partner/month, ecom payments only, min order ₹499.
  {
    ruleId: 'axis-airtel__zomato',
    cardId: 'axis-airtel',
    merchantId: 'zomato',
    category: 'dining',
    rewardType: 'cashback',
    cashbackPercent: 10,
    mccBasis: 'merchant_specific',
    cap: { amount: 200, period: 'monthly', type: 'rupee_value' },
    paymentChannels: ['online', 'in_app'],
    excludedPaymentChannels: ['upi'],
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.axis.bank.in/cards/credit-card/airtel-axis-bank-credit-card',
    lastVerified: '2026-10-10',
    confidence: 'official',
    rewardDestination: 'Zomato wallet',
    warningNote: '10% value-back credited to your ZOMATO WALLET (not the card statement), capped ₹200/month, minimum order ₹499, ecom payment mode only. Not valid on wallet loads or gift cards.',
    active: true,
  },
  {
    ruleId: 'axis-airtel__blinkit',
    cardId: 'axis-airtel',
    merchantId: 'blinkit',
    category: 'groceries',
    rewardType: 'cashback',
    cashbackPercent: 10,
    mccBasis: 'merchant_specific',
    cap: { amount: 200, period: 'monthly', type: 'rupee_value' },
    paymentChannels: ['online', 'in_app'],
    excludedPaymentChannels: ['upi'],
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.axis.bank.in/cards/credit-card/airtel-axis-bank-credit-card',
    lastVerified: '2026-10-10',
    confidence: 'official',
    rewardDestination: 'Blinkit wallet',
    warningNote: '10% value-back credited to your BLINKIT WALLET (not the card statement), capped ₹200/month, minimum order ₹499, ecom payment mode only. Not valid on wallet loads or gift cards.',
    active: true,
  },
  {
    ruleId: 'axis-airtel__district',
    cardId: 'axis-airtel',
    merchantId: 'district',
    category: 'entertainment',
    rewardType: 'cashback',
    cashbackPercent: 10,
    mccBasis: 'merchant_specific',
    cap: { amount: 200, period: 'monthly', type: 'rupee_value' },
    paymentChannels: ['online', 'in_app'],
    excludedPaymentChannels: ['upi'],
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.axisbank.com/docs/default-source/default-document-library/credit-cards/terms-and-conditions-for-cashback-for-airtel-axis-bank-credit-card.pdf',
    lastVerified: '2026-10-10',
    confidence: 'official',
    rewardDestination: 'District wallet',
    warningNote: '10% value-back on District Movies bookings in the District app or website, credited to your DISTRICT WALLET (not the card statement), capped ₹200/month, online card payment only. UPI is not eligible.',
    active: true,
  },
  // Apollo SBI Card SELECT on Apollo 24|7 / Apollo Pharmacy. The 10X rate is
  // merchant specific, so it is modelled here rather than as a blanket
  // 'pharmacy' category rate (which would wrongly pay 10X at any chemist).
  // 1 RP = ₹1 Apollo Health Credit, redeemable only inside the Apollo ecosystem.
  {
    ruleId: 'sbi-apollo__apollo-pharmacy',
    cardId: 'sbi-apollo',
    merchantId: 'apollo-pharmacy',
    category: 'pharmacy',
    rewardType: 'reward_points',
    pointsPerSpend: { points: 10, spendAmount: 100 },
    pointValue: 1.0,
    mccBasis: 'merchant_specific',
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.sbicard.com/en/personal/credit-cards/apollo-sbi-card-select.html',
    lastVerified: '2026-05-26',
    confidence: 'official',
    warningNote: 'Points are Apollo Health Credits, redeemable only at Apollo 24|7, Apollo Pharmacy and Apollo Hospitals. They cannot be taken as statement credit, vouchers or cash.',
    active: true,
  },
  // Eternal SBI Card preferred partners. Source: official "Preferred Partners for Eternal SBI
  // Credit Card" PDF on sbicard.com (verified 24 Nov 2026): 5% cashback on Uber, Urban Company
  // and Apollo, up to ₹1,000 in a statement cycle (shared across partners; the engine applies
  // the cap per merchant rule, so cross-merchant sharing is noted but not enforced).
  // No cashback on transactions under ₹100. ixigo gets 4% instant discount with code IXIGOSBI
  // plus 1% cashback instead of the 5% rate.
  {
    ruleId: 'sbi-eternal__uber',
    cardId: 'sbi-eternal',
    merchantId: 'uber',
    category: 'travel',
    rewardType: 'cashback',
    cashbackPercent: 5,
    mccBasis: 'merchant_specific',
    cap: { amount: 1000, period: 'statement_cycle', type: 'rupee_value' },
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.sbicard.com/sbi-card-en/assets/docs/pdf/eternal-sbi-card/Eternal-Card-Cashback-Preferred-Partners.pdf',
    lastVerified: '2026-11-24',
    confidence: 'official',
    warningNote: '5% cashback on Uber, capped ₹1,000 per statement cycle shared across the preferred partners (Uber, Urban Company, Apollo). No cashback on transactions under ₹100. Cashback depends on the partner providing eligible Merchant IDs to SBI Card.',
    active: true,
  },
  {
    ruleId: 'sbi-eternal__urban-company',
    cardId: 'sbi-eternal',
    merchantId: 'urban-company',
    category: 'other',
    rewardType: 'cashback',
    cashbackPercent: 5,
    mccBasis: 'merchant_specific',
    cap: { amount: 1000, period: 'statement_cycle', type: 'rupee_value' },
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.sbicard.com/sbi-card-en/assets/docs/pdf/eternal-sbi-card/Eternal-Card-Cashback-Preferred-Partners.pdf',
    lastVerified: '2026-11-24',
    confidence: 'official',
    warningNote: '5% cashback on Urban Company, capped ₹1,000 per statement cycle shared across the preferred partners (Uber, Urban Company, Apollo). No cashback on transactions under ₹100. Cashback depends on the partner providing eligible Merchant IDs to SBI Card.',
    active: true,
  },
  {
    ruleId: 'sbi-eternal__apollo-pharmacy',
    cardId: 'sbi-eternal',
    merchantId: 'apollo-pharmacy',
    category: 'pharmacy',
    rewardType: 'cashback',
    cashbackPercent: 5,
    mccBasis: 'merchant_specific',
    cap: { amount: 1000, period: 'statement_cycle', type: 'rupee_value' },
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.sbicard.com/sbi-card-en/assets/docs/pdf/eternal-sbi-card/Eternal-Card-Cashback-Preferred-Partners.pdf',
    lastVerified: '2026-11-24',
    confidence: 'official',
    warningNote: '5% cashback on Apollo (Apollo 24|7 / Apollo Pharmacy), capped ₹1,000 per statement cycle shared across the preferred partners (Uber, Urban Company, Apollo). No cashback on transactions under ₹100. Cashback depends on the partner providing eligible Merchant IDs to SBI Card.',
    active: true,
  },
  {
    ruleId: 'sbi-eternal__ixigo',
    cardId: 'sbi-eternal',
    merchantId: 'ixigo',
    category: 'travel',
    rewardType: 'cashback',
    cashbackPercent: 1,
    mccBasis: 'merchant_specific',
    requiresKnownMcc: false,
    unknownMccPolicy: 'apply_with_warning',
    sourceUrl: 'https://www.sbicard.com/sbi-card-en/assets/docs/pdf/eternal-sbi-card/Eternal-Card-Cashback-Preferred-Partners.pdf',
    lastVerified: '2026-11-24',
    confidence: 'official',
    warningNote: 'ixigo earns 1% cashback as statement credit, not the 5% preferred-partner rate. A separate 4% instant discount on flight and hotel bookings with coupon code IXIGOSBI is an instant discount and is not included in the reward figure.',
    active: true,
  },
];

export function getActiveRules(): MerchantRewardRule[] {
  return merchantRewardRules.filter((r) => r.active);
}
