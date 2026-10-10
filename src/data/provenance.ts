// Structured provenance for ranking-critical card fields.
//
// Rules (do not relax):
// - Only official issuer sources (issuer page, issuer PDF, MITC, rewards terms).
// - A field is listed only when it was actually checked against that source.
// - Unknown provenance stays missing; it is never inferred from sourceUrl,
//   lastVerified or wholesaleVerified.
// - Store URL, title, dates and short factual notes only. No issuer text.

export type VerificationStatus =
  | 'verified'
  | 'partially_verified'
  | 'recheck_due'
  | 'community_reported'
  | 'unverified';

export type SourceType = 'issuer_page' | 'issuer_pdf' | 'mitc' | 'rewards_terms';

export interface SourceReference {
  id: string;
  sourceType: SourceType;
  title: string;
  url: string;
  issuer: string;
  checkedAt: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  pageOrSection?: string;
}

export interface FieldVerification {
  field: string;
  status: Extract<VerificationStatus, 'verified' | 'unverified'>;
  sourceIds: string[];
  checkedAt?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  reviewerNote?: string;
}

export type DataPriority = 'high' | 'medium' | 'standard';

export const FRESHNESS_DAYS: Record<DataPriority, number> = {
  high: 30,
  medium: 60,
  standard: 90,
};

/**
 * Field keys:
 *  annual_fee, fee_waiver, base_rate, rate:<category>, cap, cap_period,
 *  exclusions, channel, reward_destination, point_value, travel_value,
 *  transfer_ratio, milestone, tier
 */
export const SOURCES: Record<string, SourceReference> = {
  'sbi-cashback-faq': {
    id: 'sbi-cashback-faq', sourceType: 'issuer_page', issuer: 'SBI Card',
    title: 'Cashback SBI Card FAQ', url: 'https://www.sbicard.com/en/faq/cashback-sbi-card-faq.page',
    checkedAt: '2026-10-10',
  },
  'sbi-cashback-revision': {
    id: 'sbi-cashback-revision', sourceType: 'issuer_pdf', issuer: 'SBI Card',
    title: 'Cashback SBI Card revision letter', url: 'https://www.sbicard.com/sbi-card-en/assets/docs/pdf/cashback-revised.pdf',
    checkedAt: '2026-10-10', effectiveFrom: '2026-04-01',
  },
  'axis-cashback-page': {
    id: 'axis-cashback-page', sourceType: 'issuer_page', issuer: 'Axis Bank',
    title: 'Axis Bank Cashback Credit Card product page', url: 'https://www.axisbank.com/retail/cards/credit-card/cashback-credit-card',
    checkedAt: '2026-10-10', pageOrSection: 'Features & Benefits',
  },
  'axis-airtel-tnc': {
    id: 'axis-airtel-tnc', sourceType: 'issuer_pdf', issuer: 'Axis Bank',
    title: 'Terms and conditions for cashback, Airtel Axis Bank Credit Card',
    url: 'https://www.axisbank.com/docs/default-source/default-document-library/credit-cards/terms-and-conditions-for-cashback-for-airtel-axis-bank-credit-card.pdf',
    checkedAt: '2026-07-15', effectiveFrom: '2026-04-12',
  },
  'axis-airtel-page': {
    id: 'axis-airtel-page', sourceType: 'issuer_page', issuer: 'Axis Bank',
    title: 'Airtel Axis Bank Credit Card product page', url: 'https://www.axis.bank.in/cards/credit-card/airtel-axis-bank-credit-card',
    checkedAt: '2026-07-15',
  },
  'hdfc-swiggy-page': {
    id: 'hdfc-swiggy-page', sourceType: 'issuer_page', issuer: 'HDFC Bank',
    title: 'Swiggy HDFC Bank Credit Card product page', url: 'https://www.hdfc.bank.in/credit-cards/swiggy-hdfc-bank-credit-card',
    checkedAt: '2026-05-25',
  },
  'icici-amazon-pay-page': {
    id: 'icici-amazon-pay-page', sourceType: 'issuer_page', issuer: 'ICICI Bank',
    title: 'Amazon Pay ICICI Bank Credit Card product page', url: 'https://www.icicibank.com/personal-banking/cards/credit-card/amazon-pay-credit-card',
    checkedAt: '2026-07-12',
  },
  'hdfc-mitc': {
    id: 'hdfc-mitc', sourceType: 'mitc', issuer: 'HDFC Bank',
    title: 'HDFC Bank credit cards MITC (v4.10)',
    url: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/personal-mitc/mitc-in-english.pdf',
    checkedAt: '2026-09-21', effectiveFrom: '2026-09-18',
  },
  'axis-atlas-page': {
    id: 'axis-atlas-page', sourceType: 'issuer_page', issuer: 'Axis Bank',
    title: 'Axis Bank Atlas Credit Card product page', url: 'https://www.axisbank.com/retail/cards/credit-card/atlas-credit-card',
    checkedAt: '2026-07-13',
  },
};

export interface CardProvenance {
  priority: DataPriority;
  /** How the reward reaches the user, in plain words. */
  rewardDestination?: string;
  fields: FieldVerification[];
}

const v = (field: string, sourceIds: string[], checkedAt: string, reviewerNote?: string, effectiveFrom?: string): FieldVerification =>
  ({ field, status: 'verified', sourceIds, checkedAt, reviewerNote, effectiveFrom });

export const CARD_PROVENANCE: Record<string, CardProvenance> = {
  'sbi-cashback': {
    priority: 'high',
    rewardDestination: 'Statement cashback',
    fields: [
      v('rate:online', ['sbi-cashback-faq', 'sbi-cashback-revision'], '2026-10-10', '5% on eligible online spends'),
      v('base_rate', ['sbi-cashback-faq', 'sbi-cashback-revision'], '2026-10-10', '1% on eligible offline spends'),
      v('cap', ['sbi-cashback-faq', 'sbi-cashback-revision'], '2026-10-10', '₹2,000 online, ₹2,000 offline, ₹4,000 aggregate'),
      v('cap_period', ['sbi-cashback-faq'], '2026-10-10', 'Per statement cycle'),
      v('exclusions', ['sbi-cashback-faq', 'sbi-cashback-revision'], '2026-10-10'),
      v('reward_destination', ['sbi-cashback-faq'], '2026-10-10'),
    ],
  },
  'axis-cashback': {
    priority: 'high',
    rewardDestination: 'Statement cashback',
    fields: [
      v('rate:online', ['axis-cashback-page'], '2026-10-10', 'Progressive 2% / 5% / 7% slabs'),
      v('tier', ['axis-cashback-page'], '2026-10-10', 'Slabs at ₹5,000 and ₹40,000'),
      v('base_rate', ['axis-cashback-page'], '2026-10-10', '0.75% offline and travel'),
      v('rate:travel', ['axis-cashback-page'], '2026-10-10'),
      v('rate:utilities', ['axis-cashback-page'], '2026-10-10', '0.5% up to ₹100'),
      v('reward_destination', ['axis-cashback-page'], '2026-10-10', 'Credited before next statement'),
      // cap (₹4,000), cap_period and exclusions not confirmed on the page checked.
    ],
  },
  'axis-airtel': {
    priority: 'high',
    rewardDestination: 'Statement cashback',
    fields: [
      v('rate:telecom', ['axis-airtel-tnc', 'axis-airtel-page'], '2026-07-15', '25% on Airtel via Airtel Thanks', '2026-04-12'),
      v('rate:utilities', ['axis-airtel-tnc', 'axis-airtel-page'], '2026-07-15', '10% on utilities via Airtel Thanks', '2026-04-12'),
      v('cap', ['axis-airtel-tnc'], '2026-07-15', 'Dynamic: 2× and 1× base cashback', '2026-04-12'),
      v('channel', ['axis-airtel-tnc'], '2026-07-15', 'Airtel Thanks app required'),
      v('base_rate', ['axis-airtel-page'], '2026-07-15'),
    ],
  },
  'hdfc-swiggy': {
    priority: 'high',
    rewardDestination: 'Statement cashback',
    fields: [
      v('base_rate', ['hdfc-swiggy-page'], '2026-05-25'),
      v('cap', ['hdfc-swiggy-page'], '2026-05-25'),
      v('reward_destination', ['hdfc-swiggy-page'], '2026-05-25'),
    ],
  },
  'icici-amazon-pay': {
    priority: 'high',
    rewardDestination: 'Amazon Pay balance',
    fields: [
      v('base_rate', ['icici-amazon-pay-page'], '2026-07-12'),
      v('exclusions', ['icici-amazon-pay-page'], '2026-07-12'),
      v('annual_fee', ['icici-amazon-pay-page'], '2026-07-12'),
    ],
  },
  'hdfc-infinia': {
    priority: 'high',
    rewardDestination: 'Reward points',
    fields: [
      v('annual_fee', ['hdfc-mitc'], '2026-09-21'),
      v('fee_waiver', ['hdfc-mitc'], '2026-09-21'),
    ],
  },
  'hdfc-diners-black': {
    priority: 'high',
    rewardDestination: 'Reward points',
    fields: [
      v('annual_fee', ['hdfc-mitc'], '2026-09-21'),
      v('fee_waiver', ['hdfc-mitc'], '2026-09-21'),
      v('exclusions', ['hdfc-mitc'], '2026-09-21', 'Education exclusions per MITC'),
    ],
  },
  'axis-atlas': {
    priority: 'high',
    rewardDestination: 'EDGE Miles',
    fields: [
      v('transfer_ratio', ['axis-atlas-page'], '2026-07-13'),
    ],
  },
  // No official source URL stored yet: every field stays missing (Unverified).
  'axis-magnus': { priority: 'high', rewardDestination: 'EDGE Reward Points', fields: [] },
  'sbi-bpcl': { priority: 'high', rewardDestination: 'Reward points', fields: [] },
};

export function getCardProvenance(cardId: string): CardProvenance | undefined {
  return CARD_PROVENANCE[cardId];
}
