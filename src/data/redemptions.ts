// ─── REDEMPTION OPTIONS DATABASE ────────────────────────────
// Maps cards to their available redemption methods with verified vs estimated values.
//
// IMPORTANT: We separate bank-verified rupee values (officialVpp) from
// best-use estimates (estimatedVpp). Airline/hotel transfer values are almost
// always estimates because actual rupee value depends on award availability,
// taxes, route, hotel, dates, and partner devaluations.

import { axisTransferOption, AXIS_PARTNER_GROUPS } from './axisTransfers';
import { rblTransferOption } from './rblTransfers';

export type ValueType = 'verified' | 'estimated' | 'partial' | 'unavailable' | 'needs_verification';
export type Confidence = 'high' | 'medium' | 'low';

export interface RedemptionOption {
  method: string;
  description: string;
  /** Effective value used by the engine for sorting/calculation. */
  valuePerPoint: number;
  /** Bank/program confirmed rupee value. null = not officially published. */
  officialVpp: number | null;
  /** Realistic best-use estimate (used for transfer partners, etc.). */
  estimatedVpp: number | null;
  valueType: ValueType;
  confidence: Confidence;
  sourceUrl: string;
  sourceLabel: string;
  conditions: string[];
  warningNote?: string;
  icon: 'gift' | 'plane' | 'shopping' | 'credit-card' | 'hotel' | 'transfer' | 'coins';
  tip?: string;
  isBest?: boolean;
  steps?: string[];
  /** ISO date this option was last checked against a current official source. */
  lastVerified?: string;
  /** Display ratio, e.g. '1 EDGE Mile : 2 partner points'. */
  transferRatio?: string;
  /** Partner points received per 1 card point (0.5 means 2 card points per partner point). */
  transferRatioNumeric?: number;
  /** Minimum card points per transfer request. */
  minTransferPoints?: number;
  /** Required card-point increment. This is not a minimum transfer. */
  transferMultiple?: number;
  /** Maximum card points in one transfer request. */
  maxTransferPointsPerRequest?: number;
  /** Maximum number of transfer requests each calendar month. */
  maxTransferRequestsPerMonth?: number;
  /** Cap on points transferable to partners in the stated period. */
  transferCapPoints?: number;
  transferCapPeriod?: 'monthly' | 'yearly';
  /** Fee charged per redemption request, as published. */
  redemptionFee?: string;
  /** Limit on cash / statement-credit redemption, as published. */
  cashRedemptionCap?: string;
  /** Cap on points usable for flight/hotel redemption, as published. */
  travelRedemptionCap?: string;
  /** Name of the card's own reward currency, e.g. 'EDGE Miles'. */
  pointCurrency?: string;
  /**
   * Structured, per-partner transfer data. Present only on transfer options.
   * A partner without `unitsPerPoint` has no verified ratio and must never be
   * shown with a computed conversion.
   */
  transferPartners?: TransferPartner[];
  /**
   * Documented low/high rupee estimate per card point for the transfer route.
   * Estimate only, never an official value.
   */
  estValueRange?: [number, number];
  /** Legacy field, retained for back-compat. Mirrors warningNote when set. */
  warning?: string;
}

/** A single airline or hotel programme a card's points can be moved to. */
export interface TransferPartner {
  group?: 'A' | 'B';
  /** Programme name, e.g. 'Singapore Airlines KrisFlyer'. */
  program: string;
  type: 'airline' | 'hotel';
  /** The currency the user actually receives, e.g. 'Avios', 'Bonvoy points'. */
  currency: string;
  /** Partner units received per 1 card point. Omit when not verified. */
  unitsPerPoint?: number;
  /** Human-readable ratio, e.g. '1 EDGE Mile : 2 KrisFlyer miles'. */
  ratioLabel: string;
  /** True only when the ratio comes from a current official source. */
  ratioVerified: boolean;
  /** Minimum card points per transfer request, where published. */
  minTransferPoints?: number;
  /** Required card-point increment. This is not a minimum transfer. */
  transferMultiple?: number;
  /** Maximum card points in one transfer request. */
  maxTransferPointsPerRequest?: number;
  /** Maximum number of transfer requests each calendar month. */
  maxTransferRequestsPerMonth?: number;
  /** Cap on card points transferable in the stated period, where published. */
  capPoints?: number;
  capPeriod?: 'monthly' | 'yearly';
  /** Published transfer fee, where applicable. */
  fee?: string;
  /** Partner-specific condition shown in the expandable row. */
  note?: string;
}

export interface CardRedemption {
  cardId: string;
  options: RedemptionOption[];
  notes?: string;
  warning?: string;
  /** ISO date the mapping was last checked against current official sources. */
  lastVerified?: string;
}

/** Date of the current-source verification pass. */
export const REDEMPTION_VERIFIED_ON = '2026-09-17';

/** Stamps lastVerified on every option in a template that was checked this pass. */
function stampVerified(opts: RedemptionOption[], date = REDEMPTION_VERIFIED_ON): RedemptionOption[] {
  opts.forEach(o => { o.lastVerified = date; });
  return opts;
}

// ── Common source URLs (kept as constants for reuse) ─────────
const SRC = {
  hdfcSmartBuy: 'https://offers.smartbuy.hdfcbank.com/',
  hdfcInfinia: 'https://www.hdfcbank.com/personal/pay/cards/credit-cards/infinia-credit-card',
  hdfcRegalia: 'https://www.hdfcbank.com/personal/pay/cards/credit-cards/regalia-credit-card',
  hdfcMillennia: 'https://www.hdfcbank.com/personal/pay/cards/credit-cards/millennia-credit-card',
  hdfcMarriott: 'https://www.hdfcbank.com/personal/pay/cards/credit-cards/marriott-bonvoy-hdfc-bank-credit-card',
  iciciRewards: 'https://www.icicibank.com/personal-banking/cards/credit-card/rewards',
  axisEdgeMiles: 'https://www.axisbank.com/retail/cards/credit-card/atlas-credit-card',
  axisEdgeRewards: 'https://www.axisbank.com/retail/cards/credit-card/edge-rewards',
  axisTravelEdge: 'https://traveledge.axisbank.com/',
  sbiRewards: 'https://www.sbicard.com/en/personal/rewardz.page',
  sbiMiles: 'https://www.sbicard.com/en/personal/credit-cards/travel/sbi-card-miles.page',
  amexMR: 'https://www.americanexpress.com/in/rewards/membership-rewards/',
  amexTwp: 'https://www.americanexpress.com/in/rewards/membership-rewards/travel.html',
  idfcRewards: 'https://www.idfcfirstbank.com/credit-card/rewards',
  kotakRewards: 'https://www.kotak.com/en/personal-banking/cards/credit-cards/rewards.html',
  yesRewards: 'https://www.yesbank.in/personal-banking/yes-individual/cards/credit-cards/yes-rewardz',
  rblRewards: 'https://www.rblbank.com/category/credit-card-rewards',
  indusindRewards: 'https://www.indusind.com/in/en/personal/cards/credit-card/rewards.html',
  scapia: 'https://www.scapia.cards/',
  marriottBonvoy: 'https://www.marriott.com/loyalty.mi',
};

// ── Issuer-level templates ──────────────────────────────────

// HDFC Premium (Infinia, Infinia Metal, Diners Black, Diners Black Metal, BizBlack)
const hdfcPremiumOptions: RedemptionOption[] = [
  {
    method: 'SmartBuy Travel',
    description: 'Book flights/hotels via HDFC SmartBuy portal. 1 RP = ₹1.',
    valuePerPoint: 1.00,
    officialVpp: 1.00,
    estimatedVpp: 1.00,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.hdfcSmartBuy,
    sourceLabel: 'HDFC SmartBuy',
    travelRedemptionCap: 'Flight and hotel redemption: 1,50,000 points per month on Infinia, 75,000 on Diners Black, 50,000 on other HDFC cards',
    conditions: [
      'Flights and hotels booked on SmartBuy',
      'Maximum 70% of booking value can be paid with points',
      'Flight and hotel redemption cap per month: Infinia 1,50,000 points, Diners Black 75,000 points, other HDFC cards 50,000 points',
      'The 15,000 points per month SmartBuy 10X limit is an earning cap, not a redemption cap',
    ],
    icon: 'plane',
    isBest: true,
    tip: 'Use SmartBuy flights for the verified ₹1/pt value.',
    steps: ['Log in to HDFC SmartBuy (smartbuy.hdfcbank.com)', 'Go to Flights or Hotels', 'Select booking', 'At checkout choose "Pay with Reward Points"', 'Points deducted at ₹1/pt within monthly cap'],
  },
  {
    method: 'Transfer to Airlines / Marriott Bonvoy',
    description: 'Transfer to airline programs (KrisFlyer 1:1 is the sweet spot, 1 RP ≈ ₹1) or Marriott Bonvoy at 2:1 (worth ~₹0.50/RP, weaker route).',
    valuePerPoint: 1.00,
    officialVpp: null,
    estimatedVpp: 1.00,
    valueType: 'estimated',
    confidence: 'medium',
    sourceUrl: SRC.hdfcInfinia,
    sourceLabel: 'HDFC Infinia T&C',
    pointCurrency: 'Reward Points',
    estValueRange: [0.5, 1.0],
    transferPartners: [
      {
        program: 'Singapore Airlines KrisFlyer',
        type: 'airline',
        currency: 'KrisFlyer miles',
        unitsPerPoint: 1,
        ratioLabel: '1 Reward Point : 1 KrisFlyer mile',
        ratioVerified: false,
        note: 'Ratio taken from HDFC card documentation. Confirm the live ratio in NetBanking before transferring.',
      },
      {
        program: 'Marriott Bonvoy',
        type: 'hotel',
        currency: 'Bonvoy points',
        unitsPerPoint: 0.5,
        ratioLabel: '2 Reward Points : 1 Bonvoy point',
        ratioVerified: false,
        note: 'Ratio taken from HDFC card documentation. Confirm the live ratio in NetBanking before transferring.',
      },
    ],
    conditions: ['Transfer ratio published by HDFC', 'Realised rupee value depends on partner'],
    warningNote: 'Issuer confirms transfer availability, but rupee value varies by award availability, taxes, route, hotel/date and partner devaluation.',
    icon: 'transfer',
    tip: 'KrisFlyer 1:1 is the most reliable route, Singapore Airlines, Star Alliance partners. Marriott direct at 2:1 is significantly weaker per point.',
    steps: ['HDFC NetBanking → Cards → Reward Points → Transfer', 'Pick airline/Marriott', 'Enter loyalty ID', 'Transfer (1:1 or published ratio)', 'Book award on partner site'],
  },
  {
    method: 'Amazon/Flipkart Vouchers',
    description: 'Brand vouchers via SmartBuy catalog.',
    valuePerPoint: 0.50,
    officialVpp: 0.50,
    estimatedVpp: 0.50,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.hdfcSmartBuy,
    sourceLabel: 'HDFC SmartBuy',
    conditions: ['Voucher catalog rate', 'Subject to inventory'],
    icon: 'gift',
    steps: ['SmartBuy → Gift Vouchers', 'Pick brand & denomination', 'Pay with points', 'Code emailed'],
  },
  {
    method: 'Statement Credit (cashback)',
    description: 'Convert points to statement credit at ₹0.30 per point on Infinia and Diners Black class cards.',
    valuePerPoint: 0.30,
    officialVpp: 0.30,
    estimatedVpp: 0.30,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.hdfcInfinia,
    sourceLabel: 'HDFC Infinia MITC',
    cashRedemptionCap: 'Cashback conversion is capped per statement cycle as published in the card MITC',
    conditions: [
      'Cashback conversion at ₹0.30 per point on this card class',
      'Cashback redemption is subject to the per statement cycle cap published in the card MITC',
      'Cashback caps are separate from the flight and hotel redemption caps',
    ],
    icon: 'credit-card',
    steps: ['HDFC NetBanking → Reward Points → Statement Credit', 'Enter points and confirm'],
  },
  {
    method: 'Product Catalog',
    description: 'Redeem for products from HDFC catalog.',
    valuePerPoint: 0.20,
    officialVpp: 0.20,
    estimatedVpp: 0.20,
    valueType: 'partial',
    confidence: 'medium',
    sourceUrl: SRC.hdfcInfinia,
    sourceLabel: 'HDFC Infinia T&C',
    conditions: ['Value varies per item'],
    warningNote: 'Catalog VPP varies per product, ₹0.20 is an indicative ceiling.',
    icon: 'shopping',
    tip: 'Worst-value route, avoid unless no alternative.',
    steps: ['NetBanking → Reward Points → Catalog', 'Browse and confirm'],
  },
];

// HDFC Mid (Regalia, Regalia Gold, Diners Privilege, BizPower)
const hdfcMidOptions: RedemptionOption[] = [
  {
    method: 'SmartBuy Travel',
    description: 'Book flights/hotels via HDFC SmartBuy. 1 RP = ₹0.50.',
    valuePerPoint: 0.50,
    officialVpp: 0.50,
    estimatedVpp: 0.50,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.hdfcRegalia,
    sourceLabel: 'HDFC Regalia T&C',
    travelRedemptionCap: 'Flight and hotel redemption capped at 50,000 points per month on these cards',
    conditions: [
      'Flights and hotels booked on SmartBuy',
      'Maximum 70% of booking value can be paid with points',
      'Flight and hotel redemption capped at 50,000 points per month on cards outside Infinia and Diners Black',
      'Card level daily and monthly SmartBuy limits can also apply, for example 4,000 points per month and 2,000 points per day on some variants',
    ],
    icon: 'plane',
    isBest: true,
    steps: ['Log in to SmartBuy', 'Search flights/hotels', 'Pay with Reward Points (₹0.50/pt)'],
  },
  {
    method: 'Vouchers / Products',
    description: 'Brand vouchers or rewards catalog.',
    valuePerPoint: 0.35,
    officialVpp: 0.35,
    estimatedVpp: 0.35,
    valueType: 'partial',
    confidence: 'medium',
    sourceUrl: SRC.hdfcRegalia,
    sourceLabel: 'HDFC Regalia T&C',
    conditions: ['Up to ₹0.35 per point depending on the voucher or product', 'Voucher rules are separate from cashback and travel redemption caps'],
    warningNote: 'Value can be up to ₹0.35 per point depending on the voucher or product chosen.',
    icon: 'gift',
    steps: ['SmartBuy or NetBanking → Vouchers/Catalog', 'Pick item', 'Redeem'],
  },
  {
    method: 'Statement Credit (cashback)',
    description: 'Convert points to statement credit at ₹0.15 per point, the rate published for Regalia, Regalia Gold and Regalia Activ in the HDFC MITC from 1 November 2025.',
    valuePerPoint: 0.15,
    officialVpp: 0.15,
    estimatedVpp: 0.15,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/personal-mitc/mitc-in-english.pdf',
    sourceLabel: 'HDFC MITC version 4.10, 18 September 2026',
    cashRedemptionCap: 'Cashback redemption capped at 50,000 reward points per calendar month',
    conditions: [
      'Cashback value is 15 paise per point from 1 November 2025 for Regalia, Regalia Gold, Regalia Activ and Business Regalia',
      'Cashback redemption is capped at 50,000 reward points per calendar month',
      'Minimum ₹500 of cashback is required before you can redeem',
      'This cashback rate is separate from the SmartBuy flight and hotel rate',
    ],
    icon: 'credit-card',
    steps: ['NetBanking → Reward Points → Statement Credit', 'Enter points'],
  },
];
stampVerified(hdfcPremiumOptions);
stampVerified(hdfcMidOptions);

// Mid-tier HDFC cards outside the Regalia family. The MITC publishes no
// statement cashback rate for them, so the Regalia cashback option is left out.
const hdfcMidOtherOptions: RedemptionOption[] = hdfcMidOptions.filter(
  o => o.method !== 'Statement Credit (cashback)',
);


const hdfcBasicOptions: RedemptionOption[] = [
  {
    method: 'Gift Vouchers',
    description: 'Amazon, Flipkart, and other brand vouchers.',
    valuePerPoint: 0.25,
    officialVpp: 0.25,
    estimatedVpp: 0.25,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.hdfcSmartBuy,
    sourceLabel: 'HDFC SmartBuy',
    conditions: ['Voucher catalog rate'],
    icon: 'gift',
    isBest: true,
    steps: ['NetBanking → Reward Points → Gift Vouchers', 'Pick brand', 'Redeem'],
  },
  {
    method: 'Statement Credit',
    description: 'Convert to statement credit.',
    valuePerPoint: 0.20,
    officialVpp: 0.20,
    estimatedVpp: 0.20,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.hdfcSmartBuy,
    sourceLabel: 'HDFC',
    conditions: ['Standard cash-equivalent rate'],
    icon: 'credit-card',
    steps: ['NetBanking → Reward Points → Statement Credit', 'Confirm'],
  },
  {
    method: 'Product Catalog',
    description: 'Redeem for products from HDFC catalog.',
    valuePerPoint: 0.15,
    officialVpp: null,
    estimatedVpp: 0.15,
    valueType: 'partial',
    confidence: 'low',
    sourceUrl: SRC.hdfcSmartBuy,
    sourceLabel: 'HDFC',
    conditions: ['Value varies per product'],
    warningNote: 'Catalog VPP varies per product.',
    icon: 'shopping',
    steps: ['NetBanking → Reward Points → Catalog', 'Browse'],
  },
];

// HDFC Millennia
const hdfcMillenniaOptions: RedemptionOption[] = [
  {
    method: 'Statement Credit',
    description: '1 CashPoint = ₹1 against statement balance.',
    valuePerPoint: 1.00,
    officialVpp: 1.00,
    estimatedVpp: 1.00,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.hdfcMillennia,
    sourceLabel: 'HDFC Millennia T&C',
    conditions: ['1 CashPoint = ₹1 against statement balance'],
    icon: 'credit-card',
    isBest: true,
    tip: 'Always prefer statement credit on Millennia.',
    steps: ['NetBanking → Cards → CashPoints', 'Select Statement Credit', 'Enter points & confirm'],
  },
  {
    method: 'SmartBuy / Catalogue',
    description: 'Flights/hotels (partial pay) or catalogue items via SmartBuy.',
    valuePerPoint: 0.30,
    officialVpp: 0.30,
    estimatedVpp: 0.30,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.hdfcMillennia,
    sourceLabel: 'HDFC Millennia T&C',
    conditions: [
      'Flights/hotels can be paid only partially with CashPoints',
      'Catalogue rate ₹0.30/pt',
    ],
    icon: 'plane',
    steps: ['SmartBuy → Flights/Hotels/Catalogue', 'Choose item', 'Apply CashPoints (partial)', 'Pay remainder on card'],
  },
];

// HDFC Marriott Bonvoy: card earns Marriott Bonvoy points DIRECTLY.
const hdfcMarriottOptions: RedemptionOption[] = [
  {
    method: 'Marriott Bonvoy redemption',
    description: 'Use Marriott Bonvoy points (earned directly on this card) for free award nights or partner transfers via Bonvoy.',
    valuePerPoint: 0.60,
    officialVpp: null,
    estimatedVpp: 0.60,
    valueType: 'estimated',
    confidence: 'medium',
    sourceUrl: SRC.marriottBonvoy,
    sourceLabel: 'Marriott Bonvoy',
    conditions: ['Card earns Marriott Bonvoy points directly (not HDFC RP)', 'Redeem on marriott.com or Bonvoy app'],
    warningNote: 'Marriott Bonvoy point value varies by hotel, date, taxes, and availability.',
    icon: 'hotel',
    isBest: true,
    steps: ['Log in to marriott.com or Bonvoy app', 'Search for award nights', 'Book using Bonvoy points', '(Or transfer to airline partner at published Bonvoy ratio)'],
  },
];

const iciciPremiumOptions: RedemptionOption[] = [
  {
    method: 'Transfer to Air India Maharaja Club',
    description: 'Transfer ICICI points to Air India Maharaja Club at published ratio.',
    valuePerPoint: 0.50,
    officialVpp: null,
    estimatedVpp: 0.50,
    valueType: 'estimated',
    confidence: 'medium',
    sourceUrl: SRC.iciciRewards,
    sourceLabel: 'ICICI Rewards',
    pointCurrency: 'Reward Points',
    transferPartners: [
      {
        program: 'Air India Maharaja Club',
        type: 'airline',
        currency: 'Maharaja Points',
        ratioLabel: 'Ratio not confirmed from a current official source',
        ratioVerified: false,
        note: 'ICICI confirms the transfer route, but we have not verified the current ratio, so no conversion is shown.',
      },
    ],
    conditions: ['Transfer ratio published by ICICI', 'Realised value depends on award availability'],
    warningNote: 'Issuer confirms transfer availability, but rupee value varies by route, taxes and partner devaluation.',
    icon: 'transfer',
    isBest: true,
    steps: ['ICICI Internet Banking → Cards → Rewards → Transfer Points', 'Select Air India Maharaja Club', 'Enter FF number', 'Transfer'],
  },
  {
    method: 'iShop Travel/Vouchers',
    description: 'Redeem via ICICI iShop portal at ₹0.25/pt across categories.',
    valuePerPoint: 0.25,
    officialVpp: 0.25,
    estimatedVpp: 0.25,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.iciciRewards,
    sourceLabel: 'ICICI iShop',
    conditions: ['All categories valued at ₹0.25/pt on iShop'],
    icon: 'shopping',
    steps: ['ICICI iMobile/Net Banking → Rewards → iShop', 'Browse flights/products/vouchers', 'Redeem (₹0.25/pt)'],
  },
  {
    method: 'Statement Credit',
    description: 'Adjust against card outstanding.',
    valuePerPoint: 0.25,
    officialVpp: 0.25,
    estimatedVpp: 0.25,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.iciciRewards,
    sourceLabel: 'ICICI Rewards',
    conditions: ['Standard rate'],
    icon: 'credit-card',
    steps: ['Internet Banking → Rewards → Statement Credit', 'Confirm'],
  },
];

const iciciMidOptions: RedemptionOption[] = [
  {
    method: 'iShop (Travel/Products/Vouchers)',
    description: 'All iShop redemptions valued at ₹0.25/pt.',
    valuePerPoint: 0.25,
    officialVpp: 0.25,
    estimatedVpp: 0.25,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.iciciRewards,
    sourceLabel: 'ICICI iShop',
    conditions: ['All categories valued at ₹0.25/pt'],
    icon: 'shopping',
    isBest: true,
    steps: ['ICICI Net Banking → Rewards → iShop', 'Pick category', 'Redeem'],
  },
  {
    method: 'Statement Credit',
    description: 'Adjust against statement.',
    valuePerPoint: 0.20,
    officialVpp: 0.20,
    estimatedVpp: 0.20,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.iciciRewards,
    sourceLabel: 'ICICI Rewards',
    conditions: ['Standard rate'],
    icon: 'credit-card',
    steps: ['Net Banking → Rewards → Statement Credit', 'Confirm'],
  },
];

// Axis EDGE Miles cards (Atlas, Horizon)
const axisEdgeMilesOptions: RedemptionOption[] = [
  {
    method: 'TRAVEL EDGE Portal',
    description: 'Book flights and hotels via Axis TRAVEL EDGE. 1 EDGE Mile = ₹1.',
    valuePerPoint: 1.00,
    officialVpp: 1.00,
    estimatedVpp: 1.00,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.axisTravelEdge,
    sourceLabel: 'Axis TRAVEL EDGE',
    conditions: ['Bookings on traveledge.axisbank.com', '1 EDGE Mile = ₹1'],
    icon: 'plane',
    isBest: true,
    steps: ['Visit traveledge.axisbank.com', 'Search flights/hotels', 'Pay with EDGE Miles (₹1/Mile)'],
  },
  {
    method: 'Transfer to Airline/Hotel Partners',
    description: 'Transfer EDGE Miles to current Axis airline and hotel partners. Ratios and annual allowances depend on the card and partner.',
    valuePerPoint: 1.30,
    officialVpp: null,
    estimatedVpp: 1.30,
    valueType: 'estimated',
    confidence: 'medium',
    sourceUrl: SRC.axisEdgeMiles,
    sourceLabel: 'Axis Atlas T&C',
    transferRatio: 'Card-specific partner ratios',
    transferRatioNumeric: 2,
    transferCapPoints: 150000,
    transferCapPeriod: 'yearly',
    pointCurrency: 'EDGE Miles',
    estValueRange: [1.0, 1.3],
    transferPartners: [
      { program: 'Qatar Privilege Club', type: 'airline', currency: 'Avios', unitsPerPoint: 2, ratioLabel: '1 EDGE Mile : 2 Avios', ratioVerified: true, capPoints: 150000, capPeriod: 'yearly' },
      { program: 'Singapore Airlines KrisFlyer', type: 'airline', currency: 'KrisFlyer miles', unitsPerPoint: 2, ratioLabel: '1 EDGE Mile : 2 KrisFlyer miles', ratioVerified: true, capPoints: 150000, capPeriod: 'yearly' },
      { program: 'Air Canada Aeroplan', type: 'airline', currency: 'Aeroplan points', unitsPerPoint: 2, ratioLabel: '1 EDGE Mile : 2 Aeroplan points', ratioVerified: true, capPoints: 150000, capPeriod: 'yearly' },
      { program: 'Ethiopian ShebaMiles', type: 'airline', currency: 'ShebaMiles', unitsPerPoint: 2, ratioLabel: '1 EDGE Mile : 2 ShebaMiles', ratioVerified: true, capPoints: 150000, capPeriod: 'yearly' },
      { program: 'Air India Maharaja Club', type: 'airline', currency: 'Maharaja Points', ratioLabel: '1 EDGE Mile : 2 Maharaja Points', ratioVerified: false, capPoints: 150000, capPeriod: 'yearly', note: 'Confirm the current Olympus-specific ratio before transferring.' },
      { program: 'Flying Blue', type: 'airline', currency: 'Flying Blue Miles', ratioLabel: '1 EDGE Mile : 2 Flying Blue Miles', ratioVerified: false, capPoints: 150000, capPeriod: 'yearly', note: 'Confirm the current Olympus-specific ratio before transferring.' },
      { program: 'IHG One Rewards', type: 'hotel', currency: 'IHG One Rewards points', unitsPerPoint: 2, ratioLabel: '1 EDGE Mile : 2 IHG points', ratioVerified: true, capPoints: 150000, capPeriod: 'yearly' },
      { program: 'ALL Accor', type: 'hotel', currency: 'ALL Reward points', ratioLabel: 'Confirm card-specific ratio', ratioVerified: false },
    ],
    conditions: [
      'Transfer ratios and annual group allowances depend on the card',
      'Club ITC and Marriott are not current partners',
    ],
    warningNote: 'Rupee value of a transfer depends on route, cabin, taxes, award availability and partner devaluations. Partner lists and ratios can change, so confirm in Axis Mobile before a large transfer.',
    icon: 'transfer',
    tip: 'Compare partner currencies and award requirements before transferring.',
    steps: ['Axis Mobile → Cards → EDGE Miles → Transfer', 'Pick partner', 'Enter loyalty ID', 'Transfer'],
  },
];
stampVerified(axisEdgeMilesOptions);

// Keep unrelated Olympus ratios separate from the newly checked card schedules.
const axisOlympusOptions = axisEdgeMilesOptions.map(option => option.icon !== 'transfer' ? option : ({
  ...option,
  description: 'Transfer EDGE Miles to current Axis partners. Olympus-specific ratios need a current official-source review.',
  transferRatio: 'Confirm Olympus-specific ratios in Axis Mobile',
  transferRatioNumeric: undefined,
  transferPartners: option.transferPartners?.filter(partner => !['ITC', 'Marriott Bonvoy'].includes(partner.program)),
  conditions: [`Group A: ${AXIS_PARTNER_GROUPS.A.join(', ')}.`, `Group B: ${AXIS_PARTNER_GROUPS.B.join(', ')}.`, 'Confirm Olympus-specific transfer ratios and allowances before transferring.'],
  tip: 'Check the current Olympus-specific ratio before transferring.',
}));
const axisAtlasOptions = axisEdgeMilesOptions.map(option => option.icon === 'transfer' ? axisTransferOption(option, 'atlas') : option);
const axisHorizonOptions = axisEdgeMilesOptions.map(option => option.icon === 'transfer' ? axisTransferOption(option, 'horizon') : option);

// Axis EDGE Rewards cards (Magnus, Reserve, Privilege, Select)
const axisEdgeRewardsPremiumOptions: RedemptionOption[] = [
  {
    method: 'Transfer to Airline/Hotel Partners',
    description: 'Transfer EDGE Reward Points to airline and hotel partners. Ratios depend on the card and partner; rupee values are estimates.',
    valuePerPoint: 0.50,
    officialVpp: null,
    estimatedVpp: 0.50,
    valueType: 'estimated',
    confidence: 'medium',
    sourceUrl: SRC.axisEdgeRewards,
    sourceLabel: 'Axis EDGE Rewards',
    pointCurrency: 'EDGE Reward Points',
    transferPartners: [
      {
        program: 'Axis EDGE Rewards airline and hotel partners',
        type: 'airline',
        currency: 'partner miles or points',
        ratioLabel: 'Ratio not confirmed from a current official source',
        ratioVerified: false,
        note: 'Current ratios are checked separately for Magnus and Reserve. They are not verified for every EDGE Rewards card, so no conversion is shown here.',
      },
    ],
    conditions: ['Ratios and shared annual transfer allowances depend on the card and partner', 'Confirm this card\'s current transfer schedule before redeeming'],
    warningNote: 'Issuer confirms transfer availability, but the ratio and rupee value depend on the card, partner and redemption.',
    icon: 'transfer',
    isBest: true,
    steps: ['Axis Mobile → EDGE Rewards → Transfer to Partner', 'Pick airline/hotel', 'Transfer'],
  },
  {
    method: 'TRAVEL EDGE Portal',
    description: 'Book flights and hotels via TRAVEL EDGE.',
    valuePerPoint: 0.40,
    officialVpp: 0.40,
    estimatedVpp: 0.40,
    valueType: 'partial',
    confidence: 'medium',
    sourceUrl: SRC.axisTravelEdge,
    sourceLabel: 'Axis TRAVEL EDGE',
    conditions: ['Card-specific portal rate'],
    warningNote: 'Portal VPP varies by card; verify in Axis Mobile.',
    icon: 'plane',
    steps: ['traveledge.axisbank.com', 'Search & book', 'Pay with EDGE Reward Points'],
  },
  {
    method: 'Gift Vouchers',
    description: 'Brand vouchers via Axis EDGE Rewards.',
    valuePerPoint: 0.20,
    officialVpp: 0.20,
    estimatedVpp: 0.20,
    valueType: 'verified',
    confidence: 'medium',
    sourceUrl: SRC.axisEdgeRewards,
    sourceLabel: 'Axis EDGE Rewards',
    conditions: ['Standard voucher rate per official examples'],
    warningNote: 'Higher voucher values (e.g. ₹0.50/pt) need card-specific verification.',
    icon: 'gift',
    steps: ['Axis Mobile → EDGE Rewards → Gift Cards', 'Pick brand', 'Redeem'],
  },
  {
    method: 'Statement Credit',
    description: 'Adjust against card statement.',
    valuePerPoint: 0.20,
    officialVpp: 0.20,
    estimatedVpp: 0.20,
    valueType: 'verified',
    confidence: 'medium',
    sourceUrl: SRC.axisEdgeRewards,
    sourceLabel: 'Axis EDGE Rewards',
    conditions: ['Standard rate'],
    icon: 'credit-card',
    steps: ['Axis Mobile → EDGE Rewards → Statement Credit', 'Confirm'],
  },
];

const axisMagnusReserveOptions = axisEdgeRewardsPremiumOptions.map(option => option.icon === 'transfer' ? axisTransferOption(option, 'premium') : option);

const axisMidOptions: RedemptionOption[] = [
  {
    method: 'TRAVEL EDGE Portal',
    description: 'Book travel via TRAVEL EDGE.',
    valuePerPoint: 0.40,
    officialVpp: 0.40,
    estimatedVpp: 0.40,
    valueType: 'partial',
    confidence: 'medium',
    sourceUrl: SRC.axisTravelEdge,
    sourceLabel: 'Axis TRAVEL EDGE',
    conditions: ['Card-specific portal rate'],
    icon: 'plane',
    isBest: true,
    steps: ['traveledge.axisbank.com', 'Search & book with EDGE points'],
  },
  {
    method: 'Gift Vouchers',
    description: 'Brand vouchers.',
    valuePerPoint: 0.20,
    officialVpp: 0.20,
    estimatedVpp: 0.20,
    valueType: 'verified',
    confidence: 'medium',
    sourceUrl: SRC.axisEdgeRewards,
    sourceLabel: 'Axis EDGE Rewards',
    conditions: ['Standard voucher rate'],
    icon: 'gift',
    steps: ['Axis Mobile → EDGE Rewards → Gift Cards', 'Redeem'],
  },
  {
    method: 'Statement Credit',
    description: 'Statement credit.',
    valuePerPoint: 0.20,
    officialVpp: 0.20,
    estimatedVpp: 0.20,
    valueType: 'verified',
    confidence: 'medium',
    sourceUrl: SRC.axisEdgeRewards,
    sourceLabel: 'Axis EDGE Rewards',
    conditions: ['Standard rate'],
    icon: 'credit-card',
    steps: ['Axis Mobile → Statement Credit', 'Confirm'],
  },
];

// SBI standard Reward Points (Prime, SimplyCLICK, SimplySAVE, BPCL, Elite, Pulse, etc.)
const sbiStandardOptions: RedemptionOption[] = [
  {
    method: 'Statement Credit / Vouchers',
    description: '4 Reward Points = ₹1 across statement credit and most catalogue items.',
    valuePerPoint: 0.25,
    officialVpp: 0.25,
    estimatedVpp: 0.25,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.sbiRewards,
    sourceLabel: 'SBI Card Rewardz',
    conditions: [
      '4 Reward Points = ₹1',
      '₹99 + taxes redemption fee may apply',
      'From 1 Apr 2026, statement-credit redemption has monthly cap and redemption multiple rules where applicable',
    ],
    icon: 'credit-card',
    isBest: true,
    steps: ['sbicard.com → Rewards', 'Pick Statement Credit or Gift Cards', 'Redeem (4 RP = ₹1)'],
  },
  {
    method: 'Product Catalog',
    description: 'Redeem for merchandise from SBI catalogue.',
    valuePerPoint: 0.25,
    officialVpp: null,
    estimatedVpp: 0.25,
    valueType: 'partial',
    confidence: 'low',
    sourceUrl: SRC.sbiRewards,
    sourceLabel: 'SBI Card Rewardz',
    conditions: ['Value varies per item; up to ₹0.25/pt'],
    warningNote: 'Catalog VPP varies per item; treat as upper bound.',
    icon: 'shopping',
    steps: ['sbicard.com → Rewards → Catalogue', 'Pick item', 'Redeem'],
  },
];

// SBI MILES family (Miles, Miles Prime, Miles Elite), Travel Credits, NOT RP.
const sbiMilesOptions: RedemptionOption[] = [
  {
    method: 'Travel Credit Adjustment',
    description: 'Travel Credits offset eligible flight/hotel transactions on the SBI Card travel portal at ₹1 per credit.',
    valuePerPoint: 1.00,
    officialVpp: 1.00,
    estimatedVpp: 1.00,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.sbiMiles,
    sourceLabel: 'SBI Miles T&C',
    conditions: ['1 Travel Credit = ₹1 against eligible travel transaction', 'Only on SBI Card travel portal'],
    warningNote: 'SBI Miles cards use Travel Credits, not regular SBI Reward Points.',
    icon: 'plane',
    isBest: true,
    steps: ['Make eligible flight/hotel booking', 'sbicard.com → Rewards → Travel Credits', 'Apply against the transaction'],
  },
  {
    method: 'Travel Booking',
    description: 'Use Travel Credits towards flight/hotel bookings on SBI Card travel portal.',
    valuePerPoint: 0.50,
    officialVpp: 0.50,
    estimatedVpp: 0.50,
    valueType: 'verified',
    confidence: 'medium',
    sourceUrl: SRC.sbiMiles,
    sourceLabel: 'SBI Miles T&C',
    conditions: ['Travel booking value = ₹0.50 per Travel Credit'],
    warningNote: 'SBI Miles cards use Travel Credits, not regular SBI Reward Points.',
    icon: 'plane',
    steps: ['sbicard.com → Travel portal', 'Search & book', 'Apply Travel Credits'],
  },
];

const sbiAurumOptions: RedemptionOption[] = [
  {
    method: 'Travel Redemption (Aurum)',
    description: 'Premium travel via SBI Card portal, Aurum-specific enhanced value.',
    valuePerPoint: 1.00,
    officialVpp: 1.00,
    estimatedVpp: 1.00,
    valueType: 'verified',
    confidence: 'medium',
    sourceUrl: SRC.sbiRewards,
    sourceLabel: 'SBI Aurum T&C',
    conditions: ['Aurum-card-specific travel rate'],
    icon: 'plane',
    isBest: true,
    steps: ['sbicard.com → Rewards → Travel', 'Search & book with points (₹1/pt)'],
  },
  {
    method: 'Statement Credit / Vouchers',
    description: 'Standard SBI Rewardz route.',
    valuePerPoint: 0.50,
    officialVpp: 0.50,
    estimatedVpp: 0.50,
    valueType: 'verified',
    confidence: 'medium',
    sourceUrl: SRC.sbiRewards,
    sourceLabel: 'SBI Card Rewardz',
    conditions: ['Aurum-tier rate'],
    icon: 'credit-card',
    steps: ['sbicard.com → Rewards → Statement Credit / Gift Cards', 'Redeem'],
  },
];

const amexPremiumOptions: RedemptionOption[] = [
  {
    method: 'Transfer to Airlines / Hotel Partners',
    description: 'Transfer Indian MR to airline and hotel partners. On Amex India the airline ratio is roughly 2 MR to 1 partner mile, which is less generous than the 1 to 1 ratio Amex offers in the US. Premium cabin awards on KrisFlyer or Avios are the sweet spot at roughly ₹1.00 to ₹1.50 per MR after the 2:1 conversion; economy and hotel transfers typically land at ₹0.50 to ₹0.80 per MR.',
    valuePerPoint: 0.80,
    officialVpp: null,
    estimatedVpp: 0.80,
    valueType: 'estimated',
    confidence: 'medium',
    sourceUrl: SRC.amexMR,
    sourceLabel: 'Amex Membership Rewards',
    transferRatio: 'Roughly 2 MR : 1 airline mile in India. Marriott Bonvoy 1:1, Hilton Honors 1:2.',
    transferRatioNumeric: 0.5,
    pointCurrency: 'Membership Rewards points',
    estValueRange: [0.5, 1.5],
    transferPartners: [
      { program: 'Singapore Airlines KrisFlyer', type: 'airline', currency: 'KrisFlyer miles', unitsPerPoint: 0.5, ratioLabel: '2 MR : 1 KrisFlyer mile', ratioVerified: true, note: 'Transfers go only to a loyalty account in your own name and cannot be reversed.' },
      { program: 'British Airways Executive Club', type: 'airline', currency: 'Avios', unitsPerPoint: 0.5, ratioLabel: '2 MR : 1 Avios', ratioVerified: true, note: 'Avios is the shared currency of British Airways, Qatar and Iberia.' },
      { program: 'Air India Maharaja Club', type: 'airline', currency: 'Maharaja Points', unitsPerPoint: 0.5, ratioLabel: '2 MR : 1 Maharaja Point', ratioVerified: true },
      { program: 'Flying Blue', type: 'airline', currency: 'Flying Blue Miles', unitsPerPoint: 0.5, ratioLabel: '2 MR : 1 Flying Blue Mile', ratioVerified: true },
      { program: 'Marriott Bonvoy', type: 'hotel', currency: 'Bonvoy points', unitsPerPoint: 1, ratioLabel: '1 MR : 1 Bonvoy point', ratioVerified: true },
      { program: 'Hilton Honors', type: 'hotel', currency: 'Hilton Honors points', unitsPerPoint: 2, ratioLabel: '1 MR : 2 Hilton Honors points', ratioVerified: true, note: 'Hilton points are individually worth far less than an airline mile.' },
    ],
    conditions: [
      'Amex India airline transfer ratio is roughly 2 MR to 1 partner mile, not 1 to 1 as in the US',
      'Active airline partners include Singapore Airlines KrisFlyer, British Airways Avios, Air India Maharaja Club and Flying Blue',
      'Hotel partners are Marriott Bonvoy at 1 to 1 and Hilton Honors at 1 to 2',
      'Points can only be transferred to a loyalty account held in your own name',
      'Transfers are irreversible once submitted',
      'Realistic ₹0.50 to ₹0.80 per MR for economy and hotels. KrisFlyer or Avios premium cabin sweet spots can reach ₹1.00 to ₹1.50 per MR.',
      'Watch for periodic 20 to 30 percent transfer bonuses which lift effective value further',
    ],
    warningNote: 'Transfer value varies by partner, route, taxes, award availability and devaluations. Transfers go only to your own loyalty account and cannot be reversed, so confirm award space before transferring.',
    icon: 'transfer',
    isBest: true,
    tip: 'Best value is KrisFlyer for premium cabin Singapore Airlines or Star Alliance awards, or Avios for short haul.',
    steps: ['americanexpress.com/india → Membership Rewards → Transfer', 'Pick partner', 'Enter loyalty ID', 'Transfer at published ratio (roughly 2 MR to 1 airline mile in India)'],
  },
  {
    method: 'Amex Travel (book with points)',
    description: 'Book flights and hotels through Amex Travel in India and pay with Membership Rewards points.',
    valuePerPoint: 0.45,
    officialVpp: null,
    estimatedVpp: 0.45,
    valueType: 'estimated',
    confidence: 'medium',
    sourceUrl: SRC.amexTwp,
    sourceLabel: 'Amex Travel',
    conditions: [
      'Amex India currently lists travel booking with points as an available redemption route',
      'Per point value varies by fare, hotel and booking, so check the points price at checkout',
    ],
    warningNote: 'Amex does not publish a single fixed rupee per point value for travel bookings, so ₹0.45 is an estimate. Compare the points price against the cash fare before booking.',
    icon: 'plane',
    steps: ['americanexpress.com/india → Membership Rewards → Travel', 'Search flights or hotels', 'Choose to pay with points', 'Check the points to rupee rate shown at checkout'],
  },
  {
    method: 'Pay With Points (Statement)',
    description: 'Use MR points against eligible statement transactions.',
    valuePerPoint: 0.25,
    officialVpp: null,
    estimatedVpp: 0.25,
    valueType: 'partial',
    confidence: 'medium',
    sourceUrl: SRC.amexMR,
    sourceLabel: 'Amex Membership Rewards',
    conditions: ['Conversion rate may vary by transaction/portal'],
    warningNote: 'Conversion rate may vary. Use conservative estimate unless exact portal value is available.',
    icon: 'credit-card',
    steps: ['americanexpress.com/india → MR → Pay With Points', 'Pick eligible txn', 'Confirm'],
  },
  {
    method: '18K / 24K Gold Collection (Taj & brand vouchers)',
    description: 'Curated voucher bundles including Taj, Tanishq, Shoppers Stop and travel, at 18,000 or 24,000 MR per bundle. Typically ₹0.50 to ₹0.75 per MR and among the best fixed value redemptions outside transfers. Platinum Travel cardholders can also redeem 18,000 MR for a Platinum Travel Collection travel voucher which can reach roughly ₹1 per MR when used against high fare bookings.',
    valuePerPoint: 0.60,
    officialVpp: null,
    estimatedVpp: 0.60,
    valueType: 'partial',
    confidence: 'high',
    sourceUrl: 'https://www.americanexpress.com/in/rewards/membership-rewards/redeem-points/gold-collection.html',
    sourceLabel: 'Amex Gold Collection',
    conditions: [
      'Fixed bundles at 18,000 or 24,000 MR',
      'Available on Platinum Charge, Gold Charge, MRCC and select MR earning cards',
      'Platinum Travel cardholders additionally have the Platinum Travel Collection 18,000 MR travel voucher which can reach roughly ₹1 per MR on higher fare bookings',
    ],
    warningNote: 'Bundle composition changes periodically. Pick the bundle whose vouchers you would actually use.',
    icon: 'gift',
    steps: ['MR → Gold Collection', 'Pick 18K or 24K bundle', 'Redeem'],
  },
  {
    method: 'Gift Cards / Product Catalog',
    description: 'Brand vouchers and merchandise from MR catalog.',
    valuePerPoint: 0.30,
    officialVpp: null,
    estimatedVpp: 0.30,
    valueType: 'partial',
    confidence: 'high',
    sourceUrl: SRC.amexMR,
    sourceLabel: 'Amex MR Catalog',
    conditions: ['Voucher/product value varies, typically ₹0.20-0.30/pt'],
    warningNote: 'Catalog is consistently the lowest-value option, avoid unless points are about to be forfeited.',
    icon: 'gift',
    steps: ['MR → Gift Cards / Catalog', 'Pick item', 'Redeem'],
  },
];

const amexMidOptions: RedemptionOption[] = [
  {
    method: 'Transfer to Airlines / Hotel Partners',
    description: 'Transfer Indian MR to airline and hotel partners. On Amex India the airline ratio is roughly 2 MR to 1 partner mile, less generous than the 1 to 1 offered in the US. Realistic ₹0.50 to ₹0.80 per MR for economy and hotels; premium cabin sweet spots reach ₹1.00 to ₹1.50 per MR after the 2:1 conversion.',
    valuePerPoint: 0.80,
    officialVpp: null,
    estimatedVpp: 0.80,
    valueType: 'estimated',
    confidence: 'medium',
    sourceUrl: SRC.amexMR,
    sourceLabel: 'Amex Membership Rewards',
    transferRatio: 'Roughly 2 MR : 1 airline mile in India. Marriott Bonvoy 1:1, Hilton Honors 1:2.',
    transferRatioNumeric: 0.5,
    pointCurrency: 'Membership Rewards points',
    estValueRange: [0.5, 1.5],
    transferPartners: [
      { program: 'Singapore Airlines KrisFlyer', type: 'airline', currency: 'KrisFlyer miles', unitsPerPoint: 0.5, ratioLabel: '2 MR : 1 KrisFlyer mile', ratioVerified: true, note: 'Transfers go only to a loyalty account in your own name and cannot be reversed.' },
      { program: 'British Airways Executive Club', type: 'airline', currency: 'Avios', unitsPerPoint: 0.5, ratioLabel: '2 MR : 1 Avios', ratioVerified: true, note: 'Avios is the shared currency of British Airways, Qatar and Iberia.' },
      { program: 'Air India Maharaja Club', type: 'airline', currency: 'Maharaja Points', unitsPerPoint: 0.5, ratioLabel: '2 MR : 1 Maharaja Point', ratioVerified: true },
      { program: 'Flying Blue', type: 'airline', currency: 'Flying Blue Miles', unitsPerPoint: 0.5, ratioLabel: '2 MR : 1 Flying Blue Mile', ratioVerified: true },
      { program: 'Marriott Bonvoy', type: 'hotel', currency: 'Bonvoy points', unitsPerPoint: 1, ratioLabel: '1 MR : 1 Bonvoy point', ratioVerified: true },
      { program: 'Hilton Honors', type: 'hotel', currency: 'Hilton Honors points', unitsPerPoint: 2, ratioLabel: '1 MR : 2 Hilton Honors points', ratioVerified: true, note: 'Hilton points are individually worth far less than an airline mile.' },
    ],
    conditions: [
      'Amex India airline transfer ratio is roughly 2 MR to 1 partner mile, not 1 to 1 as in the US',
      'Active airline partners are Singapore Airlines KrisFlyer, British Airways Avios, Air India Maharaja Club and Flying Blue',
      'Hotel partners are Marriott Bonvoy at 1 to 1 and Hilton Honors at 1 to 2',
      'Points can only be transferred to a loyalty account held in your own name',
      'Transfers are irreversible once submitted',
      'Periodic 20 to 30 percent transfer bonuses can lift effective value further',
    ],
    warningNote: 'Transfer value varies by partner, route, taxes, availability and devaluations. Transfers go only to your own loyalty account and cannot be reversed.',
    icon: 'transfer',
    isBest: true,
    tip: 'KrisFlyer for premium cabin SQ awards, Avios for short haul, Marriott for hotels.',
    steps: ['MR → Transfer Points', 'Pick partner', 'Transfer at published ratio (roughly 2 MR to 1 airline mile in India)'],
  },
  {
    method: 'Amex Travel (book with points)',
    description: 'Book flights and hotels through Amex Travel in India and pay with Membership Rewards points.',
    valuePerPoint: 0.45,
    officialVpp: null,
    estimatedVpp: 0.45,
    valueType: 'estimated',
    confidence: 'medium',
    sourceUrl: SRC.amexTwp,
    sourceLabel: 'Amex Travel',
    conditions: [
      'Amex India currently lists travel booking with points as an available redemption route',
      'Per point value varies by fare, hotel and booking, so check the points price at checkout',
    ],
    warningNote: 'Amex does not publish a single fixed rupee per point value for travel bookings, so ₹0.45 is an estimate.',
    icon: 'plane',
    steps: ['americanexpress.com/india → Membership Rewards → Travel', 'Search flights or hotels', 'Pay with points', 'Check the points to rupee rate at checkout'],
  },
  {
    method: '18K / 24K Gold Collection (MRCC / Gold Charge)',
    description: 'Curated voucher bundles (Taj, Tanishq, Shoppers Stop, travel) at 18,000 or 24,000 MR. Typically ₹0.50-0.75/pt.',
    valuePerPoint: 0.60,
    officialVpp: null,
    estimatedVpp: 0.60,
    valueType: 'partial',
    confidence: 'high',
    sourceUrl: 'https://www.americanexpress.com/in/rewards/membership-rewards/redeem-points/gold-collection.html',
    sourceLabel: 'Amex Gold Collection',
    conditions: ['Fixed bundles at 18,000 or 24,000 MR', 'Available on MRCC, Gold Charge and select MR-earning cards'],
    warningNote: 'Bundle composition changes periodically.',
    icon: 'gift',
    steps: ['MR → Gold Collection', 'Pick bundle', 'Redeem'],
  },
  {
    method: 'Pay With Points (Statement)',
    description: 'Apply MR against eligible transactions.',
    valuePerPoint: 0.25,
    officialVpp: null,
    estimatedVpp: 0.25,
    valueType: 'partial',
    confidence: 'high',
    sourceUrl: SRC.amexMR,
    sourceLabel: 'Amex MR',
    conditions: ['Fixed ~₹0.25/pt, last-resort liquidity'],
    warningNote: 'Half the value of Gold Collection and a quarter of premium-cabin transfers. Avoid if you can transfer.',
    icon: 'credit-card',
    steps: ['MR → Pay With Points', 'Confirm'],
  },
  {
    method: 'Gift Cards / Catalog',
    description: 'Brand vouchers and merchandise from MR catalog.',
    valuePerPoint: 0.30,
    officialVpp: null,
    estimatedVpp: 0.30,
    valueType: 'partial',
    confidence: 'high',
    sourceUrl: SRC.amexMR,
    sourceLabel: 'Amex MR Catalog',
    conditions: ['Typically ₹0.20-0.30/pt'],
    warningNote: 'Lowest-value option, avoid unless points are about to be forfeited.',
    icon: 'gift',
    steps: ['MR → Gift Cards / Catalog', 'Redeem'],
  },
];

// IDFC FIRST, standard ₹0.25/pt; 33%/13% are bonus EARN, not redemption uplift.
const idfcOptions: RedemptionOption[] = [
  {
    method: 'Statement Credit / Vouchers',
    description: 'Standard IDFC FIRST reward points redemption at ₹0.25/pt.',
    valuePerPoint: 0.25,
    officialVpp: 0.25,
    estimatedVpp: 0.25,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.idfcRewards,
    sourceLabel: 'IDFC FIRST Rewards',
    conditions: ['1 RP = ₹0.25 across statement credit and most categories', '₹99 + GST redemption fee may apply'],
    icon: 'credit-card',
    isBest: true,
    steps: ['IDFC FIRST app → Cards → Rewards', 'Pick Statement Credit / Gift Cards', 'Redeem (₹0.25/pt)'],
  },
  {
    method: 'Product Catalog',
    description: 'Redeem for products from IDFC catalog.',
    valuePerPoint: 0.25,
    officialVpp: null,
    estimatedVpp: 0.25,
    valueType: 'partial',
    confidence: 'low',
    sourceUrl: SRC.idfcRewards,
    sourceLabel: 'IDFC FIRST Rewards',
    conditions: ['Value varies per item; up to ₹0.25/pt'],
    warningNote: 'Hotel 33% / flight 13% bonuses are bonus EARN rates, not point-redemption uplifts.',
    icon: 'shopping',
    steps: ['IDFC FIRST app → Rewards → Catalog', 'Browse', 'Confirm'],
  },
];

const idfcBasicOptions = idfcOptions;

// IDFC Ashva: standard ₹0.25/pt, plus ₹0.40/pt on flights/hotels via the IDFC FIRST Travel & Shop app.
const idfcAshvaOptions: RedemptionOption[] = [
  {
    method: 'Travel & Shop App (Flights / Hotels)',
    description: 'Book flights and hotels through the IDFC FIRST Travel & Shop app for 1 RP = ₹0.40.',
    valuePerPoint: 0.40,
    officialVpp: 0.40,
    estimatedVpp: 0.40,
    valueType: 'verified',
    confidence: 'medium',
    sourceUrl: SRC.idfcRewards,
    sourceLabel: 'IDFC FIRST Rewards',
    conditions: ['1 RP = ₹0.40 on flights and hotels booked via the IDFC FIRST Travel & Shop app'],
    icon: 'plane',
    isBest: true,
    steps: ['Open the IDFC FIRST Travel & Shop app', 'Book a flight or hotel', 'Apply reward points at checkout'],
  },
  {
    method: 'Statement Credit / Vouchers',
    description: 'Standard IDFC FIRST reward points redemption at ₹0.25/pt.',
    valuePerPoint: 0.25,
    officialVpp: 0.25,
    estimatedVpp: 0.25,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.idfcRewards,
    sourceLabel: 'IDFC FIRST Rewards',
    conditions: ['1 RP = ₹0.25 across statement credit and most categories', '₹99 + GST redemption fee may apply'],
    icon: 'credit-card',
    steps: ['IDFC FIRST app → Cards → Rewards', 'Pick Statement Credit or Gift Cards', 'Redeem at ₹0.25/pt'],
  },
];

// BOB Eterna: 1 RP = ₹0.25 as cash credit or via the BOBCARD portal.
const bobEternaOptions: RedemptionOption[] = [
  {
    method: 'Cash Credit / BOBCARD Portal',
    description: 'Redeem BOBCARD Reward Points as cash credit or on the BOBCARD rewards portal at 1 RP = ₹0.25.',
    valuePerPoint: 0.25,
    officialVpp: 0.25,
    estimatedVpp: 0.25,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: 'https://www.bobcard.co.in/',
    sourceLabel: 'BOBCARD Rewards',
    conditions: ['1 RP = ₹0.25 as cash credit or via the BOBCARD rewards portal'],
    icon: 'credit-card',
    isBest: true,
    steps: ['Log in to the BOBCARD portal', 'Go to Rewards', 'Redeem as cash credit or portal catalogue'],
  },
  {
    method: 'Gift Vouchers',
    description: 'Brand vouchers on the BOBCARD rewards portal at 1 RP = ₹0.25.',
    valuePerPoint: 0.25,
    officialVpp: 0.25,
    estimatedVpp: 0.25,
    valueType: 'verified',
    confidence: 'medium',
    sourceUrl: 'https://www.bobcard.co.in/',
    sourceLabel: 'BOBCARD Rewards',
    conditions: ['Voucher value matches the standard ₹0.25/pt cash rate'],
    icon: 'gift',
    steps: ['BOBCARD portal → Rewards → Gift Vouchers', 'Pick brand', 'Redeem'],
  },
];

// IndusInd Nexxt: 1 pt = ₹0.40 modelled, redeemable as cash credit or via Points+Pay.
const indusindNexxtOptions: RedemptionOption[] = [
  {
    method: 'Cash Credit / Points+Pay',
    description: 'Redeem IndusInd Reward Points as cash credit or through the Points+Pay flow at a modelled ₹0.40 per point.',
    valuePerPoint: 0.40,
    officialVpp: null,
    estimatedVpp: 0.40,
    valueType: 'needs_verification',
    confidence: 'low',
    sourceUrl: SRC.indusindRewards,
    sourceLabel: 'IndusInd Rewards',
    redemptionFee: 'Cash credit redemption fee ₹149 plus GST per request. twid redemptions carry their own fee.',
    cashRedemptionCap: 'Cash credit is limited to 50% of the total reward point balance or the product monthly cap, whichever is lower',
    conditions: [
      'Modelled ₹0.40 per point matches the earn model used across the app',
      'Cash credit redemption fee is ₹149 plus GST per the 2025 IndusInd notice',
      'Cash credit is limited to 50% of the total point balance or the product monthly cap, whichever is lower',
      'Fees differ by redemption type. Vouchers, travel and twid redemptions do not all carry the cash credit fee.',
    ],
    warningNote: 'IndusInd does not publish a fixed public rupee per point value, so ₹0.40 reflects the rate used in our earn model. Confirm the current cash and Points+Pay value before redeeming.',
    icon: 'credit-card',
    isBest: true,
    steps: ['IndusInd mobile → Rewards', 'Pick Cash Credit or Points+Pay', 'Confirm current per-point value before redeeming'],
  },
];
stampVerified(indusindNexxtOptions);

const indusindPremiumOptions: RedemptionOption[] = [
  {
    method: 'Transfer to KrisFlyer',
    description: 'Transfer to Singapore Airlines KrisFlyer at published ratio.',
    valuePerPoint: 0.50,
    officialVpp: null,
    estimatedVpp: 0.50,
    valueType: 'estimated',
    confidence: 'medium',
    sourceUrl: SRC.indusindRewards,
    sourceLabel: 'IndusInd Rewards',
    pointCurrency: 'Reward Points',
    transferPartners: [
      {
        program: 'Singapore Airlines KrisFlyer',
        type: 'airline',
        currency: 'KrisFlyer miles',
        ratioLabel: 'Ratio not confirmed from a current official source',
        ratioVerified: false,
        note: 'IndusInd confirms a KrisFlyer transfer route, but the current ratio is not verified here, so no conversion is shown.',
      },
    ],
    conditions: ['Issuer publishes transfer ratio'],
    warningNote: 'Official source confirms transfer ratio, but rupee value depends on KrisFlyer redemption.',
    icon: 'transfer',
    isBest: true,
    steps: ['IndusInd → Cards → Rewards → Transfer Points', 'Pick KrisFlyer', 'Enter ID', 'Transfer'],
  },
  {
    method: 'Travel Redemption',
    description: 'Travel via IndusInd portal.',
    valuePerPoint: 0.30,
    officialVpp: null,
    estimatedVpp: 0.30,
    valueType: 'needs_verification',
    confidence: 'low',
    sourceUrl: SRC.indusindRewards,
    sourceLabel: 'IndusInd Rewards',
    conditions: ['Card-specific portal rate'],
    warningNote: 'No verified public VPP, confirm in your card portal before redeeming.',
    icon: 'plane',
    steps: ['IndusInd → Cards → Rewards → Travel', 'Search & book'],
  },
  {
    method: 'Gift Vouchers',
    description: 'Brand vouchers via IndusMoments.',
    valuePerPoint: 0.30,
    officialVpp: null,
    estimatedVpp: 0.30,
    valueType: 'needs_verification',
    confidence: 'low',
    sourceUrl: SRC.indusindRewards,
    sourceLabel: 'IndusInd Rewards',
    conditions: ['Voucher redemption does not carry the ₹149 plus GST cash credit fee. Check the fee shown at checkout.'],
    warningNote: 'No verified public rupee per point value for vouchers. Confirm with IndusInd before redeeming.',
    icon: 'gift',
    steps: ['IndusInd → Rewards → Gift Cards', 'Pick brand', 'Redeem'],
  },
  {
    method: 'Cash Credit',
    description: 'Convert points to cash credit against the card outstanding.',
    valuePerPoint: 0.20,
    officialVpp: null,
    estimatedVpp: 0.20,
    valueType: 'needs_verification',
    confidence: 'low',
    sourceUrl: SRC.indusindRewards,
    sourceLabel: 'IndusInd Rewards',
    redemptionFee: '₹149 plus GST per cash credit redemption request. twid redemptions carry their own fee.',
    cashRedemptionCap: 'Limited to 50% of the total reward point balance or the product monthly cap, whichever is lower',
    conditions: [
      'Cash credit redemption fee is ₹149 plus GST per the 2025 IndusInd notice',
      'Cash credit is limited to 50% of the total point balance or the product monthly cap, whichever is lower',
      'This fee applies to cash credit. Other redemption types are priced separately.',
    ],
    warningNote: 'No verified public rupee per point value for cash credit. Confirm with IndusInd before redeeming.',
    icon: 'credit-card',
    steps: ['IndusInd → Rewards → Cash Credit', 'Confirm'],
  },
];
stampVerified(indusindPremiumOptions);

const indusindMidOptions: RedemptionOption[] = [
  {
    method: 'Gift Vouchers',
    description: 'Brand vouchers via IndusMoments.',
    valuePerPoint: 0.25,
    officialVpp: null,
    estimatedVpp: 0.25,
    valueType: 'needs_verification',
    confidence: 'low',
    sourceUrl: SRC.indusindRewards,
    sourceLabel: 'IndusInd Rewards',
    conditions: ['Voucher redemption does not carry the ₹149 plus GST cash credit fee. Check the fee shown at checkout.'],
    warningNote: 'No verified public rupee per point value for vouchers. Confirm with IndusInd.',
    icon: 'gift',
    isBest: true,
    steps: ['IndusInd → Rewards → Gift Cards', 'Redeem'],
  },
  {
    method: 'Cash Credit',
    description: 'Convert points to cash credit against the card outstanding.',
    valuePerPoint: 0.15,
    officialVpp: null,
    estimatedVpp: 0.15,
    valueType: 'needs_verification',
    confidence: 'low',
    sourceUrl: SRC.indusindRewards,
    sourceLabel: 'IndusInd Rewards',
    redemptionFee: '₹149 plus GST per cash credit redemption request. twid redemptions carry their own fee.',
    cashRedemptionCap: 'Limited to 50% of the total reward point balance or the product monthly cap, whichever is lower',
    conditions: [
      'Cash credit redemption fee is ₹149 plus GST per the 2025 IndusInd notice',
      'Cash credit is limited to 50% of the total point balance or the product monthly cap, whichever is lower',
      'This fee applies to cash credit. Other redemption types are priced separately.',
    ],
    warningNote: 'No verified public rupee per point value for cash credit. Confirm with IndusInd.',
    icon: 'credit-card',
    steps: ['IndusInd → Cash Credit', 'Confirm'],
  },
];
stampVerified(indusindMidOptions);

// Kotak, June 2025 devaluation
const kotakOptions: RedemptionOption[] = [
  {
    method: 'Shopping / Vouchers / Mobile Recharge',
    description: 'Non-cash redemptions at ₹0.10/pt.',
    valuePerPoint: 0.10,
    officialVpp: 0.10,
    estimatedVpp: 0.10,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.kotakRewards,
    sourceLabel: 'Kotak Rewards',
    conditions: ['Shopping / mobile recharge / catalogue at ₹0.10/pt'],
    warningNote: 'Kotak point value was reduced from June 2025. Most non-cash categories are ₹0.10/pt unless card-specific terms differ.',
    icon: 'gift',
    isBest: true,
    steps: ['Kotak Net Banking → Cards → Rewards', 'Pick Shopping / Vouchers / Recharge', 'Redeem (₹0.10/pt)'],
  },
  {
    method: 'Cash / Statement Credit',
    description: 'Cash redemption against statement at ₹0.07/pt.',
    valuePerPoint: 0.07,
    officialVpp: 0.07,
    estimatedVpp: 0.07,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.kotakRewards,
    sourceLabel: 'Kotak Rewards',
    conditions: ['Cash redemption at ₹0.07/pt'],
    warningNote: 'Kotak point value was reduced from June 2025. Cash redemption is ₹0.07/pt.',
    icon: 'credit-card',
    steps: ['Kotak → Rewards → Cash Credit', 'Confirm (₹0.07/pt)'],
  },
];
stampVerified(kotakOptions);

const kotakBasicOptions = kotakOptions;

// Kotak Solitaire: earns Air Miles, redeemable via partner transfer or vouchers.
// Exported so the mapping is ready when the Solitaire card is added to the catalogue.
export const kotakSolitaireOptions: RedemptionOption[] = stampVerified([
  {
    method: 'Transfer Air Miles to airline partners',
    description: 'Transfer Kotak Air Miles to Etihad Guest, Qatar Privilege Club, British Airways Executive Club, United MileagePlus, Cathay and Flying Blue at 2 Air Miles to 1 partner mile, Marriott Bonvoy at 3 to 1, and Air India Maharaja Club at 1 to 1.',
    valuePerPoint: 0.50,
    officialVpp: null,
    estimatedVpp: 0.50,
    valueType: 'estimated',
    confidence: 'medium',
    sourceUrl: SRC.kotakRewards,
    sourceLabel: 'Kotak Solitaire T&C',
    transferRatio: 'Etihad, Qatar, British Airways, United, Cathay, Flying Blue 2:1. Marriott Bonvoy 3:1. Air India 1:1.',
    transferRatioNumeric: 0.5,
    minTransferPoints: 2000,
    pointCurrency: 'Air Miles',
    estValueRange: [0.5, 0.5],
    transferPartners: [
      { program: 'Air India Maharaja Club', type: 'airline', currency: 'Maharaja Points', unitsPerPoint: 1, ratioLabel: '1 Air Mile : 1 Maharaja Point', ratioVerified: true, minTransferPoints: 2000 },
      { program: 'Etihad Guest', type: 'airline', currency: 'Etihad Guest Miles', unitsPerPoint: 0.5, ratioLabel: '2 Air Miles : 1 Etihad Guest Mile', ratioVerified: true, minTransferPoints: 2000 },
      { program: 'Qatar Privilege Club', type: 'airline', currency: 'Avios', unitsPerPoint: 0.5, ratioLabel: '2 Air Miles : 1 Avios', ratioVerified: true, minTransferPoints: 2000 },
      { program: 'British Airways Executive Club', type: 'airline', currency: 'Avios', unitsPerPoint: 0.5, ratioLabel: '2 Air Miles : 1 Avios', ratioVerified: true, minTransferPoints: 2000 },
      { program: 'United MileagePlus', type: 'airline', currency: 'MileagePlus miles', unitsPerPoint: 0.5, ratioLabel: '2 Air Miles : 1 MileagePlus mile', ratioVerified: true, minTransferPoints: 2000 },
      { program: 'Cathay', type: 'airline', currency: 'Asia Miles', unitsPerPoint: 0.5, ratioLabel: '2 Air Miles : 1 Asia Mile', ratioVerified: true, minTransferPoints: 2000 },
      { program: 'Flying Blue', type: 'airline', currency: 'Flying Blue Miles', unitsPerPoint: 0.5, ratioLabel: '2 Air Miles : 1 Flying Blue Mile', ratioVerified: true, minTransferPoints: 2000 },
      { program: 'Marriott Bonvoy', type: 'hotel', currency: 'Bonvoy points', unitsPerPoint: 1 / 3, ratioLabel: '3 Air Miles : 1 Bonvoy point', ratioVerified: true, minTransferPoints: 2000 },
    ],
    conditions: [
      'Airline partners Etihad Guest, Qatar Privilege Club, British Airways, United MileagePlus, Cathay and Flying Blue convert at 2 Air Miles to 1 partner mile',
      'Marriott Bonvoy converts at 3 Air Miles to 1 point, Air India Maharaja Club at 1 to 1',
      'Minimum 2,000 Air Miles per partner transfer',
      'No maximum cap published on partner transfers',
    ],
    warningNote: 'Air India at 1 to 1 is the strongest ratio. Rupee value still depends on route, cabin, taxes and award availability.',
    icon: 'transfer',
    isBest: true,
    steps: ['Kotak app → Cards → Rewards → Air Miles', 'Pick partner programme', 'Enter loyalty ID', 'Transfer a minimum of 2,000 Air Miles'],
  },
  {
    method: 'Vouchers',
    description: 'Redeem Air Miles for vouchers at ₹0.50 per Air Mile.',
    valuePerPoint: 0.50,
    officialVpp: 0.50,
    estimatedVpp: 0.50,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.kotakRewards,
    sourceLabel: 'Kotak Solitaire T&C',
    minTransferPoints: 500,
    conditions: ['₹0.50 per Air Mile on vouchers', 'Minimum 500 Air Miles per voucher redemption'],
    icon: 'gift',
    steps: ['Kotak app → Rewards → Vouchers', 'Pick brand', 'Redeem a minimum of 500 Air Miles'],
  },
]);

// YES Bank, capped at ₹0.25/pt across tiers (public source supports only this).
const yesOptions: RedemptionOption[] = [
  {
    method: 'Travel / Gift Vouchers',
    description: 'YES Rewardz redemption capped at ₹0.25/pt per public source.',
    valuePerPoint: 0.25,
    officialVpp: 0.25,
    estimatedVpp: 0.25,
    valueType: 'partial',
    confidence: 'medium',
    sourceUrl: SRC.yesRewards,
    sourceLabel: 'YES Rewardz',
    conditions: ['Up to ₹0.25/pt per public source'],
    warningNote: 'Public YES Bank source supports up to ₹0.25/point. Higher rates need card-specific verification.',
    icon: 'gift',
    isBest: true,
    steps: ['YES Bank Net Banking → Cards → Rewards', 'Pick Travel or Gift Cards', 'Redeem (₹0.25/pt)'],
  },
  {
    method: 'Statement Credit',
    description: 'Convert to statement credit.',
    valuePerPoint: 0.20,
    officialVpp: 0.20,
    estimatedVpp: 0.20,
    valueType: 'partial',
    confidence: 'medium',
    sourceUrl: SRC.yesRewards,
    sourceLabel: 'YES Rewardz',
    conditions: ['Standard rate per public source'],
    warningNote: 'Public YES Bank source supports up to ₹0.25/point.',
    icon: 'credit-card',
    steps: ['YES Bank → Rewards → Statement Credit', 'Confirm'],
  },
];

// RBL, capped at ₹0.25/pt per public wording.
const rblOptions: RedemptionOption[] = [
  {
    method: 'Vouchers / Travel / Statement',
    description: 'RBL Reward Point redemption, up to ₹0.25/pt across categories per public wording.',
    valuePerPoint: 0.25,
    officialVpp: 0.25,
    estimatedVpp: 0.25,
    valueType: 'partial',
    confidence: 'medium',
    sourceUrl: SRC.rblRewards,
    sourceLabel: 'RBL Bank Rewards',
    conditions: [
      'Value is up to ₹0.25 per Reward Point',
      'Actual value may vary by redemption item',
      'Redemption fee may apply depending on card/program',
    ],
    warningNote: 'RBL wording supports up to ₹0.25/point. Do not assume higher travel value unless portal data proves it.',
    icon: 'gift',
    isBest: true,
    steps: ['RBL Bank → Cards → Rewards', 'Pick category', 'Redeem (up to ₹0.25/pt)'],
  },
];

const rblBasicOptions = rblOptions;

const rblInsigniaOptions: RedemptionOption[] = [
  ...rblOptions,
  rblTransferOption({
    method: 'Transfer to airline and hotel partners',
    description: 'Transfer RBL Reward Points to airline and hotel partners.',
    valuePerPoint: 0.25,
    officialVpp: null,
    estimatedVpp: 0.25,
    valueType: 'estimated',
    confidence: 'low',
    sourceUrl: '',
    sourceLabel: '',
    conditions: [],
    icon: 'transfer',
  }, 'rbl-insignia'),
];

const rblLumiereOptions: RedemptionOption[] = [
  {
    method: 'RBL Rewards redemption',
    description: 'Redeem Lumière Reward Points through RBL Rewards at 1 RP = ₹1.',
    valuePerPoint: 1,
    officialVpp: 1,
    estimatedVpp: 1,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: 'https://webassets.rbl.bank.in/document/credit-cards/tnc-lumiere-credit-card.pdf',
    sourceLabel: 'RBL Lumière terms',
    conditions: ['1 Reward Point = ₹1'],
    icon: 'gift',
    isBest: true,
    lastVerified: '2026-11-28',
    steps: ['Open rblrewards.rbl.bank.in', 'Choose a redemption', 'Confirm the value before redeeming'],
  },
  rblTransferOption({
    method: 'Transfer to airline and hotel partners',
    description: 'Transfer RBL Reward Points to airline and hotel partners.',
    valuePerPoint: 1,
    officialVpp: null,
    estimatedVpp: 1,
    valueType: 'estimated',
    confidence: 'low',
    sourceUrl: '',
    sourceLabel: '',
    conditions: [],
    icon: 'transfer',
  }, 'rbl-lumiere'),
];

const rblNovaOptions: RedemptionOption[] = [
  {
    method: 'RBL Rewards redemption',
    description: 'Redeem Nova Reward Points through RBL Rewards at 1 RP = ₹1.',
    valuePerPoint: 1,
    officialVpp: 1,
    estimatedVpp: 1,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: 'https://webassets.rbl.bank.in/document/credit-cards/tnc-nova-credit-card.pdf',
    sourceLabel: 'RBL Nova terms',
    conditions: ['1 Reward Point = ₹1', 'Points expire after 36 months'],
    icon: 'gift',
    isBest: true,
    lastVerified: '2026-11-28',
    steps: ['Open rblrewards.rbl.bank.in', 'Choose a redemption', 'Confirm the value before redeeming'],
  },
  rblTransferOption({
    method: 'Transfer to airline and hotel partners',
    description: 'Transfer RBL Reward Points to airline and hotel partners.',
    valuePerPoint: 1,
    officialVpp: null,
    estimatedVpp: 1,
    valueType: 'estimated',
    confidence: 'low',
    sourceUrl: '',
    sourceLabel: '',
    conditions: [],
    icon: 'transfer',
  }, 'rbl-nova'),
];

const rblWorldSafariPlusOptions: RedemptionOption[] = [
  {
    method: 'Flight and hotel bookings',
    description: 'Book flights and hotels through RBL Rewards at 1 RP = ₹1.',
    valuePerPoint: 1,
    officialVpp: 1,
    estimatedVpp: 1,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: 'https://www.rbl.bank.in/personal-banking/cards/credit-cards/world-safari-plus-credit-card',
    sourceLabel: 'RBL World Safari Plus product page',
    conditions: ['1 Reward Point = ₹1 on flight and hotel bookings'],
    icon: 'plane',
    isBest: true,
    lastVerified: '2026-11-28',
    steps: ['Open rblrewards.rbl.bank.in', 'Search flights or hotels', 'Apply Reward Points'],
  },
  {
    method: 'Other RBL Rewards redemptions',
    description: 'Other RBL Rewards redemptions use 1 RP = ₹0.10.',
    valuePerPoint: 0.10,
    officialVpp: 0.10,
    estimatedVpp: 0.10,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: 'https://www.rbl.bank.in/personal-banking/cards/credit-cards/world-safari-plus-credit-card',
    sourceLabel: 'RBL World Safari Plus product page',
    conditions: ['1 Reward Point = ₹0.10 on redemptions other than flights and hotels'],
    icon: 'gift',
    lastVerified: '2026-11-28',
    steps: ['Open rblrewards.rbl.bank.in', 'Choose a redemption', 'Confirm the value before redeeming'],
  },
  rblTransferOption({
    method: 'Transfer to airline and hotel partners',
    description: 'Transfer RBL Reward Points to airline and hotel partners.',
    valuePerPoint: 0.10,
    officialVpp: null,
    estimatedVpp: 0.10,
    valueType: 'estimated',
    confidence: 'low',
    sourceUrl: '',
    sourceLabel: '',
    conditions: [],
    icon: 'transfer',
  }, 'rbl-world-safari-plus'),
];

const rblIglobeOptions: RedemptionOption[] = [
  {
    method: 'RBL Rewards redemption',
    description: 'Redeem iGlobe Reward Points through RBL Rewards. The ₹0.25 catalogue value is an estimate.',
    valuePerPoint: 0.25,
    officialVpp: null,
    estimatedVpp: 0.25,
    valueType: 'needs_verification',
    confidence: 'low',
    sourceUrl: 'https://webassets.rbl.bank.in/document/credit-cards/terms-conditions-iglobe-credit-card.pdf',
    sourceLabel: 'RBL iGlobe terms',
    conditions: ['RBL does not publish a fixed rupee value per point', 'Reward redemption fee ₹99 + GST'],
    warningNote: '₹0.25 per Reward Point is a catalogue estimate, not an official RBL value. Confirm the value at redemption.',
    redemptionFee: '₹99 + GST per reward redemption',
    icon: 'gift',
    isBest: true,
    lastVerified: '2026-11-28',
    steps: ['Open rblrewards.rbl.bank.in', 'Choose a redemption', 'Check the value and fee before confirming'],
  },
  rblTransferOption({
    method: 'Transfer to airline and hotel partners',
    description: 'Transfer RBL Reward Points to airline and hotel partners.',
    valuePerPoint: 0.25,
    officialVpp: null,
    estimatedVpp: 0.25,
    valueType: 'needs_verification',
    confidence: 'low',
    sourceUrl: '',
    sourceLabel: '',
    conditions: [],
    icon: 'transfer',
  }, 'rbl-iglobe'),
];

// Scapia, only Scapia App travel; no statement-credit route.
const scapiaOptions: RedemptionOption[] = [
  {
    method: 'Scapia App Travel',
    description: 'Book flights/hotels via Scapia App. 5 Scapia Coins = ₹1.',
    valuePerPoint: 0.20,
    officialVpp: 0.20,
    estimatedVpp: 0.20,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.scapia,
    sourceLabel: 'Scapia',
    conditions: ['5 Scapia Coins = ₹1', 'Redeemable on Scapia app travel/services'],
    warningNote: 'No official statement-credit redemption path found.',
    icon: 'plane',
    isBest: true,
    steps: ['Open Scapia App', 'Travel section', 'Search flights/hotels', 'Pay with Scapia Coins (5 = ₹1)'],
  },
];

const genericRewardOptions: RedemptionOption[] = [
  {
    method: 'Gift Vouchers',
    description: 'Redeem for brand gift cards.',
    valuePerPoint: 0.25,
    officialVpp: null,
    estimatedVpp: 0.25,
    valueType: 'needs_verification',
    confidence: 'low',
    sourceUrl: '',
    sourceLabel: 'Issuer rewards portal',
    conditions: ['Indicative rate, verify with issuer'],
    warningNote: 'No public verified VPP, confirm with your issuer.',
    icon: 'gift',
    isBest: true,
    steps: ["Log in to issuer's website/app", 'Cards → Rewards → Gift Vouchers', 'Pick brand & redeem'],
  },
  {
    method: 'Statement Credit',
    description: 'Convert to statement credit.',
    valuePerPoint: 0.20,
    officialVpp: null,
    estimatedVpp: 0.20,
    valueType: 'needs_verification',
    confidence: 'low',
    sourceUrl: '',
    sourceLabel: 'Issuer rewards portal',
    conditions: ['Indicative rate, verify with issuer'],
    warningNote: 'No public verified VPP, confirm with your issuer.',
    icon: 'credit-card',
    steps: ['Bank app → Rewards → Statement Credit', 'Confirm'],
  },
];

// ── IRCTC family: train-ticket-only redemption (parameterised VPP) ──
// Value per point differs per card:
//   sbi-irctc, sbi-irctc-premier: 1 RP = ₹1 (pointConversion 1.0 in cards.ts)
//   bob-irctc:                     1 RP = ₹0.25 (pointConversion 0.25 in cards.ts)
function makeIrctcOptions(vpp: number): RedemptionOption[] {
  const label = vpp === 1 ? '1 RP = ₹1' : `${(1 / vpp).toFixed(0)} RP = ₹1`;
  return [
    {
      method: 'IRCTC Train Ticket Redemption',
      description: `Redeem points against AC-class train ticket bookings on IRCTC. ${label}.`,
      valuePerPoint: vpp,
      officialVpp: vpp,
      estimatedVpp: vpp,
      valueType: 'verified',
      confidence: 'high',
      sourceUrl: 'https://www.irctc.co.in/',
      sourceLabel: 'IRCTC Rail Connect',
      conditions: [
        'Redeemable ONLY against AC1 / AC2 / AC3 / CC / EC train ticket bookings on irctc.co.in or the IRCTC Rail Connect app',
        'Redemption applied at ticket-booking checkout via the co-brand card account',
        `${label}`,
      ],
      warningNote: 'Flights, hotels, buses, tour packages and other bookings on IRCTC Air/Tourism portals do NOT qualify for point redemption. Tickets booked via travel agents or third-party apps (IXIGO, ConfirmTkt, etc.) also do not qualify.',
      icon: 'plane',
      isBest: true,
      tip: 'These points are effectively locked to IRCTC train tickets, plan trips accordingly.',
      steps: [
        'Sign in to irctc.co.in or the IRCTC Rail Connect app',
        'Book an AC-class train ticket',
        'At payment, choose the linked co-brand card and apply your Reward Points',
        `Points redeemed at ${label}`,
      ],
    },
  ];
}

// HSBC TravelOne: transfer-led travel card. No public rupee VPP for transfers.
const hsbcTravelOneOptions: RedemptionOption[] = [
  {
    method: 'Transfer to Airline / Hotel Partners',
    description: 'Transfer TravelOne points to HSBC-published airline & hotel partners for award bookings.',
    valuePerPoint: 0.75,
    officialVpp: null,
    estimatedVpp: 0.75,
    valueType: 'needs_verification',
    confidence: 'low',
    sourceUrl: 'https://www.hsbc.co.in/credit-cards/products/travel-one/',
    sourceLabel: 'HSBC TravelOne',
    pointCurrency: 'TravelOne points',
    transferPartners: [
      {
        program: 'HSBC airline and hotel partners',
        type: 'airline',
        currency: 'partner miles or points',
        ratioLabel: 'Ratio not confirmed from a current official source',
        ratioVerified: false,
        note: 'HSBC publishes the partner list and ratios inside the app. We do not show a conversion until we can verify it.',
      },
    ],
    conditions: [
      'Transfer ratios & partner list are subject to change, verify in HSBC app / TravelOne T&C',
      'Realised rupee value depends on partner, award availability, taxes and cabin',
    ],
    warningNote: 'No verified public rupee-per-point value. Estimated ~₹0.50-1.00/pt across partners depending on route/cabin, confirm current HSBC transfer ratios and award pricing before relying on this value.',
    icon: 'transfer',
    isBest: true,
    tip: 'TravelOne is designed for partner transfers, statement credit is a distant second.',
    steps: ['HSBC India app → Cards → Rewards → Transfer', 'Pick airline/hotel partner', 'Enter loyalty ID', 'Transfer at published ratio', 'Book award on partner site'],
  },
  {
    method: 'Statement Credit / Catalogue',
    description: 'Fallback: statement credit or the HSBC rewards catalogue.',
    valuePerPoint: 0.25,
    officialVpp: null,
    estimatedVpp: 0.25,
    valueType: 'needs_verification',
    confidence: 'low',
    sourceUrl: 'https://www.hsbc.co.in/credit-cards/products/travel-one/',
    sourceLabel: 'HSBC TravelOne',
    conditions: ['Fallback redemption path, value indicative only'],
    warningNote: 'No verified public rupee-per-point value for statement credit / catalogue, confirm current rate with HSBC before redeeming.',
    icon: 'credit-card',
    steps: ['HSBC app → Rewards → Statement Credit / Catalogue', 'Confirm rate at checkout'],
  },
];

// IndusInd Avios (Qatar/BA co-brand): Oneworld award tickets.
const aviosOptions: RedemptionOption[] = [
  {
    method: 'Redeem Avios on Qatar / British Airways / Oneworld partners',
    description: 'Book award tickets on Qatar Airways, British Airways or partner Oneworld airlines using Avios.',
    valuePerPoint: 1.20,
    officialVpp: null,
    estimatedVpp: 1.20,
    valueType: 'estimated',
    confidence: 'medium',
    sourceUrl: 'https://www.indusind.bank.in/in/en/personal/cards/credit-card/avios-visa-infinite-credit-card.html',
    sourceLabel: 'IndusInd Avios',
    conditions: [
      'Avios earned directly, redeemed on Qatar Privilege Club / British Airways Executive Club',
      'Oneworld partner awards available (JAL, Cathay Pacific, Iberia, etc.)',
      'Estimated ~₹1.2/Avios reflects cards.ts travelConversion; actual value varies by route & cabin',
    ],
    warningNote: 'Value varies significantly by route and cabin. Best-value redemptions are Qatar Qsuite, JAL premium and Cathay Pacific business/first, short-haul economy is closer to ₹0.80-1.00/Avios.',
    icon: 'plane',
    isBest: true,
    tip: 'Save Avios for Oneworld premium-cabin sweet spots (Qatar Qsuite, JAL, Cathay). Fixed cash redemptions are much weaker.',
    steps: ['qatarairways.com or britishairways.com → sign in to loyalty account', 'Search award tickets', 'Book using Avios balance'],
  },
];

// Apollo SBI SELECT: 1 RP = 1 Apollo Health Credit (ONLY).
const apolloHealthOptions: RedemptionOption[] = [
  {
    method: 'Apollo Health Credits ONLY',
    description: '1 RP = 1 Apollo Health Credit = ₹1 at Apollo 24|7 / Apollo Pharmacy / Apollo Hospitals.',
    valuePerPoint: 1.00,
    officialVpp: 1.00,
    estimatedVpp: 1.00,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: 'https://www.sbicard.com/en/personal/credit-cards/apollo-sbi-card-select.html',
    sourceLabel: 'Apollo SBI SELECT T&C',
    conditions: [
      '1 RP = 1 Apollo Health Credit (₹1) redeemable within Apollo ecosystem only',
      'Usable on Apollo 24|7 (medicines, diagnostics, consultations) and Apollo Pharmacy / Apollo Hospitals billing',
    ],
    warningNote: 'NOT redeemable as statement credit, vouchers or cash. If you rarely spend at Apollo, these points effectively have no rupee value for you.',
    icon: 'shopping',
    isBest: true,
    tip: 'Only worthwhile if you already spend at Apollo. Otherwise treat the reward rate as effectively zero.',
    steps: ['Open Apollo 24|7 app / Apollo Pharmacy / Apollo Hospitals billing', 'Log in with the mobile number linked to your Apollo SBI card', 'Apply Health Credits at checkout (₹1 per credit)'],
  },
];

// PhonePe SBI Card SELECT BLACK: 1 RP = ₹1 as statement credit / SBI Card vouchers.
const phonepeSbiSelectBlackOptions: RedemptionOption[] = [
  {
    method: 'Statement Credit / SBI Card Vouchers',
    description: '1 RP = ₹1 as statement credit or via SBI Card Rewards vouchers.',
    valuePerPoint: 1.00,
    officialVpp: 1.00,
    estimatedVpp: 1.00,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: 'https://www.phonepe.com/credit-cards/phonepe-sbi-card-select-black-credit-card/',
    sourceLabel: 'PhonePe SBI SELECT BLACK T&C',
    conditions: [
      '1 RP = ₹1 statement credit or on SBI Card Rewards voucher catalogue',
      'Minimum redemption 500 RP',
    ],
    icon: 'credit-card',
    isBest: true,
    steps: ['sbicard.com → Rewards → Statement Credit / Vouchers', 'Select 500 RP minimum in multiples', 'Confirm'],
  },
];

// HDFC IRCTC: IRCTC train redemption best; non-IRCTC via SmartBuy at ₹0.30/pt.
const hdfcIrctcOptions: RedemptionOption[] = [
  {
    method: 'IRCTC Train Ticket Redemption',
    description: 'Redeem RPs at 1 RP = ₹1 against AC-class train ticket bookings on IRCTC.',
    valuePerPoint: 1.00,
    officialVpp: 1.00,
    estimatedVpp: 1.00,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: 'https://www.hdfc.bank.in/credit-cards/irctc-credit-card',
    sourceLabel: 'HDFC IRCTC T&C',
    conditions: [
      'Redeemable ONLY against AC1 / AC2 / AC3 / CC / EC train ticket bookings on irctc.co.in or the IRCTC Rail Connect app',
      '1 RP = ₹1 on IRCTC train tickets',
    ],
    warningNote: 'Flights, buses, hotels and tour packages on IRCTC Air/Tourism portals do NOT qualify at 1 RP = ₹1, those fall back to the SmartBuy ₹0.30/pt path.',
    icon: 'plane',
    isBest: true,
    tip: 'IRCTC train redemption at ₹1/pt is 3-4× better than any other route on this card.',
    steps: ['irctc.co.in or Rail Connect app', 'Book AC-class train ticket', 'Pay with linked HDFC IRCTC card and apply RPs at ₹1 each'],
  },
  {
    method: 'SmartBuy Flights / Hotels / Cashback',
    description: 'Redeem via HDFC SmartBuy for flights, hotels or statement cashback at ₹0.30/pt.',
    valuePerPoint: 0.30,
    officialVpp: 0.30,
    estimatedVpp: 0.30,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.hdfcSmartBuy,
    sourceLabel: 'HDFC SmartBuy',
    conditions: ['1 RP = ₹0.30 for flights, hotels and cashback via SmartBuy'],
    icon: 'plane',
    steps: ['SmartBuy → Flights / Hotels / Cashback', 'Apply RPs at checkout (₹0.30/pt)'],
  },
];

// Adani One ICICI: 1 Adani RP = ₹1 within the Adani One app.
const adaniOneOptions: RedemptionOption[] = [
  {
    method: 'Adani One App Redemption',
    description: '1 Adani Reward Point = ₹1 within the Adani One app (flights, hotels, cabs, CNG, electricity bills).',
    valuePerPoint: 1.00,
    officialVpp: 1.00,
    estimatedVpp: 1.00,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: 'https://www.adanione.com/',
    sourceLabel: 'Adani One',
    conditions: [
      'Redeemable ONLY within the Adani One app',
      'Usable on Adani One bookings (flights/hotels/trains/buses/cabs), Adani-managed airports, Adani CNG, Adani Electricity bills, Trainman',
    ],
    warningNote: 'NOT redeemable as statement credit, vouchers or cash outside the Adani ecosystem. If you rarely transact within Adani properties, these points effectively have no rupee value for you.',
    icon: 'shopping',
    isBest: true,
    tip: 'Value is real only if you regularly use Adani-managed airports, Adani Electricity or Adani One travel.',
    steps: ['Open the Adani One app', 'Sign in with the number linked to your Adani One ICICI card', 'Apply Adani Reward Points at checkout (₹1 per RP)'],
  },
];

// ICICI Premium (no confirmed broad transfer), Sapphiro, Times Black.
// Emeralde / Emeralde Private stay on iciciPremiumOptions (Air India transfer is confirmed there).
const iciciPremiumNoTransferOptions: RedemptionOption[] = [
  {
    method: 'iShop Travel / Products / Vouchers',
    description: 'All iShop redemptions valued at ₹0.25/pt.',
    valuePerPoint: 0.25,
    officialVpp: 0.25,
    estimatedVpp: 0.25,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.iciciRewards,
    sourceLabel: 'ICICI iShop',
    conditions: ['All categories valued at ₹0.25/pt on iShop'],
    warningNote: 'No confirmed broad partner-transfer path for this card, only Emeralde Private Metal has confirmed 1:1 Air India transfer.',
    icon: 'shopping',
    isBest: true,
    steps: ['ICICI iMobile / Net Banking → Rewards → iShop', 'Browse flights / products / vouchers', 'Redeem (₹0.25/pt)'],
  },
  {
    method: 'Statement Credit',
    description: 'Adjust against card outstanding.',
    valuePerPoint: 0.25,
    officialVpp: 0.25,
    estimatedVpp: 0.25,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: SRC.iciciRewards,
    sourceLabel: 'ICICI Rewards',
    conditions: ['Standard rate'],
    icon: 'credit-card',
    steps: ['Internet Banking → Rewards → Statement Credit', 'Confirm'],
  },
];

// ICICI Times Black: official page states 1 RP can be worth up to ₹1,
// while statement redemption is ₹0.40 per RP.
const iciciTimesBlackOptions: RedemptionOption[] = stampVerified([
  {
    method: 'Statement Credit',
    description: 'Adjust points against the card outstanding at ₹0.40 per reward point.',
    valuePerPoint: 0.40,
    officialVpp: 0.40,
    estimatedVpp: 0.40,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: 'https://www.icicibank.com/personal-banking/cards/credit-card/times-black-credit-card',
    sourceLabel: 'ICICI Times Black',
    conditions: ['Statement redemption is ₹0.40 per reward point'],
    icon: 'credit-card',
    isBest: true,
    steps: ['ICICI iMobile or Net Banking → Rewards', 'Choose Statement Credit', 'Confirm at ₹0.40 per point'],
  },
  {
    method: 'Select redemptions worth up to ₹1 per point',
    description: 'The official Times Black page states a reward point can be worth up to ₹1, without naming the specific catalogue or partner route that delivers it.',
    valuePerPoint: 0.40,
    officialVpp: null,
    estimatedVpp: 1.00,
    valueType: 'needs_verification',
    confidence: 'low',
    sourceUrl: 'https://www.icicibank.com/personal-banking/cards/credit-card/times-black-credit-card',
    sourceLabel: 'ICICI Times Black',
    conditions: [
      'The up to ₹1 figure appears on the official page as a maximum, not a guaranteed rate',
      'The specific redemption route that reaches ₹1 is not published, so the modelled value stays at the verified ₹0.40 statement rate',
    ],
    warningNote: 'Reason this is unverified: ICICI publishes an up to ₹1 headline without naming the qualifying redemption route. Confirm the applicable rate in the rewards catalogue before redeeming, and report a correction if your account shows a different value.',
    icon: 'gift',
    steps: ['ICICI iMobile or Net Banking → Rewards', 'Open the Times Black catalogue', 'Check the points price shown against the rupee value before redeeming'],
  },
]);

// BOB Easy: 1 RP = ₹0.20 as cash credit or vouchers, per BOBCARD rewards terms.
const bobEasyOptions: RedemptionOption[] = stampVerified([
  {
    method: 'Cash Credit / Vouchers',
    description: 'Redeem BOB Easy reward points as cash credit against the statement or as vouchers on the BOBCARD rewards portal at ₹0.20 per point.',
    valuePerPoint: 0.20,
    officialVpp: 0.20,
    estimatedVpp: 0.20,
    valueType: 'verified',
    confidence: 'medium',
    sourceUrl: 'https://www.bobcard.co.in/',
    sourceLabel: 'BOBCARD rewards',
    conditions: [
      '1 reward point equals ₹0.20 as cash credit or vouchers',
      'Redemption is handled in the BOBCARD app or rewards portal',
    ],
    warningNote: 'BOBCARD does not publish airline or hotel transfer partners for this card, so no transfer route is modelled here.',
    icon: 'credit-card',
    isBest: true,
    steps: ['BOBCARD app or portal → Rewards', 'Choose Cash Credit or Vouchers', 'Redeem at ₹0.20 per point'],
  },
  {
    method: 'Redemption fee and minimum',
    description: 'BOBCARD does not publish a redemption fee or minimum point balance for this card on a current official page.',
    valuePerPoint: 0.20,
    officialVpp: null,
    estimatedVpp: 0.20,
    valueType: 'needs_verification',
    confidence: 'low',
    sourceUrl: 'https://www.bobcard.co.in/',
    sourceLabel: 'BOBCARD rewards',
    conditions: ['Check the fee and minimum shown at checkout before redeeming'],
    warningNote: 'Reason this is unverified: no current official BOBCARD page states a redemption fee or minimum for BOB Easy. Confirm in the app, and use the report link if the rate you see differs.',
    icon: 'coins',
    steps: ['BOBCARD app → Rewards → Redeem', 'Check the fee and minimum shown before confirming'],
  },
]);

// HSBC Smart Value: 1 RP = ₹0.25 per aggregator data; HSBC does not publish a current page.
const hsbcSmartValueOptions: RedemptionOption[] = stampVerified([
  {
    method: 'Vouchers / Catalogue / Statement Credit',
    description: 'Redeem HSBC reward points for vouchers, catalogue items or statement credit at a modelled ₹0.25 per point.',
    valuePerPoint: 0.25,
    officialVpp: null,
    estimatedVpp: 0.25,
    valueType: 'needs_verification',
    confidence: 'low',
    sourceUrl: 'https://www.hsbc.co.in/credit-cards/',
    sourceLabel: 'HSBC India credit cards',
    conditions: [
      'Modelled ₹0.25 per point matches the earn model used across the app',
      'No airline or hotel transfer partners are published for this card, so none are modelled here',
    ],
    warningNote: 'Reason this is unverified: Smart Value is no longer in the marketed HSBC lineup and HSBC does not publish a current rupee per point value for it. Confirm the rate in the HSBC app before redeeming, and report a correction if it differs.',
    icon: 'gift',
    isBest: true,
    steps: ['HSBC India app → Cards → Rewards', 'Pick vouchers, catalogue or statement credit', 'Check the rate shown at checkout'],
  },
]);

// Concrete IRCTC template instances (parameterised).
const sbiIrctcOptions = makeIrctcOptions(1.00);   // sbi-irctc, sbi-irctc-premier
const bobIrctcOptions = makeIrctcOptions(0.25);   // bob-irctc

// Templates re-checked against current official sources in this pass.
stampVerified(amexPremiumOptions);
stampVerified(amexMidOptions);


// Mirror warningNote → legacy `warning` and write back
function withLegacyWarning(opts: RedemptionOption[]): RedemptionOption[] {
  return opts.map(o => ({ ...o, warning: o.warning ?? o.warningNote }));
}

// Apply mirroring to all templates
[
  hdfcPremiumOptions, hdfcMidOptions, hdfcBasicOptions, hdfcMillenniaOptions, hdfcMarriottOptions,
  iciciPremiumOptions, iciciPremiumNoTransferOptions, iciciMidOptions, iciciTimesBlackOptions,
  axisEdgeMilesOptions, axisAtlasOptions, axisHorizonOptions, axisOlympusOptions, axisMagnusReserveOptions, axisEdgeRewardsPremiumOptions, axisMidOptions,
  sbiStandardOptions, sbiMilesOptions, sbiAurumOptions,
  amexPremiumOptions, amexMidOptions,
  idfcOptions,
  indusindPremiumOptions, indusindMidOptions,
  kotakOptions,
  yesOptions, rblOptions,
  scapiaOptions, genericRewardOptions,
  hsbcTravelOneOptions, aviosOptions, apolloHealthOptions,
  phonepeSbiSelectBlackOptions, hdfcIrctcOptions, adaniOneOptions,
  sbiIrctcOptions, bobIrctcOptions,
].forEach(group => {
  group.forEach(o => { if (!o.warning && o.warningNote) o.warning = o.warningNote; });
});

// Eternal SBI Card: cashback auto-credited as statement credit (official T&C booklet /
// preferred-partners PDF on sbicard.com, verified 24 Nov 2026).
const sbiEternalOptions: RedemptionOption[] = [
  {
    method: 'Automatic Statement Credit',
    description: 'Cashback is automatically credited to the SBI Card account as a statement credit when the statement is generated. No manual redemption needed.',
    valuePerPoint: 1,
    officialVpp: 1,
    estimatedVpp: 1,
    valueType: 'verified',
    confidence: 'high',
    sourceUrl: 'https://www.sbicard.com/sbi-card-en/assets/docs/pdf/eternal-sbi-card/Eternal-Card-Cashback-Preferred-Partners.pdf',
    sourceLabel: 'SBI Card Eternal T&C',
    conditions: [
      'Cashback auto-credits at statement generation',
      'No cashback on transactions under ₹100',
      '5% preferred-partner cashback capped ₹1,000 per statement cycle',
      '1% base cashback capped ₹500 per month',
    ],
    icon: 'credit-card',
    isBest: true,
    lastVerified: '2026-11-24',
  },
];

// ixigo AU Credit Card: points convert to ixigo money. Value conflict across sources
// (₹1 vs ₹0.50 vs ₹0.25 per point) keeps this needs_verification (verified 24 Nov 2026).
const auIxigoOptions: RedemptionOption[] = [
  {
    method: 'ixigo money (flights, hotels, trains, buses)',
    description: 'Convert reward points to ixigo money in the ixigo or AU 0101 app and use it on ixigo flight, hotel, train and bus bookings.',
    valuePerPoint: 0.50,
    officialVpp: null,
    estimatedVpp: 0.50,
    valueType: 'needs_verification',
    confidence: 'low',
    sourceUrl: 'https://www.ixigo.com/travel-credit-card/rewards-and-benefits',
    sourceLabel: 'ixigo AU rewards page',
    conditions: [
      'Minimum 200 reward points per redemption',
      '₹99 + GST fee per successful redemption',
      'Points valid 2 years from the statement month earned',
      'Usable only on the ixigo platform',
    ],
    warningNote: 'Point value is an unresolved conflict: AU Bank advertises "2.5% rewards on every ₹200" (implies ₹1/point) while redemption references indicate ₹0.50/point as ixigo money and ₹0.25 via the standard catalogue. Verify in the app before redeeming.',
    icon: 'plane',
    isBest: true,
    steps: ['Open the ixigo or AU 0101 app', 'Convert points to ixigo money (min 200 points)', 'Pay with ixigo money on a booking'],
    lastVerified: '2026-11-24',
  },
  {
    method: 'Standard rewards catalogue',
    description: 'Redeem via the AU Rewardz catalogue at a lower reported value.',
    valuePerPoint: 0.25,
    officialVpp: null,
    estimatedVpp: 0.25,
    valueType: 'needs_verification',
    confidence: 'low',
    sourceUrl: 'https://www.ixigo.com/travel-credit-card/rewards-and-benefits',
    sourceLabel: 'ixigo AU rewards page',
    conditions: ['Reported ₹0.25 per point via the standard catalogue', 'Not confirmed on a current official page'],
    warningNote: 'Catalogue value is from secondary sources only and remains needs_verification.',
    icon: 'gift',
    lastVerified: '2026-11-24',
  },
];

[
  bobEasyOptions, hsbcSmartValueOptions, kotakSolitaireOptions,
  sbiEternalOptions, auIxigoOptions,
].forEach(group => {
  group.forEach(o => { if (!o.warning && o.warningNote) o.warning = o.warningNote; });
});

// ── Master mapping ──────────────────────────────────────────

export const cardRedemptions: CardRedemption[] = [
  // HDFC Premium
  { cardId: 'hdfc-infinia', options: hdfcPremiumOptions, notes: 'Infinia: ₹1 per point verified on SmartBuy travel, within the 1,50,000 points per month flight and hotel redemption cap.', lastVerified: REDEMPTION_VERIFIED_ON },
  { cardId: 'hdfc-infinia-metal', options: hdfcPremiumOptions, notes: 'Same as Infinia, with a 1,50,000 points per month flight and hotel redemption cap.', lastVerified: REDEMPTION_VERIFIED_ON },
  { cardId: 'hdfc-diners-black', options: hdfcPremiumOptions, notes: 'Diners Black: SmartBuy travel at ₹1 per point within the 75,000 points per month flight and hotel redemption cap.', lastVerified: REDEMPTION_VERIFIED_ON },
  { cardId: 'hdfc-diners-black-metal', options: hdfcPremiumOptions, notes: 'Diners Black Metal Edition: SmartBuy travel at ₹1 per point within the 75,000 points per month flight and hotel redemption cap, per HDFC MITC version 4.10 dated 18 September 2026.', lastVerified: '2026-09-21' },
  { cardId: 'hdfc-diners-bizblack', options: hdfcPremiumOptions, notes: 'BizBlack Metal: SmartBuy travel at ₹1 per point within the 50,000 points per month flight and hotel redemption cap that applies to cards outside Infinia and Diners Black.', lastVerified: REDEMPTION_VERIFIED_ON },

  // HDFC Mid
  { cardId: 'hdfc-diners-privilege', options: hdfcMidOtherOptions, notes: 'Diners Club Privilege: flight and hotel redemption capped at 50,000 points per calendar month. The MITC does not publish a statement cashback rate for this variant, so check the cashback value in NetBanking.', lastVerified: '2026-09-21' },
  { cardId: 'hdfc-regalia', options: hdfcMidOptions, notes: 'Regalia: SmartBuy at ₹0.50 per point. Statement cashback is 15 paise per point from 1 November 2025 per HDFC MITC version 4.10. Flight and hotel redemption capped at 50,000 points per calendar month and cashback redemption at 50,000 points per calendar month.', lastVerified: '2026-09-21' },
  { cardId: 'hdfc-regalia-gold', options: hdfcMidOptions, notes: 'Regalia Gold: SmartBuy at ₹0.50 per point. Statement cashback is 15 paise per point from 1 November 2025 per HDFC MITC version 4.10. Flight and hotel redemption capped at 50,000 points per calendar month.', lastVerified: '2026-09-21' },
  { cardId: 'hdfc-bizpower', options: hdfcMidOtherOptions },
  { cardId: 'hdfc-6e-rewards-xl', options: hdfcMidOtherOptions, notes: '6E Rewards best used for IndiGo bookings.' },

  // HDFC Millennia
  { cardId: 'hdfc-millennia', options: hdfcMillenniaOptions, notes: 'Statement Credit gives full ₹1/CashPoint, always preferred.' },

  // HDFC Basic
  { cardId: 'hdfc-shoppers-stop', options: hdfcBasicOptions },

  // HDFC Marriott Bonvoy
  { cardId: 'hdfc-marriott-bonvoy', options: hdfcMarriottOptions, notes: 'This card earns Marriott Bonvoy points DIRECTLY, SmartBuy/vouchers/statement-credit do not apply.', warning: 'Marriott Bonvoy point value varies by hotel, date, taxes and availability.' },

  // ICICI Premium
  { cardId: 'icici-emeralde', options: iciciPremiumOptions, notes: 'Emeralde: iShop is verified ₹0.25/pt; partner transfers are estimates.' },
  { cardId: 'icici-emeralde-private', options: iciciPremiumOptions },
  { cardId: 'icici-sapphiro', options: iciciPremiumNoTransferOptions, notes: 'No confirmed broad partner-transfer path for Sapphiro, iShop / statement credit only at ₹0.25/pt.' },
  { cardId: 'icici-times-black', options: iciciTimesBlackOptions, notes: 'Statement redemption is ₹0.40 per reward point. The official up to ₹1 headline is not tied to a named route, so it stays flagged for verification. No confirmed broad partner transfer path.', lastVerified: REDEMPTION_VERIFIED_ON },

  // ICICI Mid
  { cardId: 'icici-rubyx', options: iciciMidOptions },
  { cardId: 'icici-coral', options: iciciMidOptions },
  { cardId: 'icici-platinum', options: iciciMidOptions },
  { cardId: 'icici-makemytrip', options: iciciMidOptions, notes: 'Best used via the MMT platform.' },
  { cardId: 'icici-manchester-united', options: iciciMidOptions },

  // Axis EDGE Miles
  { cardId: 'axis-atlas', options: axisAtlasOptions, notes: 'EDGE Miles are worth ₹1 each on TRAVEL EDGE. Partner ratios and shared annual caps are listed by partner from Axis Travel EDGE terms checked 27 November 2026.', lastVerified: REDEMPTION_VERIFIED_ON },

  // Axis EDGE Rewards (premium)
  { cardId: 'axis-magnus', options: axisMagnusReserveOptions, notes: 'EDGE Reward Points. Current partner ratios and shared annual caps are listed from Axis Travel EDGE terms checked 27 November 2026.' },
  { cardId: 'axis-reserve', options: axisMagnusReserveOptions },
  { cardId: 'axis-citi-prestige', options: axisEdgeRewardsPremiumOptions, notes: 'Post Citi-Axis migration.' },
  { cardId: 'axis-privilege', options: axisEdgeRewardsPremiumOptions },
  { cardId: 'axis-select', options: axisEdgeRewardsPremiumOptions },

  // Axis Mid
  { cardId: 'axis-neo', options: axisMidOptions },
  { cardId: 'axis-vistara', options: axisMidOptions, notes: 'Vistara merged into Air India (12 Nov 2024). Use Air India Maharaja Club for awards.', warning: 'Vistara flights and Club Vistara migrated into Air India effective 12 Nov 2024.' },
  { cardId: 'axis-aura', options: axisMidOptions },
  { cardId: 'axis-rewards', options: axisMidOptions },
  { cardId: 'axis-myzone-kp', options: axisMidOptions },
  // SuperElite earns Flipkart SuperCoins, not Axis EDGE points: no Axis redemption routes apply.
  {
    cardId: 'axis-flipkart-super-elite',
    notes: 'Earns Flipkart SuperCoins in the Flipkart app. Axis EDGE redemption options do not apply to this card.',
    options: [
      {
        method: 'SuperCoins on Flipkart, Flipkart Flights and Cleartrip',
        description: 'Use SuperCoins at checkout on Flipkart, or for Flipkart Flights and Cleartrip bookings.',
        valuePerPoint: 1.0,
        officialVpp: null,
        estimatedVpp: 1.0,
        valueType: 'estimated',
        confidence: 'low',
        sourceUrl: 'https://www.flipkart.com/pages/superelite-cbc-faq',
        sourceLabel: 'Flipkart SuperElite FAQ',
        conditions: ['Value per SuperCoin is not officially published; ₹1 is an estimate', 'The FAQ says the full balance can be used on Flipkart Flights and Cleartrip'],
        icon: 'coins',
        pointCurrency: 'Flipkart SuperCoins',
        lastVerified: '2026-10-11',
      },
      {
        method: 'SuperCoins through PhonePe at offline merchants',
        description: 'Pay at participating offline merchants with SuperCoins through the PhonePe app.',
        valuePerPoint: 1.0,
        officialVpp: null,
        estimatedVpp: 1.0,
        valueType: 'needs_verification',
        confidence: 'low',
        sourceUrl: 'https://www.flipkart.com/pages/superelite-cbc-faq',
        sourceLabel: 'Flipkart SuperElite FAQ',
        conditions: ['Value per SuperCoin is not officially published', 'Merchant coverage set by PhonePe'],
        icon: 'shopping',
        pointCurrency: 'Flipkart SuperCoins',
        lastVerified: '2026-10-11',
      },
    ],
  },
  { cardId: 'axis-lic-signature', options: axisMidOptions, notes: 'LIC Signature: gift card 1:1 has historically been offered, but treat any value above standard EDGE rate as needs-verification.' },

  // SBI Standard RP
  { cardId: 'sbi-elite', options: sbiStandardOptions, notes: 'Elite earns standard SBI RP, different mechanics from SBI MILES family.' },
  { cardId: 'sbi-prime', options: sbiStandardOptions },
  { cardId: 'sbi-simply-click', options: sbiStandardOptions },
  { cardId: 'sbi-simply-save', options: sbiStandardOptions },
  { cardId: 'sbi-simply-save-rupay', options: sbiStandardOptions },
  { cardId: 'sbi-bpcl', options: sbiStandardOptions },
  { cardId: 'sbi-yatra', options: sbiStandardOptions, notes: 'Yatra card points best used for travel bookings.' },
  { cardId: 'sbi-pulse', options: sbiStandardOptions },
  { cardId: 'sbi-irctc', options: sbiIrctcOptions, notes: 'IRCTC RPs redeem only against AC-class train tickets on IRCTC.', warning: 'Points redeemable solely against IRCTC train ticket bookings, not statement credit, vouchers or SBI Rewardz catalogue.' },
  { cardId: 'sbi-irctc-premier', options: sbiIrctcOptions, notes: 'IRCTC RPs redeem only against AC-class train tickets on IRCTC.', warning: 'Points redeemable solely against IRCTC train ticket bookings, not statement credit, vouchers or SBI Rewardz catalogue.' },

  // SBI MILES
  { cardId: 'sbi-miles-elite', options: sbiMilesOptions, notes: 'SBI MILES uses Travel Credits, not regular SBI Reward Points.', warning: 'SBI Miles cards use Travel Credits, not regular SBI Reward Points.' },

  // SBI Aurum
  { cardId: 'sbi-aurum', options: sbiAurumOptions },

  // Amex
  { cardId: 'amex-platinum-charge', options: amexPremiumOptions, notes: 'Transfer to airlines for best estimated value (premium cabin awards).', warning: 'Amex Membership Rewards transfers go only to a loyalty account in your own name and cannot be reversed. Amex has announced that Reward Multiplier will be discontinued from 30 September 2026, which affects bonus earning rather than point redemption. ShopWise e-vouchers continue.' },
  { cardId: 'amex-plat-reserve', options: amexPremiumOptions, warning: 'Amex Membership Rewards transfers go only to a loyalty account in your own name and cannot be reversed. Amex has announced that Reward Multiplier will be discontinued from 30 September 2026, which affects bonus earning rather than point redemption. ShopWise e-vouchers continue.' },
  { cardId: 'amex-platinum-travel', options: amexMidOptions, warning: 'Amex Membership Rewards transfers go only to a loyalty account in your own name and cannot be reversed. Amex has announced that Reward Multiplier will be discontinued from 30 September 2026, which affects bonus earning rather than point redemption. ShopWise e-vouchers continue.' },
  { cardId: 'amex-mrcc', options: amexMidOptions, warning: 'Amex Membership Rewards transfers go only to a loyalty account in your own name and cannot be reversed. Amex has announced that Reward Multiplier will be discontinued from 30 September 2026, which affects bonus earning rather than point redemption. ShopWise e-vouchers continue.' },
  { cardId: 'amex-gold', options: amexMidOptions, warning: 'Amex Membership Rewards transfers go only to a loyalty account in your own name and cannot be reversed. Amex has announced that Reward Multiplier will be discontinued from 30 September 2026, which affects bonus earning rather than point redemption. ShopWise e-vouchers continue.' },
  { cardId: 'amex-smartearn', options: amexMidOptions, warning: 'Amex Membership Rewards transfers go only to a loyalty account in your own name and cannot be reversed. Amex has announced that Reward Multiplier will be discontinued from 30 September 2026, which affects bonus earning rather than point redemption. ShopWise e-vouchers continue.' },

  // IDFC
  { cardId: 'idfc-wealth', options: idfcOptions, notes: 'Standard IDFC RP redemption is ₹0.25/pt. Hotel 33% / flight 13% are bonus EARN, not redemption uplifts.' },
  { cardId: 'idfc-select', options: idfcOptions },
  { cardId: 'idfc-classic', options: idfcBasicOptions },
  { cardId: 'idfc-millennia', options: idfcBasicOptions },
  { cardId: 'idfc-mayura', options: idfcOptions },
  { cardId: 'indigo-idfc', options: idfcOptions, notes: 'Best used for IndiGo flight bookings.' },

  // IndusInd
  { cardId: 'indusind-pinnacle', options: indusindPremiumOptions, notes: 'KrisFlyer transfer is the verified route; cash/voucher VPPs need card-specific verification.' },
  { cardId: 'indusind-legend', options: indusindPremiumOptions, notes: 'Legend devalued, verify current ratios.' },
  { cardId: 'indusind-pioneer-heritage', options: indusindPremiumOptions },
  { cardId: 'indusind-platinum-aura', options: indusindMidOptions },
  { cardId: 'indusind-tiger', options: indusindMidOptions },
  { cardId: 'indusind-duo', options: indusindMidOptions },

  // Kotak
  { cardId: 'kotak-privy-league', options: kotakOptions, notes: 'June 2025 devaluation applied.' },
  { cardId: 'kotak-royale-signature', options: kotakOptions },
  { cardId: 'kotak-league-platinum', options: kotakBasicOptions },
  { cardId: 'kotak-veer', options: kotakBasicOptions },
  { cardId: 'kotak-insignia', options: kotakOptions },
  { cardId: 'kotak-white-reserve', options: kotakOptions },

  // YES Bank
  { cardId: 'yes-first-exclusive', options: yesOptions },
  { cardId: 'yes-premia', options: yesOptions },
  { cardId: 'yes-marquee', options: yesOptions },
  { cardId: 'yes-first-preferred', options: yesOptions },

  // RBL
  { cardId: 'rbl-world-safari', options: rblOptions },
  { cardId: 'rbl-icon', options: rblOptions },
  { cardId: 'rbl-insignia', options: rblInsigniaOptions, notes: 'RBL Insignia catalogue redemption is up to ₹0.25 per point. Partner transfers use the official 3:1 ratio across 12 partners; rupee transfer values are estimates. The ₹99 + GST reward redemption fee does not apply to Insignia.', lastVerified: '2026-11-28' },
  { cardId: 'rbl-lumiere', options: rblLumiereOptions, notes: 'Lumière Reward Points have an official ₹1 value. The 1:1 partner ratio is official; transfer rupee values remain estimates.', lastVerified: '2026-11-28' },
  { cardId: 'rbl-nova', options: rblNovaOptions, notes: 'Nova Reward Points have an official ₹1 value and expire after 36 months. The 2:1 partner ratio is official; transfer rupee values remain estimates.', lastVerified: '2026-11-28' },
  { cardId: 'rbl-world-safari-plus', options: rblWorldSafariPlusOptions, notes: 'Flights and hotels redeem at ₹1 per point; other redemptions at ₹0.10. Transfers use the official 3:1 ratio and cost ₹99 + taxes per request. Transfer rupee values remain estimates.', lastVerified: '2026-11-28' },
  { cardId: 'rbl-iglobe', options: rblIglobeOptions, notes: 'The ₹0.25 point value is a catalogue estimate and needs verification. The 4:1 transfer ratio is official, but transfer rupee values are estimates only. Reward redemption fee ₹99 + GST.', lastVerified: '2026-11-28' },

  // Scapia
  { cardId: 'scapia-federal', options: scapiaOptions, notes: 'Only Scapia App travel is verified.', warning: 'No official statement-credit redemption path found.' },

  // Generic
  { cardId: 'bob-premier', options: genericRewardOptions },
  { cardId: 'canara-insignia', options: genericRewardOptions },
  { cardId: 'federal-celesta', options: genericRewardOptions },
  { cardId: 'federal-imperio', options: genericRewardOptions },
  { cardId: 'hsbc-visa-platinum', options: genericRewardOptions },
  { cardId: 'union-regalia', options: genericRewardOptions },
  { cardId: 'pnb-rupay-select', options: genericRewardOptions },
  { cardId: 'indian-bank-signature', options: genericRewardOptions },
  { cardId: 'hsbc-travelone', options: hsbcTravelOneOptions, notes: 'TravelOne is transfer-led, airline/hotel partner transfers give the best value. No verified public rupee-per-point value.', warning: 'No verified public rupee-per-point value for TravelOne transfers, confirm current HSBC transfer ratios.' },
  { cardId: 'hsbc-premier', options: genericRewardOptions },
  { cardId: 'bob-irctc', options: bobIrctcOptions, notes: 'BOB IRCTC RPs (1 RP = ₹0.25) redeem only against AC-class train tickets on IRCTC.', warning: 'Points redeemable solely against IRCTC train ticket bookings.' },

  // HDFC Freedom, CashPoints redeem at ₹0.15 each for Freedom statement-credit.
  {
    cardId: 'hdfc-freedom',
    options: [
      {
        method: 'Statement Credit (CashPoints)',
        description: '1 CashPoint = ₹0.15 against statement balance for HDFC Freedom.',
        valuePerPoint: 0.15,
        officialVpp: 0.15,
        estimatedVpp: 0.15,
        valueType: 'verified',
        confidence: 'medium',
        sourceUrl: 'https://www.hdfcbank.com/personal/pay/cards/credit-cards/freedom',
        sourceLabel: 'HDFC Freedom T&C',
        conditions: ['1 CashPoint = ₹0.15 for Freedom statement credit'],
        warningNote: 'CashPoint value of ₹0.15 applies for Freedom redemption; partner / catalog values may differ, verify against current HDFC terms.',
        icon: 'credit-card',
        isBest: true,
        steps: ['NetBanking → Cards → CashPoints → Statement Credit', 'Confirm'],
      },
    ],
  },
  { cardId: 'hdfc-moneyback-plus', options: hdfcBasicOptions, notes: 'MoneyBack+ uses CashPoints. Statement cashback is 20 paise per CashPoint from 1 November 2025 per HDFC MITC version 4.10, with a ₹500 minimum redemption and a maximum of 15,000 CashPoints per statement cycle.', lastVerified: '2026-09-21' },

  // AU Zenith+ / Equitas Selfe / Axis Horizon / SBI BPCL Octane / IDFC WOW
  { cardId: 'au-zenith', options: genericRewardOptions, notes: 'AU rewards catalog redemption ≈ ₹0.20/pt; verify partner transfer paths before relying on higher values.' },
  { cardId: 'equitas-selfe', options: genericRewardOptions, notes: 'Blue tier: 1 RP ≈ ₹0.35 vouchers / ₹0.15 cashback. Verify tier and current redemption rates.' },
  { cardId: 'axis-horizon', options: axisHorizonOptions, notes: 'Horizon earns EDGE Miles; TRAVEL EDGE redemption is ₹1/Mile. Current partner ratios and shared annual caps are listed from Axis Travel EDGE terms checked 27 November 2026. Rupee transfer values remain estimates.' },
  { cardId: 'sbi-bpcl-octane', options: sbiStandardOptions, notes: 'BPCL fuel earn caps at 2,500 RP per statement cycle. Verify current RP value and surcharge waiver.' },
  { cardId: 'idfc-wow', options: idfcBasicOptions, notes: 'Secured card; verify redemption fee and per-point value with IDFC FIRST.' },

  // Newly mapped rewards/travel cards (previously fell through to "coming soon")
  { cardId: 'axis-olympus', options: axisOlympusOptions, notes: 'Olympus earns EDGE Miles. The current Axis partner groups exclude Club ITC and Marriott and include Accor and Qatar. Olympus-specific ratios require a separate official-source review.', warning: 'Axis Olympus transfer partners devalued 1:4 → 1:2 on April 2, 2026 for legacy Group A airlines/hotels.' },
  { cardId: 'indusind-avios', options: aviosOptions, notes: 'Card earns Avios directly. Redeem on Qatar Privilege Club / British Airways Executive Club or Oneworld partners. Sweet spots: Qatar Qsuite, JAL, Cathay premium cabins.', warning: 'Avios value varies significantly by route and cabin, estimate only.' },
  { cardId: 'sbi-apollo', options: apolloHealthOptions, notes: 'RPs redeem ONLY as Apollo Health Credits (₹1 each) within the Apollo ecosystem.', warning: 'NOT redeemable as statement credit, vouchers or cash.' },
  { cardId: 'scapia-federal-rupay', options: scapiaOptions, notes: 'RuPay variant, coins still redeem only via the Scapia app for travel.', warning: 'No official statement-credit redemption path found.' },
  { cardId: 'sbi-phonepe-select-black', options: phonepeSbiSelectBlackOptions, notes: '1 RP = ₹1 as statement credit or SBI Card Rewards vouchers. Minimum 500 RP per redemption.' },
  { cardId: 'hdfc-irctc', options: hdfcIrctcOptions, notes: 'Best value is IRCTC train redemption at ₹1/pt. Non-IRCTC use falls back to SmartBuy at ₹0.30/pt.' },
  { cardId: 'icici-diamant', options: iciciMidOptions, notes: '1 RP = ₹0.25 on iShop / statement credit. ₹99 + GST redemption fee per request. Diamant is a status/perks card (MacBook, golf, Taj Epicure), Emeralde Private Metal is mathematically better on point value.', warning: '₹99 + GST redemption fee per request applies on Diamant.' },
  { cardId: 'icici-adani-signature', options: adaniOneOptions, notes: 'Adani Reward Points redeem at ₹1 each ONLY within the Adani One app.', warning: 'NOT redeemable as statement credit, vouchers or cash outside the Adani ecosystem.' },
  { cardId: 'icici-adani-platinum', options: adaniOneOptions, notes: 'Adani Reward Points redeem at ₹1 each ONLY within the Adani One app.', warning: 'NOT redeemable as statement credit, vouchers or cash outside the Adani ecosystem.' },

  // Redeem-audit additions (July 16 2026): previously fell through to "coming soon".
  { cardId: 'axis-myzone', options: axisMidOptions, notes: 'MY Zone earns EDGE Reward Points (not EDGE Miles). Standard EDGE redemption; best value via gift vouchers or TRAVEL EDGE. The Swiggy, Ajio, SonyLIV and District perks are coupon discounts, not point redemptions.' },
  { cardId: 'bob-eterna', options: bobEternaOptions, notes: '1 RP = ₹0.25 as cash credit or via the BOBCARD rewards portal. The 5X accelerated points are an earn benefit, not a redemption uplift.' },
  { cardId: 'idfc-digital-rupay', options: idfcBasicOptions, notes: 'Standard IDFC FIRST redemption at ₹0.25/pt. The 3X UPI earn on transactions of ₹2,000 or more is an earn rate, not a redemption uplift.' },
  { cardId: 'idfc-ashva', options: idfcAshvaOptions, notes: 'Best value is the IDFC FIRST Travel & Shop app at ₹0.40/pt for flights and hotels; everything else redeems at the standard ₹0.25/pt. The 30X hotel and 15X flight rates are accelerated earn, not redemption uplifts.' },
  { cardId: 'bob-easy', options: bobEasyOptions, notes: 'BOB Easy reward points redeem at ₹0.20 each as cash credit or vouchers. No transfer partners are published for this card.', lastVerified: REDEMPTION_VERIFIED_ON },
  { cardId: 'hsbc-smart-value', options: hsbcSmartValueOptions, notes: 'Modelled at ₹0.25 per point. HSBC does not publish a current rupee per point value for this card, so the option stays flagged for verification.', lastVerified: REDEMPTION_VERIFIED_ON },
  { cardId: 'indusind-nexxt', options: indusindNexxtOptions, notes: 'Nexxt reward points redeem as cash credit or via Points+Pay at a modelled ₹0.40/pt. IndusInd does not publish a fixed public rupee-per-point value, so verify the current rate before redeeming.', warning: 'IndusInd does not publish a fixed public rupee-per-point value. Confirm the current cash and Points+Pay rate before redeeming.' },

  // Card-request additions (24 Nov 2026).
  { cardId: 'sbi-eternal', options: sbiEternalOptions, notes: 'Cashback is automatically credited to the SBI Card account as a statement credit when the statement is generated. There is no points catalogue or transfer path.', lastVerified: '2026-11-24' },
  { cardId: 'au-ixigo', options: auIxigoOptions, notes: 'Points convert to ixigo money for flights, hotels, trains and buses on ixigo. Point value is an unresolved conflict (₹1 vs ₹0.50 vs ₹0.25 per point across sources) and stays needs_verification.', warning: 'Point value is not confirmed by a current official source. Verify the ixigo money conversion rate in the ixigo or AU 0101 app before redeeming.', lastVerified: '2026-11-24' },
];

export function getRedemptionForCard(cardId: string): CardRedemption | null {
  return cardRedemptions.find(r => r.cardId === cardId) ?? null;
}
