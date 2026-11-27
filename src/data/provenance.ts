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
  'amex-platinum-travel-faq': {
    id: 'amex-platinum-travel-faq', sourceType: 'issuer_pdf', issuer: 'American Express India',
    title: 'Platinum Travel Credit Card FAQs',
    url: 'https://www.americanexpress.com/content/dam/amex/in/benefits/PlatTravel_FAQs.pdf',
    checkedAt: '2026-11-27', effectiveFrom: '2026-09-10', pageOrSection: 'Spend milestones',
  },
  'axis-travel-edge-transfer-terms': {
    id: 'axis-travel-edge-transfer-terms', sourceType: 'rewards_terms', issuer: 'Axis Bank',
    title: 'Axis Travel EDGE Terms and Conditions',
    url: 'https://traveledge.axis.bank.in/travel/common/termsandcondition',
    checkedAt: '2026-11-27', pageOrSection: 'Axis Points/Miles Transfer',
  },
  'axis-se-page': {
    id: 'axis-se-page', sourceType: 'issuer_page', issuer: 'Axis Bank',
    title: 'Flipkart Axis Bank SuperElite Credit Card product page', url: 'https://www.axis.bank.in/cards/credit-card/flipkart-axis-bank-super-elite-credit-card',
    checkedAt: '2026-10-11', pageOrSection: 'Benefits; Fees & Charges',
  },
  'flipkart-se-benefits': {
    id: 'flipkart-se-benefits', sourceType: 'rewards_terms', issuer: 'Flipkart (co-brand partner)',
    title: 'Flipkart SuperElite card benefits page', url: 'https://www.flipkart.com/pages/superelite-card-benefits',
    checkedAt: '2026-10-11', pageOrSection: 'SuperCoin earning table',
  },
  'flipkart-se-faq': {
    id: 'flipkart-se-faq', sourceType: 'rewards_terms', issuer: 'Flipkart (co-brand partner)',
    title: 'Flipkart SuperElite card FAQ', url: 'https://www.flipkart.com/pages/superelite-cbc-faq',
    checkedAt: '2026-10-11', pageOrSection: 'Earning; exclusions; redemption',
  },
  'axis-mitc': {
    id: 'axis-mitc', sourceType: 'mitc', issuer: 'Axis Bank',
    title: 'Axis Bank credit cards MITC', url: 'https://www.axisbank.com/docs/default-source/default-document-library/mitc-credit-cards.pdf',
    checkedAt: '2026-10-11', pageOrSection: 'Joining and annual fee table',
  },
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
    id: 'axis-airtel-tnc', sourceType: 'rewards_terms', issuer: 'Axis Bank',
    title: 'Cashback and value back terms, Airtel Axis Bank Credit Card (effective 12 April 2026)',
    url: 'https://www.axisbank.com/docs/default-source/default-document-library/credit-cards/terms-and-conditions-for-cashback-for-airtel-axis-bank-credit-card.pdf',
    checkedAt: '2026-10-10', effectiveFrom: '2026-04-12',
  },
  'axis-airtel-page': {
    id: 'axis-airtel-page', sourceType: 'issuer_page', issuer: 'Axis Bank',
    title: 'Airtel Axis Bank Credit Card product page', url: 'https://www.axisbank.com/retail/cards/credit-card/airtel-axis-bank-credit-card',
    checkedAt: '2026-10-10', pageOrSection: 'Cashback/Benefits; Fees & Charges; Fuel surcharge waiver',
  },
  'axis-cc-revision-2026-08': {
    id: 'axis-cc-revision-2026-08', sourceType: 'issuer_pdf', issuer: 'Axis Bank',
    title: 'Revision of Axis Bank Credit Card Terms and Conditions (effective 28 August 2026)',
    url: 'https://campaign.axis.bank.in/generic/terms-and-conditions-generic-all.pdf',
    checkedAt: '2026-10-10', effectiveFrom: '2026-08-28',
  },
  'hdfc-swiggy-page': {
    id: 'hdfc-swiggy-page', sourceType: 'issuer_page', issuer: 'HDFC Bank',
    title: 'Swiggy HDFC Bank Credit Card product page', url: 'https://www.hdfc.bank.in/credit-cards/swiggy-hdfc-bank-credit-card',
    checkedAt: '2026-10-10', pageOrSection: 'Fees and Charges; FAQs',
  },
  'hdfc-swiggy-tnc': {
    id: 'hdfc-swiggy-tnc', sourceType: 'rewards_terms', issuer: 'HDFC Bank',
    title: 'Terms and Conditions, Swiggy HDFC Bank Credit Card (document dated 18 September 2026)',
    url: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/swiggy-hdfc-bank-credit-card/pdf/terms-and-conditions-swiggy-hdfc-bank-credit-card-18092026.pdf',
    checkedAt: '2026-10-10', pageOrSection: 'Sections 2.1 to 2.4, 4.1, 4.2',
  },
  'hdfc-swiggy-migration-faq': {
    id: 'hdfc-swiggy-migration-faq', sourceType: 'issuer_pdf', issuer: 'HDFC Bank',
    title: 'Swiggy HDFC Bank Credit Card migration FAQs (29 September 2026)',
    url: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/swiggy-hdfc-bank-credit-card/pdf/faq-swiggy-migration-29-09-2026.pdf',
    checkedAt: '2026-10-10',
  },
  'icici-amazon-pay-page': {
    id: 'icici-amazon-pay-page', sourceType: 'issuer_page', issuer: 'ICICI Bank',
    title: 'Amazon Pay ICICI Bank Credit Card product page', url: 'https://www.icicibank.com/personal-banking/cards/credit-card/amazon-pay-credit-card',
    checkedAt: '2026-10-10', pageOrSection: 'Rewards; Fees & Charges',
  },
  'icici-amazon-pay-tnc': {
    id: 'icici-amazon-pay-tnc', sourceType: 'rewards_terms', issuer: 'ICICI Bank',
    title: 'Terms and Conditions, Amazon Pay ICICI Bank Credit Card (last updated 13 January 2026)',
    url: 'https://www.icicibank.com/managed-assets/docs/personal/cards/tc-for-amazon-pay-credit-card.pdf',
    checkedAt: '2026-10-10', effectiveFrom: '2026-01-13', pageOrSection: 'Amazon Pay Reward Scheme, clauses 5 to 27 and MCC table',
  },
  'icici-amazon-pay-faq': {
    id: 'icici-amazon-pay-faq', sourceType: 'issuer_page', issuer: 'ICICI Bank',
    title: 'Amazon Pay ICICI Bank Credit Card FAQs', url: 'https://www.icicibank.com/Personal-Banking/faq/card/amazon-pay-faq.page',
    checkedAt: '2026-10-10',
  },
  'hdfc-bizgrow-tnc': {
    id: 'hdfc-bizgrow-tnc', sourceType: 'rewards_terms', issuer: 'HDFC Bank',
    title: 'BizGrow Credit Card Cash Points Program terms',
    url: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/business-credit-cards/biz-grow/pdfs/biz-grow-tnc-final.pdf',
    checkedAt: '2026-11-27', pageOrSection: 'CashPoints eligibility, exclusions and category caps',
  },
  'hdfc-bizgrow-page': {
    id: 'hdfc-bizgrow-page', sourceType: 'issuer_page', issuer: 'HDFC Bank',
    title: 'BizGrow Business Credit Card product page',
    url: 'https://www.hdfcbank.com/personal/pay/cards/business-credit-cards/biz-grow/eligibility',
    checkedAt: '2026-11-27', pageOrSection: 'Business Savings; Card Benefits; CashPoint/Cashback Redemption & Validity',
  },
  'hdfc-reward-revision-2026-05': {
    id: 'hdfc-reward-revision-2026-05', sourceType: 'issuer_pdf', issuer: 'HDFC Bank',
    title: 'Updates on HDFC credit card rewards, fees and charges',
    url: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/generic-mailer-tnc.pdf',
    checkedAt: '2026-11-27', effectiveFrom: '2026-05-15', pageOrSection: 'Reward Points Accrual, Biz Grow row',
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

const T = '2026-10-10';

export const CARD_PROVENANCE: Record<string, CardProvenance> = {
  'amex-platinum-travel': {
    priority: 'high',
    fields: [v('milestone', ['amex-platinum-travel-faq'], '2026-11-27', '₹1.9 lakh bonus removed; ₹4 lakh 10,000 bonus MR unchanged; ₹7 lakh voucher-only ₹20,000 Taj e-Gift Card capped per Card Membership year. Earlier milestones retain the old structure.', '2026-09-10')],
  },
  'axis-horizon': {
    priority: 'high',
    fields: [v('transfer_ratio', ['axis-travel-edge-transfer-terms'], '2026-11-27', 'Card-specific partner ratios and annual customer-ID group allowances checked; IndiGo introductory offer is conditional.')],
  },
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
    rewardDestination: 'Statement cashback. Zomato, Blinkit and District value back goes to the partner wallet instead.',
    fields: [
      v('annual_fee', ['axis-airtel-page'], T, '₹500 joining fee; ₹500 annual fee from year 2'),
      v('fee_waiver', ['axis-airtel-page', 'axis-cc-revision-2026-08'], T, '₹2 lakh annual spend; rent (MCC 6513) and wallet loads (MCC 6540) do not count; gift cards do not count from 28 Aug 2026', '2026-08-28'),
      v('rate:telecom', ['axis-airtel-tnc', 'axis-airtel-page'], T, '25% on Airtel Mobile, Broadband, WiFi and DTH via Airtel Thanks app; active connections only', '2026-04-12'),
      v('rate:utilities', ['axis-airtel-tnc', 'axis-airtel-page'], T, '10% on utility bills via Airtel Thanks app', '2026-04-12'),
      v('base_rate', ['axis-airtel-tnc', 'axis-airtel-page'], T, '1% base cashback, no cap', '2026-04-12'),
      v('cap', ['axis-airtel-tnc', 'axis-airtel-page'], T, '25% capped at 2× and 10% at 1× base cashback; partner value back ₹200 per partner per month', '2026-04-12'),
      v('cap_period', ['axis-airtel-tnc'], T, 'Terms say statement cycle and statement month; product page says per month. Modelled as statement cycle.', '2026-04-12'),
      v('channel', ['axis-airtel-tnc', 'axis-airtel-page'], T, 'Airtel Thanks app required for 25% and 10%; Axis may identify these spends by merchant ID and, for UPI, by VPA ID; utility and telecom paid elsewhere earn nothing. Partner value back (Zomato, Blinkit, District) needs an online card payment, not UPI, ₹499 minimum on Zomato and Blinkit', '2026-04-12'),
      v('reward_destination', ['axis-airtel-tnc', 'axis-airtel-page'], T, 'Credited next billing cycle, 3 days before statement date'),
      v('exclusions', ['axis-airtel-tnc', 'axis-cc-revision-2026-08'], T, 'EMI, cash, fuel, rent, wallet, jewellery, insurance, education, government, gift cards, tolls. No blanket UPI exclusion: the "UPI not eligible" line applies only to partner value back. Generic UPI treatment per category is not stated (kept as a result-level gap).', '2026-04-12'),
    ],
  },
  'hdfc-swiggy': {
    priority: 'high',
    rewardDestination: 'Statement cashback, adjusted against your card outstanding',
    fields: [
      v('annual_fee', ['hdfc-swiggy-page'], T, '₹500 joining and renewal fee plus taxes'),
      v('fee_waiver', ['hdfc-swiggy-page', 'hdfc-swiggy-tnc'], T, '₹2 lakh before renewal; cash on call, balance transfer and cash withdrawal do not count'),
      v('base_rate', ['hdfc-swiggy-tnc'], T, '1% on other spends, minimum ₹100 per transaction'),
      v('cap', ['hdfc-swiggy-tnc'], T, '10% bucket ₹1,500, 5% bucket ₹1,500, 1% bucket ₹500'),
      v('cap_period', ['hdfc-swiggy-tnc'], T, 'Per billing cycle'),
      v('exclusions', ['hdfc-swiggy-tnc', 'hdfc-swiggy-page'], T, 'Fuel, rent, jewellery, government, gift and prepaid cards, wallet, EMI, SmartPay, SmartBuy, cash advances, forex. Education and insurance are not excluded in the current terms.'),
      v('reward_destination', ['hdfc-swiggy-tnc'], T, 'Posted day to day since 18 Apr 2026 and adjusted against outstanding', '2026-04-18'),
      {
        field: 'rate:online', status: 'unverified', sourceIds: ['hdfc-swiggy-tnc'], checkedAt: T,
        reviewerNote: '5% applies only to select merchants within listed MCCs. Merchant-level eligibility is not published, so SpendSmart shows 1% for generic online spends.',
      },
    ],
  },
  'icici-amazon-pay': {
    priority: 'high',
    rewardDestination: 'Amazon Pay balance',
    fields: [
      v('annual_fee', ['icici-amazon-pay-page', 'icici-amazon-pay-faq'], T, 'No joining fee and no annual fee'),
      v('base_rate', ['icici-amazon-pay-tnc', 'icici-amazon-pay-page'], T, '1% on other spends, unlimited', '2026-01-13'),
      v('exclusions', ['icici-amazon-pay-tnc'], T, 'Fuel, gold, silver, tax, rent (since 18 Jun 2024), education, international and utilities outside Amazon (since 11 Oct 2025), EMI, cash. Government and wallet load from the restricted MCC table.', '2026-01-13'),
      v('reward_destination', ['icici-amazon-pay-tnc', 'icici-amazon-pay-faq'], T, 'Amazon Pay balance within 2 working days after each billing cycle; no expiry'),
    ],
  },
  'hdfc-bizgrow': {
    priority: 'medium',
    rewardDestination: 'HDFC CashPoints redeemable for statement credit, SmartBuy or catalogues',
    fields: [
      v('base_rate', ['hdfc-bizgrow-page', 'hdfc-reward-revision-2026-05'], '2026-11-27', '2 CashPoints per ₹200 on ordinary eligible spends', '2026-05-15'),
      v('rate:online', ['hdfc-bizgrow-page', 'hdfc-reward-revision-2026-05'], '2026-11-27', 'Ordinary online spends use the base rate. The 10X rate is restricted to listed business merchants and channels and is not modelled generically.', '2026-05-15'),
      v('cap', ['hdfc-bizgrow-page', 'hdfc-bizgrow-tnc'], '2026-11-27', 'Overall 15,000 CashPoints per statement cycle. The separate 10X business-spend cap is 1,500 CashPoints. UPI 500 CP/calendar month; grocery, utility and telecom/cable 2,000 CP/month; insurance 2,000 CP/day (daily cap not modelled).'),
      v('cap_period', ['hdfc-bizgrow-page', 'hdfc-bizgrow-tnc'], '2026-11-27', 'Overall cap per statement cycle; UPI, utility and telecom/cable caps per calendar month'),
      v('exclusions', ['hdfc-bizgrow-tnc'], '2026-11-27', 'Other-spend exclusions are petrol, wallet, rent, education and EMI. Insurance and UPI are not excluded.'),
      v('point_value', ['hdfc-bizgrow-page'], '2026-11-27', '₹0.20 per CashPoint against statement balance; up to ₹0.25 on SmartBuy and up to ₹0.30 through the business catalogue'),
      v('reward_destination', ['hdfc-bizgrow-page'], '2026-11-27', 'CashPoints require redemption; statement credit has a 2,500-CashPoint minimum'),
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
      v('transfer_ratio', ['axis-travel-edge-transfer-terms'], '2026-11-27', 'Atlas partner ratios and annual customer-ID group allowances checked; IndiGo introductory offer is conditional.'),
    ],
  },
  'axis-flipkart-super-elite': {
    priority: 'high',
    rewardDestination: 'Flipkart SuperCoins, credited in the Flipkart app',
    fields: [
      v('annual_fee', ['axis-mitc', 'axis-se-page'], '2026-10-11', 'Joining fee ₹500; annual fee ₹500 from year two'),
      v('fee_waiver', ['axis-se-page'], '2026-10-11', '₹2,00,000 annual spend; rent and wallet loads do not count towards the waiver'),
      v('base_rate', ['axis-se-page', 'flipkart-se-benefits'], '2026-10-11', '2 SuperCoins per ₹100 outside Flipkart, uncapped'),
      v('exclusions', ['flipkart-se-faq'], '2026-10-11', 'Fuel, EMI and post-facto EMI, wallet loads, Flipkart/Myntra gift cards, gold, cash advances, outstanding-balance and fee payments. Rent, insurance, utilities, education and government not listed.'),
      v('reward_destination', ['axis-se-page', 'flipkart-se-faq'], '2026-10-11', 'SuperCoins balance in the Flipkart app'),
      // point_value deliberately has no entry: no source publishes a general cash value per SuperCoin.
    ],
  },
  'axis-magnus': { priority: 'high', rewardDestination: 'EDGE Reward Points', fields: [v('transfer_ratio', ['axis-travel-edge-transfer-terms'], '2026-11-27', 'Magnus partner ratios and annual customer-ID group allowances checked; IndiGo introductory offer is conditional.')] },
  // No official source URL stored yet: every field stays missing (Unverified).
  'sbi-bpcl': { priority: 'high', rewardDestination: 'Reward points', fields: [] },
};

export function getCardProvenance(cardId: string): CardProvenance | undefined {
  return CARD_PROVENANCE[cardId];
}
