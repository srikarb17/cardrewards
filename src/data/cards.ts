export type CardType = 'cashback' | 'rewards' | 'travel';

export interface Milestone {
  spendRequired: number;
  benefit: number;
  period: 'monthly' | 'quarterly' | 'yearly';
  note?: string;
}

// Per-category cap (e.g. "insurance: 10,000 RP/month", "Swiggy 10%: ₹1,500/cycle").
// `unit` says whether `cap` is a count of points/coins or a rupee amount.
export interface CategoryCap {
  category: string;
  cap: number;
  period: 'monthly' | 'quarterly' | 'yearly';
  unit: 'points' | 'rupees';
  note?: string;
  // Issuer-defined reset period. Omitted = not yet verified; UI says so instead of guessing.
  periodBasis?: CapPeriodBasis;
  // Dynamic cap: cap = this multiple × base cashback earned in the same period
  // (e.g. Airtel Axis since Apr 12 2026). When set, `cap` is ignored for exact math.
  dynamicMultipleOfBaseCashback?: number;
}

export type CapPeriodBasis =
  | 'statement_cycle'
  | 'calendar_month'
  | 'calendar_quarter'
  | 'cardmember_year'
  | 'calendar_year';

export interface CreditCard {
  id: string;
  name: string;
  issuer: string;
  type: CardType;
  annualFee: number;
  categoryRates: Record<string, number>;
  defaultRate: number;
  cashbackCap?: number;
  cashbackSubCaps?: { bucket: 'online' | 'offline' | 'accelerated' | 'base'; cap: number; period: 'monthly' }[];
  pointConversion?: number;
  travelConversion?: number;
  spendRatio?: number;
  excludedCategories?: string[];
  milestone?: Milestone;
  milestones?: Milestone[];          // multi-tier milestones; voucher-only benefits use 0 and a note
  categoryCaps?: CategoryCap[];      // per-category monthly/quarterly caps (e.g. HDFC insurance 10k RP/mo)
  needsLiveMITCFetch?: boolean;      // dataset flagged as stale; do not show as market recommendation
  discontinued?: boolean;            // card has been withdrawn / migrated; exclude from recommendations
  warningNote?: string;              // optional text the UI surfaces alongside the card
  lastVerified?: string;             // ISO date string e.g. '2026-04-01'
  sourceUrl?: string;                // official issuer page / MITC PDF that backs the data
  rewardCurrencyNote?: string;       // shown in RedeemFlow for cashback-typed cards whose "cashback" is actually locked to a program currency (NeuCoins, Fuel Points, First Citizen, Samsung Rewards, Ola Money, digital gold)
  feeWaiver?: { spendRequired: number; period: 'yearly' }; // annual fee reversed when routed spend crosses threshold; only populated where the issuer explicitly publishes a numeric annual-spend waiver.
  wholesaleVerified?: boolean;       // true = issuer T&C confirms base rate earn on MCC 5300 wholesale; UI shows a reassuring badge instead of the generic wholesale warning.
  // Progressive (not retroactive) calendar-month spend tier for points cards: spend up to
  // thresholdSpend earns the normal rate, only the excess earns at spendPerPoint (₹ per point).
  monthlySpendTier?: { thresholdSpend: number; spendPerPoint: number; note?: string };
  // Issuer-defined reset period for cashbackCap / cashbackSubCaps. Omitted = not verified.
  capPeriodBasis?: CapPeriodBasis;
  // Progressive online cashback slabs on eligible online spend in the period
  // (upTo = cumulative spend ceiling for the slab, null = no ceiling).
  onlineCashbackSlabs?: { upTo: number | null; rate: number }[];
  // Optional, unsaved context the Spend page may ask for to make the result exact.
  contextInput?: { kind: 'prior_spend' | 'base_cashback'; label: string; helper: string };
}

export const categories = [
  'online', 'groceries', 'dining', 'travel', 'utilities',
  'insurance', 'rent', 'upi', 'fuel', 'entertainment',
  'fashion', 'electronics', 'pharmacy', 'education', 'government',
  'telecom', 'departmental_stores', 'international', 'wholesale', 'other'
] as const;

export type Category = typeof categories[number];

export const categoryLabels: Record<Category, string> = {
  online: 'Online Shopping',
  groceries: 'Groceries',
  dining: 'Dining',
  travel: 'Travel',
  utilities: 'Utilities',
  insurance: 'Insurance',
  rent: 'Rent',
  upi: 'UPI',
  fuel: 'Fuel',
  entertainment: 'Entertainment',
  fashion: 'Fashion',
  electronics: 'Electronics',
  pharmacy: 'Pharmacy',
  education: 'Education',
  government: 'Government',
  telecom: 'Telecom',
  departmental_stores: 'Dept. Stores',
  international: 'International',
  wholesale: 'Wholesale / B2B',
  other: 'Other / Offline',
};


// ============================================================
//  COMPREHENSIVE INDIAN CREDIT CARD DATABASE
//
//  SCHEMA CONVENTION (do NOT change without updating rewardEngine.ts):
//    • Cashback cards (type: 'cashback')
//        defaultRate / categoryRates  =  cashback PERCENTAGE (e.g. 5 = 5%).
//    • Rewards & Travel cards (type: 'rewards' | 'travel')
//        defaultRate / categoryRates  =  ₹ SPENT PER 1 POINT (spend_ratio).
//        i.e. points earned = amount / defaultRate.
//        pointConversion / travelConversion  =  ₹ value of 1 point.
//
//  This is NOT "points per ₹100". An external audit pass once misread it
//  that way and tried to globally rewrite all defaultRate values; the
//  resulting numbers would have inflated yields by ~5×. Keep this header
//  intact when exporting CSVs for third-party verification.
// ============================================================

export const allCards: CreditCard[] = [
  // ────────────────────── HDFC BANK ──────────────────────
  // HDFC Infinia: 5 RP per ₹150 = 1 RP per ₹30. ₹0.50/pt general, ₹1.00/pt travel.
  // Effective: 3.33% travel, 1.67% general.
  // Per official HDFC page (verified 2026-04-30): "Earn 5 RP on every ₹150 retail spends INCLUDING Insurance, Utilities and Education."
  // Education therefore removed from exclusions. Caps on insurance/utilities/telecom/groceries retained per MITC.
  {
    id: 'hdfc-infinia',
    wholesaleVerified: true,
    name: 'HDFC Infinia',
    issuer: 'HDFC',
    type: 'rewards',
    annualFee: 10000,
    categoryRates: {},
    defaultRate: 30,
    pointConversion: 0.50,
    travelConversion: 1.00,
    excludedCategories: ['rent', 'government', 'fuel'],
    categoryCaps: [
      { category: 'insurance', cap: 10000, period: 'monthly', unit: 'points' },
      { category: 'utilities', cap: 2000, period: 'monthly', unit: 'points' },
      { category: 'telecom', cap: 2000, period: 'monthly', unit: 'points' },
      { category: 'groceries', cap: 2000, period: 'monthly', unit: 'points' },
    ],
    feeWaiver: { spendRequired: 800000, period: 'yearly' },
    warningNote: 'Per HDFC MITC version 4.10 (updated 18 September 2026): annual fee ₹10,000, reversed on ₹8 lakh annual spend. Points accrue in multiples of ₹150; residual amounts do not earn. Insurance capped at 10,000 RP/month, utilities, telecom and groceries at 2,000 RP/month each. Rent, government, e-wallet loads, EasyEMI and online skill-based gaming earn nothing. UPI-mode purchases earn a maximum of 500 points per calendar month. Maximum 2,00,000 RP per statement cycle; flight and hotel redemption capped at 1,50,000 RP per calendar month and points can cover at most 70% of a booking.',
    sourceUrl: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/personal-mitc/mitc-in-english.pdf',
    lastVerified: '2026-09-21',
  },
  {
    id: 'hdfc-infinia-metal',
    name: 'HDFC Infinia Metal',
    issuer: 'HDFC',
    type: 'rewards',
    annualFee: 12500,
    categoryRates: {},
    defaultRate: 30,
    pointConversion: 0.50,
    travelConversion: 1.00,
    excludedCategories: ['rent', 'government', 'fuel'],
    categoryCaps: [
      { category: 'insurance', cap: 10000, period: 'monthly', unit: 'points' },
      { category: 'utilities', cap: 2000, period: 'monthly', unit: 'points' },
      { category: 'telecom', cap: 2000, period: 'monthly', unit: 'points' },
      { category: 'groceries', cap: 2000, period: 'monthly', unit: 'points' },
    ],
    feeWaiver: { spendRequired: 1000000, period: 'yearly' },
    warningNote: 'Per HDFC MITC version 4.10 (updated 18 September 2026): annual fee ₹12,500 for the Metal Edition, reversed on ₹10 lakh annual spend. Points accrue in multiples of ₹150; residual amounts do not earn. Insurance capped at 10,000 RP/month, utilities, telecom and groceries at 2,000 RP/month each. Rent, government, e-wallet loads, EasyEMI and online skill-based gaming earn nothing. UPI-mode purchases earn a maximum of 500 points per calendar month. Maximum 2,00,000 RP per statement cycle; flight and hotel redemption capped at 1,50,000 RP per calendar month and points can cover at most 70% of a booking.',
    sourceUrl: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/personal-mitc/mitc-in-english.pdf',
    lastVerified: '2026-09-21',
  },
  // HDFC Diners Black / Black Metal. Insurance cap 5k RP/mo per HDFC MITC.
  {
    id: 'hdfc-diners-black',
    wholesaleVerified: true,
    name: 'HDFC Diners Club Black',
    issuer: 'HDFC',
    type: 'rewards',
    annualFee: 10000,
    categoryRates: {},
    defaultRate: 30,
    pointConversion: 0.50,
    travelConversion: 1.00,
    excludedCategories: ['rent', 'upi', 'government', 'fuel'],
    categoryCaps: [
      { category: 'insurance', cap: 5000, period: 'monthly', unit: 'points' },
      { category: 'utilities', cap: 2000, period: 'monthly', unit: 'points' },
      { category: 'telecom', cap: 2000, period: 'monthly', unit: 'points' },
      { category: 'groceries', cap: 2000, period: 'monthly', unit: 'points' },
    ],
    milestone: { spendRequired: 400000, benefit: 10000, period: 'quarterly' }, // v3 audit: corrected from ₹8L (HDFC current MITC: 10k RP @ ₹4L/quarter)
    feeWaiver: { spendRequired: 500000, period: 'yearly' },
    warningNote: 'Per HDFC MITC version 4.10 (updated 18 September 2026): annual fee reversed on ₹5 lakh annual spend. Points accrue in multiples of ₹150; residual amounts do not earn. Insurance capped at 5,000 RP/month, utilities, telecom and groceries at 2,000 RP/month each. Rent, government, e-wallet loads, EasyEMI and online skill-based gaming earn nothing. Education spends do earn on this card. Maximum 75,000 RP per statement cycle; flight and hotel redemption capped at 75,000 RP per calendar month and points can cover at most 70% of a booking.',
    sourceUrl: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/personal-mitc/mitc-in-english.pdf',
    lastVerified: '2026-09-21',
  },
  {
    id: 'hdfc-diners-black-metal',
    name: 'HDFC Diners Club Black Metal',
    issuer: 'HDFC',
    type: 'rewards',
    annualFee: 10000,
    categoryRates: {},
    defaultRate: 30,
    pointConversion: 0.50,
    travelConversion: 1.00,
    excludedCategories: ['rent', 'upi', 'government', 'fuel'],
    categoryCaps: [
      { category: 'insurance', cap: 5000, period: 'monthly', unit: 'points' },
      { category: 'utilities', cap: 2000, period: 'monthly', unit: 'points' },
      { category: 'telecom', cap: 2000, period: 'monthly', unit: 'points' },
      { category: 'groceries', cap: 2000, period: 'monthly', unit: 'points' },
    ],
    milestone: { spendRequired: 400000, benefit: 10000, period: 'quarterly' }, // v3 audit: corrected from ₹8L (HDFC current MITC: 10k RP @ ₹4L/quarter)
    feeWaiver: { spendRequired: 800000, period: 'yearly' },
    warningNote: 'Per HDFC MITC version 4.10 (updated 18 September 2026): annual fee reversed on ₹8 lakh annual spend. No fuel surcharge waiver on this variant. Points accrue in multiples of ₹150; residual amounts do not earn. Insurance capped at 5,000 RP/month, utilities, telecom and groceries at 2,000 RP/month each. Rent, government, e-wallet loads, EasyEMI and online skill-based gaming earn nothing. Education spends do earn on this card. Maximum 75,000 RP per statement cycle; flight and hotel redemption capped at 75,000 RP per calendar month and points can cover at most 70% of a booking.',
    sourceUrl: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/personal-mitc/mitc-in-english.pdf',
    lastVerified: '2026-09-21',
  },
  // HDFC Diners Privilege: 4 RP per ₹150 = 1 RP per ₹37.5. ~2.13% value-back.
  {
    id: 'hdfc-diners-privilege',
    name: 'HDFC Diners Club Privilege',
    issuer: 'HDFC',
    type: 'rewards',
    annualFee: 1000,
    categoryRates: {},
    defaultRate: 50, // 4 RP/₹200 (revised May 15 2026)
    pointConversion: 0.30,
    travelConversion: 0.50,
    excludedCategories: ['rent', 'insurance', 'upi', 'government', 'fuel'],
    categoryCaps: [
      // v3 audit: HDFC MITC caps for select categories (insurance is excluded above; cap kept for documentation if exclusion is ever lifted)
      { category: 'utilities', cap: 2000, period: 'monthly', unit: 'points' },
      { category: 'telecom', cap: 2000, period: 'monthly', unit: 'points' },
      { category: 'groceries', cap: 2000, period: 'monthly', unit: 'points' },
    ],
    feeWaiver: { spendRequired: 300000, period: 'yearly' },
    warningNote: 'Base rate revised May 15, 2026: 4 RP per ₹200 (was 4 RP per ₹150). Lounge access from July 2026: 3 visits/quarter (2 domestic + 1 international) only if ₹60,000+ spent in previous calendar quarter. Per HDFC MITC version 4.10 (updated 18 September 2026): annual fee ₹1,000, reversed on ₹3 lakh annual spend, no fuel surcharge waiver. Utilities, telecom and groceries capped at 2,000 RP/month each. Rent, government, e-wallet loads and EasyEMI earn nothing. Maximum 50,000 RP per statement cycle; flight and hotel redemption capped at 50,000 RP per calendar month.',
    sourceUrl: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/personal-mitc/mitc-in-english.pdf',
    lastVerified: '2026-09-21',
  },
  // HDFC Regalia: 4 RP per ₹150. ChatGPT: pointConversion 0.30→0.20 per Nov-2025 cashback redemption update.
  // Multi-tier annual milestones (₹5L → 10k RP, ₹8L → 15k RP).
  {
    id: 'hdfc-regalia',
    name: 'HDFC Regalia',
    issuer: 'HDFC',
    type: 'rewards',
    annualFee: 2500,
    categoryRates: {},
    defaultRate: 37.5,
    pointConversion: 0.15, // MITC v4.10: cashback redemption 15 paise per point for Regalia class from 1 Nov 2025
    travelConversion: 0.50,
    excludedCategories: ['rent', 'upi', 'fuel'], // ChatGPT: insurance is capped, not blanket-excluded
    categoryCaps: [
      { category: 'insurance', cap: 2000, period: 'monthly', unit: 'points' },
      { category: 'utilities', cap: 2000, period: 'monthly', unit: 'points' },
      { category: 'telecom', cap: 2000, period: 'monthly', unit: 'points' },
      { category: 'groceries', cap: 2000, period: 'monthly', unit: 'points' },
    ],
    milestones: [
      { spendRequired: 500000, benefit: 10000, period: 'yearly' },
      { spendRequired: 800000, benefit: 15000, period: 'yearly' },
    ],
    feeWaiver: { spendRequired: 300000, period: 'yearly' },
    warningNote: 'Per HDFC MITC version 4.10 (updated 18 September 2026): annual fee reversed on ₹3 lakh annual spend. Statement cashback is 15 paise per Reward Point from 1 November 2025. Insurance, utilities, telecom and groceries capped at 2,000 RP/month each. Rent, government, e-wallet loads, EasyEMI and online skill-based gaming earn nothing. Maximum 50,000 RP per statement cycle; flight and hotel redemption capped at 50,000 RP per calendar month.',
    sourceUrl: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/personal-mitc/mitc-in-english.pdf',
    lastVerified: '2026-09-21',
  },
  // HDFC Regalia Gold: 4 RP per ₹150. pointConversion 0.30→0.20 per HDFC Nov-2025 update.
  {
    id: 'hdfc-regalia-gold',
    wholesaleVerified: true,
    name: 'HDFC Regalia Gold',
    issuer: 'HDFC',
    type: 'rewards',
    annualFee: 2500,
    categoryRates: {},
    defaultRate: 40, // 5 RP/₹200 (revised May 15 2026)
    pointConversion: 0.15, // MITC v4.10: cashback redemption 15 paise per point for Regalia class from 1 Nov 2025
    travelConversion: 0.50,
    excludedCategories: ['rent', 'upi', 'fuel'], // insurance now capped via categoryCaps (Tier B)
    categoryCaps: [
      { category: 'insurance', cap: 2000, period: 'monthly', unit: 'points' },
      { category: 'utilities', cap: 2000, period: 'monthly', unit: 'points' },
      { category: 'telecom', cap: 2000, period: 'monthly', unit: 'points' },
      { category: 'groceries', cap: 2000, period: 'monthly', unit: 'points' },
    ],
    milestones: [
      { spendRequired: 500000, benefit: 5000, period: 'yearly' },
      { spendRequired: 750000, benefit: 5000, period: 'yearly' },
    ],
    feeWaiver: { spendRequired: 400000, period: 'yearly' },
    warningNote: 'Base rate revised May 15, 2026: 5 RP per ₹200 (was 4 RP per ₹150). Quarterly milestone: ₹1,500 voucher (Myntra/Nykaa/M&S/Reliance Digital) on ₹1.5L quarterly net retail spend. Effective July 2026: domestic lounge access (3/quarter) requires ₹60,000+ previous-quarter spend; international lounge access (6/year via Priority Pass) unchanged. Per HDFC MITC version 4.10 (updated 18 September 2026): annual fee ₹2,500, reversed on ₹4 lakh annual spend. Statement cashback is 15 paise per Reward Point from 1 November 2025. Insurance, utilities, telecom and groceries capped at 2,000 RP/month each. Rent, government, e-wallet loads, EasyEMI and online skill-based gaming earn nothing. Maximum 50,000 RP per statement cycle; flight and hotel redemption capped at 50,000 RP per calendar month.',
    sourceUrl: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/personal-mitc/mitc-in-english.pdf',
    lastVerified: '2026-09-21',
  },
  // HDFC Millennia. Source: hdfcbank.com Millennia FAQ (official)
  // 5% on 10 partners (Amazon, Flipkart, Myntra, Swiggy, Zomato, BookMyShow, Cult.fit, Sony LIV, Tata CLiQ, Uber)
  // 1% on other spends. Excluded: Fuel, EMI, Wallet, Rent, Govt.
  // Cap: ₹1000 cashback per calendar month. Milestone: ₹1000 voucher on ₹1L/quarter.
  {
    id: 'hdfc-millennia',
    wholesaleVerified: true,
    name: 'HDFC Millennia',
    issuer: 'HDFC',
    type: 'cashback',
    annualFee: 1000,
    categoryRates: {},
    defaultRate: 1,
    cashbackCap: 1000,
    cashbackSubCaps: [
      { bucket: 'accelerated', cap: 1000, period: 'monthly' },
      { bucket: 'base', cap: 1000, period: 'monthly' },
    ],
    excludedCategories: ['rent', 'fuel', 'government', 'wallet'],
    milestone: { spendRequired: 100000, benefit: 1000, period: 'quarterly' },
    warningNote: '5% CashBack applies ONLY at 10 specific online partners: Amazon, BookMyShow, Cult.fit, Flipkart, Myntra, Sony LIV, Swiggy, Tata CLiQ, Uber, Zomato (verified via HDFC Millennia FAQ PDF, Apr 2025). Other online merchants (e.g. Nykaa, Ajio, MakeMyTrip) earn only 1%, not 5%. Overall cashback capped at ₹1,000 CashPoints/cycle (5% bucket ₹1,000, 1% bucket ₹1,000). Wallet loads, gift cards/vouchers, EMI, rent, fuel and govt txns excluded.',
    sourceUrl: 'https://www.hdfcbank.com/content/bbp/repositories/723fb80a-2dde-42a3-9793-7ae1be57c87f/?path=%2FPersonal%2FPay%2FCards%2FMillennia+Cards%2FCashBack+Credit+Card%2FMillennia-Credit-Card-FAQs.pdf',
    lastVerified: '2026-05-26',
  },
  // HDFC Swiggy (Official: hdfcbank.com)
  // 10% on Swiggy (Food/Instamart/Dineout; not Genie), 5% on online spends, 1% others.
  // Excluded: fuel, rent, EMI, wallet, jewellery, govt.
  // HDFC Swiggy. ChatGPT: 10% Swiggy/Instamart capped ₹1,500/cycle; 5% online capped ₹1,500/cycle;
  // HDFC Swiggy. Per official HDFC product page (verified 2026-05-25):
  // 10% on Swiggy app (Food/Instamart/Dineout; not Genie) capped ₹1,500/cycle;
  // 5% on 10 specific online MCCs capped ₹1,500/cycle; 1% other capped ₹500/cycle.
  // Minimum ₹100/txn for any cashback. Note: HDFC is migrating holders to Swiggy Ornge / BLCK.
  {
    id: 'hdfc-swiggy',
    wholesaleVerified: true,
    name: 'HDFC Swiggy',
    issuer: 'HDFC',
    type: 'cashback',
    annualFee: 500,
    // categoryRates left empty so non-Swiggy dining / arbitrary online merchants don't
    // get the headline rates. Verified rates surfaced via merchantRewardRules (Swiggy → 10%).
    categoryRates: {},
    defaultRate: 1,
    // Per-bucket caps per billing cycle (T&C dated 18 Sep 2026): 10% Swiggy ₹1,500,
    // 5% online ₹1,500, 1% other ₹500. Generic spends here earn 1%, so both buckets use ₹500.
    capPeriodBasis: 'statement_cycle',
    cashbackSubCaps: [
      { bucket: 'online', cap: 500, period: 'monthly' },
      { bucket: 'offline', cap: 500, period: 'monthly' },
    ],
    excludedCategories: ['rent', 'fuel', 'government', 'wallet', 'emi', 'jewellery'],
    warningNote: '10% cashback only on Swiggy Food, Instamart and Dineout in the Swiggy app, minimum ₹249 per transaction since 21 Apr 2026, capped at ₹1,500 per billing cycle. Swiggy Money wallet, Swiggy Liquor and Swiggy Minis are excluded. 5% on select merchants in listed online categories (apparel, electronics, department stores, personal care, local cabs, home décor, pet supplies, pharmacies, discount stores, entertainment), capped at ₹1,500 per billing cycle. 1% on other spends, capped at ₹500 per billing cycle. Minimum ₹100 per transaction for 5% and 1%. No cashback on fuel, rent, jewellery, government, gift cards, prepaid cards, wallet loads, EMI, SmartPay or SmartBuy. Cashback is adjusted against your card outstanding. HDFC is moving existing holders to Swiggy Ornge or Swiggy BLCK in phases.',
    categoryCaps: [
      { category: 'dining', cap: 1500, period: 'monthly', periodBasis: 'statement_cycle', unit: 'rupees', note: 'Swiggy 10% (Swiggy app only)' },
      { category: 'online', cap: 1500, period: 'monthly', periodBasis: 'statement_cycle', unit: 'rupees', note: '5% on select merchants in listed MCCs only' },
    ],
    sourceUrl: 'https://www.hdfc.bank.in/credit-cards/swiggy-hdfc-bank-credit-card',
    lastVerified: '2026-10-10',
  },
  // Swiggy BLCK HDFC. Successor to Swiggy HDFC.
  // 10% on Swiggy app ≥₹249 (cap ₹1,500/cycle); 5% on select online merchants + categories ≥₹100 (cap ₹1,500/cycle);
  // 1% on other spends ≥₹100 (cap ₹1,000/cycle). Total ceiling ₹4,000/cycle.
  // Source: hdfc.bank.in/credit-cards/swiggy-blck-hdfc-bank-credit-card (verified 2026-05-26).
  {
    id: 'hdfc-swiggy-blck',
    name: 'Swiggy BLCK HDFC',
    issuer: 'HDFC',
    type: 'cashback',
    annualFee: 1000,
    categoryRates: {},
    defaultRate: 1,
    cashbackCap: 4000,
    excludedCategories: ['rent', 'fuel', 'wallet', 'government', 'emi'],
    warningNote: '10% on Swiggy app (Food/Instamart/Dineout) ≥₹249, capped ₹1,500/cycle. 5% on select online merchants (Amazon, Flipkart, Myntra, Nykaa, Ajio, Cleartrip, BookMyShow) and categories (Apparels, Electronics, Personal Care, Pharmacies, Local Cabs, Entertainment, Discount Stores, Pet Stores, Home Décor, Travel) ≥₹100, capped ₹1,500/cycle. 1% on other spends ≥₹100, capped ₹1,000/cycle. Total ceiling ₹4,000/cycle. Includes complimentary 3-month Swiggy BLCK membership.',
    sourceUrl: 'https://www.hdfc.bank.in/credit-cards/swiggy-blck-hdfc-bank-credit-card',
    lastVerified: '2026-05-26',
  },
  // HDFC Tata Neu Infinity. UPI NeuCoins capped 500/mo per ChatGPT.
  {
    id: 'hdfc-tata-neu-infinity',
    wholesaleVerified: true,
    name: 'HDFC Tata Neu Infinity',
    issuer: 'HDFC',
    type: 'cashback',
    annualFee: 1499,
    categoryRates: { online: 5, travel: 5, groceries: 5, pharmacy: 5, upi: 0 },
    defaultRate: 1.5,
    excludedCategories: ['rent', 'fuel', 'wallet', 'government'],
    // v3 audit: 5% rate applies only when purchased via the Tata Neu app/website on Tata brand partners.
    warningNote: '5% NeuCoins only when purchased through the Tata Neu app/website on Tata brands (Croma, BigBasket, Westside, Tata CLiQ, AirAsia, 1mg, etc.). Purchases made directly on partner sites or non-Tata merchants earn the base 1.5%. UPI earns 1.5% NeuCoins only when paying via the Tata Neu UPI ID (RuPay only). Set this preference on your card to see the higher rate; all other UPI apps earn 0% on this card w.e.f. 1 Aug 2024. Verify current offers at tataneu.com/creditcard.',
    categoryCaps: [
      { category: 'upi', cap: 500, period: 'monthly', unit: 'rupees', note: 'NeuCoins UPI cap' },
      { category: 'groceries', cap: 2000, period: 'monthly', unit: 'rupees', note: 'NeuCoins cap' },
      { category: 'insurance', cap: 2000, period: 'monthly', unit: 'rupees', note: 'NeuCoins cap' },
      { category: 'utilities', cap: 2000, period: 'monthly', unit: 'rupees', note: 'NeuCoins cap' },
      { category: 'telecom', cap: 2000, period: 'monthly', unit: 'rupees', note: 'NeuCoins cap' },
    ],
    lastVerified: '2026-05-25',
    rewardCurrencyNote: 'Earns NeuCoins. Redeemable only on the Tata Neu app/website and Tata brand partners, not as statement cashback.',
  },
  // HDFC Tata Neu Plus. UPI NeuCoins capped 500/mo per ChatGPT.
  {
    id: 'hdfc-tata-neu-plus',
    wholesaleVerified: true,
    name: 'HDFC Tata Neu Plus',
    issuer: 'HDFC',
    type: 'cashback',
    annualFee: 499,
    categoryRates: { upi: 0.25 },
    defaultRate: 1,
    excludedCategories: ['rent', 'fuel', 'government'], // v3 audit: insurance is capped, not excluded
    categoryCaps: [
      { category: 'upi', cap: 500, period: 'monthly', unit: 'rupees', note: 'NeuCoins UPI cap' },
      { category: 'groceries', cap: 1000, period: 'monthly', unit: 'rupees', note: 'NeuCoins cap' },
      { category: 'insurance', cap: 2000, period: 'monthly', unit: 'rupees', note: 'NeuCoins cap' },
      { category: 'utilities', cap: 2000, period: 'monthly', unit: 'rupees', note: 'NeuCoins cap' },
      { category: 'telecom', cap: 2000, period: 'monthly', unit: 'rupees', note: 'NeuCoins cap' },
    ],
    warningNote: 'Accelerated NeuCoins (1.5%) apply ONLY when purchased on the Tata Neu app/website on Tata brands (Croma, BigBasket, Westside, Tata CLiQ, AirAsia, 1mg, etc.). Purchases made directly on partner sites or at non-Tata merchants earn only the base 1%. UPI: NeuCoins only when paying via the Tata Neu UPI ID (RuPay); other UPI apps earn 0.25%.',
    lastVerified: '2026-05-26',
    rewardCurrencyNote: 'Earns NeuCoins. Redeemable only on the Tata Neu app/website and Tata brand partners, not as statement cashback.',
  },
  // HDFC MoneyBack+: CashPoints. 2 CP/₹150 base = ₹50/pt; 10X (20 CP/₹150) only at 5 partner merchants. Modeled via merchantRewardRules (Amazon, Flipkart, Swiggy, BigBasket, Reliance Smart).
  {
    id: 'hdfc-moneyback-plus',
    wholesaleVerified: true,
    name: 'HDFC MoneyBack+',
    issuer: 'HDFC',
    type: 'rewards',
    annualFee: 500,
    categoryRates: {}, // 10X moved to merchantRewardRules. Pick a partner merchant to see it
    defaultRate: 75, // 2 CP/₹150 base (~0.67%)
    pointConversion: 0.20, // MITC v4.10: statement cashback 20 paise per CashPoint for Money Back Plus from 1 Nov 2025
    excludedCategories: ['rent', 'insurance', 'fuel', 'wallet', 'government', 'emi'],
    warningNote: 'Base rate is 2 CP per ₹150 (~0.67%). 10X CashPoints (~3.33%) applies ONLY at Amazon, Flipkart, Swiggy, BigBasket and Reliance Smart SuperStore, capped 2,500 CP/month across the 10X bucket. Grocery txns separately capped at 1,000 CP/month. Per HDFC MITC version 4.10 (updated 18 September 2026): statement cashback is 20 paise per CashPoint from 1 November 2025, minimum ₹500 for cashback redemption, and a maximum of 15,000 CashPoints per statement cycle.',
    sourceUrl: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/personal-mitc/mitc-in-english.pdf',
    lastVerified: '2026-09-21',
  },

  {
    id: 'hdfc-indianoil',
    name: 'HDFC IndianOil',
    issuer: 'HDFC',
    type: 'cashback',
    annualFee: 500,
    categoryRates: { fuel: 5, groceries: 1 },
    defaultRate: 1,
    cashbackCap: 500,
    excludedCategories: ['rent', 'insurance', 'upi'],
    warningNote: '5% earned as Fuel Points ONLY at IndianOil (IOCL) retail outlets. Fuel at HPCL/BPCL/Shell/Reliance etc. earns 0 (excluded from rewards). 1 Fuel Point = ₹0.96 and is redeemable solely for free fuel at IOCL outlets (not statement credit). Monthly cap 250 Fuel Points (~₹240). 1% on groceries/bill-pay (max 100 FP/mo each). Other categories earn nothing in points.',
    lastVerified: '2026-05-26',
    rewardCurrencyNote: 'Earns Fuel Points redeemable only for fuel at IndianOil outlets, not statement credit.',
  },
  // HDFC Freedom: CashPoints product. 1 CP = ₹0.15. 10X applies ONLY at 5 specific partners. Modeled via merchantRewardRules (BigBasket, BookMyShow, Swiggy, Uber, OYO).
  {
    id: 'hdfc-freedom',
    wholesaleVerified: true,
    name: 'HDFC Freedom',
    issuer: 'HDFC',
    type: 'rewards',
    annualFee: 500,
    categoryRates: {}, // 10X moved to merchantRewardRules. Pick a partner merchant to see it
    defaultRate: 150, // 1 CP/₹150 base (~0.1%)
    pointConversion: 0.15,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'wallet', 'emi', 'government'],
    warningNote: 'Base rate is 1 CP per ₹150 (~0.1%). 10X CashPoints (~1%) applies ONLY at BigBasket, BookMyShow, OYO, Swiggy and Uber on non-EMI retail spends. All other merchants, including other online sites, earn only the base rate. 1 CashPoint ≈ ₹0.15 for statement-credit redemption.',
    lastVerified: '2026-07-12',
  },

  // HDFC Shoppers Stop. Verified 2026-04-30 via live HDFC page fetch.
  // 3% RP on Shoppers Stop purchases, 1% RP on non-Shoppers Stop spends. 1% fuel surcharge waiver only.
  {
    id: 'hdfc-shoppers-stop',
    name: 'HDFC Shoppers Stop',
    issuer: 'HDFC',
    type: 'cashback',
    annualFee: 500,
    categoryRates: { fashion: 3, online: 3 }, // 3% at Shoppers Stop
    defaultRate: 1, // 1% on non-Shoppers Stop spends
    excludedCategories: ['rent', 'fuel'],
    warningNote: '3% rewards (as First Citizen Reward Points) apply ONLY at Shoppers Stop stores or shoppersstop.com when card is paid + First Citizen ID quoted. Purchases of Shoppers Stop merchandise at other retailers (Amazon, Myntra, etc.) earn only the 1% base. Points are redeemable solely against future Shoppers Stop billing. No statement credit.',
    lastVerified: '2026-05-26',
    rewardCurrencyNote: 'Earns First Citizen points redeemable only against Shoppers Stop billing.',
  },
  // HDFC Marriott Bonvoy: 8 RP/₹150 at Marriott properties, 4 RP/₹150 travel/dining/entertainment,
  // 2 RP/₹150 on all other spends (verified against Marriott.com India card page + Vyaya review).
  {
    id: 'hdfc-marriott-bonvoy',
    name: 'HDFC Marriott Bonvoy',
    issuer: 'HDFC',
    type: 'travel',
    annualFee: 3000,
    categoryRates: { travel: 37.5, dining: 37.5, entertainment: 37.5 }, // 4 Bonvoy pts per ₹150
    defaultRate: 75, // 2 Bonvoy pts per ₹150 base (was incorrectly 4 RP/₹150)
    pointConversion: 0.30,
    travelConversion: 0.75,
    excludedCategories: ['rent', 'upi', 'fuel', 'government'],
    categoryCaps: [
      { category: 'groceries', cap: 2000, period: 'monthly', unit: 'points' },
      { category: 'utilities', cap: 2000, period: 'monthly', unit: 'points' },
      { category: 'telecom', cap: 2000, period: 'monthly', unit: 'points' },
    ],
    warningNote: 'Reward structure: 8 Bonvoy points per ₹150 (~5.3%) ONLY on stays booked through DIRECT Marriott channels such as Marriott.com, the Marriott Bonvoy app, or paying at the front desk of a Marriott Bonvoy property. Marriott-brand stays booked via OTAs (Booking.com, MakeMyTrip, Goibibo, Expedia, Agoda, Cleartrip etc.) earn only the 4 pts per ₹150 travel rate, NOT the 8X bonus, and do NOT earn elite night credits. 4 Bonvoy points per ₹150 on travel, dining and entertainment; 2 Bonvoy points per ₹150 on all other spends. Bonvoy point value varies ₹0.30 to ₹0.75 depending on redemption path. Per HDFC MITC version 4.10 (updated 18 September 2026): insurance spends earn Bonvoy points with no monthly cap on this card, groceries, utilities and telecom are capped at 2,000 points per month, and rent, government, e-wallet loads and EasyEMI earn nothing. Bonvoy points do not expire while the account has earning or redemption activity every 24 months.',
    sourceUrl: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/personal-mitc/mitc-in-english.pdf',
    lastVerified: '2026-09-21',
  },


  // ────────────────────── ICICI BANK ──────────────────────
  // ICICI Amazon Pay. ChatGPT: merchant-specific, not generic categories.
  // 5% Amazon Prime, 3% Amazon non-Prime, 2% Amazon Pay partners, 1% other. 2% excludes rent/tax/edu (2025).
  {
    id: 'icici-amazon-pay',
    wholesaleVerified: true,
    name: 'Amazon Pay ICICI',
    issuer: 'ICICI',
    type: 'cashback',
    annualFee: 0,
    categoryRates: {}, // Amazon-specific rates moved to merchantRewardRules. Prime preference (5%) still handled by resolvePreferenceOverride
    defaultRate: 1,
    excludedCategories: ['rent', 'education', 'government', 'fuel', 'utilities', 'international', 'wallet'],
    warningNote: '5% for Prime members and 3% for others on Amazon.in purchases. Flight and hotel bookings via Amazon Pay and gold coins do not get the 5% or 3% rate. 2% on digitally fulfilled categories, Login and Pay with Amazon Pay partner sites, and physical gift cards. 1% on other spends. Earnings are unlimited, do not expire and are credited as Amazon Pay balance within 2 working days after each billing cycle. No rewards on fuel, gold, silver, tax, rent, education, international, EMI or cash transactions, or on utilities outside Amazon. Forex markup 1.99%.',
    sourceUrl: 'https://www.icicibank.com/personal-banking/cards/credit-card/amazon-pay-credit-card',
    lastVerified: '2026-10-10',
  },
  {
    id: 'icici-emeralde',
    name: 'ICICI Emeralde',
    issuer: 'ICICI',
    type: 'rewards',
    annualFee: 12000,
    categoryRates: { utilities: 100, insurance: 100 },
    defaultRate: 25,
    pointConversion: 0.50,
    travelConversion: 1.00,
    excludedCategories: ['rent', 'fuel'],
    milestone: { spendRequired: 1500000, benefit: 12000, period: 'yearly' },
    categoryCaps: [
      { category: 'insurance', cap: 5000, period: 'monthly', unit: 'points', note: 'Insurance capped 5,000 RP/cycle' },
      { category: 'groceries', cap: 1000, period: 'monthly', unit: 'points', note: 'Grocery/education capped 1,000 RP/cycle' },
      { category: 'education', cap: 1000, period: 'monthly', unit: 'points', note: 'Grocery/education capped 1,000 RP/cycle' },
    ],
    warningNote: 'Regular (non-Metal) Emeralde, a distinct, lower-tier product from the invite-only Emeralde Private Metal. 6 RP per ₹200 (~3% at ₹1/pt travel redemption; ₹0.40 statement credit). Insurance/utilities earn points (rare) but are capped. Effective Feb 1 2026: ₹20,000/month reward cap on transportation category. Category caps: grocery/education 1,000 RP/cycle, insurance 5,000 RP/cycle. Excludes fuel, rent, tax, government, wallet loads. ICICI-wide (Jan 15 2026): 2% fee on gaming, 1% fee on wallet loads ≥₹5,000, 1% fee on transportation >₹50,000/mo. New issuances increasingly steered toward Emeralde Private Metal. Verify availability with ICICI RM.',
    lastVerified: '2026-07-12',
  },
  // ICICI Sapphiro: 4 RP/₹100 (2 RP/₹100 dining/travel); 1 RP = ₹0.25 statement / ₹0.40 vouchers.
  // No broad airline/hotel partner transfer. Flat point value applies.
  {
    id: 'icici-sapphiro',
    name: 'ICICI Sapphiro',
    issuer: 'ICICI',
    type: 'rewards',
    annualFee: 6500,
    categoryRates: { dining: 75, travel: 75 },
    defaultRate: 100,
    pointConversion: 0.40,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Dual network: Mastercard + Amex. Amex variant cashback offers revoked Jan 1, 2025. Domestic lounge access requires ₹35,000 previous-quarter spend. BookMyShow B1G1 up to ₹500/ticket (twice/month) requires the same spend threshold. International lounge via DragonPass. ICICI-wide (Jan 15, 2026): 2% fee on gaming, 1% fee on wallet loads ≥ ₹5,000, 1% fee on transportation > ₹50,000/mo; insurance reward earning capped at ₹40,000/month.',
    lastVerified: '2026-05-26',
  },
  // ICICI Rubyx: 2 RP/₹100 base; 1 RP = ₹0.25. No broad travel partner transfer.
  {
    id: 'icici-rubyx',
    name: 'ICICI Rubyx',
    issuer: 'ICICI',
    type: 'rewards',
    annualFee: 3000,
    categoryRates: { dining: 100, entertainment: 100 },
    defaultRate: 50, // Verified 2026-04-30 via dual LLM audit (Gemini+ChatGPT): 2 RP/₹100 base
    pointConversion: 0.25,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Dual network: Mastercard + Amex. Amex variant cashback offers revoked Jan 1, 2025. BookMyShow second-ticket 25% off (twice/month) subject to ICICI spend criteria. ICICI-wide (Jan 15, 2026): 2% fee on gaming, 1% fee on wallet loads ≥ ₹5,000, 1% fee on transportation > ₹50,000/mo; insurance reward earning capped at ₹40,000/month.',
    lastVerified: '2026-05-26',
  },
  {
    id: 'icici-coral',
    name: 'ICICI Coral',
    issuer: 'ICICI',
    type: 'rewards',
    annualFee: 500,
    categoryRates: { dining: 100, entertainment: 100 },
    defaultRate: 50, // Verified 2026-04-30 via dual LLM audit: 2 RP/₹100 base
    pointConversion: 0.25,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'BookMyShow offer (effective April 1, 2026): requires ₹25,000 previous-quarter spend (previously unconditional). Domestic lounge access requires ₹75,000 previous-quarter spend for next-quarter benefit. ICICI-wide (Jan 15, 2026): transportation reward cap ₹10,000/month, insurance reward earning capped ₹40,000/month, 2% fee on gaming, 1% fee on wallet loads ≥ ₹5,000, 1% fee on transportation > ₹50,000/mo. Amex variant cashback offers revoked Jan 1, 2025.',
    lastVerified: '2026-05-26',
  },
  {
    id: 'icici-platinum',
    name: 'ICICI Platinum Chip',
    issuer: 'ICICI',
    type: 'rewards',
    annualFee: 0,
    categoryRates: {},
    defaultRate: 50, // Verified 2026-04-30 via dual LLM audit: 2 RP/₹100 base
    pointConversion: 0.25,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'ICICI Bank Instant Platinum: complimentary BookMyShow benefit DISCONTINUED effective February 1, 2026. ICICI-wide (Jan 15, 2026): transportation reward cap ₹10,000/month, insurance reward earning capped ₹40,000/month, 2% fee on gaming, 1% fee on wallet loads ≥ ₹5,000, 1% fee on transportation > ₹50,000/mo.',
    lastVerified: '2026-05-26',
  },
  {
    id: 'icici-makemytrip',
    name: 'ICICI MakeMyTrip',
    issuer: 'ICICI',
    type: 'travel',
    annualFee: 500,
    categoryRates: { travel: 80, dining: 100 },
    defaultRate: 200,
    pointConversion: 0.20,
    travelConversion: 0.50,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Accelerated myCash (6%/3% effective) apply ONLY on bookings made through the MakeMyTrip app/website (hotels 6%, flights/holidays/bus/cabs 3%). Travel booked outside MMT (other OTAs, airline/hotel direct sites, agents) earns only the base 1 myCash per ₹200 (~0.5%). 1 myCash = ₹1 and is redeemable solely within MMT.',
    lastVerified: '2026-05-26',
  },
  {
    id: 'icici-hpcl-super-saver',
    name: 'ICICI HPCL Super Saver',
    issuer: 'ICICI',
    type: 'cashback',
    annualFee: 500,
    categoryRates: { fuel: 5, groceries: 2, dining: 1 },
    defaultRate: 1,
    cashbackCap: 600,
    excludedCategories: ['rent', 'insurance', 'upi'],
    warningNote: 'Fuel rewards earned ONLY at HPCL outlets: 4% back as Payback points + extra 1.5% via HP Pay app + 1% fuel-surcharge waiver (~5–6.5% effective). Fuel at IOCL/BPCL/Shell etc. earns 0. 2% Payback on groceries/departmental stores, 1% on dining and other retail. Payback points redeemable for fuel at HPCL, statement credit, or partner catalogue.',
    lastVerified: '2026-05-26',
  },
  {
    id: 'icici-manchester-united',
    name: 'ICICI Manchester United',
    issuer: 'ICICI',
    type: 'rewards',
    annualFee: 499,
    categoryRates: { entertainment: 100 },
    defaultRate: 200,
    pointConversion: 0.20,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: '2 PAYBACK pts per ₹100 on dining, departmental stores, entertainment & grocery (≈2% as 1 pt = ₹0.25); 1 pt per ₹100 on all other spends (~0.5%). Cobrand benefits (Old Trafford merchandise vouchers, signed memorabilia raffles) require redemption through the Manchester United official store, not generic rewards.',
    lastVerified: '2026-05-26',
  },

  // Times Black ICICI (Official: timesblack.com / icicibank.com)
  // 2 RP per ₹100 domestic, 2.5 RP per ₹100 international. 1 RP = up to ₹1 (gift cards), ₹0.40 (statement credit).
  // Annual fee ₹20,000 (waived on ₹25L spend). 1% fuel surcharge waiver.
  {
    id: 'icici-times-black',
    name: 'ICICI Times Black',
    issuer: 'ICICI',
    type: 'rewards',
    annualFee: 20000,
    categoryRates: { international: 40 },
    defaultRate: 50,
    pointConversion: 1.00,
    excludedCategories: ['rent', 'upi', 'fuel'],
    warningNote: '2 RP per ₹100 domestic, 2.5 RP per ₹100 international (1 RP = ₹1 for vouchers, ₹0.40 statement credit). Headline cobrand value comes from the bundled Times Black ID membership (TOI+, ET Prime, Gaana Plus, Disney+ Hotstar, Cult.fit, EazyDiner Prime, ALT Balaji, Docubay, etc.). Those benefits trigger ONLY when redeemed via the Times Black app, not via the card. Bookings on partner OTAs / direct sites earn just the base RP.',
    feeWaiver: { spendRequired: 2500000, period: 'yearly' },
    lastVerified: '2026-05-26',
  },

  // ────────────────────── AXIS BANK ──────────────────────
  // Axis Atlas (Official: axisbank.com)
  // 2 EDGE Miles per ₹100 base, 5 EDGE Miles per ₹100 on travel (TRAVEL EDGE portal, airlines, hotels)
  // 1 EDGE Mile = ₹1. Effective: 2% base, 5% travel.
  // Excluded from rewards: rent, wallet, govt, insurance, fuel, utilities, telecom
  {
    id: 'axis-atlas',
    wholesaleVerified: true,
    name: 'Axis Atlas',
    issuer: 'Axis',
    type: 'travel',
    annualFee: 5000,
    categoryRates: { travel: 20 },
    defaultRate: 50,
    pointConversion: 1.00,
    travelConversion: 1.00,
    excludedCategories: ['rent', 'insurance', 'upi', 'government', 'fuel', 'utilities', 'telecom'],
    needsLiveMITCFetch: false,
    warningNote: 'DISCONTINUED FOR NEW APPLICANTS (early 2026, no public announcement). Existing cardholders keep all benefits, EDGE Miles balances, and lounge access. Atlas-tier replacement for new customers is Axis Olympus (₹20,000 fee). Transfers: 1:2 most partners; 2:1 Accor, BA, Cathay, Finnair, IndiGo, Qatar and Lotusmiles; 1:1 Miles & More, Orchid Rewards and Radisson. IndiGo lists a conditional 1:2 introductory offer. Annual cap per customer ID: 1,50,000 EDGE Miles total, 30,000 Group A and 1,20,000 Group B. Group A: ALL Accor, Aeroplan, Flying Blue, Air India Maharaja Club, British Airways Club, Cathay, Ethiopian, Etihad Guest, Finnair Plus, JAL, Qantas, Qatar Privilege Club, Singapore KrisFlyer, Royal Orchid Plus, Turkish, United MileagePlus, Lotusmiles, Wyndham. Group B: Air Asia, Hilton Honors, IHG One Rewards, IndiGo BluChip, Miles & More, Orchid Rewards, Postcard Sunshine Club, Radisson Rewards, SpiceJet. Club ITC and Marriott are not current partners. Realistic point value dropped from ~₹2 to ~₹1-1.3.',
    lastVerified: '2026-07-13',
  },
  {
    id: 'axis-magnus',
    wholesaleVerified: true,
    name: 'Axis Magnus',
    issuer: 'Axis',
    type: 'rewards',
    annualFee: 12500,
    categoryRates: { travel: 3.33 },
    defaultRate: 16.67,
    pointConversion: 0.20,
    travelConversion: 0.30,
    excludedCategories: ['rent', 'insurance', 'upi', 'government', 'fuel'],
    needsLiveMITCFetch: false,
    warningNote: 'Held back from market recommendations. Verified against axis.bank.in Magnus T&C updated 20 June 2025. Base earn: 12 EDGE RP per ₹200 on monthly spend ≤₹1.5L (~₹16.67/pt); 35 RP per ₹200 on incremental monthly spend >₹1.5L, capped at credit limit + ₹1.5L. The engine models both tiers progressively within a calendar month. Travel EDGE portal: 5X (60 RP per ₹200). Point values reflect post-devaluation reality: ~₹0.20/RP via Travel EDGE portal or general redemption; ~₹0.30/RP realized value via eligible 5:2 partner transfers (Burgundy variant up to 5:4 improves this). Transfers: 5:2 most partners; 5:1 Accor, BA, Cathay, Finnair, IndiGo, Qatar and Lotusmiles. IndiGo lists a conditional 5:2 introductory offer. Annual cap per customer ID: 5,00,000 EDGE RP total, 1,00,000 Group A and 4,00,000 Group B. Group A: ALL Accor, Aeroplan, Flying Blue, Air India Maharaja Club, British Airways Club, Cathay, Ethiopian, Etihad Guest, Finnair Plus, JAL, Qantas, Qatar Privilege Club, Singapore KrisFlyer, Royal Orchid Plus, Turkish, United MileagePlus, Lotusmiles, Wyndham. Group B: Air Asia, Hilton Honors, IHG One Rewards, IndiGo BluChip, Miles & More, Orchid Rewards, Postcard Sunshine Club, Radisson Rewards, SpiceJet. Club ITC and Marriott are not current partners. Priority Pass unlimited international lounge + 4 guest visits/yr (revised 20 Apr 2024). Fuel surcharge waiver 1% on ₹400-4000 (capped ₹400/mo). Forex markup 2%. Welcome voucher ₹12,500 (Luxe/Postcard/Yatra). Annual fee ₹12,500 + taxes; waived at ₹25L annual spend.',
    monthlySpendTier: {
      thresholdSpend: 150000,
      spendPerPoint: 200 / 35,
      note: 'Spend above ₹1,50,000 in a calendar month earns 35 EDGE RP per ₹200 on the excess only.',
    },
    feeWaiver: { spendRequired: 2500000, period: 'yearly' },
    lastVerified: '2026-07-13',
  },
  {
    id: 'axis-reserve',
    wholesaleVerified: true,
    name: 'Axis Reserve',
    issuer: 'Axis',
    type: 'rewards',
    annualFee: 50000,
    categoryRates: { international: 6.67 },
    defaultRate: 13.33,
    pointConversion: 0.20,
    travelConversion: 1.00,
    excludedCategories: ['rent', 'insurance', 'government', 'fuel', 'utilities', 'telecom', 'wallet'],
    needsLiveMITCFetch: false,
    warningNote: 'Base 15 EDGE RP per ₹200 (~₹200/15 = ₹13.33 per RP). International spends earn 2X: 30 EDGE RP per ₹200 up to credit limit per calendar month (base 15 credited within T+7 days; accelerated 15 credited ~45 days after month-end). Excluded: Utility & Telecom, Rent (capped ₹1L/mo for earn), Wallet, Government, Insurance, Gold & Jewellery, Fuel, Cash advances. Transfers: 5:2 most partners; 5:1 Accor, BA, Cathay, Finnair, IndiGo, Qatar and Lotusmiles. IndiGo lists a conditional 5:2 introductory offer. Annual cap per customer ID: 5,00,000 EDGE RP total, 1,00,000 Group A and 4,00,000 Group B. Group A: ALL Accor, Aeroplan, Flying Blue, Air India Maharaja Club, British Airways Club, Cathay, Ethiopian, Etihad Guest, Finnair Plus, JAL, Qantas, Qatar Privilege Club, Singapore KrisFlyer, Royal Orchid Plus, Turkish, United MileagePlus, Lotusmiles, Wyndham. Group B: Air Asia, Hilton Honors, IHG One Rewards, IndiGo BluChip, Miles & More, Orchid Rewards, Postcard Sunshine Club, Radisson Rewards, SpiceJet. Club ITC and Marriott are not current partners. Annual fee ₹50,000; waived at ₹35L annual spend (aggregator data, verify with issuer).',
    lastVerified: '2026-07-13',
  },
  // Axis Ace (Official: axisbank.com)
  // 5% on utility bills & recharges via Google Pay only (cap ₹500/statement)
  // 4% on Swiggy, Zomato, Ola via partner apps (cap ₹500/statement)
  // 1.5% on ALL other spends. Uncapped
  // Excluded from cashback: fuel, rent, EMI, wallet loads, govt, insurance
  {
    id: 'axis-ace',
    wholesaleVerified: true,
    name: 'Axis Ace',
    issuer: 'Axis',
    type: 'cashback',
    annualFee: 499,
    categoryRates: { utilities: 5, telecom: 5, dining: 4 },
    defaultRate: 1.5,
    cashbackCap: 500,
    excludedCategories: ['rent', 'fuel', 'government', 'insurance', 'wallet'],
    warningNote: 'Wallet loads, gift card / voucher purchases, fuel, rent, insurance and government payments are excluded from cashback per Axis Ace T&C.',
    sourceUrl: 'https://www.axisbank.com/retail/cards/credit-card/ace-credit-card',
    lastVerified: '2026-05-03',
  },
  // Axis Flipkart (Official: axisbank.com)
  // Axis Flipkart. ChatGPT: merchant-specific quarterly caps (Myntra/Flipkart/Cleartrip ₹4k/qtr each).
  // Current categoryRates approximate the merchant tiers; flagged for live MITC reconfirmation.
  {
    id: 'axis-flipkart',
    wholesaleVerified: true,
    name: 'Axis Flipkart',
    issuer: 'Axis',
    type: 'cashback',
    annualFee: 500,
    categoryRates: { online: 5, fashion: 7.5, dining: 4, entertainment: 4, travel: 5 },
    defaultRate: 1,
    excludedCategories: ['rent', 'fuel', 'utilities', 'telecom', 'insurance', 'government', 'education', 'wallet', 'financialInstitutions', 'jewellery'], // v3 audit: per Axis cashback T&C; gift card / voucher purchases also excluded
    categoryCaps: [
      { category: 'fashion', cap: 4000, period: 'quarterly', unit: 'rupees', note: 'Myntra cap' },
      { category: 'online', cap: 4000, period: 'quarterly', unit: 'rupees', note: 'Flipkart cap' },
      { category: 'travel', cap: 4000, period: 'quarterly', unit: 'rupees', note: 'Cleartrip cap' },
    ],
    warningNote: 'Major restructuring June 20, 2025. 5% Flipkart (was unlimited; now ₹4,000/QUARTER cap). 5% Cleartrip (₹4,000/quarter cap). 7.5% Myntra (was 1%; now ₹4,000/quarter cap). 4% UNLIMITED on PVR/Swiggy/Cult.fit/Uber. 1.5% other eligible. LOUNGE ACCESS REMOVED. 1% rent surcharge (no cap). Quarterly caps mean ~₹80K/quarter spend per merchant maxes 5% cashback.',
    lastVerified: '2026-05-26',
  },
  // Axis MY Zone: REWARDS card (not cashback). 4 EDGE pts/₹200 = 1 pt/₹50 base (~0.4%);
  // 1 EDGE pt = ₹0.20. Swiggy/District/Ajio/SonyLiv perks are coupon discounts, not points.
  {
    id: 'axis-myzone',
    wholesaleVerified: true,
    name: 'Axis MY Zone',
    issuer: 'Axis',
    type: 'rewards',
    annualFee: 500,
    categoryRates: {},
    defaultRate: 50, // 4 EDGE pts per ₹200 = 1 pt per ₹50
    pointConversion: 0.20,
    excludedCategories: ['entertainment', 'fuel', 'insurance', 'rent', 'utilities', 'education', 'government', 'upi'],
    warningNote: 'Rewards card, not cashback: earns 4 EDGE Reward Points per ₹200 (~0.4%, 1 pt = ₹0.20). No accelerated category earning. The Swiggy (₹120 off ×2/mo), District BOGO movie, Ajio and SonyLiv perks are coupon discounts, not reward points. No points on movies, fuel, insurance, rent, utilities, jewellery, education, government or wallet. Milestone: 1,000 RP on ₹1.5L annual spend.',
    lastVerified: '2026-07-12',
  },
  {
    id: 'axis-neo',
    wholesaleVerified: true,
    name: 'Axis Neo',
    issuer: 'Axis',
    type: 'rewards',
    annualFee: 250,
    categoryRates: {},
    defaultRate: 200, // 1 EDGE pt per ₹200 = ~0.10%
    pointConversion: 0.20,
    excludedCategories: ['fuel', 'utilities', 'insurance', 'upi', 'rent', 'government', 'education'],
    warningNote: 'Rewards card: earns just 1 EDGE Reward Point per ₹200 (~0.10%, 1 pt = ₹0.20). One of the lowest earn rates in the market. The Zomato/Blinkit/BookMyShow/Myntra/Paytm perks are coupon discounts, not points. No points on fuel, utilities, insurance, EMI, wallet, rent, government, education.',
    lastVerified: '2026-07-12',
  },
  // Axis Vistara. ChatGPT: Vistara/CV-points model is stale post Air India migration.
  {
    id: 'axis-vistara',
    wholesaleVerified: true,
    name: 'Axis Vistara',
    issuer: 'Axis',
    type: 'travel',
    annualFee: 1500,
    categoryRates: { travel: 75, dining: 100 },
    defaultRate: 100,
    pointConversion: 0.20,
    travelConversion: 0.50,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    discontinued: true,
    warningNote: 'Vistara airline merged into Air India November 12, 2024. Effective April 18, 2025: cardholders due for renewal lose welcome ticket voucher, class upgrade vouchers, tier memberships (Silver/Gold/Platinum), and milestone-spend vouchers. Continue earning Maharaja Points (replacing CV Points) on eligible spends. Annual fee waiver continues. Card may be further restructured as integration completes.',
    lastVerified: '2026-07-13',
  },
  // Axis Privilege: 4 EDGE pts/₹200; 1 pt = ₹0.20. No broad airline partner transfer for general spends.
  {
    id: 'axis-privilege',
    wholesaleVerified: true,
    name: 'Axis Privilege',
    issuer: 'Axis',
    type: 'rewards',
    annualFee: 1500,
    categoryRates: { dining: 50, travel: 50 }, // 2X accelerated
    defaultRate: 20, // Verified 2026-04-30 via dual LLM audit: 10 EDGE pts/₹200 base
    pointConversion: 0.20, // ChatGPT correction: ₹0.20/pt (Gemini's 0.40 was wrong)
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-30',
  },
  // Axis Select: 10 EDGE pts/₹200 base = 1% effective; 1 pt = ₹0.20 (ChatGPT corrected from 0.30).
  {
    id: 'axis-select',
    wholesaleVerified: true,
    name: 'Axis Select',
    issuer: 'Axis',
    type: 'rewards',
    annualFee: 3000,
    categoryRates: { dining: 10, travel: 10 }, // retail shopping 2X tier
    defaultRate: 20, // Verified 2026-04-30 via dual LLM audit: 10 EDGE pts/₹200 base
    pointConversion: 0.20, // ChatGPT correction: ₹0.20/pt
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-30',
  },
  // LIC Axis Bank Signature: 2 RP/₹100 on LIC premium & international, 1 RP/₹100 others.
  // 1 RP = ₹1 (Signature tier). Excluded: fuel, wallet, EMI. Annual fee ₹0 (LTF).
  // 8 domestic lounge visits/year.
  {
    id: 'axis-lic-signature',
    name: 'LIC Axis Bank Signature',
    issuer: 'Axis',
    type: 'rewards',
    annualFee: 0,
    categoryRates: { insurance: 50, international: 50 },
    defaultRate: 100,
    pointConversion: 1.00,
    excludedCategories: ['rent', 'fuel', 'upi'],
    warningNote: 'Accelerated 2 EDGE RP per ₹100 (~2%) on insurance premiums applies ONLY when paying LIC of India premiums via licindia.in, LIC Customer Portal, LIC Digital app or LIC branch, not other insurers. Base 1 RP per ₹100 (~1%) on other eligible spends. 1 EDGE RP ≈ ₹0.40 (gift voucher catalogue).',
    lastVerified: '2026-05-26',
  },
  // Axis Airtel: DEVALUED Apr 12 2026. 25% Airtel bills / 10% other utilities via Airtel Thanks app,
  // both with dynamic caps tied to base 1% earn. Old 10% on Swiggy/Zomato/BigBasket withdrawn.
  {
    id: 'axis-airtel',
    name: 'Airtel Axis Bank',
    issuer: 'Axis',
    type: 'cashback',
    annualFee: 500,
    categoryRates: { telecom: 25, utilities: 10 },
    defaultRate: 1,
    categoryCaps: [
      { category: 'telecom', cap: 0, period: 'monthly', periodBasis: 'statement_cycle', unit: 'rupees', dynamicMultipleOfBaseCashback: 2, note: 'Dynamic cap since 12 Apr 2026: 2× the base cashback earned in the same statement cycle. Airtel services via the Airtel Thanks app only.' },
      { category: 'utilities', cap: 0, period: 'monthly', periodBasis: 'statement_cycle', unit: 'rupees', dynamicMultipleOfBaseCashback: 1, note: 'Dynamic cap since 12 Apr 2026: 1× the base cashback earned in the same statement cycle. Utility bills via the Airtel Thanks app only.' },
    ],
    // Current T&C (effective 12 Apr 2026) also excludes jewellery, education, gift cards and tolls.
    excludedCategories: ['rent', 'insurance', 'fuel', 'wallet', 'government', 'education', 'jewellery'],
    contextInput: {
      kind: 'base_cashback',
      label: 'Base cashback earned this month',
      helper: 'This determines the current dynamic Airtel and utility cashback caps. Leave blank if unknown.',
    },
    warningNote: 'HEAVILY DEVALUED Apr 12 2026. 25% on Airtel bills (Airtel Thanks app) and 10% on other utility bills (Airtel Thanks app) remain, but caps are now DYNAMIC. 25% category capped at 2× and 10% category at 1× the base 1% cashback you earned that same month. If you don\'t use this card for everyday base spends, your Airtel/utility cashback is effectively ZERO. The old 10% statement cashback on Swiggy/Zomato/BigBasket is REMOVED. Replaced by 10% value-back on Zomato, Blinkit and District Movies credited to the partner\'s wallet (NOT your statement), capped ₹200/partner/month, min order ₹499 (Zomato/Blinkit), ecom payments only. 4 domestic lounge visits/year DISCONTINUED. ₹500 annual fee waived on ₹2L annual spend. 1% fuel surcharge waiver (₹400–₹4,000, max ₹500/statement); no cashback on fuel, rent, wallet loads, government or insurance.',
    sourceUrl: 'https://www.axis.bank.in/cards/credit-card/airtel-axis-bank-credit-card',
    feeWaiver: { spendRequired: 200000, period: 'yearly' },
    lastVerified: '2026-07-15',
  },
  {
    id: 'axis-samsung',
    wholesaleVerified: true,
    name: 'Axis Samsung Infinite',
    issuer: 'Axis',
    type: 'cashback',
    annualFee: 0,
    categoryRates: {}, // Samsung-shop 10% moved to merchantRewardRules
    defaultRate: 1,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: '10% cashback (in Samsung Rewards Points, 1 SRP = ₹1) ONLY on Samsung.com / Samsung Shop app / Samsung Exclusive Stores (capped ₹2,500/mo, min ₹5,000 per transaction). Samsung products bought via Amazon/Flipkart/Croma earn only the 1% base. Points redeemable solely on Samsung.com. Older "5% on partner sites" claims are unverified. Treat those spends as base 1% unless the partner is explicitly Samsung Shop.',
    lastVerified: '2026-07-12',
    rewardCurrencyNote: 'Earns Samsung Rewards Points redeemable only on Samsung.com.',
  },
  // Axis Bank Cashback: up to 7% online spend tier-based, 1% offline.
  {
    id: 'axis-cashback',
    name: 'Axis Bank Cashback',
    issuer: 'Axis',
    type: 'cashback',
    annualFee: 1000,
    // Online is modelled by onlineCashbackSlabs below; categoryRates.online is the
    // entry-slab rate used only by surfaces that need a single headline number.
    categoryRates: { online: 2, travel: 0.75, utilities: 0.5 },
    defaultRate: 0.75,
    cashbackCap: 4000,
    onlineCashbackSlabs: [
      { upTo: 5000, rate: 2 },
      { upTo: 40000, rate: 5 },
      { upTo: null, rate: 7 },
    ],
    contextInput: {
      kind: 'prior_spend',
      label: 'Eligible spending already made this cycle',
      helper: 'Optional. Enter eligible spending already charged to this card in the current issuer-defined period.',
    },
    excludedCategories: ['fuel', 'rent', 'upi', 'insurance', 'education', 'government'],
    warningNote: 'Online cashback is TIERED by net monthly online spend: 2% on the first ₹5,000, 5% on ₹5,001 to ₹40,000 and 7% above ₹40,000, applied progressively (Axis example: ₹70,000 earns 2% on 5,000, 5% on 35,000 and 7% on 30,000). Total online cashback capped at ₹4,000 per month (issuer period requires verification). 0.75% on offline & travel (online or offline), 0.5% on utilities (capped ₹100/mo). Excludes fuel, rent, wallet, insurance, education, jewellery, government, transport/tolls. ₹1,000 annual fee, waived at ₹4L annual spend. Note: some users report online txns being wrongly tagged offline (0.75%). Keep invoices.',
    feeWaiver: { spendRequired: 400000, period: 'yearly' },
    lastVerified: '2026-07-12',
  },

  // ────────────────────── SBI CARDS ──────────────────────
  // SBI Cashback (Official: sbicard.com FAQ + revision letter effective 1 April 2026).
  // Flat 5% on online spends, flat 1% offline. Per statement cycle: online cashback capped
  // at ₹2,000, offline cashback capped at ₹2,000, and aggregate cashback capped at ₹4,000
  // (the aggregate can never bind beyond the two sub-caps since 2,000 + 2,000 = 4,000).
  // Excluded: utilities, rent, insurance, UPI, fuel, gaming, govt, tolls, jewellery, railway, education, wallet, EMI
  {
    id: 'sbi-cashback',
    wholesaleVerified: true,
    name: 'SBI Cashback',
    issuer: 'SBI',
    type: 'cashback',
    annualFee: 999,
    categoryRates: { online: 5 },
    defaultRate: 1,
    cashbackCap: 4000,
    capPeriodBasis: 'statement_cycle',
    cashbackSubCaps: [
      { bucket: 'online', cap: 2000, period: 'monthly' },
      { bucket: 'offline', cap: 2000, period: 'monthly' },
    ],
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'utilities', 'government', 'education', 'wallet', 'jewellery', 'railway'],
    warningNote: 'Flat 5% cashback on online spends and 1% on offline spends, each capped at ₹2,000 per statement cycle, with an aggregate maximum of ₹4,000 per statement cycle. Caps are per statement cycle, not calendar month. No cashback on utility, insurance, fuel, rent, wallet, education, jewellery, railways, digital gaming, tolls, government transactions or EMI. Verify the current excluded MCC list before high-value spends.',
    sourceUrl: 'https://www.sbicard.com/en/faq/cashback-sbi-card-faq.page',
    lastVerified: '2026-10-10',
  },
  // SBI Elite: 2 RP/₹100 base, 5x on dining/groceries/dept stores; 1 RP = ₹0.25 (Shop & Smile).
  // No broad airline transfer. Flat point value applies.
  {
    id: 'sbi-elite',
    name: 'SBI Card Elite',
    issuer: 'SBI',
    type: 'rewards',
    annualFee: 4999,
    categoryRates: { dining: 10, groceries: 10, departmental_stores: 10 },
    defaultRate: 50,
    pointConversion: 0.25,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    milestone: { spendRequired: 300000, benefit: 2500, period: 'yearly' },
    lastVerified: '2026-04-30',
  },
  {
    id: 'sbi-prime',
    name: 'SBI Card Prime',
    issuer: 'SBI',
    type: 'rewards',
    annualFee: 2999,
    // ChatGPT: drop generic travel=10; add dining/groceries/dept_stores=10 (10X = 10 RP/₹100)
    // and standing-instruction utilities=5 (20 RP/₹100). Base 2 RP/₹100 stays.
    categoryRates: { dining: 10, groceries: 10, departmental_stores: 10, entertainment: 10, utilities: 5 },
    defaultRate: 50,
    pointConversion: 0.25,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'wallet'], // v3 audit: e-wallet loading (MCC 6540/6541) excluded
    warningNote: '10X categories capped at 7,500 pts/month; SI utilities at 3,000 pts/month; birthday 5X at 1,800 pts/year (informational only, as the engine cannot enforce non-enum sub-category caps).',
    lastVerified: '2026-04-30',
  },
  {
    id: 'sbi-simply-click',
    name: 'SBI SimplyCLICK',
    issuer: 'SBI',
    type: 'rewards',
    annualFee: 499,
    categoryRates: { online: 20, entertainment: 10 }, // 5X other online, 10X partner
    defaultRate: 100, // Verified 2026-04-30 via dual LLM audit: 1 RP/₹100 base
    pointConversion: 0.25,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-30',
  },
  {
    id: 'sbi-simply-save',
    name: 'SBI SimplySAVE',
    issuer: 'SBI',
    type: 'rewards',
    annualFee: 499,
    categoryRates: { groceries: 15, dining: 15, entertainment: 15 }, // 10 RP/₹150 accel
    defaultRate: 150, // ChatGPT correction: current denominator is ₹150, not ₹100 (1 RP/₹150 base)
    pointConversion: 0.25,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Accelerated category points capped at 5,000 pts/month per SBI Card terms.',
    lastVerified: '2026-04-30',
  },
  {
    id: 'sbi-bpcl',
    name: 'SBI BPCL',
    issuer: 'SBI',
    type: 'rewards',
    annualFee: 499,
    categoryRates: { fuel: 8, groceries: 20, dining: 20 },
    defaultRate: 100,
    pointConversion: 0.25,
    excludedCategories: ['rent', 'insurance', 'upi'],
    warningNote: 'Accelerated 13 RP per ₹100 on fuel (≈3.25% as 1 RP = ₹0.25) applies ONLY at BPCL retail fuel outlets where the merchant MID is BPCL, plus 4.25% fuel-surcharge waiver. Fuel at HPCL/IOCL/Shell etc. earns 0 (excluded). 5 RP per ₹100 (~1.25%) on groceries, dining, departmental stores & movies. 1 RP per ₹100 base. RPs redeemable for BPCL fuel vouchers or SBI Rewards catalogue.',
    lastVerified: '2026-05-26',
  },
  {
    id: 'sbi-yatra',
    name: 'SBI Yatra',
    issuer: 'SBI',
    type: 'travel',
    annualFee: 499,
    categoryRates: { travel: 80, dining: 100 },
    defaultRate: 200,
    pointConversion: 0.20,
    travelConversion: 0.50,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'The ₹8,250 worth of Yatra vouchers (welcome benefit) and 6X Reward Points (~6% effective) apply ONLY when booking flights/hotels on yatra.com or the Yatra app using this card. Travel booked via MakeMyTrip, Goibibo, Cleartrip, airline/hotel direct sites or agents earns only the 1 RP per ₹200 base (~0.5%). 1 RP = ₹0.25 generally; Yatra voucher redemptions on Yatra are higher value.',
    lastVerified: '2026-05-26',
  },
  // SBI Card Pulse: 10 RP/₹100 (2.5%) on pharmacy/dining/movies/sports; 2 RP/₹100 (0.5%) base.
  // 1 RP = ₹0.25. Accelerated cap 5,000 RP per statement cycle (modeled as monthly). Fuel excluded.
  {
    id: 'sbi-pulse',
    name: 'SBI Card Pulse',
    issuer: 'SBI',
    type: 'rewards',
    annualFee: 1499,
    categoryRates: { pharmacy: 10, dining: 10, entertainment: 10 }, // 10 RP per ₹100 = 1 pt per ₹10
    defaultRate: 50, // 2 RP per ₹100 = 1 pt per ₹50 (~0.5%)
    pointConversion: 0.25,
    categoryCaps: [
      { category: 'pharmacy', cap: 5000, period: 'monthly', unit: 'points', note: 'Shared 5,000 RP/statement cycle cap across all accelerated categories (pharmacy/dining/movies/sports)' },
      { category: 'dining', cap: 5000, period: 'monthly', unit: 'points', note: 'Shared 5,000 RP/statement cycle cap across all accelerated categories' },
      { category: 'entertainment', cap: 5000, period: 'monthly', unit: 'points', note: 'Shared 5,000 RP/statement cycle cap across all accelerated categories (movies & sports)' },
    ],
    excludedCategories: ['fuel', 'rent', 'upi'],
    warningNote: 'Earns SBI Reward Points: 10 RP per ₹100 (~2.5%) on pharmacy/chemist, dining, movies and sports; 2 RP per ₹100 (~0.5%) on everything else. 1 RP = ₹0.25 (statement credit / vouchers). Accelerated-category points capped at 5,000 RP per statement cycle (shared across pharmacy/dining/movies/sports; modeled here as a monthly cap). "Sports" spends are mapped to the Entertainment category since there is no dedicated Sports category. No points on fuel, rent, wallet, cash advances or EMI. ₹1,499 annual fee, waived at ₹2L annual spend; Noise smartwatch + FITPASS Pro + Netmeds First welcome benefits.',
    feeWaiver: { spendRequired: 200000, period: 'yearly' },
    lastVerified: '2026-07-12',
  },
  {
    id: 'sbi-aurum',
    name: 'SBI Aurum',
    issuer: 'SBI',
    type: 'rewards',
    annualFee: 9999,
    categoryRates: {},
    defaultRate: 100,
    pointConversion: 0.50,
    travelConversion: 1.00,
    excludedCategories: ['rent', 'insurance', 'fuel'],
    milestone: { spendRequired: 1000000, benefit: 10000, period: 'yearly' },
    lastVerified: '2026-04-01',
  },
  {
    id: 'sbi-miles-elite',
    name: 'SBI Miles Elite',
    issuer: 'SBI',
    type: 'travel',
    annualFee: 4999,
    categoryRates: { travel: 50, international: 50, dining: 75 },
    defaultRate: 100,
    pointConversion: 0.40,
    travelConversion: 0.80,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },

  // Apollo SBI Card SELECT. Verified against sbicard.com (May 2026)
  // 10 RP/₹100 on Apollo 24|7 & Apollo Pharmacy; 2 RP/₹100 on Dining/Movies/Entertainment/Travel; 1 RP/₹200 on others
  // 1 RP = 1 Apollo Health Credit = ₹1, REDEEMABLE ONLY FOR APOLLO HEALTH CREDITS
  {
    id: 'sbi-apollo',
    name: 'Apollo SBI Card SELECT',
    issuer: 'SBI',
    type: 'rewards',
    annualFee: 1499,
    // 2X = 1 RP per ₹50 on dining / entertainment / travel.
    // The 10X Apollo rate is merchant specific (Apollo 24|7 and Apollo Pharmacy only),
    // so it lives in merchantRewardRules as sbi-apollo__apollo-pharmacy. A blanket
    // 'pharmacy' rate here would wrongly pay 10X at every chemist.
    categoryRates: { dining: 50, entertainment: 50, travel: 50 },
    defaultRate: 200, // 1 RP per ₹200 on other spends
    pointConversion: 1.00, // 1 RP = ₹1 Health Credit (Apollo-only redemption)
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'wallet'],
    milestone: { spendRequired: 300000, benefit: 1499, period: 'yearly', note: 'Renewal fee reversal on ₹3L annual spend; complimentary Noise Smartwatch worth ₹7,999 on ₹6L annual spend' },
    warningNote: 'Best for Apollo ecosystem users. 10 RP per ₹100 on Apollo 24|7 & Apollo Pharmacy (effective ~10% as Health Credits). 2 RP per ₹100 on Dining, Movies, Entertainment & Travel. 1 RP per ₹200 on all other spends (~0.5%). CRITICAL: 1 Reward Point = 1 Apollo Health Credit = ₹1. REDEEMABLE ONLY for Apollo Health Credits (medicines, diagnostics, consultations at Apollo 24|7 / Apollo Pharmacy / Apollo Hospitals). NOT redeemable as statement credit, vouchers or cash. Welcome: ₹1,500 Apollo 24|7 e-voucher + in-built Apollo Circle Benefits (up to 25% value back on medicines). Health Benefits: 1-year FITPASS PRO + Comprehensive Health Check-up on ₹50K within 90 days. Milestones: renewal fee reversal on ₹3L spend; Noise Smartwatch (₹7,999) on ₹6L. Lounge: 4 domestic/year (1/quarter) + 2-year Priority Pass membership.',
    sourceUrl: 'https://www.sbicard.com/en/personal/credit-cards/apollo-sbi-card-select.html',
    lastVerified: '2026-05-26',
  },
  // Eternal SBI Card (co-brand with Eternal Ltd: Zomato, Blinkit, District, Bistro).
  // Launched 15 Oct 2026; applications opened 22 Oct 2026 in phases via Zomato/Blinkit/District apps.
  // Verified 24 Nov 2026 against sbicard.com: official preferred-partners PDF, T&C booklet and
  // the SEBI-filed launch press release (all hosted on sbicard.com). Requested via the
  // card-request form (2026-11-14) and added 2026-11-24.
  // Earn model: 1% base cashback on other eligible retail spends; the 5% preferred-partner
  // cashback (Uber, Urban Company, Apollo) and ixigo 1% live in merchantRewardRules.
  // The 10%/5% Eternal-app benefits are INSTANT DISCOUNTS, not cashback, so they are noted
  // below but not modeled as earn rates.
  {
    id: 'sbi-eternal',
    name: 'Eternal SBI Card',
    issuer: 'SBI',
    type: 'cashback',
    annualFee: 499,
    categoryRates: {},
    defaultRate: 1,
    feeWaiver: { spendRequired: 200000, period: 'yearly' },
    warningNote: 'Cashback card: 1% on other eligible retail spends, capped ₹500 per month (base-bucket cap not modeled by the engine, so heavy base spend may be overstated). 5% cashback on Uber, Urban Company and Apollo, up to ₹1,000 per statement cycle shared across partners. ixigo: 4% instant discount on flights and hotels with code IXIGOSBI plus 1% cashback. No cashback on transactions under ₹100. Cashback is auto-credited as a statement credit when the statement is generated. Eternal-app benefits are instant discounts, NOT cashback: 10% on Zomato, District, Bistro and Blinkit electronics/beauty, 5% on other Blinkit categories, combined cap ₹2,000 per month across the four platforms, plus a 1+1 District movie ticket once a month (second ticket discount capped ₹200). Joining fee ₹499 + GST with 6 months Zomato Gold; annual fee ₹499 + GST from year two, waived on ₹2,00,000 annual spend per secondary sources (rent and wallet loads reportedly not counted) pending MITC confirmation. Issued on Mastercard and RuPay. The full exclusion list (fuel, rent, utilities, wallet loads, EMI and similar) is NOT yet verified against the T&C booklet and remains needs_verification, so no exclusions are modeled.',
    sourceUrl: 'https://www.sbicard.com/sbi-card-en/assets/docs/pdf/eternal-sbi-card/Eternal-Card-Cashback-Preferred-Partners.pdf',
    lastVerified: '2026-11-24',
  },




  // ────────────────────── AMEX ──────────────────────
  {
    id: 'amex-platinum-travel',
    name: 'Amex Platinum Travel',
    issuer: 'Amex',
    type: 'travel',
    annualFee: 5000,
    // defaultRate 50 = 1 MR per ₹50. Multi-tier annual milestones.
    categoryRates: { travel: 50, international: 50, dining: 50 },
    defaultRate: 50,
    pointConversion: 0.50,
    travelConversion: 1.00,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'utilities', 'emi'],
    milestones: [
      { spendRequired: 400000, benefit: 10000, period: 'yearly', note: '+ ₹10,000 Taj voucher' },
      { spendRequired: 700000, benefit: 0, period: 'yearly', note: '₹20,000 Taj Experiences e-Gift Card, capped at ₹20,000 per Card Membership year; no bonus MR' },
    ],
    warningNote: 'Base earn is 1 MR per ₹50, or roughly 2 percent with MR valued at ₹0.50 baseline and up to ₹1 via the Platinum Travel Collection 18,000 MR travel voucher path. No MR is earned on fuel, insurance, utilities, cash advances or POS EMI. Travel With Points has been paused since 27 Jan 2026, so travel value now comes via the Travel Collection voucher and airline or hotel transfer partners. New applications for this card are currently paused by Amex India; existing cards are unaffected. Renewal fee is ₹5,000 plus GST and is often waived for the first year via referral. Milestones reached on or before 9 September 2026 retain the old structure. From 10 September 2026 the ₹1.9 lakh bonus is removed, ₹4 lakh gives 10,000 bonus MR unchanged, and ₹7 lakh gives a ₹20,000 Taj Experiences e-Gift Card instead of bonus MR, capped at ₹20,000 per Card Membership year. From 1 October 2026 domestic lounge access requires ₹1 lakh net eligible spend posted in the previous calendar quarter; the threshold is relaxed to ₹70,000 for October to December 2026.',
    lastVerified: '2026-07-16',
  },
  {
    id: 'amex-mrcc',
    name: 'Amex MRCC (Membership Rewards)',
    issuer: 'Amex',
    type: 'rewards',
    annualFee: 4500,
    categoryRates: {},
    defaultRate: 50,
    pointConversion: 0.30,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'utilities', 'emi'],
    // Monthly transaction milestones: 1k MR for 4×₹1,500 txns, +1k MR for ₹20k spend.
    milestones: [
      { spendRequired: 6000, benefit: 1000, period: 'monthly', note: '4 × ₹1,500 txns' },
      { spendRequired: 20000, benefit: 1000, period: 'monthly' },
    ],
    warningNote: 'Base earn is 1 MR per ₹50, with MR valued around ₹0.30 as statement credit and higher via the Gold Collection and airline or hotel transfer partners. The two monthly milestones are the core of this card\'s value. New applications are currently paused by Amex India; existing cards are unaffected.',
    lastVerified: '2026-07-16',
  },
  {
    id: 'amex-gold',
    name: 'Amex Gold',
    issuer: 'Amex',
    type: 'rewards',
    annualFee: 1000,
    categoryRates: { dining: 50, travel: 50, online: 50 },
    defaultRate: 50,
    pointConversion: 0.25,
    travelConversion: 0.50,
    excludedCategories: ['rent', 'insurance', 'upi', 'emi', 'fuel'], // fuel excluded effective 12 Jun 2025
    categoryCaps: [
      { category: 'utilities', cap: 10000, period: 'monthly', unit: 'points', note: 'utilities still earn but capped 10k MR/mo' },
    ],
    milestones: [
      { spendRequired: 6000, benefit: 1000, period: 'monthly', note: '6 × ₹1,000 txns' },
    ],
    warningNote: 'Base earn is 1 MR per ₹50. Fuel spends have been excluded since 12 Jun 2025. Utilities still earn but are capped at 10,000 MR per month. The card is strongest when paired with MRCC for the 18K and 24K Gold Collection redemptions. New applications are currently paused by Amex India; existing cards are unaffected.',
    lastVerified: '2026-07-16',
  },
  {
    id: 'amex-smartearn',
    name: 'Amex SmartEarn',
    issuer: 'Amex',
    type: 'rewards',
    annualFee: 0,
    // 10X/5X applies only to listed merchants with monthly caps. Do not model
    // generic fuel/grocery/online accelerators. Keep base only.
    categoryRates: {},
    defaultRate: 50,
    pointConversion: 0.25,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'utilities', 'emi'],
    warningNote: 'Only the flat 1 MR per ₹50 base is modelled here. Accelerated 10X and 5X earn rates apply only at specific listed merchants such as Flipkart and Uber with monthly caps, and are not modelled as generic accelerators. MR is valued around ₹0.25. The card carries a very low fee and is effectively lifetime free in practice. New applications are currently paused by Amex India; existing cards are unaffected.',
    lastVerified: '2026-07-16',
  },
  {
    id: 'amex-platinum-charge',
    wholesaleVerified: true,
    name: 'Amex Platinum Charge',
    issuer: 'Amex',
    type: 'rewards',
    annualFee: 66000,
    categoryRates: { wholesale: 100 }, // per Amex India MR T&C effective 15 Sep 2023: MCC 5300 wholesale earns 1 MR per ₹100 (reduced from base 1 MR per ₹40).
    defaultRate: 40, // 1 MR per ₹40 base for other spends
    pointConversion: 1.00,
    travelConversion: 2.00,
    excludedCategories: ['rent', 'insurance', 'utilities', 'emi'], // fuel earns 5 MR/₹100 capped, NOT excluded
    categoryCaps: [
      { category: 'fuel', cap: 5000, period: 'monthly', unit: 'points', note: '5 MR/₹100 capped 5,000 MR/mo' },
    ],
    warningNote: 'Base earn is 1 MR per ₹40 on general spends and 5 MR per ₹100 on fuel capped at 5,000 MR per month. Wholesale (MCC 5300) earns a reduced 1 MR per ₹100 per Amex India MR terms effective 15 Sep 2023. No MR is earned on rent, insurance, utilities or EMI. This is a charge card with no preset limit and the balance must be paid in full every month. Travel With Points has been paused since 27 Jan 2026, so value now flows through transfer partners. The India transfer ratio is roughly 2 MR to 1 partner mile on airlines, not 1 to 1 as in the US. Annual fee is ₹66,000 plus GST.',
    lastVerified: '2026-07-16',
  },
  {
    id: 'amex-plat-reserve',
    name: 'Amex Platinum Reserve',
    issuer: 'Amex',
    type: 'rewards',
    annualFee: 10000,
    categoryRates: { travel: 50, international: 50 },
    defaultRate: 50, // 1 MR per ₹50 base
    pointConversion: 0.50,
    travelConversion: 1.00,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'utilities', 'emi'],
    warningNote: 'Base earn is 1 MR per ₹50, with accelerated earn on travel and international spend per the category rates. No MR is earned on fuel, insurance, utilities, rent or EMI. Travel With Points has been paused since 27 Jan 2026. This is one of only two Amex India cards still openly accepting new applications. Annual fee is ₹10,000 plus GST.',
    lastVerified: '2026-07-16',
  },

  // ────────────────────── IDFC FIRST ──────────────────────
  // Post-Jan 2026 devaluation: base revised to ₹200 per RP unit
  // IDFC First Select. ChatGPT: remove UPI/insurance from blanket excludes.
  // 3X (3 RP/₹200 ≈ ₹66.67/pt) base; 1X on insurance/utilities/FASTag/railway (₹200/pt); fuel/EMI/cash 0.
  {
    id: 'idfc-select',
    name: 'IDFC First Select',
    issuer: 'IDFC FIRST',
    type: 'rewards',
    annualFee: 0,
    categoryRates: { insurance: 200, utilities: 200 },
    defaultRate: 67,
    pointConversion: 0.25,
    excludedCategories: ['fuel', 'emi'],
    warningNote: 'Tiered earn: 3X ≤ ₹20k/cycle, 10X above. Engine models base 3X. Actual yield higher for big spenders.',
    lastVerified: '2026-04-30',
  },
  // IDFC First Classic. ChatGPT: base is 3X (3 RP/₹200 ≈ ₹66.67/pt), pointConversion 0.25.
  // 1X on insurance/utilities/FASTag/railway; rent/govt/edu/wallet earn 3X; fuel/EMI/cash 0.
  {
    id: 'idfc-classic',
    name: 'IDFC First Classic',
    issuer: 'IDFC FIRST',
    type: 'rewards',
    annualFee: 0,
    categoryRates: { insurance: 200, utilities: 200 },
    defaultRate: 67,
    pointConversion: 0.25,
    excludedCategories: ['fuel', 'emi'],
    lastVerified: '2026-04-30',
  },
  // IDFC First Wealth. ChatGPT: add fuel/emi to exclusions.
  {
    id: 'idfc-wealth',
    name: 'IDFC First Wealth',
    issuer: 'IDFC FIRST',
    type: 'rewards',
    annualFee: 0,
    categoryRates: { insurance: 200, utilities: 200 },
    defaultRate: 67,
    pointConversion: 0.25,
    travelConversion: 0.33,
    excludedCategories: ['fuel', 'emi'],
    warningNote: 'Tiered earn: 3X ≤ ₹20k/cycle, 10X above. Engine models base 3X. Actual yield higher for big spenders.',
    lastVerified: '2026-04-30',
  },
  // IDFC First Millennia. ChatGPT: base 3X = 3 RP/₹200 (₹66.67/pt), not ₹150.
  // 10X incremental spends >₹20k/cycle = ₹20/pt. Rent earns 3X (was wrongly excluded).
  {
    id: 'idfc-millennia',
    name: 'IDFC First Millennia',
    issuer: 'IDFC FIRST',
    type: 'rewards',
    annualFee: 0,
    categoryRates: { utilities: 200, insurance: 200 },
    defaultRate: 67,
    pointConversion: 0.25,
    excludedCategories: ['fuel', 'emi'],
    warningNote: 'Tiered earn: 3X ≤ ₹20k/cycle, 10X above. Engine models base 3X. Actual yield higher for big spenders.',
    lastVerified: '2026-04-30',
  },

  // IDFC First Power+ (HPCL co-branded): 30 RP per ₹150 (5%) on HPCL fuel, capped ₹12,000 spend/cycle.
  // 30 RP per ₹150 (5%) on grocery & utility, capped at just ₹2,000 spend/cycle (₹100 reward).
  // Base: 3 RP per ₹150 = 0.5%. UPI: 0.5% (excludes fuel/grocery/utility/insurance).
  // 1 RP = ₹0.25. Extra 1.5% on fuel only via HP Pay App (not modeled. Separate Happy Coins wallet).
  // Annual fee ₹499.
  {
    id: 'idfc-power-plus',
    name: 'IDFC First Power+',
    issuer: 'IDFC FIRST',
    type: 'cashback',
    annualFee: 499,
    categoryRates: { fuel: 5, groceries: 5, utilities: 5, upi: 0.5 },
    defaultRate: 0.5,
    cashbackCap: 600,
    excludedCategories: ['rent', 'insurance'],
    lastVerified: '2026-04-30',
  },

  // IDFC FIRST Digital RuPay. Available only to existing IDFC FIRST credit cardholders.
  // UPI rewards: 3X RP per ₹150 for transactions ≥ ₹2000, else 1X. Point value ₹0.25/RP.
  {
    id: 'idfc-digital-rupay',
    name: 'IDFC FIRST Digital RuPay',
    issuer: 'IDFC FIRST',
    type: 'rewards',
    annualFee: 199,
    categoryRates: { upi: 50 }, // 3 RP per ₹150 for UPI ≥ ₹2000 → ₹50 per pt (~0.5% at ₹0.25/pt)
    defaultRate: 150, // 1 RP per ₹150 base → ~0.17% at ₹0.25/pt
    pointConversion: 0.25,
    excludedCategories: ['rent', 'fuel'],
    warningNote: 'Available only to existing IDFC FIRST credit cardholders. UPI rewards: 3X RP per ₹150 for transactions ≥ ₹2000, else 1X. Point value ₹0.25/RP. For UPI txns under ₹2000, effective rate is ~0.17% (engine assumes the 3X tier). Welcome benefit ₹200 cashback.',
    lastVerified: '2026-05-26',
  },
  // IDFC FIRST Ashva (metal). Tiered: 5 RP/₹150 base (₹30/pt), 10 RP/₹150 above ₹20k/cycle & birthday.
  // 3 RP/₹150 on Rent, Government, Wallet load, Education. 1 RP/₹150 on Fastag, Railways, Insurance, Utilities.
  // Fuel earns base rewards (1% surcharge waiver up to ₹300/cycle on ₹200–₹5000 txns).
  // Redemption: 1 RP = ₹0.25 (₹0.4 via Travel & Shop app for hotel/flight only). EMI excluded.
  // Joining/Annual fee ₹2,999 + GST.
  {
    id: 'idfc-ashva',
    name: 'IDFC FIRST Ashva',
    issuer: 'IDFC FIRST',
    type: 'rewards',
    annualFee: 2999,
    categoryRates: { rent: 50, government: 50, education: 50, wallet: 50, utilities: 150, insurance: 150, upi: 50 },
    defaultRate: 30,
    pointConversion: 0.25,
    travelConversion: 0.4,
    excludedCategories: ['emi'],
    warningNote: 'Tiered earn: 5 RP/₹150 base, 10 RP/₹150 on incremental spends above ₹20,000/cycle & birthday spends (engine models the base tier. Heavy spenders yield more). Slab categories at 3 RP/₹150: Rent, Government, Wallet load, Education. 1 RP/₹150 on Fastag, Railways, Insurance, Utilities. International spends earn 2X from 26 Oct 2026 (earlier 5X), with 0% forex markup. Reward points earned from July 2026 expire after 24 months. Lounge and movie benefits need ₹20,000 spend in the month. UPI (via linked Digital RuPay): 3 RP/₹150 for txns ≥ ₹2,000. Accelerated 30X on hotel and 15X on flight bookings via IDFC FIRST Bank Mobile App. Redemption: 1 RP = ₹0.25 (₹0.4 on hotels/flights booked via Travel & Shop app). Fuel earns base rewards + 1% surcharge waiver up to ₹300/cycle (1% fuel fee applies if cycle fuel spends exceed ₹30,000). Excluded from reward accrual: cash withdrawal, fees, charges, GST, EMI, Loan-on-Card, Balance Transfer, reversals. Note: fuel, instalments, fees, GST and cash advances do NOT count toward the ₹20k/cycle milestone or the ₹8L annual fee waiver (MITC net-spends rule).',
    lastVerified: '2026-07-11',
    sourceUrl: 'https://www.idfcfirst.bank.in/content/dam/idfcfirstbank/pdf/Ashva/docs/pdoc.pdf',
  },
  {
    id: 'au-lit',
    name: 'AU LIT',
    issuer: 'AU Bank',
    type: 'cashback',
    annualFee: 4999,
    categoryRates: { online: 3.5, groceries: 3.5, dining: 3.5, entertainment: 3.5, travel: 3.5 },
    defaultRate: 1.5,
    cashbackCap: 10000,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },
  {
    id: 'au-vetta',
    name: 'AU Vetta',
    issuer: 'AU Bank',
    type: 'cashback',
    annualFee: 1999,
    categoryRates: { online: 2, groceries: 2, dining: 2 },
    defaultRate: 1,
    cashbackCap: 3000,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },
  {
    id: 'au-altura',
    name: 'AU Altura',
    issuer: 'AU Bank',
    type: 'cashback',
    annualFee: 199,
    categoryRates: { online: 1.5, groceries: 1.5 },
    defaultRate: 1,
    cashbackCap: 500,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },
  {
    id: 'au-altura-plus',
    name: 'AU Altura+',
    issuer: 'AU Bank',
    type: 'cashback',
    annualFee: 799,
    categoryRates: { online: 2, groceries: 2, dining: 2, travel: 2 },
    defaultRate: 1,
    cashbackCap: 1500,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },
  {
    // AU Zenith+: 2 RP per ₹100 on dining/travel/international; 1 RP per ₹100 on other retail spends.
    // 1 RP ≈ ₹0.20 (AU rewards catalog). Milestone: 1,000 RP on ₹75k spend/statement cycle.
    // Annual fee ₹4,999 + GST. Excludes rent, insurance, fuel, wallet loads, govt., utilities, EMI.
    id: 'au-zenith',
    name: 'AU Zenith+',
    issuer: 'AU Bank',
    type: 'rewards',
    annualFee: 4999,
    // spend ratio = ₹ per 1 RP. 2 RP/₹100 → ₹50/pt; 1 RP/₹100 → ₹100/pt
    categoryRates: { dining: 50, travel: 50, international: 50 },
    defaultRate: 100,
    pointConversion: 0.20,
    excludedCategories: ['rent', 'insurance', 'fuel', 'upi', 'utilities'],
    milestone: { spendRequired: 75000, benefit: 200, period: 'monthly' }, // 1000 RP × ₹0.20
    lastVerified: '2026-04-30',
  },
  // ixigo AU Credit Card (co-brand AU Small Finance Bank x ixigo). Lifetime free, Visa and RuPay.
  // Verified 24 Nov 2026 against ixigo.com/travel-credit-card (official rewards, compare and
  // application pages) and au.bank.in/personal-banking/credit-cards/ixigo-au-credit-card.
  // Requested via the card-request form (2026-11-09) and added 2026-11-24.
  // Earn: 5 RP per ₹200 on online, offline POS and UPI (RuPay variant linked to UPI).
  // Point value is an unresolved conflict: AU Bank's page advertises "2.5% rewards on every ₹200"
  // (implies ₹1/RP) while redemption references indicate ₹0.50/RP as ixigo money and ₹0.25 via
  // the standard catalogue. Modeled at ₹0.50 (best-corroborated ixigo money value); the conflict
  // remains needs_verification.
  {
    id: 'au-ixigo',
    name: 'ixigo AU Credit Card',
    issuer: 'AU Bank',
    type: 'rewards',
    annualFee: 0,
    categoryRates: {},
    defaultRate: 40, // 5 RP per ₹200 → ₹40 per point
    pointConversion: 0.50, // needs_verification: ₹1 vs ₹0.50 vs ₹0.25 conflict, see warningNote
    excludedCategories: ['fuel', 'government'],
    milestone: { spendRequired: 75000, benefit: 2500, period: 'quarterly', note: '5,000 bonus RP on ₹75,000 spend per calendar quarter (valued at ₹0.50/RP)' },
    warningNote: '5 reward points per ₹200 on online, offline POS and UPI spends (UPI requires the RuPay variant linked to a UPI app). Excluded from points: government/tax payments, fuel (1% surcharge waiver up to ₹250/month on ₹400 to ₹5,000 transactions applies) and EMI. Point value is NOT confirmed: AU Bank advertises "2.5% rewards on every ₹200" (implies ₹1 per point) while redemption references indicate ₹0.50 per point as ixigo money and ₹0.25 via the standard catalogue; modeled at ₹0.50 and marked needs_verification. Redemption: points convert to ixigo money (flights, hotels, trains, buses on ixigo), minimum 200 points, ₹99 + GST fee per redemption, points valid 2 years. ixigo booking discounts are instant discounts, NOT rewards: 10% off flights and hotels (up to ₹3,000/month each) and buses (up to ₹300/month), plus payment-gateway fee waiver on train bookings. Zero forex markup. Lounges: 16 domestic airport/railway visits plus 1 international per year; domestic access requires ₹50,000 preceding-quarter spend per secondary sources (not confirmed on the official page). Welcome: 1,000 RP + ₹1,000 ixigo money on the first transaction within 30 days. Lifetime free (no joining or annual fee).',
    sourceUrl: 'https://www.ixigo.com/travel-credit-card/rewards-and-benefits',
    lastVerified: '2026-11-24',
  },

  // ────────────────────── KOTAK MAHINDRA ──────────────────────
  {
    id: 'kotak-811',
    name: 'Kotak 811 #Dream Different',
    issuer: 'Kotak',
    type: 'cashback',
    annualFee: 0,
    categoryRates: {},
    defaultRate: 1,
    cashbackCap: 500,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },
  {
    id: 'kotak-league-platinum',
    name: 'Kotak League Platinum',
    issuer: 'Kotak',
    type: 'rewards',
    annualFee: 999,
    categoryRates: {},
    defaultRate: 37.5,
    pointConversion: 0.10,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'wallet', 'government', 'education'],
    warningNote: 'Entry-level rewards card with low value-back. Base 4 RP per ₹150 (~0.27%). 8 RP per ₹150 (~0.53%) applies on special categories (airlines, travel agencies, tour operators, departmental stores, electric sales, durable goods) and on ALL spends only after annual spend crosses ₹2L. 1 RP = ₹0.10 (catalogue/vouchers/travel); ₹0.07 cash redemption (min 2,000 RP), effective June 1 2025. No reward points on wallet load, gaming, insurance, government, rent, education or fuel. Milestone: 4 PVR tickets or 10,000 RP on ₹1.25L spend every 6 months.',
    lastVerified: '2026-07-12',
  },
  // Kotak Royale Signature: 4 RP/₹150 on accelerated categories, 2 RP/₹150 base; 1 RP = ₹0.20 cash / ₹0.25 catalogue.
  {
    id: 'kotak-royale-signature',
    name: 'Kotak Royale Signature',
    issuer: 'Kotak',
    type: 'rewards',
    annualFee: 1999,
    categoryRates: { travel: 37.5, dining: 37.5, international: 37.5 },
    defaultRate: 75,
    pointConversion: 0.20,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'wallet'],
    warningNote: 'Travel-focused rewards card. 4 RP per ₹150 (~0.66%) on hotels, airlines, restaurants, travel agencies, tour operators and international spends; 2 RP per ₹150 (~0.33%) on other spends. 1 RP = ₹0.20 cash / ₹0.25 via Pay-with-Points at POS or Kotak rewards catalogue. 3.5% forex markup (not ideal for international despite the accelerated rate). No points on wallet load, fuel, rent or gaming. Discontinued for new applicants. Existing cardholders only.',
    lastVerified: '2026-07-12',
  },
  {
    id: 'kotak-privy-league',
    name: 'Kotak Privy League Signature',
    issuer: 'Kotak',
    type: 'rewards',
    annualFee: 4999,
    categoryRates: { groceries: 20, fashion: 20, dining: 20, departmental_stores: 20, travel: 20 },
    defaultRate: 50,
    pointConversion: 0.25,
    travelConversion: 0.60,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: '5 RP per ₹100 (~1.25%) on select categories that depend on your chosen plan. Shopper\'s plan (apparel, grocery, consumer durables, departmental stores, restaurants) or Traveller\'s plan (airlines, hotels, restaurants, travel agencies, international). 2 RP per ₹100 (~0.5%) on all other spends. 1 RP = ₹0.25. Exclusive to Kotak Privy League relationship customers; discontinued for new sourcing (existing cardholders only). Paid variant (₹2,500) adds Priority Pass + international lounge access; also available as a free variant with 3.5% forex.',
    lastVerified: '2026-07-12',
  },
  {
    id: 'kotak-zen',
    name: 'Kotak Zen',
    issuer: 'Kotak',
    type: 'cashback',
    annualFee: 499,
    categoryRates: { online: 2.5, dining: 2.5, groceries: 2.5 },
    defaultRate: 1,
    cashbackCap: 1500,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },
  {
    id: 'kotak-veer',
    name: 'Kotak Veer Platinum',
    issuer: 'Kotak',
    type: 'rewards',
    annualFee: 749,
    categoryRates: {},
    defaultRate: 150,
    pointConversion: 0.20,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },

  // ────────────────────── ONECARD ──────────────────────
  {
    id: 'onecard',
    name: 'OneCard',
    issuer: 'OneCard',
    type: 'cashback',
    annualFee: 0,
    categoryRates: {},
    defaultRate: 1,
    cashbackCap: 1000,
    excludedCategories: ['rent', 'insurance', 'fuel'],
    lastVerified: '2026-04-01',
  },

  // ────────────────────── INDUSIND ──────────────────────
  // IndusInd Legend (Official: indusind.com)
  // 1 RP per ₹100 on weekdays (~0.5%), 2 RP per ₹100 on weekends (~1%).
  // Engine models weekday base. 1 RP = ₹0.50 cash. 1.8% forex markup.
  {
    id: 'indusind-legend',
    name: 'IndusInd Legend',
    issuer: 'IndusInd',
    type: 'rewards',
    annualFee: 3000,
    categoryRates: {},
    defaultRate: 100,
    pointConversion: 0.50,
    travelConversion: 0.50,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'utilities', 'education', 'government'],
    warningNote: 'Lifetime-free entry card. 1 RP per ₹100 on weekdays (~0.5%), 2 RP per ₹100 on weekends (~1%). Engine shows the weekday base. Medical/automobile/telecom earn 1 RP/₹100 all week; utilities/insurance/government/education/rent earn 0.7 RP/₹100. 1 RP = ₹0.50 cash (max 5,000 RP/cycle redemption; ₹149 redemption fee). Also transfers to KrisFlyer / Air India Maharaja Club at 400 RP = 100 miles. Low 1.8% forex markup. LOUNGE ACCESS DISCONTINUED effective March 7 2025. Milestone: 3,000 bonus RP on ₹5L annual spend. No points on fuel.',
    lastVerified: '2026-07-12',
  },
  {
    id: 'indusind-pinnacle',
    name: 'IndusInd Pinnacle',
    issuer: 'IndusInd',
    type: 'rewards',
    annualFee: 14999,
    categoryRates: { online: 40, travel: 66.67 },
    defaultRate: 100,
    pointConversion: 0.75,
    travelConversion: 0.75,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Online-shopping focused. 2.5 RP per ₹100 on e-commerce/online spends (~1.9% at ₹0.75/pt, no brand restrictions); 1.5 RP per ₹100 on online travel & airline bookings; 1 RP per ₹100 on PoS/offline spends. 1 RP = ₹0.75 for cash credit (capped 7,500 RP/month); also converts to KrisFlyer at 200 RP = 100 miles. Joining fee ₹14,999, no renewal. 3.5% forex. Fuel earns nothing. Note: the "online" accelerated rate applies to genuine e-commerce MCCs. Verify large offline spends default to 1 RP/₹100.',
    lastVerified: '2026-07-12',
  },
  {
    id: 'indusind-nexxt',
    name: 'IndusInd Nexxt',
    issuer: 'IndusInd',
    type: 'rewards',
    annualFee: 0,
    categoryRates: {},
    defaultRate: 150,
    pointConversion: 0.40,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'India\'s first interactive credit card with LED buttons. Toggle Credit / EMI / Rewards at the POS terminal. Flat earn: 1 Reward Point per ₹150 (~0.27% at ₹0.40/pt). EMI conversion available at 6/12/18/24 months (12% interest). Points redeemable as cash credit or via Points+Pay. Priority Pass available on request. No accelerated categories. This card\'s draw is the interactive form factor and EMI flexibility, not reward rate.',
    lastVerified: '2026-07-12',
  },
  {
    id: 'indusind-platinum-aura',
    name: 'IndusInd Platinum Aura',
    issuer: 'IndusInd',
    type: 'rewards',
    annualFee: 699,
    categoryRates: { groceries: 100, utilities: 100 },
    defaultRate: 200,
    pointConversion: 0.20,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    discontinued: true,
    warningNote: 'DISCONTINUED. IndusInd has withdrawn the Platinum Aura Credit Card (listed among discontinued cards in the current IndusInd MITC). Existing holders retain the card; not available to new applicants.',
    lastVerified: '2026-07-12',
  },
  {
    id: 'indusind-tiger',
    name: 'IndusInd Tiger',
    issuer: 'IndusInd',
    type: 'rewards',
    annualFee: 0,
    categoryRates: {},
    defaultRate: 100,
    pointConversion: 0.40,
    travelConversion: 0.40,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'utilities', 'government', 'education'],
    warningNote: 'Lifetime-free co-brand (Tiger Fintech / Bajaj Capital). Tiered "Magnificent Rewards": 1 RP per ₹100 at the base tier, ramping up to 6 RP per ₹100 (~2.4% cash) once annual spend crosses ₹5L. The engine models the conservative base tier, so heavy spenders earn substantially more. 1 RP = ₹0.40 cash (max 5,000 RP/month redemption); best value via Air India Maharaja Club transfer at 1:1, or KrisFlyer at 4 RP = 1 mile. Low 1.5% forex. 2 domestic lounge visits/quarter + 2 international/year. No points on fuel; accelerated rewards exclude utilities, insurance, rent, government, education and real estate.',
    lastVerified: '2026-07-12',
  },
  {
    id: 'indusind-eazy-diner',
    name: 'IndusInd EazyDiner Signature',
    issuer: 'IndusInd',
    type: 'cashback',
    annualFee: 2999,
    categoryRates: { dining: 5, online: 2 },
    defaultRate: 1,
    cashbackCap: 2500,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Up to 50% off dining is delivered ONLY when the bill is booked through the EazyDiner app / website at partner restaurants (then paid with this card). Walk-in payments at the same restaurant without an EazyDiner reservation earn only base dining rewards. Includes complimentary EazyDiner Prime membership. 2% reward points on other spends.',
    lastVerified: '2026-05-26',
  },

  // ────────────────────── RBL BANK ──────────────────────
  {
    id: 'rbl-shoprite',
    name: 'RBL ShopRite',
    issuer: 'RBL',
    type: 'cashback',
    annualFee: 0,
    categoryRates: { groceries: 5, online: 2 },
    defaultRate: 1,
    cashbackCap: 500,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'utilities', 'education', 'government', 'wallet'], // v3 audit: per RBL Shoprite T&C
    warningNote: '20 RP per ₹100 (~5%) ONLY at grocery & departmental store MCCs (in-store or online supermarkets. BigBasket / Blinkit / Zepto / DMart Ready / supermarket POS). Grocery purchases on Amazon, Flipkart or Quick-commerce that classify under "online retail" MCC earn only the base 2 RP per ₹100. 1 RP = ₹0.25.',
    lastVerified: '2026-05-26',
  },
  // IndianOil RBL XTRA: Fuel Points product. 15 FP/₹100 at IOCL (7.5% at ₹0.5/FP), 2 FP/₹100 elsewhere (1%).
  {
    id: 'rbl-indianoil-xtra',
    name: 'IndianOil RBL XTRA',
    issuer: 'RBL',
    type: 'cashback',
    annualFee: 1500,
    categoryRates: { fuel: 7.5 },
    defaultRate: 1,
    categoryCaps: [{ category: 'fuel', cap: 1000, period: 'monthly', unit: 'rupees' }],
    milestones: [{ spendRequired: 75000, benefit: 500, period: 'quarterly' }],
    feeWaiver: { spendRequired: 275000, period: 'yearly' },
    warningNote: '7.5% is earned as 15 Fuel Points per ₹100 ONLY at IndianOil (IOCL) fuel stations, capped at 2,000 Fuel Points per month (about ₹1,000). Fuel at HPCL, BPCL, Shell etc earns only the base rate. All other spends earn 2 Fuel Points per ₹100 (about 1%). 1 Fuel Point = ₹0.50, redeemable only as XTRA Reward Points for fuel at IndianOil stations, not statement credit. The 1% fuel surcharge waiver (up to ₹200/month) is extra and not modeled here. Quarterly milestone: 1,000 Fuel Points (about ₹500) on ₹75,000 spend per calendar quarter. The 3,000 Fuel Point welcome benefit on the first ₹500+ spend within 30 days is not modeled. Full exclusion list per RBL T&C is not yet verified.',
    sourceUrl: 'https://www.rbl.bank.in/personal-banking/cards/credit-cards/indianoil-rbl-bank-xtra-credit-card',
    lastVerified: '2026-10-10',
    rewardCurrencyNote: 'Earns Fuel Points redeemable only for fuel at IndianOil outlets, not statement credit.',
  },
  {
    id: 'rbl-world-safari',
    name: 'RBL World Safari',
    issuer: 'RBL',
    type: 'travel',
    annualFee: 3000,
    categoryRates: { travel: 75, international: 75, dining: 100 },
    defaultRate: 150,
    pointConversion: 0.30,
    travelConversion: 0.60,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },
  {
    id: 'rbl-fun-plus',
    name: 'RBL Fun+',
    issuer: 'RBL',
    type: 'cashback',
    annualFee: 500,
    categoryRates: { entertainment: 5, dining: 3, online: 3 },
    defaultRate: 1,
    cashbackCap: 1000,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },
  {
    id: 'rbl-movies-more',
    name: 'RBL Movies & More',
    issuer: 'RBL',
    type: 'cashback',
    annualFee: 500,
    categoryRates: { entertainment: 5, dining: 2 },
    defaultRate: 1,
    cashbackCap: 750,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Headline movie-ticket benefit (Buy 1 Get 1, up to ₹200 off) is delivered ONLY when tickets are booked through BookMyShow using this card. Direct theatre / PVR-INOX app / other ticketing-site bookings earn only the base 5 RP per ₹100 on entertainment MCC, with no BOGO. 1 RP = ₹0.25.',
    lastVerified: '2026-05-26',
  },
  // RBL Icon: 8 RP/₹100 base, 10 RP/₹100 dining/travel; 1 RP = ₹0.30. Flat point value.
  {
    id: 'rbl-icon',
    name: 'RBL Icon',
    issuer: 'RBL',
    type: 'rewards',
    annualFee: 3500,
    categoryRates: { dining: 80, travel: 80 },
    defaultRate: 125,
    pointConversion: 0.30,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-30',
  },
  {
    // RBL Insignia Preferred Banking. Source: official T&C PDF
    // (drws17a9qx558.cloudfront.net/document/credit-cards/terms-conditions-insignia-credit-card.pdf, §3.3)
    // 5 RP per ₹100 domestic retail (₹20/pt); 10 RP per ₹100 international (₹10/pt).
    // 1 RP = ₹0.25 (rblrewards.com catalog). Annual fee ₹7,000 (waived on ₹10L spend).
    // Milestone: ₹8,000 voucher on ₹8L annual spend.
    // NOTE: Unusually generous. T&C define "Retail Transaction" broadly and list NO category
    // exclusions for rewards. Rent, utilities, insurance, education, fuel ALL earn full points.
    // This is a key reason high spenders hold this card.
    id: 'rbl-insignia',
    name: 'RBL Insignia',
    issuer: 'RBL',
    type: 'rewards',
    annualFee: 7000,
    categoryRates: { international: 10 },
    defaultRate: 20,
    pointConversion: 0.25,
    excludedCategories: [],
    milestone: { spendRequired: 800000, benefit: 8000, period: 'yearly' },
    feeWaiver: { spendRequired: 1000000, period: 'yearly' },
    warningNote: 'The ₹99 + GST reward redemption fee does not apply to Insignia cards. Forex markup is 1.5%. Miles transfers use 3 Reward Points per partner mile or point, with no Insignia redemption fee.',
    lastVerified: '2026-04-30',
  },
  {
    id: 'rbl-lumiere',
    name: 'RBL Lumière',
    issuer: 'RBL',
    type: 'rewards',
    annualFee: 50000,
    categoryRates: {},
    defaultRate: 50,
    pointConversion: 1,
    excludedCategories: [],
    warningNote: 'Earn 4 RP per ₹200 on eligible spends. Purchases through lumiere.rbl.bank.in earn 20 RP per ₹200 (5X); this channel-specific accelerator is not applied to generic online spends. Annual fee ₹50,000 + GST. The TRV-based fee waiver programme has no published terms, so no waiver is modelled. 1 RP = ₹1. Forex markup 0%. Welcome benefit: ₹30,000 Taj Experiences or Marriott e-gift card after a retail transaction within 37 days and fee payment. Product terms do not itemise reward exclusions; bank-wide MITC rules apply, including no base points on EMI conversions.',
    sourceUrl: 'https://webassets.rbl.bank.in/document/credit-cards/tnc-lumiere-credit-card.pdf',
    lastVerified: '2026-11-28',
  },
  {
    id: 'rbl-nova',
    name: 'RBL Nova',
    issuer: 'RBL',
    type: 'rewards',
    annualFee: 12500,
    categoryRates: {},
    defaultRate: 50,
    pointConversion: 1,
    excludedCategories: ['fuel', 'utilities', 'insurance', 'rent', 'education', 'government', 'wallet', 'railways', 'quasi_cash', 'contracted_services', 'cash', 'misc_5960', 'bills2pay', 'emi_charges', 'gst'],
    feeWaiver: { spendRequired: 1000000, period: 'yearly' },
    milestones: [{ spendRequired: 300000, benefit: 10000, period: 'quarterly', note: '₹10,000 e-gift card per calendar quarter' }],
    warningNote: 'Earn 4 RP per ₹200 on eligible spends. Flights, hotels and e-gift cards bought through nova.rbl.bank.in earn 12 RP per ₹200 (3X), with accelerated points capped at 30,000 per calendar month. The portal accelerator and its cap are not applied to generic travel spends. Annual fee ₹12,500 + GST; next year\'s fee is waived on ₹10 lakh spend in a card anniversary year. 1 RP = ₹1 and points expire after 36 months. Exclusions include fuel and auto, utilities, insurance, quasi-cash, rent (6513), wallets (6540), education, government, contracted services, cash, railways, MCC 5960, Bills2Pay, EMI charges and GST. Welcome and renewal benefit: ₹12,500 Taj Experiences or Luxe e-gift card. Forex markup 2%.',
    sourceUrl: 'https://webassets.rbl.bank.in/document/credit-cards/tnc-nova-credit-card.pdf',
    lastVerified: '2026-11-28',
  },
  {
    id: 'rbl-world-safari-plus',
    name: 'RBL World Safari Plus',
    issuer: 'RBL',
    type: 'travel',
    annualFee: 6000,
    categoryRates: { travel: 50 },
    defaultRate: 100,
    pointConversion: 0.10,
    travelConversion: 1,
    excludedCategories: ['fuel', 'utilities', 'wallet', 'insurance', 'railways', 'rent', 'misc_5960'],
    milestones: [
      { spendRequired: 750000, benefit: 0, period: 'yearly', note: 'Club Marriott membership per membership year' },
      { spendRequired: 1500000, benefit: 20000, period: 'yearly', note: '₹20,000 Marriott or Taj voucher per membership year' },
    ],
    warningNote: 'Earn 5 RP per ₹100 on airlines, hotels and transportation booked on rblrewards.rbl.bank.in. Other domestic travel earns 2 RP per ₹100 and other spends earn 1 RP per ₹100. The portal-only 5 RP rate is not applied to generic travel. No base points on fuel and auto, utilities, wallets, insurance, railways, rent or MCC 5960. International earn needs verification: product terms publish no separate rate and do not clearly say these spends earn nothing, so the 1 RP per ₹100 rate is used with this caveat. 1 RP = ₹1 on flight and hotel bookings and ₹0.10 on other redemptions. Annual fee ₹6,000 + GST with no published waiver. Welcome benefit 6,000 RP. Forex markup 0%. Miles transfers cost ₹99 + taxes per request.',
    sourceUrl: 'https://webassets.rbl.bank.in/document/credit-cards/tnc-world-safari-plus.pdf',
    lastVerified: '2026-11-28',
  },
  {
    id: 'rbl-iglobe',
    name: 'RBL iGlobe',
    issuer: 'RBL',
    type: 'travel',
    annualFee: 3000,
    categoryRates: { international: 10 },
    defaultRate: 20,
    pointConversion: 0.25,
    excludedCategories: ['emi', 'cash_withdrawals', 'fees', 'charges', 'gst'],
    milestones: [
      { spendRequired: 500000, benefit: 2500, period: 'yearly', note: '10,000 bonus RP; rupee benefit uses the estimated ₹0.25/RP' },
      { spendRequired: 800000, benefit: 2500, period: 'yearly', note: 'Another 10,000 bonus RP; rupee benefit uses the estimated ₹0.25/RP' },
    ],
    warningNote: 'Earn 5 RP per ₹100 on domestic spends and 10 RP per ₹100 on international spends. EMI, cash withdrawals, fees, charges and GST are excluded. Annual fee ₹3,000 + GST. For NRI customers, bills can be paid only by standing instruction from an RBL NRE savings account. Milestones: 10,000 bonus RP at ₹5 lakh yearly spend and another 10,000 RP at ₹8 lakh. RBL does not publish a point value, so ₹0.25/RP is a catalogue estimate and needs verification. Reward redemption fee ₹99 + GST. Forex markup 1.5%. Welcome benefit: ₹3,000 MakeMyTrip voucher.',
    sourceUrl: 'https://webassets.rbl.bank.in/document/credit-cards/terms-conditions-iglobe-credit-card.pdf',
    lastVerified: '2026-11-28',
  },

  // ────────────────────── YES BANK ──────────────────────
  // Yes Marquee: 36 RP/₹200 online (capped 100k RP/cycle), 18 RP/₹200 offline, 10 RP/₹200 utilities.
  {
    id: 'yes-marquee',
    name: 'Yes Marquee',
    issuer: 'Yes Bank',
    type: 'rewards',
    annualFee: 4999,
    categoryRates: { online: 5.56, utilities: 20 },
    defaultRate: 11.11,
    pointConversion: 0.25,
    excludedCategories: ['rent', 'fuel', 'government', 'wallet', 'upi'],
    categoryCaps: [
      { category: 'online', cap: 100000, period: 'monthly', unit: 'points', note: 'Online accelerated capped 100,000 RP per statement cycle' },
    ],
    warningNote: '36 RP per ₹200 (~4.5% at ₹0.25/RP) on online spends, capped 100,000 RP per statement cycle; 18 RP per ₹200 (~2.25%) offline base; 10 RP per ₹200 (~1.25%) on utilities/recharge/bill payments. 1 RP = ₹0.25. Joining fee ₹9,999 (one-time; not modeled in annualFee), recurring annual fee ₹4,999 waived at ₹10L/yr. 1% forex. Post-May-2025 devaluation excludes fuel, rent, government, marketing/advertising, wallet loads and EMI transactions from earning. Redemption via YES Rewardz portal; flights/hotels valued at ₹0.25/pt but capped at 70% of invoice or 3L points/month; points expire 36 months from accrual. Lounges: unlimited international + 6 domestic/quarter. Sources conflict on whether the ₹1L preceding-quarter spend criteria is enforced (verify with issuer). BOGO BookMyShow 3x/mo (ticket ≤ ₹800). 1% surcharge on rental/wallet transactions. From Jan 2026 YES levies 1% surcharge on utility/education payments and wallet loads above monthly thresholds. YES Bank has run repeated devaluations through 2025-26. Verify before high-commitment decisions.',
    feeWaiver: { spendRequired: 1000000, period: 'yearly' },
    lastVerified: '2026-07-16',
  },
  {
    id: 'yes-premia',
    name: 'Yes Premia',
    issuer: 'Yes Bank',
    type: 'rewards',
    annualFee: 4999,
    categoryRates: { travel: 60, dining: 60, online: 75 },
    defaultRate: 100,
    pointConversion: 0.35,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Not in YES Bank\'s current marketed lineup. Likely discontinued/renamed in the 2024 revamp. Legacy data, unverified. YES Bank has run repeated devaluations through 2025-26.',
    needsLiveMITCFetch: true,
    lastVerified: '2026-07-16',
  },
  {
    id: 'yes-first-preferred',
    name: 'YES Elite+ (formerly First Preferred)',
    issuer: 'Yes Bank',
    type: 'rewards',
    annualFee: 999,
    categoryRates: { dining: 100, entertainment: 100 },
    defaultRate: 200,
    pointConversion: 0.20,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Renamed YES ELITE+ in the early-2024 lineup revamp. Reward structure shown is legacy Yes First Preferred data and NOT verified against current ELITE+ terms. Treat with caution. YES Bank has run repeated devaluations through 2025-26.',
    needsLiveMITCFetch: true,
    lastVerified: '2026-07-16',
  },
  // YES Reserv (renamed from Yes First Exclusive in the early-2024 revamp).
  // Id kept as 'yes-first-exclusive' to preserve stored user preferences and redemption mappings.
  {
    id: 'yes-first-exclusive',
    name: 'YES Reserv',
    issuer: 'Yes Bank',
    type: 'rewards',
    annualFee: 2499,
    categoryRates: { online: 8.33, utilities: 33.33, insurance: 33.33, education: 33.33 },
    defaultRate: 16.67,
    pointConversion: 0.25,
    excludedCategories: ['rent', 'fuel', 'government', 'wallet', 'upi'],
    categoryCaps: [
      { category: 'online', cap: 36000, period: 'monthly', unit: 'points', note: 'Overall statement-cycle cap of 36,000 RP; applied to online as the dominant earner (engine supports per-category not overall caps)' },
    ],
    warningNote: 'Renamed from Yes First Exclusive to YES Reserv in the early-2024 revamp. 24 RP per ₹200 (~3% at ₹0.25/RP) on online spends; 12 RP per ₹200 (~1.5%) offline base; 6 RP per ₹200 (~0.75%) on select categories (utilities, insurance, education, cable/streaming). Overall cap 36,000 RP per statement cycle. Modeled here on the online bucket since our engine supports per-category caps, not an overall cap. Fee ₹2,499 (joining waived at ₹40k in 30 days; annual waived at ₹3L). ~1.75% forex. Exclusions: government, marketing/advertising, rent, wallet, fuel, EMI. Lounges: 3 domestic/quarter + 6 international/yr, domestic subject to ₹1L preceding-quarter spend criteria (since Apr 2025). Optional paid rewards-subscription plans (2X/3X/5X earn) available but not modeled. From Jan 2026 YES levies 1% surcharge on utility/education payments and wallet loads above monthly thresholds. YES Bank has run repeated devaluations through 2025-26. Verify before high-commitment decisions.',
    feeWaiver: { spendRequired: 300000, period: 'yearly' },
    lastVerified: '2026-07-16',
  },
  {
    id: 'yes-prosperity-edge',
    name: 'Yes Prosperity Edge',
    issuer: 'Yes Bank',
    type: 'cashback',
    annualFee: 0,
    categoryRates: { groceries: 2, fuel: 2, utilities: 2 },
    defaultRate: 1,
    cashbackCap: 500,
    excludedCategories: ['rent', 'insurance', 'upi'],
    warningNote: 'Prosperity family predates YES\'s 2024 revamp, not in the current marketed lineup (Marquée, Reserv, Elite+, POP Club, Klick, PaisaSave). Legacy data, unverified. YES Bank has run repeated devaluations through 2025-26.',
    needsLiveMITCFetch: true,
    lastVerified: '2026-07-16',
  },
  // YES Bank Paisabazaar PaisaSave (upgraded structure launched Dec 16 2025).
  // 12 RP per ₹200 (6%) on dining and travel, shared ₹3,000/month cashback cap.
  // 1 RP = ₹1 statement credit, so modelled as a cashback card. Requested by users
  // via the card-request form (2026-09-06) and added 2026-09-19.
  {
    id: 'yes-paisasave',
    name: 'YES Bank Paisabazaar PaisaSave',
    issuer: 'Yes Bank',
    type: 'cashback',
    annualFee: 499,
    categoryRates: { dining: 6, travel: 6 },
    defaultRate: 1,
    categoryCaps: [
      { category: 'dining', cap: 3000, period: 'monthly', unit: 'rupees', note: 'Shared 6% cap across dining and travel' },
      { category: 'travel', cap: 3000, period: 'monthly', unit: 'rupees', note: 'Shared 6% cap across dining and travel' },
    ],
    excludedCategories: ['rent', 'insurance', 'fuel', 'utilities', 'government'],
    feeWaiver: { spendRequired: 120000, period: 'yearly' },
    warningNote: '6% is paid as 12 reward points per ₹200 on dining and travel, with 1 reward point equal to ₹1 of statement credit. The 6% earning is capped at ₹3,000 per month shared across dining and travel; spends beyond the cap drop to 1%. All other online, offline and UPI spends earn 1%. UPI transactions do not earn the 6% dining and travel rate. Joining fee is nil and the ₹499 fee applies from the second year, waived on ₹1.2L of annual spend. The RuPay virtual variant is reported as lifetime free; that variant fee, plus the full exclusion list (education, jewellery, wallet loads, EMI and similar), forex markup and any redemption minimum are NOT confirmed from the YES Bank MITC and remain needs_verification. Exclusions modelled here conservatively as fuel, rent, utilities, insurance and government.',
    sourceUrl: 'https://www.paisabazaar.com/yes-bank/paisabazaar-paisasave-credit-card/',
    lastVerified: '2026-09-19',
  },



  // ────────────────────── BOB (BANK OF BARODA) ──────────────────────
  {
    id: 'bob-premier',
    name: 'BOB Premier',
    issuer: 'Bank of Baroda',
    type: 'rewards',
    annualFee: 1000,
    categoryRates: { travel: 10, dining: 10, international: 10 },
    defaultRate: 50,
    pointConversion: 0.25,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'utilities', 'telecom'],
    categoryCaps: [
      { category: 'travel', cap: 2000, period: 'monthly', unit: 'points', note: '5X accelerated capped 2,000 RP/statement cycle shared across travel/dining/international' },
      { category: 'dining', cap: 2000, period: 'monthly', unit: 'points', note: 'Shared 2,000 RP/cycle accelerated cap' },
      { category: 'international', cap: 2000, period: 'monthly', unit: 'points', note: 'Shared 2,000 RP/cycle accelerated cap' },
    ],
    warningNote: '5X reward points (10 RP per ₹100, ~2.5%) on travel, dining and international spends; 2 RP per ₹100 (~0.5%) on other eligible spends. 1 RP = ₹0.25 (cash credit / vouchers). Accelerated 5X capped at 2,000 RP per statement cycle (shared across travel/dining/international). High 3.5% forex markup offsets the international accelerated rate. No points on fuel, utilities, telecom, rent, insurance. 1 complimentary domestic lounge visit/quarter (requires ₹20,000 previous-quarter spend from Jan 1 2025). Unaffected by the Jul 15 2026 lounge-threshold change. Accidental death cover removed for cards issued after Jul 15 2026, and discontinued for existing eligible cards from Aug 25 2026. Currently offered Lifetime Free for eligible new applicants (limited-period offer); standard joining/annual fee ₹1,000. Jul 15 2026 revision changed no reward earn rates.',
    lastVerified: '2026-07-16',
  },
  // BoB Eterna: 3.75% on travel/dining/online, 2% forex, unlimited dom lounge. LTF offers available.
  {
    id: 'bob-eterna',
    name: 'BOB Eterna',
    issuer: 'Bank of Baroda',
    type: 'rewards',
    annualFee: 2499,
    categoryRates: { online: 6.67, travel: 6.67, dining: 6.67, entertainment: 6.67, international: 6.67 },
    defaultRate: 33.33,
    pointConversion: 0.25,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'utilities'],
    categoryCaps: [
      { category: 'online', cap: 5000, period: 'monthly', unit: 'points', note: '5X accelerated capped 5,000 RP/statement cycle (shared across online/travel/dining/movies/international)' },
      { category: 'travel', cap: 5000, period: 'monthly', unit: 'points', note: 'Shared 5,000 RP/cycle accelerated cap' },
      { category: 'dining', cap: 5000, period: 'monthly', unit: 'points', note: 'Shared 5,000 RP/cycle accelerated cap' },
    ],
    warningNote: '15 RP per ₹100 (~3.75%) on online shopping, travel, dining, movies and international spends; 3 RP per ₹100 (~0.75%) on other spends. 1 RP = ₹0.25 (redeemable as cash credit or on BOBCARD portal). Accelerated 5X capped at 5,000 RP per statement cycle (shared across the accelerated categories). Low 2% forex markup. Unlimited domestic lounge access requires ₹40,000 preceding-quarter spend until Sep 30 2026; from Oct 1 2026 the requirement rises to ₹75,000/preceding-quarter. No international lounge. BOGO movie tickets on District app (max ₹250/mo). Milestones: 10,000 RP on ₹50k in 60 days + 20,000 RP on ₹5L annual spend. Finance charge raised 3.25%→3.75%/month effective Jul 15 2026. Accidental death cover discontinued (new cards after Jul 15 2026; existing cards from Aug 25 2026). Currently offered Lifetime Free for eligible new applicants (₹12L+ income; existing BOB cardholders not eligible for LTF); standard fee ₹2,499. No points on fuel, utilities, rent, insurance. Jul 15 2026 BOBCARD revision changed no reward earn rates.',
    lastVerified: '2026-07-16',
  },
  // BoB Cashback: 5% online (min 4 txns), 1% offline. ₹1500/month cap.
  {
    id: 'bob-cashback',
    name: 'BOB Cashback',
    issuer: 'Bank of Baroda',
    type: 'cashback',
    annualFee: 499,
    categoryRates: { online: 5 },
    defaultRate: 1,
    cashbackCap: 1500,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'utilities', 'wallet', 'government', 'education'],
    warningNote: '5% cashback on online spends (subject to minimum monthly spend / transaction conditions), 1% on offline; capped ₹1,500/month. BOBCARD expanded its MCC exclusion list effective April 1 2026. Utilities, insurance, rent, wallet, government, education and several everyday categories no longer earn rewards. Verify current excluded MCCs before high-value spends. Jul 15 2026 BOBCARD revision changed no reward earn rates for this card.',
    lastVerified: '2026-07-16',
  },
  {
    id: 'bob-easy',
    name: 'BOB Easy',
    issuer: 'Bank of Baroda',
    type: 'rewards',
    annualFee: 500,
    categoryRates: { groceries: 20, entertainment: 20 },
    defaultRate: 100,
    pointConversion: 0.20,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    categoryCaps: [
      { category: 'groceries', cap: 1000, period: 'monthly', unit: 'points', note: '5X accelerated shared cap 1,000 RP/statement cycle (shared across groceries/departmental stores and movies)' },
      { category: 'entertainment', cap: 1000, period: 'monthly', unit: 'points', note: 'Shared 1,000 RP/cycle accelerated cap' },
    ],
    warningNote: '5 RP per ₹100 (~1% at ₹0.20/RP) on groceries, departmental stores and movies, capped at 1,000 accelerated RP per statement cycle (shared); 1 RP per ₹100 (~0.2%) on other eligible spends. 1 RP = ₹0.20 (cash credit / vouchers). Fee ₹500 waived on ₹6,000 spend in 60 days (joining) and ₹35,000 annual spend; currently offered as limited-period Lifetime Free for eligible applicants. No lounge access. 3.5% forex markup. RuPay variant supports UPI at base rate only (Visa/MC variants do not earn on UPI). BOBCARD expanded MCC exclusions effective April 1 2026 (utilities, insurance, rent, wallet, government, education excluded). Accidental death cover removed for cards issued after Jul 15 2026. Jul 15 2026 BOBCARD revision changed no reward earn rates.',
    feeWaiver: { spendRequired: 35000, period: 'yearly' },
    lastVerified: '2026-07-16',
  },

  // ────────────────────── CANARA BANK ──────────────────────
  // Canara Insignia: 4 RP/₹150; 1 RP = ₹0.25. No major airline transfer programme.
  {
    id: 'canara-insignia',
    name: 'Canara Insignia',
    issuer: 'Canara Bank',
    type: 'rewards',
    annualFee: 4999,
    categoryRates: { dining: 75, travel: 75, online: 100 },
    defaultRate: 150,
    pointConversion: 0.25,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-30',
  },

  // ────────────────────── STANDARD CHARTERED ──────────────────────
  // SC Ultimate: 3.3% cashback on all spends
  {
    id: 'sc-ultimate',
    name: 'Standard Chartered Ultimate',
    issuer: 'Standard Chartered',
    type: 'cashback',
    annualFee: 5000,
    categoryRates: { utilities: 2, groceries: 2, insurance: 2, education: 2, government: 2 },
    defaultRate: 3.33,
    excludedCategories: ['rent', 'fuel', 'wallet'],
    warningNote: '5 Reward Points per ₹150 (~3.33%, 1 RP = ₹1) on general retail with NO monthly earn cap. Since Apr 2 2023 (revision still in force), utilities, supermarkets/groceries, insurance, education/schools, property management and government payments earn a reduced 3 RP per ₹150 (~2%). No points on fuel (1% surcharge waiver capped ₹1,000/mo); 1% processing fee applies on rent payments. Points redeemable ONLY via SC 360° portal for vouchers/merchandise. No statement cashback, no airline/mile transfers; points expire 3 years from accrual. 2% forex; 5% duty-free cashback capped ₹1,000/cycle. 12 lounge visits/yr (international visit needs ₹20,000 previous-month spend); 12 golf games/yr. MIGRATION: SC\'s standalone card portfolio is being transferred to Federal Bank (deed executed May 4 2026); expect re-carding/renaming within CY2026. Verify terms before relying on long-term value.',
    rewardCurrencyNote: 'Earns SC 360° Reward Points. Redeemable only for vouchers/merchandise on the SC rewards portal, not statement cashback.',
    lastVerified: '2026-07-16',
  },
  // SC Smart: 2% online (₹1,000/mo cap), 1% offline (₹500/mo cap). No fuel.
  {
    id: 'sc-smart',
    name: 'Standard Chartered Smart',
    issuer: 'Standard Chartered',
    type: 'cashback',
    annualFee: 499,
    categoryRates: { online: 2, insurance: 2, utilities: 2, telecom: 2, government: 2 },
    defaultRate: 1,
    cashbackCap: 1500,
    excludedCategories: ['rent', 'fuel'],
    warningNote: '2% cashback on ALL online spends (any category, including utilities, telecom, insurance and government paid online) capped ₹1,000/month; 1% on offline spends capped ₹500/month (separate caps, max ₹1,500/mo total). No cashback on fuel and no fuel surcharge waiver. No lounge access. Fee ₹499 waived on ₹1.2L annual spend. Redemption via SC 360° portal (min ₹1,000 first redemption). New applications reportedly paused pending the Federal Bank migration. Existing cards continue to work unchanged. MIGRATION: SC\'s standalone card portfolio is being transferred to Federal Bank (deed executed May 4 2026); expect re-carding/renaming within CY2026. Verify terms before relying on long-term value.',
    feeWaiver: { spendRequired: 120000, period: 'yearly' },
    lastVerified: '2026-07-16',
  },
  {
    id: 'sc-digismart',
    name: 'Standard Chartered DigiSmart',
    issuer: 'Standard Chartered',
    type: 'cashback',
    annualFee: 588,
    categoryRates: {},
    defaultRate: 0,
    cashbackCap: 600,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'utilities', 'telecom', 'online'],
    warningNote: 'DigiSmart earns NO reward points and NO general category cashback. Its value is entirely from merchant-specific promo-code discounts: 20% off Myntra (max ₹700, 1/mo), 10% off Zomato (max ₹150, 5/mo), 10% off Blinkit/Grofers (max ₹1,000/mo, 5 txns), 15% cashback on Ola rides (max ₹600/mo), BOGO INOX movie tickets on weekends (max ₹200, 2/mo), 20% off Yatra domestic flights (max ₹750). ₹49/month fee (₹588/yr), waived on ₹5,000 monthly spend. 3.5% forex. Only worthwhile if you actively use these specific merchant discounts. MIGRATION: being transferred to Federal Bank (deed executed May 4 2026). Expect re-carding within CY2026.',
    lastVerified: '2026-07-16',
  },

  // ────────────────────── CITI → AXIS MIGRATION ──────────────────────
  // Axis Citi Prestige (post-migration): Citi ThankYou airline transfers were discontinued
  // after Axis migration. Now 4 EDGE pts/₹200 base, 6 pts on dining/travel; 1 pt = ₹1 via Axis travel portal.
  {
    id: 'axis-citi-prestige',
    name: 'Axis Citi Prestige',
    issuer: 'Axis',
    type: 'rewards',
    annualFee: 20000,
    categoryRates: { travel: 50, international: 50, dining: 75 },
    defaultRate: 100,
    pointConversion: 0.50,
    excludedCategories: ['rent', 'insurance', 'fuel'],
    milestone: { spendRequired: 2000000, benefit: 20000, period: 'yearly' },
    lastVerified: '2026-04-30',
  },

  // ────────────────────── FEDERAL BANK ──────────────────────
  // Federal Celesta: 4 RP/₹150; 1 RP = ₹0.25 (Federal Rewards). Flat value.
  {
    id: 'federal-celesta',
    name: 'Federal Celesta',
    issuer: 'Federal',
    type: 'rewards',
    annualFee: 2999,
    categoryRates: { dining: 75, travel: 75, online: 100 },
    defaultRate: 150,
    pointConversion: 0.25,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-30',
  },
  {
    id: 'federal-imperio',
    name: 'Federal Imperio',
    issuer: 'Federal',
    type: 'rewards',
    annualFee: 999,
    categoryRates: { dining: 100, online: 100 },
    defaultRate: 200,
    pointConversion: 0.20,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },

  // ────────────────────── HSBC ──────────────────────
  // HSBC Cashback: 1.5% base, 3% on online/dining/telecom. Cap ₹1500/month.
  {
    id: 'hsbc-cashback',
    name: 'HSBC Cashback',
    issuer: 'HSBC',
    type: 'cashback',
    annualFee: 750,
    categoryRates: { online: 3, telecom: 3, dining: 3 },
    defaultRate: 1.5,
    cashbackCap: 1500,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'DISCONTINUED. Replaced by HSBC Live+ (2023); closed to new applicants. Legacy data retained for existing cardholders; rates from aggregator sources.',
    needsLiveMITCFetch: true,
    lastVerified: '2026-07-16',
  },
  {
    id: 'hsbc-visa-platinum',
    name: 'HSBC Visa Platinum',
    issuer: 'HSBC',
    type: 'rewards',
    annualFee: 0,
    categoryRates: {},
    defaultRate: 75,
    pointConversion: 0.25,
    travelConversion: 0.50,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'utilities', 'government', 'wallet', 'education'],
    warningNote: 'Lifetime Free Visa Signature card. 2 RP per ₹150 base (~0.33% at ₹0.25/RP voucher; up to ~₹0.50/RP via 2:1 airline/hotel transfers to the same ~20 partners as HSBC TravelOne). 5X accelerated earn on spends beyond ₹4L/yr (capped 15,000 accelerated RP). Up to 6X via "Travel with Points" on HSBC portal bookings. Portal-gated redemption-side, not modeled here. ₹250/quarter cashback on eligible contactless fuel spends (₹10k+/quarter) + 1% fuel surcharge waiver (max ₹250/mo). BOGO BookMyShow on Saturdays (max ₹250). 12-month Times Prime via Visa Signature benefits. NO lounge access. 3.5% forex. Zero earn on fuel, utilities, tax/government, real estate, money transfer, jewelry, insurance, wallets, education.',
    lastVerified: '2026-07-16',
  },
  {
    id: 'hsbc-smart-value',
    name: 'HSBC Smart Value',
    issuer: 'HSBC',
    type: 'rewards',
    annualFee: 499,
    categoryRates: { dining: 33.33, telecom: 33.33, online: 33.33 },
    defaultRate: 100,
    pointConversion: 0.25,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'utilities'],
    warningNote: '3X reward points (3 RP per ₹100, ~0.75% at ₹0.25/RP) on dining, telecom and online spends; 1 RP per ₹100 (~0.25%) elsewhere. LIKELY CLOSED TO NEW APPLICANTS, not in HSBC\'s current marketed lineup (Live+, Visa Platinum, TravelOne, Premier, Taj); data from aggregator sources, verify with issuer. Held for existing cardholders.',
    needsLiveMITCFetch: true,
    lastVerified: '2026-07-16',
  },

  // ────────────────────── UNI (YES BANK) ──────────────────────
  {
    id: 'uni-credit-card',
    name: 'Uni GoldX Credit Card',
    issuer: 'Uni (Yes Bank)',
    type: 'cashback',
    annualFee: 0,
    categoryRates: { travel: 7, upi: 1 },
    defaultRate: 1,
    excludedCategories: ['rent', 'insurance', 'fuel'],
    warningNote: 'SUPERSEDED. Uni GoldX is now issued by BOBCARD (see BOBCARD UNI GoldX entry, verified Jun 2026). This Yes Bank-issued entry is legacy; existing Yes-issued cards may still operate but new issuance is under BOBCARD.',
    needsLiveMITCFetch: true,
    lastVerified: '2026-07-16',
  },

  // ────────────────────── UNION BANK ──────────────────────
  {
    id: 'union-regalia',
    name: 'Union Regalia',
    issuer: 'Union Bank',
    type: 'rewards',
    annualFee: 999,
    categoryRates: {},
    defaultRate: 200,
    pointConversion: 0.20,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },

  // ────────────────────── PNB ──────────────────────
  {
    id: 'pnb-rupay-select',
    name: 'PNB RuPay Select',
    issuer: 'PNB',
    type: 'rewards',
    annualFee: 2999,
    categoryRates: { dining: 100, travel: 100 },
    defaultRate: 200,
    pointConversion: 0.20,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },

  // ────────────────────── INDIAN BANK ──────────────────────
  {
    id: 'indian-bank-signature',
    name: 'Indian Bank Signature',
    issuer: 'Indian Bank',
    type: 'rewards',
    annualFee: 1499,
    categoryRates: {},
    defaultRate: 200,
    pointConversion: 0.20,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },

  // ────────────────────── SLICE / FI ──────────────────────
  {
    id: 'fi-amplifi',
    name: 'Fi AmpliFi',
    issuer: 'Federal (Fi)',
    type: 'cashback',
    annualFee: 0,
    categoryRates: { online: 3, dining: 3, groceries: 2 },
    defaultRate: 1,
    cashbackCap: 1000,
    excludedCategories: ['rent', 'insurance', 'fuel'],
    lastVerified: '2026-04-01',
  },

  // ────────────────────── NIYO ──────────────────────
  {
    id: 'niyo-global',
    name: 'Niyo Global',
    issuer: 'Niyo (SBM)',
    type: 'cashback',
    annualFee: 0,
    categoryRates: { international: 0 }, // zero forex markup is the value here
    defaultRate: 1,
    cashbackCap: 500,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },

  // ────────────────────── KIWI ──────────────────────
  {
    id: 'kiwi-rupay',
    name: 'Kiwi RuPay Credit on UPI',
    issuer: 'Kiwi',
    type: 'cashback',
    annualFee: 0,
    categoryRates: { upi: 1.5 },
    defaultRate: 0.5,
    // Per gokiwi.in/rewards-policy-v2 (cards issued via Kiwi App since 4 Jul 2024, non-Neon):
    // Scan & Pay (UPI) 1.5%, Online 0.5%. Monthly cap = 1% of total credit limit.
    // Kiwis credited in multiples of ₹100 spend. Min txn ₹50 for non-Kiwi-issued RuPay cards.
    excludedCategories: ['rent', 'insurance', 'fuel', 'utilities', 'government', 'education', 'wallet'],
    warningNote: 'Standard rate 1.5% Kiwis on UPI scan & pay; 0.5% on online. Monthly cashback cap = 1% of total credit limit (not a fixed ₹500). Kiwis awarded on transaction multiples of ₹100 (w.e.f. 1 Jun 2025). Kiwi Neon members (₹999/yr) earn up to 5% on UPI. Set this preference on your card to see the higher rate. Excluded MCCs are extensive: utilities, government, insurance, fuel, education/professional, jewellery, wallet/financial services. Kiwi partners with multiple issuers: Yes Bank Klick, AU Bank Kosmo, and PNB Kiwi. Verify which issuer your card is under as individual T&Cs may vary slightly.',
    sourceUrl: 'https://gokiwi.in/rewards-policy-v2/',
    lastVerified: '2026-05-25',
  },

  // ────────────────────── CASHFREE / JUPITER ──────────────────────
  // Jupiter Edge: 2% on all online, 1% UPI scan & pay
  {
    id: 'jupiter-edge',
    name: 'Jupiter Edge',
    issuer: 'Jupiter (Federal)',
    type: 'cashback',
    annualFee: 0,
    categoryRates: { online: 2, upi: 1 },
    defaultRate: 1,
    cashbackCap: 500,
    excludedCategories: ['rent', 'insurance', 'fuel'],
    lastVerified: '2026-04-01',
  },

  // ────────────────────── PAYTM / CRED ──────────────────────
  {
    id: 'paytm-hdfc',
    name: 'Paytm HDFC Select',
    issuer: 'HDFC',
    type: 'cashback',
    annualFee: 500,
    categoryRates: { online: 5, utilities: 2 },
    defaultRate: 1,
    cashbackCap: 750,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Accelerated cashback applies ONLY to spends made within the Paytm app (Paytm Mall, Paytm Travel, Paytm bill payments, Paytm movies/events). 5% on Paytm Mall partner brands, 2% on Paytm bill payments / recharges. The same merchant (e.g. Flipkart, MakeMyTrip, electricity biller) paid outside the Paytm app earns only the 1% base. Wallet loads excluded.',
    lastVerified: '2026-05-26',
  },

  // ────────────────────── BAJAJ FINSERV ──────────────────────
  {
    id: 'bajaj-emi-card',
    name: 'Bajaj Finserv RBL EMI Card',
    issuer: 'RBL (Bajaj)',
    type: 'cashback',
    annualFee: 707,
    categoryRates: { electronics: 2, online: 2 },
    defaultRate: 1,
    cashbackCap: 500,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },

  // ────────────────────── SCAPIA (FEDERAL BANK / BOB) ──────────────────────
  // LTF, 0% forex. Earns Scapia Coins: 10 coins/₹100 base (2%), 20 coins/₹100 travel via Scapia App (4%).
  // 5 Coins = ₹1. 100% redemption on flights/hotels via Scapia App.
  // Excluded: utilities, insurance, fuel (as of Feb 2026). Rent/wallet: 1% + GST fee.
  // Scapia Federal. ChatGPT: from 27 Feb 2026, insurance/utility/telecom/cable + many others earn 0.
  {
    id: 'scapia-federal',
    name: 'Scapia Federal Bank',
    issuer: 'Federal (Scapia)',
    type: 'travel',
    annualFee: 0,
    categoryRates: { travel: 5 }, // 20 coins/₹100 via Scapia App = 4% effective
    defaultRate: 10, // 10 Scapia coins/₹100 (Visa). 5 coins = ₹1
    pointConversion: 0.20,
    travelConversion: 0.20,
    excludedCategories: ['rent', 'insurance', 'utilities', 'fuel', 'telecom', 'wallet', 'education', 'government', 'emi', 'cash', 'moneyTransfer', 'forex', 'creditCardRepayment', 'cryptoDigitalAssets'], // v3 audit: full Federal/Scapia exclusion list
    lastVerified: '2026-04-30',
  },

  // Scapia Federal RuPay. RuPay variant of Scapia Federal card.
  // Scapia Coins (1 SC = ₹0.20). 2% on regular spends, 4% on travel via Scapia app, 1% on UPI.
  {
    id: 'scapia-federal-rupay',
    name: 'Scapia Federal RuPay',
    issuer: 'Federal (Scapia)',
    type: 'travel',
    annualFee: 0,
    categoryRates: { upi: 20, travel: 5 }, // 5 SC/₹100 on UPI (1%), 20 SC/₹100 travel via Scapia app (4%)
    defaultRate: 10, // 10 SC/₹100 base (2%). 5 SC = ₹1 (1 SC = ₹0.20)
    pointConversion: 0.20,
    travelConversion: 0.20,
    excludedCategories: ['rent', 'fuel'],
    warningNote: 'Scapia Coins (1 SC = ₹0.20). 2% on regular spends, 4% on travel booked through Scapia app, 1% on UPI (RuPay variant only). Zero forex markup. Coins redeemable only via Scapia app for travel.',
    lastVerified: '2026-05-26',
  },
  // HSBC Live+ (restructured effective Jul 26 2026): 10% on dining/groceries/utilities/shopping
  // (cap ₹1,200/mo, shared); Amazon/Flipkart/Myntra excluded from 10% (stay at 1.5%); international loses cashback.
  {
    id: 'hsbc-live-plus',
    name: 'HSBC Live+',
    issuer: 'HSBC',
    type: 'cashback',
    annualFee: 999,
    categoryRates: { dining: 10, groceries: 10, utilities: 10 },
    defaultRate: 1.5,
    cashbackCap: 1200,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'international'],
    warningNote: 'Effective Jul 26 2026 restructure: 10% cashback on dining, food-delivery, groceries, utilities and general shopping. Amazon, Flipkart and Myntra transactions are explicitly EXCLUDED from 10% and continue earning only 1.5% (conservatively modeled: "online" left at the 1.5% base since it is Amazon/Flipkart/Myntra-dominated in India; the 10% "shopping" applies to offline/other retail). Shared 10% monthly cap raised ₹1,000 → ₹1,200. 1.5% on other eligible spends. International spends NO longer earn cashback (offset by forex markup dropping 3.5% → 1.99%). Zero earn on hospital and local-transportation MCCs (not modeled in taxonomy). Domestic lounge cut from 4 → 2 visits/yr (1 per 6 months); 1 international lounge visit/yr added from Sep 1 2026. Card upgraded to Visa Infinite. New ₹250/quarter cashback on eligible contactless fuel spends (₹10k+/quarter). Fee ₹999.',
    lastVerified: '2026-07-16',
  },

  // ────────────────────── EQUITAS ──────────────────────
  // Equitas Selfe. Source: cardexpert.in/equitas-selfe-credit-card-review & equitasbank.com
  // Base: 2 RP/₹100 (₹50/pt). 5X chosen categories: 10 RP/₹100 (₹10/pt).
  // Blue tier (default): 1 RP = ₹0.35 vouchers / ₹0.15 cashback. Diamond tier (heavy spenders): 1 RP = ₹1 vouchers.
  // Reward rate at Blue tier: 0.7% base, 3.5% on chosen categories. Renewal ₹1000 (waived on ₹2.4L).
  // Modeling at Blue tier with voucher redemption (most realistic for typical users).
  {
    id: 'equitas-selfe',
    name: 'Equitas Selfe',
    issuer: 'Equitas',
    type: 'rewards',
    annualFee: 1000,
    categoryRates: { dining: 10, groceries: 10, utilities: 10, fashion: 10 },
    defaultRate: 50,
    pointConversion: 0.35,
    excludedCategories: ['rent', 'fuel', 'government', 'wallet'],
    feeWaiver: { spendRequired: 240000, period: 'yearly' },
    lastVerified: '2026-04-29',
  },

  // ────────────────────── AU BANK XCITE ACE ──────────────────────
  // 3% on dining/grocery/departmental/movies, LTF, 8 dom lounge.
  {
    id: 'au-xcite-ace',
    name: 'AU Xcite Ace',
    issuer: 'AU Bank',
    type: 'cashback',
    annualFee: 0,
    categoryRates: { dining: 3, groceries: 3, entertainment: 3, departmental_stores: 3 },
    defaultRate: 1,
    cashbackCap: 2000,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },

  // ────────────────────── JUPITER EDGE+ ──────────────────────
  // 10% (as Jewels) at 10 listed shopping brands, 5% at 4 listed OTAs. Modeled
  // via merchantRewardRules. 7% on Jupiter Flights (in-app). Note only. 1% UPI/base.
  {
    id: 'jupiter-edge-plus',
    name: 'Jupiter Edge+',
    issuer: 'Jupiter (CSB)',
    type: 'cashback',
    annualFee: 999,
    categoryRates: { upi: 1 },
    defaultRate: 1,
    excludedCategories: ['rent', 'insurance', 'fuel'],
    warningNote: '10% (as Jewels) ONLY at 10 listed shopping brands (Amazon, Flipkart, Myntra, Tata CLiQ, Ajio, Nykaa, Croma, Reliance Digital, Trent/Tata Retail, Reliance Retail). Shopping bucket capped ₹2,000/month with ₹600/merchant and ₹200/transaction sub-caps. 5% ONLY at MakeMyTrip / EaseMyTrip / Yatra / Cleartrip (₹1,000/month cap). 7% on Jupiter Flights via the Jupiter app (in-app channel, not modeled per merchant). 1% on UPI and all other spends. From June 1, 2026 statement-credit redemption devalued to ₹0.14/Jewel. Vouchers, digital gold and Jupiter Flights redemptions stay at ₹0.20/Jewel.',
    lastVerified: '2026-07-12',
    rewardCurrencyNote: 'Cashback is credited as Jupiter Jewels (5 Jewels = ₹1 for vouchers/gold/Jupiter Flights; only ₹0.14/Jewel as statement credit since June 1, 2026).',
  },

  // ────────────────────── TATA NEU INFINITY (corrected) ──────────────────────
  // Already exists but update: 10% on Tata Neu (5% card + 5% NeuPass), 1.5% UPI.
  // (keeping existing entry, this is a note for reference)

  // ────────────────────── INDIGO IDFC FIRST ──────────────────────
  {
    id: 'indigo-idfc',
    name: 'IndiGo IDFC First Bank',
    issuer: 'IDFC FIRST',
    type: 'travel',
    annualFee: 4999,
    categoryRates: { travel: 50 },
    defaultRate: 100,
    pointConversion: 0.30,
    travelConversion: 0.75,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Accelerated 6E Prime rewards (10% as 6E Prime credits) apply ONLY on IndiGo FLIGHT tickets booked on goindigo.in or the IndiGo mobile app using this card. 6E Holidays packages, hotel bookings, bus/cab add-ons or third-party products sold on goindigo.in do NOT qualify for the accelerated rate. IndiGo tickets booked via MakeMyTrip, Cleartrip, Yatra, EaseMyTrip or travel agents earn only the base 1.5 6E Prime per ₹100 (~1.5%). 6E Prime credits are redeemable solely against IndiGo flight bookings (₹1 = 1 credit). Welcome benefit includes a one-way IndiGo ticket worth up to ₹3,000.',
    lastVerified: '2026-05-26',
  },

  // ────────────────────── HDFC (additional) ──────────────────────
  {
    id: 'hdfc-6e-rewards-xl',
    name: 'HDFC 6E Rewards XL IndiGo',
    issuer: 'HDFC',
    type: 'travel',
    annualFee: 1500,
    categoryRates: { travel: 20, dining: 33, entertainment: 33, groceries: 33 },
    defaultRate: 50,
    pointConversion: 1.0,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Accelerated 5% (5 6E Rewards per ₹100) applies ONLY on IndiGo FLIGHT tickets booked via goindigo.in or the IndiGo app. 6E Holidays packages, hotels, bus/cab add-ons or third-party products sold on the same site/app do NOT qualify and earn the base 2 6E Rewards per ₹100. IndiGo flights booked through OTAs (MMT, Cleartrip, Yatra, EaseMyTrip) or agents also earn only the base rate. 3% on dining/groceries/entertainment partner MCCs. 6E Rewards are redeemable solely for IndiGo flights, seat selection, meals or add-ons (1 reward = ₹1).',
    lastVerified: '2026-05-26',
  },
  {
    id: 'hdfc-diners-bizblack',
    name: 'HDFC Diners Club BizBlack',
    issuer: 'HDFC',
    type: 'rewards',
    annualFee: 10000,
    categoryRates: {},
    defaultRate: 30,
    pointConversion: 1.0,
    travelConversion: 1.0,
    excludedCategories: ['rent', 'upi', 'fuel'],
    milestone: { spendRequired: 500000, benefit: 10000, period: 'yearly' },
    warningNote: 'Upcoming changes reported for 21 Dec 2026: Tax and GST payments earn 4 RP per ₹200 (earlier 5 RP per ₹150), 5X accelerated rewards need ₹50,000 of non-tax spends in the cycle, and the milestone voucher moves to ₹4,00,000 spend per quarter with Tax and GST excluded. Current calculations use today\'s rules until the change takes effect. Check HDFC\'s notice before relying on them.',
    lastVerified: '2026-04-01',
  },



  // ────────────────────── IDFC FIRST (additional) ──────────────────────
  // IDFC First Mayura. Verified against official IDFC FIRST Mayura product brochure (PDCOC).
  // Earn: 5X per ₹150 base on spends up to ₹20K/cycle and on international (5 pts/₹150 → ₹30/pt).
  // 10X on incremental spends above ₹20K/cycle and birthday spends. 1X on Insurance, Utilities,
  // Railways, FASTag (1 pt/₹150 → ₹150/pt). 3X on Rent, Education, Wallet Load, Government
  // (3 pts/₹150 → ₹50/pt). 50X hotel / 30X flight bookings via IDFC FIRST app are channel-specific
  // and not modeled as a category accelerator. Redemption: 1 pt = ₹0.50 travel via app, ₹0.25 other.
  {
    id: 'idfc-mayura',
    name: 'IDFC First Mayura',
    issuer: 'IDFC FIRST',
    type: 'rewards',
    annualFee: 5999,
    categoryRates: {
      utilities: 150,
      insurance: 150,
      rent: 50,
      education: 50,
      wallet: 50,
      government: 50,
    },
    defaultRate: 30, // 5X regular = 5 pts/₹150 → ₹30/pt
    pointConversion: 0.25,
    travelConversion: 0.50,
    milestones: [
      { spendRequired: 800000, benefit: 7500, period: 'yearly', note: 'one-time per customer' },
      { spendRequired: 1500000, benefit: 15000, period: 'yearly', note: 'one-time per customer' },
    ],
    sourceUrl: 'https://www.idfcfirstbank.com/credit-card/mayura-credit-card',
    warningNote: '50X hotel / 30X flight bonus points apply only on bookings via the IDFC FIRST Bank Mobile App. Travel redemption value (₹0.50/pt) requires booking through the IDFC FIRST app; other redemptions are valued at ₹0.25/pt. Annual fee waiver / milestone reward (7,500 RP @ ₹8L or 15,000 RP @ ₹15L spend) is one-time per customer.',
    lastVerified: '2026-05-03',
  },

  // ────────────────────── HSBC (additional) ──────────────────────
  // HSBC TravelOne. ChatGPT: accelerated 4 RP/₹100 capped at 50,000 RP/mo + annual 10k RP @ ₹12L.
  {
    id: 'hsbc-travelone',
    name: 'HSBC TravelOne',
    issuer: 'HSBC',
    type: 'travel',
    annualFee: 4999,
    categoryRates: { travel: 25, international: 25 },
    defaultRate: 50,
    pointConversion: 0.50,
    travelConversion: 1.00,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'utilities', 'education', 'government', 'wallet'],
    categoryCaps: [
      { category: 'travel', cap: 50000, period: 'monthly', unit: 'points', note: 'accelerated cap' },
      { category: 'international', cap: 50000, period: 'monthly', unit: 'points', note: 'accelerated cap' },
    ],
    milestones: [
      { spendRequired: 1200000, benefit: 10000, period: 'yearly' },
    ],
    warningNote: '4 RP per ₹100 (~4% at 1:1 airline/hotel transfers) on flights, travel aggregators and foreign-currency spends, accelerated capped 50,000 RP/mo; 2 RP per ₹100 base uncapped. Fee ₹4,999 waived at ₹8L annual spend (confirmed). 10,000 bonus RP milestone at ₹12L/yr. Transfers to ~20 airline/hotel partners mostly 1:1 (Turkish/United/Hainan devalued to 2:1 in Mar 2025; Aeroplan and InterMiles removed). Accor 1:1 pushes realized value up to ~₹2/pt for hotel optimizers. 6 domestic + 4 international lounge visits/yr (no spend condition). 4 chauffeur airport transfers/yr (2026 benefit, valid till Dec 31 2026). 3.5% forex. NOTE: the 100% forex-cashback promo ENDED Jun 30 2026. Do not rely on it. Zero earn on fuel, utilities, rent, insurance, education, government/tax, jewelry and wallet loads.',
    feeWaiver: { spendRequired: 800000, period: 'yearly' },
    lastVerified: '2026-07-16',
  },
  // HSBC Premier. 3 RP/₹100 base ⇒ defaultRate 33.33; Travel-with-Points multipliers (6X flights /
  // 12X hotels / 2X car) are redemption-side, not earn-side.
  {
    id: 'hsbc-premier',
    name: 'HSBC Premier',
    issuer: 'HSBC',
    type: 'rewards',
    annualFee: 0,
    categoryRates: {},
    defaultRate: 33.33,
    pointConversion: 0.50,
    travelConversion: 1.00,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Requires HSBC Premier banking relationship (high TRV threshold). 3 RP per ₹100 base uncapped. 0.99% forex markup. Travel-with-Points multipliers (up to 6X flights / 12X hotels / 2X car) are redemption/portal-side, not earn-side, and are not modeled here.',
    lastVerified: '2026-07-16',
  },

  // ────────────────────── AXIS (additional) ──────────────────────
  // Axis Aura: 2 EDGE pts/₹200 base (~0.20%); 5X (10 pts/₹200, ~1%) on insurance only,
  // capped ₹10,000/transaction. 1 pt = ₹0.20. Insurance is the accelerated category here.
  {
    id: 'axis-aura',
    name: 'Axis Aura',
    issuer: 'Axis',
    type: 'rewards',
    annualFee: 749,
    categoryRates: { insurance: 20 }, // 10 EDGE pts per ₹200 = 1 pt per ₹20 on insurance (5X)
    defaultRate: 100, // 2 EDGE pts per ₹200 = 1 pt per ₹100 base (~0.20%)
    pointConversion: 0.20,
    categoryCaps: [
      { category: 'insurance', cap: 10000, period: 'monthly', unit: 'rupees', note: 'Insurance 5X capped at ₹10,000 per transaction' },
    ],
    excludedCategories: ['rent', 'upi', 'fuel'],
    warningNote: 'Rewards card: 2 EDGE points per ₹200 (~0.20%) base; 5X (10 pts per ₹200, ~1%) on insurance spends only, capped ₹10,000 per transaction. 1 pt = ₹0.20. Health perks (Practo consults, Fitternity sessions, health-checkup discounts, Decathlon voucher) are card benefits, not reward points.',
    lastVerified: '2026-07-12',
  },
  {
    id: 'axis-rewards',
    wholesaleVerified: true,
    name: 'Axis Rewards',
    issuer: 'Axis',
    type: 'rewards',
    annualFee: 250,
    categoryRates: {},
    defaultRate: 50,
    pointConversion: 0.20,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },

  // ────────────────────── KOTAK (additional) ──────────────────────
  // Kotak Insignia: 4 RP/₹100 base, 6x dining/travel/intl; 1 RP = ₹0.50 (Kotak rewards catalog).
  // No documented broad airline partner transfer. Flat point value applies.
  {
    id: 'kotak-insignia',
    name: 'Kotak Insignia',
    issuer: 'Kotak',
    type: 'rewards',
    annualFee: 10000,
    categoryRates: { travel: 18, dining: 18, international: 18 },
    defaultRate: 25,
    pointConversion: 0.50,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    milestone: { spendRequired: 1500000, benefit: 15000, period: 'yearly' },
    lastVerified: '2026-04-30',
  },

  // ────────────────────── SBI (additional) ──────────────────────
  {
    id: 'sbi-irctc',
    name: 'SBI IRCTC Platinum',
    issuer: 'SBI',
    type: 'rewards',
    annualFee: 500,
    categoryRates: {},
    defaultRate: 125, // Verified 2026-04-30 via dual LLM audit: 1 RP/₹125 base
    pointConversion: 1.00, // 1 IRCTC RP = ₹1 (per SBI FAQ)
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Up to 10% value back (as IRCTC RPs, 1 RP = ₹1) ONLY on AC1/AC2/AC3/CC/EC TRAIN ticket bookings on irctc.co.in or the IRCTC Rail Connect app. Flights, buses, hotels or tour packages booked on IRCTC Air/Tourism portals do NOT qualify and earn only the 1 RP per ₹125 base (~0.8%). Same applies to tickets booked via travel agents, IXIGO, ConfirmTkt or other apps. RPs are redeemable solely against IRCTC train ticket bookings.',
    lastVerified: '2026-07-12',
  },

  // ────────────────────── INDUSIND (additional) ──────────────────────
  {
    id: 'indusind-pioneer-heritage',
    name: 'IndusInd Pioneer Heritage',
    issuer: 'IndusInd',
    type: 'rewards',
    annualFee: 25000,
    categoryRates: { dining: 40, travel: 40, entertainment: 40 },
    defaultRate: 100,
    pointConversion: 0.75,
    travelConversion: 0.75,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Super-premium world-elite card. Joining fee ₹1,00,000 + ₹25,000 annual. 2.5 RP per ₹100 on accelerated categories, 1 RP per ₹100 base; 1 RP = ₹0.75. Metal variant is being replaced with a plastic variant for all renewals/replacements/new issuances from April 1 2026 (benefits unchanged). Unlimited domestic + international lounge access (metal); 30,000 RP/month cash-redemption cap; complimentary golf (4 games + 4 lessons/month from March 10 2026); air-accident cover. Complimentary ITC membership discontinued for MasterCard variant (existing holders from Oct 5 2025, new customers from Sep 15 2025). No points on fuel.',
    lastVerified: '2026-07-12',
  },

  // ────────────────────── NICHE / CO-BRANDED CARDS ──────────────────────

  // HDFC UPI RuPay: 1% UPI cashback, 0.5% others. LTF.
  {
    id: 'hdfc-upi-rupay',
    name: 'HDFC UPI RuPay Credit Card',
    issuer: 'HDFC',
    type: 'cashback',
    annualFee: 0,
    categoryRates: { upi: 1 },
    defaultRate: 0.5,
    cashbackCap: 500,
    excludedCategories: ['rent', 'insurance', 'fuel'],
    lastVerified: '2026-04-01',
  },

  // PhonePe HDFC Bank Uno. RuPay UPI co-brand launched Jun 2025.
  // 2% RP on PhonePe spends (recharges/bills/travel/Pincode), 1% on select online brands,
  // 1% on UPI Scan & Pay. Each bucket capped 500 RP/mo. 1 RP = ₹1 statement credit.
  // Modeled as cashback type since 1 RP = ₹1 redemption is functionally cashback.
  // Source: hdfc.bank.in/credit-cards/phonepe-hdfc-bank-uno-credit-card (FAQ v.1, 10 Jun 2025).
  {
    id: 'hdfc-phonepe-uno',
    wholesaleVerified: true,
    name: 'PhonePe HDFC Bank Uno',
    issuer: 'HDFC',
    type: 'cashback',
    annualFee: 499,
    categoryRates: { upi: 1, online: 1 },
    defaultRate: 0,
    excludedCategories: ['rent', 'fuel', 'wallet', 'emi', 'government', 'education', 'insurance', 'jewellery'],
    categoryCaps: [
      { category: 'upi', cap: 500, period: 'monthly', unit: 'rupees', note: 'UPI Scan & Pay 1%' },
      { category: 'online', cap: 500, period: 'monthly', unit: 'rupees', note: 'Select online brands 1%' },
    ],
    warningNote: 'This card earns rewards only in three specific buckets and nothing on anything outside them. The first bucket is 2% Reward Points on spends made inside the PhonePe app (recharges, utility bills, bill payments, travel and Pincode), capped 500 RP per month and surfaced through the PhonePe merchant context. The second bucket is 1% on direct spends at 1,000+ listed online brands including Amazon, Flipkart, Myntra, Ajio, Swiggy, Zomato, Uber, BookMyShow, Nykaa, MakeMyTrip, Blinkit, Zepto and Rapido, paid directly at those merchants (not routed through PhonePe), capped 500 RP per month. The third bucket is 1% on all UPI Scan & Pay transactions, capped 500 RP per month. 1 RP equals ₹1 statement credit and monthly redemption is capped at ₹7,500. RuPay only. Fuel, wallet loads, EMI, rent, gift cards, cash advances, credit card bill payments, government, education, insurance, investments and jewellery earn nothing. Joining fee ₹499, offset by a 50% PhonePe gift card and additional scratch cards on RuPay UPI payments via PhonePe. 1% fuel surcharge waiver on ₹400 to ₹5,000 transactions capped ₹250 per month.',
    sourceUrl: 'https://www.hdfc.bank.in/credit-cards/phonepe-hdfc-bank-uno-credit-card',
    lastVerified: '2026-07-16',
  },

  // PhonePe HDFC Bank Ultimo. Premium variant. Three earning buckets only:
  // 10% RP on PhonePe in-app Recharges & Bills and Travel & Stays (flights,
  // bus, trains, hotels) capped 1,000 RP/mo. 5% RP on 7 listed online brands
  // (Amazon, Flipkart, Myntra, Ajio, Swiggy, Zomato, Uber) shared 500 RP/mo.
  // 1% on QR Scan & Pay UPI capped 500 RP/mo. Everything else earns zero.
  // 1 RP = ₹1 statement credit. Overall monthly max 2,000 RP.
  // Source: HDFC PhonePe Ultimo FAQ v2.1.4 dated 18 June 2026.
  {
    id: 'hdfc-phonepe-ultimo',
    wholesaleVerified: true,
    name: 'PhonePe HDFC Bank Ultimo',
    issuer: 'HDFC',
    type: 'cashback',
    annualFee: 999,
    categoryRates: { upi: 1 },
    defaultRate: 0,
    cashbackCap: 2000,
    excludedCategories: ['rent', 'fuel', 'wallet', 'emi', 'government', 'education', 'insurance', 'jewellery'],
    categoryCaps: [
      { category: 'upi', cap: 500, period: 'monthly', unit: 'points', note: '1% Scan & Pay UPI capped 500 RP/mo' },
    ],
    warningNote: 'This card earns rewards only in three specific buckets, and nothing on anything outside them. The first bucket is 10% Reward Points on spends made inside the PhonePe app under Recharges and Bills and Travel and Stays (flights, bus, trains and hotels), capped 1,000 RP per month. This bucket is MCC gated to 4111, 4112, 4511, 4722, 4784, 4814, 4899 and 4900, and works for both UPI and card number (3DS) transactions initiated inside the PhonePe app. The second bucket is 5% Reward Points on direct spends at seven listed brands (Amazon, Flipkart, Myntra, Ajio, Swiggy, Zomato and Uber) sharing a combined 500 RP per month cap. It works on both UPI and card number (3DS) payments and is MCC gated to 4121, 4214, 5137, 5262, 5311, 5399, 5691, 5699, 5732, 5811, 5812 and 5814. The third bucket is 1% on QR Scan and Pay UPI transactions on any UPI app, capped 500 RP per month. Scan and Pay is P2M only, and card number (3DS) payments are not eligible for this bucket. Per FAQ v2.1.4 Q21 the program awards points strictly on these predefined eligible categories, so generic online spends at non listed brands, dining outside Swiggy and Zomato, groceries, fuel, insurance, wallet loads, EMI, gift cards, cash advances, credit card bill payments, rent, education, government, investments and jewellery all earn zero. 1 RP equals ₹1 as statement credit with a 500 RP minimum redemption, up to ₹7,500 per month, and no redemption fee. Points redeemed on SmartBuy are valued at ₹0.30 each. Unredeemed reward points expire 2 years from accrual. Minimum ₹100 per transaction. RuPay only. Overall monthly earning is capped at 2,000 RP. Domestic lounge access is conditional on ₹75,000 quarterly spend, up to 8 visits per year. Joining fee ₹999 is offset by a ₹499 PhonePe gift voucher and ten ₹50 scratch cards on RuPay UPI payments via PhonePe. Renewal fee is waived on ₹2 lakh annual spend. 1% fuel surcharge waiver applies on ₹400 to ₹5,000 transactions, capped ₹250 per month.',
    sourceUrl: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/phonepe-hdfc-bank-ultimo-credit-card/phonepe-hdfc-bank-ultimo-cc-faqs.pdf',
    feeWaiver: { spendRequired: 200000, period: 'yearly' },
    lastVerified: '2026-07-16',
  },


  // IRCTC HDFC Bank. 5 RP per ₹100 on IRCTC ticketing site/Rail Connect app (= effective 5% as RP redeem 1:1 for IRCTC).
  // 1 RP per ₹100 base. Additional 5% cashback via HDFC SmartBuy on IRCTC bookings, capped ₹1,000/mo.
  // 8 IRCTC Executive Lounge visits/yr. Network: RuPay (UPI-linkable).
  // categoryRates left empty so non-IRCTC travel (flights/hotels) doesn't wrongly inherit 5%.
  // IRCTC rate surfaced via merchantRewardRules (irctc → 5 RP/₹100 with pointValue ₹1).
  // Source: hdfc.bank.in/credit-cards/irctc-credit-card + IRCTC FAQ PDF.
  {
    id: 'hdfc-irctc',
    name: 'IRCTC HDFC Bank',
    issuer: 'HDFC',
    type: 'rewards',
    annualFee: 500,
    categoryRates: {},
    defaultRate: 100, // 1 RP per ₹100 base
    pointConversion: 0.30, // non-IRCTC redemption (flights/hotels/cashback via SmartBuy)
    travelConversion: 1.00, // 1 RP = ₹1 when redeemed for IRCTC railway tickets
    excludedCategories: ['rent', 'fuel', 'wallet', 'emi', 'government', 'education'],
    milestones: [
      { spendRequired: 30000, benefit: 500, period: 'quarterly', note: '₹500 gift voucher on ₹30K quarterly spend' },
    ],
    warningNote: '5 RP per ₹100 (≈5% as 1 RP = ₹1 for IRCTC train redemption) ONLY on TRAIN ticket bookings via the IRCTC ticketing website / Rail Connect app. Flights, buses, hotels or tour packages booked on IRCTC Air/Tourism portals do NOT qualify. They earn only the 1 RP per ₹100 base. Additional 5% cashback via HDFC SmartBuy when booking IRCTC train tickets through SmartBuy, capped ₹1,000/mo. 1 RP = ₹0.30 for flights/hotels/cashback redemption. 1% IRCTC convenience fee waiver (up to ₹1,000/cycle). 8 IRCTC Executive Lounge visits/yr (max 2/quarter). Renewal fee waived on ₹1.5L annual spend.',
    sourceUrl: 'https://www.hdfc.bank.in/credit-cards/irctc-credit-card',
    feeWaiver: { spendRequired: 150000, period: 'yearly' },
    lastVerified: '2026-05-26',
  },
  {
    id: 'icici-amazon-business',
    name: 'Amazon Pay ICICI Business',
    issuer: 'ICICI',
    type: 'cashback',
    annualFee: 0,
    categoryRates: { online: 2 },
    defaultRate: 1,
    excludedCategories: ['rent', 'fuel'],
    warningNote: 'Cashback paid as Amazon Pay balance. 3% applies ONLY on business purchases at business.amazon.in for Amazon Business Prime members (2% for non-Prime). Spends on Amazon.in consumer site earn 1% (not 3–5% like the consumer Amazon Pay ICICI card). 2% on Amazon Pay merchant partners; 1% on other spends. Wallet loads, gift cards, rent, fuel, education excluded.',
    lastVerified: '2026-05-26',
  },

  // Axis MyZone KP (Korean Pop edition). Same benefits as MyZone
  {
    id: 'axis-myzone-kp',
    name: 'Axis MY Zone KP',
    issuer: 'Axis',
    type: 'cashback',
    annualFee: 500,
    categoryRates: { dining: 4, entertainment: 4 },
    defaultRate: 1,
    cashbackCap: 1000,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },

  // HDFC Pixel Play: 5% on any 2 of 5 packs (Dining & Entertainment / Fashion /
  // Electronics / Travel / Grocery), 3% on 1 chosen e-comm (Amazon / Flipkart /
  // PayZapp). Modeled via boolean preferences. No pack picks = base 1%.
  {
    id: 'hdfc-pixel-play',
    name: 'HDFC Pixel Play',
    issuer: 'HDFC',
    type: 'cashback',
    annualFee: 500,
    categoryRates: {},
    defaultRate: 1,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel', 'wallet', 'government', 'emi'],
    warningNote: 'Pixel Play is fully customisable: 5% cashback applies ONLY to YOUR chosen 2 of 5 packs (Dining & Entertainment / Fashion / Electronics / Travel / Grocery), each capped at 500 CashPoints/month. 3% applies ONLY to YOUR chosen e-commerce platform (Amazon OR Flipkart OR PayZapp), capped 500 CP/month. All other spends earn 1% (unlimited; insurance capped 2,000 CP/day). Packs are changeable every 3 months. Set preferences on your card to see the elevated rate.',
    lastVerified: '2026-07-12',
    rewardCurrencyNote: 'Earns PIXEL CashPoints. Redeemed via the PayZapp wallet (min 1,000 CP), not automatic statement credit.',
  },

  // HDFC Pixel Go: flat 1% (no packs). 5% only on HDFC SmartBuy channel (capped
  // 500 CP/mo) and 1% on UPI with the RuPay variant. Neither is a merchant we
  // model, so left as note only.
  {
    id: 'hdfc-pixel-go',
    name: 'HDFC Pixel Go',
    issuer: 'HDFC',
    type: 'cashback',
    annualFee: 500,
    categoryRates: {},
    defaultRate: 1,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Flat 1% cashback (as PIXEL CashPoints) on eligible spends. No category packs on Pixel Go. 5% only on HDFC SmartBuy purchases (capped 500 CP/month). 1% on UPI with the RuPay variant (capped 500 CP/month). CashPoints (1 CP = ₹1) redeem via PayZapp wallet for brand vouchers, minimum 500 CP; valid 2 years.',
    lastVerified: '2026-07-12',
    rewardCurrencyNote: 'Earns PIXEL CashPoints. Redeemed via the PayZapp wallet for brand vouchers (min 500 CP), not automatic statement credit.',
  },


  // SBI Ola Money. DISCONTINUED (Dec 23, 2025). Existing holders migrated to
  // SimplyCLICK / SimplySAVE. Kept for owned-card history but excluded from
  // market recommendations.
  {
    id: 'sbi-ola',
    name: 'SBI Ola Money',
    issuer: 'SBI',
    type: 'cashback',
    annualFee: 499,
    categoryRates: {},
    defaultRate: 1,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    discontinued: true,
    warningNote: 'DISCONTINUED. SBI withdrew the Ola Money SBI Card; existing holders are being migrated to SimplyCLICK / SimplySAVE (post Dec 23, 2025). Cashback was credited as Ola Money wallet balance.',
    lastVerified: '2026-07-12',
    rewardCurrencyNote: 'Cashback credited as Ola Money wallet balance, not statement credit.',
  },


  // Flipkart Axis Bank SuperElite: a SuperCoins card, not cashback. Checked 11 Oct 2026
  // against the Axis product page and the Flipkart benefits page and FAQ.
  // The Flipkart-only bonus (Plus / Non-Plus, per-order caps) lives in the reward
  // engine, so no category rate is set: all other spend earns 2 SuperCoins per ₹100.
  // pointConversion is an ESTIMATE of ₹1 per SuperCoin; no source publishes a general cash value.
  {
    id: 'axis-flipkart-super-elite',
    name: 'Flipkart Axis Bank Super Elite',
    issuer: 'Axis',
    type: 'rewards',
    annualFee: 500,
    feeWaiver: { spendRequired: 200000, period: 'yearly' },
    categoryRates: {},
    defaultRate: 50, // 2 SuperCoins per ₹100, uncapped
    pointConversion: 1.0, // estimate only
    // Reward exclusions from the Flipkart SuperElite FAQ. Only fuel maps to a spend
    // category; the rest are recorded for documentation.
    excludedCategories: ['fuel', 'emi', 'wallet', 'gift_cards', 'gold', 'cash_advance', 'bill_payment', 'card_fees'],
    warningNote: 'Earns Flipkart SuperCoins, credited in the Flipkart app. 2 SuperCoins per ₹100 on eligible spends outside Flipkart. On Flipkart the card adds 12 SuperCoins per ₹100 for Plus members (max 300 per order) or 6 per ₹100 for Non-Plus (max 150 per order), on top of Flipkart\'s own coins. Flipkart Plus status changes the reward a lot. The rupee value assumes ₹1 per SuperCoin, which is an estimate, not a confirmed cash value. No SuperCoins on fuel, EMI (including purchases converted later), wallet loads, Flipkart or Myntra gift cards, gold, cash withdrawals, bill payments or card fees. The requirement for your Flipkart mobile number to match the card is not yet confirmed from the sources checked. Results can depend on how a merchant is classified. Joining and annual fee ₹500, waived on ₹2,00,000 annual spend (rent and wallet loads do not count towards the waiver).',
    rewardCurrencyNote: 'Earns Flipkart SuperCoins in the Flipkart app, not statement cashback. Rupee value is an estimate.',
    sourceUrl: 'https://www.axis.bank.in/cards/credit-card/flipkart-axis-bank-super-elite-credit-card',
    lastVerified: '2026-10-11',
  },

  // ICICI Emeralde Private Metal: Super premium 4% on all
  {
    id: 'icici-emeralde-private',
    name: 'ICICI Emeralde Private Metal',
    issuer: 'ICICI',
    type: 'rewards',
    annualFee: 12499,
    categoryRates: { travel: 33, online: 33 }, // 12X hotels / 6X flights via iShop (accelerated bonus capped 18,000 RP/mo)
    defaultRate: 33, // 6 RP per ₹200 = 3% base rate, including groceries/education/insurance/utilities
    pointConversion: 1.00, // 1 RP = ₹1 for flights/hotels/vouchers
    travelConversion: 1.00,
    excludedCategories: ['rent', 'fuel', 'wallet', 'government'],
    milestone: { spendRequired: 800000, benefit: 6000, period: 'yearly', note: '+ ₹6,000 EaseMyTrip vouchers; fee waiver on ₹10L annual spend' },
    warningNote: 'INVITE-ONLY (min ~₹36L post-tax annual income). 6 RP per ₹200 (~3%) on retail INCLUDING groceries/education/insurance/utilities (rare for premium cards). 12X on hotels and 6X on flights via iShop. Accelerated bonus capped at 18,000 RP/month. 1 RP = ₹1 for flights/hotels/vouchers; ₹0.60 catalogue; ₹0.40 statement credit. Welcome: 12,500 RP + Taj Epicure Plus + EazyDiner Prime. Unlimited domestic + international lounge (Priority Pass). Air India Maharaja Club is the only airline transfer partner (1:1). 1.99% forex. ICICI-wide (Jan 15, 2026): insurance reward earning capped ₹40,000/mo; 2% fee on gaming, 1% fee on wallet loads ≥ ₹5,000, 1% fee on transportation > ₹50,000/mo.',
    lastVerified: '2026-05-26',
  },

  // SBI Simply Save RuPay: 10x on groceries/dining/dept stores, 1x others
  {
    id: 'sbi-simply-save-rupay',
    name: 'SBI SimplySAVE RuPay',
    issuer: 'SBI',
    type: 'rewards',
    annualFee: 499,
    categoryRates: { groceries: 15, dining: 15, departmental_stores: 15 }, // 10 RP/₹150 accel
    defaultRate: 150, // Verified 2026-04-30 via dual LLM audit: 1 RP/₹150 base
    pointConversion: 0.25,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Accelerated category points capped at 5,000 pts/month per SBI Card terms.',
    lastVerified: '2026-04-30',
  },

  // Axis INDIAN OIL: 4% fuel surcharge waiver + RP on fuel/groceries
  {
    id: 'axis-indian-oil',
    name: 'Axis Indian Oil',
    issuer: 'Axis',
    type: 'cashback',
    annualFee: 500,
    categoryRates: { fuel: 4, groceries: 2 },
    defaultRate: 1,
    cashbackCap: 600,
    excludedCategories: ['rent', 'insurance', 'upi'],
    warningNote: '20% value back as IOCL Reward Points (~4% effective) applies ONLY at IndianOil (IOCL) retail outlets, plus 1% fuel-surcharge waiver. Fuel at HPCL/BPCL/Shell/Reliance etc. earns 0 (excluded from rewards). 1% EDGE points on online/offline spends, 1% on groceries/departmental stores. Reward points redeemable for free fuel only at IOCL outlets via XTRAREWARDS portal.',
    lastVerified: '2026-05-26',
  },

  // HDFC BizPower: 5 RP per ₹200 on regular spends (~0.50%), 20 RP per ₹150 (5X) on
  // selected business categories like office supplies, business utilities, professional
  // services (~3.33%, monthly cap applies). Verified 2026-04-30 via official HDFC MITC PDF.
  // HDFC BizPower. ChatGPT: from 1 Nov 2025 statement-cashback redemption is ₹0.20/pt (was ₹0.25).
  {
    id: 'hdfc-bizpower',
    name: 'HDFC BizPower',
    issuer: 'HDFC',
    type: 'rewards',
    annualFee: 1000,
    categoryRates: { utilities: 7.5, telecom: 7.5, online: 7.5, business: 7.5 },
    defaultRate: 40, // 5 RP/₹200 (revised May 15 2026)
    pointConversion: 0.20,
    excludedCategories: ['rent', 'fuel', 'wallet', 'education', 'emi'],
    warningNote: 'Base rate revised May 15, 2026: 5 RP per ₹200 (was 4 RP per ₹150). Income Tax and GST transactions earn reward points only on the first 2 IT and first 2 GST transactions per cycle each. Additional tax transactions earn 0 RP. 5X accelerated rewards require ₹25,000+ monthly spend (excluding tax). Quarterly milestone increased to ₹5,000 voucher on ₹2.5L spend effective July 1, 2026. Lounge: 2 domestic visits per quarter.',
    lastVerified: '2026-05-26',
  },

  // RBL Zomato Edition. DISCONTINUED. Migrated to RBL Shoprite from 15 May 2023.
  {
    id: 'rbl-zomato',
    name: 'RBL Zomato Edition',
    issuer: 'RBL',
    type: 'cashback',
    annualFee: 500,
    categoryRates: { dining: 10, online: 2 },
    defaultRate: 1,
    cashbackCap: 1000,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    discontinued: true,
    warningNote: 'Discontinued. Migrated to RBL Shoprite (May 2023)',
    lastVerified: '2026-04-30',
  },

  // Kotak WhiteReserve: 5% on domestic/intl travel, 2% others. 0% forex.
  {
    id: 'kotak-white-reserve',
    name: 'Kotak White Reserve',
    issuer: 'Kotak',
    type: 'travel',
    annualFee: 10000,
    categoryRates: { travel: 20, international: 20 },
    defaultRate: 50,
    pointConversion: 0.50,
    travelConversion: 1.00,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },

  // IndusInd Duo: Twin cards (Visa+Amex), 1 RP/₹100 base, 2 RP/₹100 international.
  {
    id: 'indusind-duo',
    name: 'IndusInd Duo',
    issuer: 'IndusInd',
    type: 'rewards',
    annualFee: 1499,
    categoryRates: { international: 50 },
    defaultRate: 100,
    pointConversion: 0.75,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'IndusInd Duo Card: 1 RP = ₹0.75 for cash credit. One of the higher IndusInd redemption values. Base 1 RP/₹100; 2 RP/₹100 on international. Twin-card product (Visa + Amex historically). Excluded from Priority Pass per current MITC.',
    lastVerified: '2026-07-12',
  },

  // ICICI HPCL Coral: fuel-focused
  {
    id: 'icici-hpcl-coral',
    name: 'ICICI HPCL Coral',
    issuer: 'ICICI',
    type: 'cashback',
    annualFee: 199,
    categoryRates: { fuel: 4, groceries: 2 },
    defaultRate: 1,
    cashbackCap: 500,
    excludedCategories: ['rent', 'insurance', 'upi'],
    warningNote: '5% Payback points (~2.5%) + 1.5% via HP Pay app (~4% effective) ONLY at HPCL fuel outlets, plus 1% fuel-surcharge waiver. Fuel at IOCL/BPCL/Shell etc. earns 0. 2 PAYBACK pts per ₹100 (~1%) on groceries, departmental stores, dining and online shopping. 1 PAYBACK pt = ₹0.25 redeemable for HPCL fuel, statement credit or PAYBACK catalogue.',
    lastVerified: '2026-05-26',
  },

  // ICICI Diamant. Invite-only super-premium (₹1,25,000 joining fee)
  // 6 RP per ₹100 international, 3 RP per ₹100 domestic; 1 RP = ₹0.25
  {
    id: 'icici-diamant',
    name: 'ICICI Diamant',
    issuer: 'ICICI',
    type: 'rewards',
    annualFee: 1000, // Year 2 onwards; ₹1,25,000 joining fee separate (one-time)
    categoryRates: { international: 16.67 }, // 6 RP per ₹100 intl = ₹16.67 per RP
    defaultRate: 33.33, // 3 RP per ₹100 domestic
    pointConversion: 0.25,
    excludedCategories: ['rent', 'fuel'],
    warningNote: 'INVITE-ONLY super-premium. Joining fee ₹1,25,000 + GST (year 2 onwards ₹1,000). 6 RP per ₹100 international, 3 RP per ₹100 domestic. 1 RP = ₹0.25 (much lower than Emeralde Private Metal at ₹1). Welcome: Apple MacBook Air. Unlimited domestic + international lounge access. Unlimited complimentary golf. Taj Epicure Plus + Inner Circle Gold. ₹3 crore air-accident cover. ₹99 redemption fee per request. Fee waiver on ₹25L annual spend. Mathematically, Emeralde Private Metal (₹12,499 fee, 1 RP = ₹1) usually beats Diamant on rewards efficiency. Diamant is about status + perks (MacBook, golf), not point value.',
    sourceUrl: 'https://www.icicibank.com/personal-banking/cards/credit-card',
    feeWaiver: { spendRequired: 2500000, period: 'yearly' },
    lastVerified: '2026-05-26',
  },

  // Adani One ICICI Signature. Co-brand, up to 7% on Adani ecosystem
  {
    id: 'icici-adani-signature',
    name: 'Adani One ICICI Signature',
    issuer: 'ICICI',
    type: 'rewards',
    annualFee: 5000,
    categoryRates: { travel: 14.29, utilities: 14.29 }, // 7 RP per ₹100 on Adani ecosystem = ₹14.29 per RP
    defaultRate: 100, // 1 RP per ₹100 on general spends
    pointConversion: 1.00, // Adani Reward Points = ₹1 on Adani One app
    travelConversion: 1.00,
    excludedCategories: ['rent', 'fuel', 'upi'],
    warningNote: '7% Adani Reward Points apply ONLY on the Adani Group ecosystem: Adani One app (flights/hotels/trains/buses/cabs), Adani-managed airports (Mumbai, Ahmedabad, Lucknow, Mangalore, Jaipur, Guwahati, Thiruvananthapuram), Adani CNG pumps, Adani Electricity bills, Trainman. 5% on groceries/dining/utilities/international. 1% on all other spends. Adani Reward Points redeemable at face value (1 RP = ₹1) only within the Adani One app. Lounge, meet-and-greet & priority parking at Adani airports. ICICI-wide (Jan 15, 2026) fees apply (gaming 2%, wallet ≥ ₹5,000 1%, transportation > ₹50,000/mo 1%).',
    sourceUrl: 'https://www.icicibank.com/personal-banking/cards/credit-card',
    lastVerified: '2026-05-26',
  },

  // Adani One ICICI Platinum. Entry-tier co-brand
  {
    id: 'icici-adani-platinum',
    name: 'Adani One ICICI Platinum',
    issuer: 'ICICI',
    type: 'rewards',
    annualFee: 750,
    categoryRates: { travel: 20, utilities: 20 }, // 5 RP per ₹100 on Adani ecosystem
    defaultRate: 200, // 0.5 RP per ₹100 base
    pointConversion: 1.00,
    travelConversion: 1.00,
    excludedCategories: ['rent', 'fuel', 'upi'],
    warningNote: 'Up to 5% Adani Reward Points on the Adani Group ecosystem (Adani One app, Adani-managed airports, Adani Electricity, CNG pumps, Trainman). 2% on groceries/dining/utilities. 0.5% on all other spends. 1 Adani RP = ₹1 redeemable only within the Adani One app. Best fit if you frequently transact within the Adani ecosystem; otherwise reward rate is below most generic cashback cards. ICICI-wide (Jan 15, 2026) fees apply (gaming 2%, wallet ≥ ₹5,000 1%, transportation > ₹50,000/mo 1%).',
    sourceUrl: 'https://www.icicibank.com/personal-banking/cards/credit-card',
    lastVerified: '2026-05-26',
  },

  // SBI IRCTC Premier. ChatGPT: defaultRate 50→125 (1 RP/₹125 retail), pointConversion 0.50→1.0 (IRCTC RP = ₹1).
  {
    id: 'sbi-irctc-premier',
    name: 'SBI IRCTC Premier',
    issuer: 'SBI',
    type: 'rewards',
    annualFee: 1499,
    categoryRates: {},
    defaultRate: 125,
    pointConversion: 1.0,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    milestones: [
      { spendRequired: 50000, benefit: 2500, period: 'yearly', note: 'travel spend' },
      { spendRequired: 100000, benefit: 5000, period: 'yearly', note: 'travel spend' },
    ],
    warningNote: 'The 10% effective return (1 RP = ₹1) applies ONLY to AC1/AC2/AC3/CC/EC TRAIN ticket bookings on irctc.co.in or the IRCTC Rail Connect app. Flights, buses, hotels or tour packages booked on IRCTC Air/Tourism portals do NOT qualify and earn only the base 1 RP per ₹125 (~0.8%). Same applies to tickets via travel agents or other apps. RPs are redeemable solely against IRCTC train ticket bookings.',
    lastVerified: '2026-07-12',
  },

  // HDFC BizGrow: 2.5% on business categories
  {
    id: 'hdfc-bizgrow',
    name: 'HDFC BizGrow',
    issuer: 'HDFC',
    type: 'cashback',
    annualFee: 750,
    categoryRates: { online: 2.5, utilities: 2.5, telecom: 2.5 },
    defaultRate: 1,
    cashbackCap: 1500,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    lastVerified: '2026-04-01',
  },

  // Yes Bank Ace: 2% on all categories, capped at ₹2000/month
  {
    id: 'yes-ace',
    name: 'Yes Ace',
    issuer: 'Yes Bank',
    type: 'cashback',
    annualFee: 999,
    categoryRates: {},
    defaultRate: 2,
    cashbackCap: 2000,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Could not verify this card exists. No YES Ace found in current or legacy YES Bank lineups (possibly confused with Axis Ace or YES PaisaSave). Held pending verification; do not rely on this entry.',
    needsLiveMITCFetch: true,
    lastVerified: '2026-07-16',
  },

  // Bank of Baroda IRCTC: 2x on IRCTC
  {
    id: 'bob-irctc',
    name: 'BOB IRCTC',
    issuer: 'Bank of Baroda',
    type: 'rewards',
    annualFee: 500,
    categoryRates: { travel: 50 },
    defaultRate: 100,
    pointConversion: 0.25,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    warningNote: 'Up to 40 RP per ₹100 (~10% as 1 RP = ₹0.25 for IRCTC) applies ONLY on AC1/AC2/AC3/CC/EC TRAIN tickets booked on irctc.co.in or the IRCTC Rail Connect app. Flights, buses, hotels or tour packages booked on IRCTC Air/Tourism portals do NOT qualify and earn only the 1 RP per ₹100 base. Same applies to tickets via travel agents, IXIGO, ConfirmTkt or other apps. Also includes IRCTC convenience fee waiver. RPs redeemable solely against IRCTC train ticket bookings.',
    lastVerified: '2026-07-16',
  },

  // BPCL SBI Card Octane. 25 RP per ₹100 on BPCL fuel, capped at 2,500 RP per statement cycle.
  // Verified against official SBI Card product page + BPCL Octane T&C PDF.
  {
    id: 'sbi-bpcl-octane',
    name: 'BPCL SBI Card Octane',
    issuer: 'SBI',
    type: 'rewards',
    annualFee: 1499,
    categoryRates: { fuel: 4 }, // 25 RP/₹100 → ₹4 per RP spend ratio
    defaultRate: 100,
    pointConversion: 0.25,
    excludedCategories: ['rent'],
    categoryCaps: [
      { category: 'fuel', cap: 2500, period: 'monthly', unit: 'points', note: '25 RP per ₹100 on BPCL fuel capped at 2,500 RP per statement cycle (~₹625 value at ₹0.25/RP).' },
    ],
    warningNote: 'Accelerated 25 RP/₹100 applies only at BPCL fuel outlets where the merchant MID is recognised as BPCL; capped at 2,500 RP per statement cycle.',
    sourceUrl: 'https://www.sbicard.com/sbi-card-en/assets/docs/pdf/ekit-tncs/BPCLOctanetnc.pdf',
    lastVerified: '2026-05-03',
  },

  // Axis Horizon. 2 EDGE Miles per ₹100 base, 5 EDGE Miles per ₹100 on Axis Travel EDGE portal & direct airline sites.
  // Verified against official Axis Horizon product page.
  {
    id: 'axis-horizon',
    name: 'Axis Horizon',
    issuer: 'Axis',
    type: 'travel',
    annualFee: 3000,
    categoryRates: { travel: 20 }, // 5 EDGE Miles/₹100 → ₹20/Mile spend ratio
    defaultRate: 50, // 2 EDGE Miles/₹100 → ₹50/Mile spend ratio
    pointConversion: 1,
    travelConversion: 1,
    excludedCategories: ['rent', 'insurance', 'upi', 'government', 'fuel'],
    warningNote: 'Citi PremierMiles successor. 5 EDGE Miles/₹100 on Travel EDGE portal + direct airline bookings; 2 EDGE Miles/₹100 on other eligible spends. Transfers: 1:1 most partners; 2:1 Accor, BA, Cathay, Finnair, IndiGo, Qatar and Lotusmiles. IndiGo lists a conditional 1:1 introductory offer. Annual cap per customer ID: 5,00,000 EDGE Miles total, 1,00,000 Group A and 4,00,000 Group B. Group A: ALL Accor, Aeroplan, Flying Blue, Air India Maharaja Club, British Airways Club, Cathay, Ethiopian, Etihad Guest, Finnair Plus, JAL, Qantas, Qatar Privilege Club, Singapore KrisFlyer, Royal Orchid Plus, Turkish, United MileagePlus, Lotusmiles, Wyndham. Group B: Air Asia, Hilton Honors, IHG One Rewards, IndiGo BluChip, Miles & More, Orchid Rewards, Postcard Sunshine Club, Radisson Rewards, SpiceJet. Club ITC and Marriott are not current partners. Lounge 32 domestic + 8 international (Visa variant). 3.5% forex markup. Excluded: rent, wallet, fuel, insurance, utilities, government, education, transit.',
    sourceUrl: 'https://www.axisbank.com/retail/cards/credit-card/axis-bank-horizon-credit-card',
    lastVerified: '2026-05-26',
  },

  // Axis Olympus. Atlas-tier replacement for new applicants (Atlas discontinued early 2026)
  // 5 EDGE Miles/₹100 on Travel EDGE/direct airline, 2 EM/₹100 base.
  // Transfer to legacy Group A partners reduced from 1:4 to 1:2 on April 2, 2026 (50% cut).
  {
    id: 'axis-olympus',
    name: 'Axis Olympus',
    issuer: 'Axis',
    type: 'travel',
    annualFee: 20000,
    categoryRates: { travel: 20 }, // 5 EDGE Miles/₹100 on Travel EDGE and direct airline bookings (both resolve to the 'travel' category)
    defaultRate: 50, // 2 EDGE Miles/₹100
    pointConversion: 1.00,
    travelConversion: 1.30,
    excludedCategories: ['rent', 'fuel', 'wallet', 'insurance', 'utilities', 'government', 'education'],
    warningNote: 'Premium travel card. Atlas-tier replacement for new applicants (Atlas discontinued early 2026 for new customers). 5 EDGE Miles/₹100 on Travel EDGE + direct airline bookings; 2 EM/₹100 base. Group A: ALL Accor, Aeroplan, Flying Blue, Air India Maharaja Club, British Airways Club, Cathay, Ethiopian, Etihad Guest, Finnair Plus, JAL, Qantas, Qatar Privilege Club, Singapore KrisFlyer, Royal Orchid Plus, Turkish, United MileagePlus, Lotusmiles, Wyndham. Group B: Air Asia, Hilton Honors, IHG One Rewards, IndiGo BluChip, Miles & More, Orchid Rewards, Postcard Sunshine Club, Radisson Rewards, SpiceJet. Club ITC and Marriott are not current partners. Olympus-specific ratios require a separate official-source review. Annual capping per Customer ID applies.',
    lastVerified: '2026-07-13',
  },

  // Axis super.money RuPay. 3% cashback on UPI scans via super.money app,
  // capped at total cashback earned from other UPI + non-UPI spends in the same cycle (min ₹100).
  // Practical effective rate is 1-2% for most users.
  {
    id: 'axis-supermoney-rupay',
    name: 'Axis super.money RuPay',
    issuer: 'Axis',
    type: 'cashback',
    annualFee: 0,
    categoryRates: { upi: 1 },
    defaultRate: 1,
    excludedCategories: ['rent', 'fuel'],
    warningNote: 'Lifetime free. 3% cashback on UPI scans via super.money app, but capped at the total cashback earned from OTHER UPI + non-UPI spends in the same cycle (minimum ₹100). Practical effective rate is 1-2% for most users. Devaluation effective Jan 1, 2026.',
    lastVerified: '2026-05-26',
  },

  // IDFC FIRST WOW. Secured card. 4X = 4 RP per ₹200 (₹50/pt). 1 RP = ₹0.25.
  // Insurance / utilities / FASTag / railway earn 1X (1 RP per ₹200 = ₹200/pt).
  // Verified against official IDFC FIRST WOW product page.
  {
    id: 'idfc-wow',
    name: 'IDFC FIRST WOW',
    issuer: 'IDFC FIRST',
    type: 'rewards',
    annualFee: 0,
    defaultRate: 50, // 4 RP per ₹200 → ₹50 per RP spend ratio
    categoryRates: {
      insurance: 200, // 1X
      utilities: 200, // 1X
    },
    pointConversion: 0.25,
    excludedCategories: ['fuel', 'emi'],
    warningNote: 'Online, offline and international spends earn 4X (4 RP per ₹200). Insurance, utilities, FASTag and railway earn 1X. Fuel, EMI and cash withdrawals earn nothing. Reward redemption carries a ₹99 + taxes fee.',
    sourceUrl: 'https://www.idfcfirstbank.com/credit-card/wow',
    lastVerified: '2026-05-03',
  },

  // PhonePe SBI Card SELECT BLACK. Co-brand with PhonePe (launched Jul 2025).
  // The PhonePe-gated 10% (recharges, utilities, bill payments, travel, insurance
  // via the PhonePe app) is modeled entirely via merchantRewardRules.ts under the
  // 'phonepe' merchant, NOT as category rates on the card. Without PhonePe as the
  // payment context those categories earn nothing (post July 1 2026 devaluation).
  // Card-level rates only model what applies regardless of merchant: 5% RP on
  // 1000+ online brands, 1% on UPI Scan & Pay (any UPI app), 1% on other spends.
  // Annual fee ₹1,499 (waived on ₹3L annual spend). Min ₹100/txn. 1 RP = ₹1.
  // Milestone: ₹5,000 Yatra voucher on ₹5L annual spend. 4 domestic lounge visits/yr.
  // Sources: official SBI T&C effective Jul 1 2026 + Paisabazaar / Cardinsider (2026-07-16).
  {
    id: 'sbi-phonepe-select-black',
    name: 'PhonePe SBI Card SELECT BLACK',
    issuer: 'SBI',
    type: 'rewards',
    annualFee: 1499,
    categoryRates: {
      online: 20,       // 5% on 1000+ online brands → 1 RP per ₹20
      upi: 100,         // 1% Scan & Pay on any UPI app
    },
    defaultRate: 100,   // 1% on other valid spends
    pointConversion: 1, // 1 RP = ₹1 statement credit / voucher
    excludedCategories: ['rent', 'fuel', 'government', 'wallet', 'emi', 'utilities', 'insurance', 'education'],
    milestone: {
      spendRequired: 500000,
      benefit: 5000,
      period: 'yearly',
      note: '₹5,000 Yatra voucher on ₹5L annual retail spend',
    },
    categoryCaps: [
      { category: 'online', cap: 1000, period: 'monthly', unit: 'points', note: '5% on 1,000+ online brands capped 1,000 RP/mo (from July 1 2026)' },
      { category: 'upi', cap: 2000, period: 'monthly', unit: 'points', note: '1% Scan & Pay capped 2,000 RP/mo' },
      { category: 'other', cap: 2000, period: 'monthly', unit: 'points', note: '1% on other valid spends capped 2,000 RP/mo' },
    ],
    warningNote: 'The headline 10% applies only when the spend is made through the PhonePe app. Recharges, utilities, bill payments and travel booked via PhonePe share a combined 1,500 RP per month cap, and insurance via PhonePe is capped separately at 500 RP per month. The same categories earn nothing on this card when transacted outside PhonePe from July 1 2026 onwards, so PhonePe must be selected as the merchant to see the 10% rate. Outside the PhonePe app the card earns 5% on 1,000+ online brands (no merchant restriction, broader than HDFC Ultimo) capped 1,000 RP per month, 1% on Scan and Pay UPI on any UPI app capped 2,000 RP per month, and 1% on other valid spends capped 2,000 RP per month. Rewards are 1 RP = ₹1 as statement credit or SBI Card Rewards vouchers. Zero RP from July 1 2026 on education, tolls and bridges, jewellery and gift cards, and on utilities, insurance or UPI done outside PhonePe. Also excludes fuel, wallet loads, rent, government payments and EMI. Minimum ₹100 per transaction to earn RP. Notably exempt from the SBI-wide 60,000 RP per month statement-credit redemption cap introduced April 1 2026. Annual fee ₹1,499 is waived on ₹3L annual spend; ₹5,000 Yatra voucher on ₹5L; 4 domestic lounge visits per year (1 per quarter).',
    sourceUrl: 'https://www.sbicard.com/en/personal/credit-cards/phonepe-sbi-card-select-black.html',
    feeWaiver: { spendRequired: 300000, period: 'yearly' },
    lastVerified: '2026-07-16',
  },

  // IndusInd Bank Avios Visa Infinite. Metal travel card co-brand with Qatar Airways
  // Privilege Club + British Airways Executive Club. Cardholder picks one program (Avios)
  // and one "preferred destination" region for 2x earn on physical POS.
  // Earn (per ₹200): 6 Avios POS @ preferred destination, 5 Avios on Qatar/BA web/app,
  // 3 Avios online @ preferred destination, 3 Avios domestic India spends,
  // 1 Avios on utilities/government/insurance, 0 Avios on fuel.
  // Joining fee ₹10,000+GST (20,000 bonus Avios). Renewal ₹5,000+GST (5,000 bonus Avios).
  // Milestones: 18,000 Avios @ ₹8L; another 18,000 Avios @ ₹16L annual spend.
  // Forex markup: 1.5% (preferred region) / 3.5% (standard). No spend-based fee waiver.
  // Source: indusind.bank.in/in/en/personal/cards/credit-card/avios-visa-infinite-credit-card.html
  {
    id: 'indusind-avios',
    name: 'IndusInd Avios Visa Infinite',
    issuer: 'IndusInd',
    type: 'travel',
    annualFee: 5000,
    categoryRates: {
      travel: 40,            // 5 Avios per ₹200 on Qatar/BA bookings
      international: 33.33,  // 6 Avios per ₹200 at preferred destination POS
      utilities: 200,        // 1 Avios per ₹200
      insurance: 200,
      government: 200,
    },
    defaultRate: 66.67,      // 3 Avios per ₹200 on domestic spends
    pointConversion: 0.5,    // conservative non-travel Avios floor; travel sweet spots higher
    travelConversion: 1.2,   // Avios street value ~₹1.0–1.5 (sweet spots higher)
    excludedCategories: ['fuel', 'rent', 'wallet', 'emi'],
    milestones: [
      { spendRequired: 800000, benefit: 18000, period: 'yearly', note: '18,000 bonus Avios on ₹8L annual spend' },
      { spendRequired: 1600000, benefit: 18000, period: 'yearly', note: 'Additional 18,000 bonus Avios on ₹16L annual spend' },
    ],
    warningNote: 'Premium metal travel card. Earn rate depends on your chosen "preferred destination" region (one of 5 regions, changeable once a year): 6 Avios per ₹200 on physical POS at preferred destination, 3 Avios per ₹200 online at preferred destination. Qatar Airways or British Airways web/app earns 5 Avios per ₹200 globally. Domestic India spends earn 3 Avios per ₹200. Utilities, government and insurance earn just 1 Avios per ₹200. Fuel earns NOTHING. Joining bonus 20,000 Avios; renewal bonus 5,000 Avios. No spend-based fee waiver. Forex 1.5% at preferred destination, 3.5% elsewhere. Avios are best redeemed on Oneworld partners (Qatar Qsuite, JAL, Cathay) for international travel.',
    sourceUrl: 'https://www.indusind.bank.in/in/en/personal/cards/credit-card/avios-visa-infinite-credit-card.html',
    lastVerified: '2026-06-02',
  },

  // BOBCARD UNI GoldX. Lifetime free RuPay/Visa card by BOBCARD Limited
  // (co-brand with Uniorbit Platform Services). Rewards as 24K digital gold.
  // 1% gold on every eligible spend (exclusions apply). Up to 5% gold when redeeming
  // for vouchers at the Uni Store (Amazon, Zomato, Myntra, MMT, Blinkit, etc).
  // Zero forex markup. Lifetime free. Also available as GoldX UPI (RuPay).
  // Note: Originally branded by Uni; current issuer is BOBCARD (Bank of Baroda).
  // Source: bobcard.co.in/credit-card-types/bobcard-uni-goldx + uni.cards/credit-card-key-facts/bobbank
  {
    id: 'bobcard-uni-goldx',
    name: 'BOBCARD UNI GoldX',
    issuer: 'BOBCARD',
    type: 'cashback',
    annualFee: 0,
    categoryRates: {
      international: 1, // zero forex markup but reward rate same 1%
      upi: 1,           // GoldX UPI RuPay variant earns 1% on UPI
    },
    defaultRate: 1,
    excludedCategories: ['rent', 'fuel', 'wallet', 'emi', 'government'],
    warningNote: 'Lifetime free card by BOBCARD (Bank of Baroda). Co-branded with Uni. Rewards are credited as 24K digital gold, not cashback. Assured 1% gold on every eligible spend; effective rate goes up to 5% only when you redeem accumulated gold for vouchers at the Uni Store (Amazon, Zomato, Myntra, MakeMyTrip, Blinkit and more). Zero forex markup. Rent, fuel, wallet loads and government transactions typically excluded. Gold price fluctuations affect real-world value. Available in Visa and RuPay (GoldX UPI) variants.',
    sourceUrl: 'https://www.bobcard.co.in/credit-card-types/bobcard-uni-goldx',
    lastVerified: '2026-06-02',
    rewardCurrencyNote: 'Rewards credited as 24K digital gold, redeemable via Uni Store vouchers.',
  },
];
