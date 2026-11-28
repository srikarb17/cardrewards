import { HDFC_TRANSFER_SOURCES, hdfcTransferPartners } from './hdfcTransfers';
import { SBI_TRANSFER_SOURCES, sbiTransferPartners } from './sbiTransfers';
import { HSBC_TRANSFER_SOURCES, hsbcTransferPartners } from './hsbcTransfers';
import { INDUSIND_TRANSFER_SOURCES, indusindTransferPartners } from './indusindTransfers';
import { ICICI_TRANSFER_SOURCES, iciciTransferPartners } from './iciciTransfers';
import { KOTAK_TRANSFER_SOURCES, kotakTransferPartners } from './kotakTransfers';
import { AU_TRANSFER_SOURCES, auTransferPartners } from './auTransfers';
import { YES_TRANSFER_SOURCES, yesTransferPartners } from './yesTransfers';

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

export type SourceType = 'issuer_page' | 'issuer_pdf' | 'mitc' | 'rewards_terms' | 'partner_programme';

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
  ...HDFC_TRANSFER_SOURCES,
  ...SBI_TRANSFER_SOURCES,
  ...HSBC_TRANSFER_SOURCES,
  ...INDUSIND_TRANSFER_SOURCES,
  ...ICICI_TRANSFER_SOURCES,
  ...KOTAK_TRANSFER_SOURCES,
  ...AU_TRANSFER_SOURCES,
  ...YES_TRANSFER_SOURCES,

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
  'rbl-miles-transfer-programme': {
    id: 'rbl-miles-transfer-programme', sourceType: 'rewards_terms', issuer: 'RBL Bank',
    title: 'RBL Miles Transfer Programme', url: 'https://webassets.rbl.bank.in/document/credit-cards/rbl-miles-transfer-programme.pdf',
    checkedAt: '2026-11-28', pageOrSection: 'Eligible cards, partner ratios and transfer rules',
  },
  'rbl-mitc': {
    id: 'rbl-mitc', sourceType: 'mitc', issuer: 'RBL Bank',
    title: 'RBL Bank credit cards MITC', url: 'https://webassets.rbl.bank.in/document/html/credit-card/mitc.html',
    checkedAt: '2026-11-28', pageOrSection: 'Reward redemption fee and forex markup',
  },
  'rbl-lumiere-tnc': {
    id: 'rbl-lumiere-tnc', sourceType: 'issuer_pdf', issuer: 'RBL Bank',
    title: 'Lumière Credit Card terms', url: 'https://webassets.rbl.bank.in/document/credit-cards/tnc-lumiere-credit-card.pdf',
    checkedAt: '2026-11-28', pageOrSection: 'Rewards, benefits and fees',
  },
  'rbl-nova-tnc': {
    id: 'rbl-nova-tnc', sourceType: 'issuer_pdf', issuer: 'RBL Bank',
    title: 'Nova Credit Card terms', url: 'https://webassets.rbl.bank.in/document/credit-cards/tnc-nova-credit-card.pdf',
    checkedAt: '2026-11-28', pageOrSection: 'Rewards, exclusions, milestones and fees',
  },
  'rbl-world-safari-plus-tnc': {
    id: 'rbl-world-safari-plus-tnc', sourceType: 'issuer_pdf', issuer: 'RBL Bank',
    title: 'World Safari Plus Credit Card terms', url: 'https://webassets.rbl.bank.in/document/credit-cards/tnc-world-safari-plus.pdf',
    checkedAt: '2026-11-28', pageOrSection: 'Rewards, exclusions and milestones',
  },
  'rbl-world-safari-plus-page': {
    id: 'rbl-world-safari-plus-page', sourceType: 'issuer_page', issuer: 'RBL Bank',
    title: 'World Safari Plus Credit Card product page', url: 'https://www.rbl.bank.in/personal-banking/cards/credit-cards/world-safari-plus-credit-card',
    checkedAt: '2026-11-28', pageOrSection: 'Reward Point redemption values',
  },
  'rbl-iglobe-tnc': {
    id: 'rbl-iglobe-tnc', sourceType: 'issuer_pdf', issuer: 'RBL Bank',
    title: 'iGlobe Credit Card terms', url: 'https://webassets.rbl.bank.in/document/credit-cards/terms-conditions-iglobe-credit-card.pdf',
    checkedAt: '2026-11-28', pageOrSection: 'Rewards, exclusions, milestones and NRI payment rule',
  },
  'rbl-iglobe-page': {
    id: 'rbl-iglobe-page', sourceType: 'issuer_page', issuer: 'RBL Bank',
    title: 'iGlobe Credit Card product page', url: 'https://www.rbl.bank.in/personal-banking/cards/credit-cards/iglobe-credit-card',
    checkedAt: '2026-11-28', pageOrSection: 'Fees and charges',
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
  'rbl-insignia': {
    priority: 'high', rewardDestination: 'Reward Points',
    fields: [v('transfer_ratio', ['rbl-miles-transfer-programme'], '2026-11-28', '3 Reward Points per partner mile or point across all 12 partners; Insignia redemption-fee exemption checked against MITC.')],
  },
  'rbl-lumiere': {
    priority: 'high', rewardDestination: 'Reward Points',
    fields: [
      v('annual_fee', ['rbl-lumiere-tnc'], '2026-11-28', '₹50,000 plus GST; no numeric waiver terms published.'),
      v('base_rate', ['rbl-lumiere-tnc'], '2026-11-28', '4 RP per ₹200.'),
      v('channel', ['rbl-lumiere-tnc'], '2026-11-28', '20 RP per ₹200 only on purchases through the Lumière portal.'),
      v('point_value', ['rbl-lumiere-tnc'], '2026-11-28', '1 RP = ₹1.'),
      v('exclusions', ['rbl-lumiere-tnc', 'rbl-mitc'], '2026-11-28', 'Product terms do not itemise exclusions; bank-wide MITC rules apply.'),
      v('transfer_ratio', ['rbl-miles-transfer-programme'], '2026-11-28', '1:1 across all 12 partners.'),
    ],
  },
  'rbl-nova': {
    priority: 'high', rewardDestination: 'Reward Points',
    fields: [
      v('annual_fee', ['rbl-nova-tnc'], '2026-11-28', '₹12,500 plus GST.'),
      v('fee_waiver', ['rbl-nova-tnc'], '2026-11-28', '₹10 lakh in a card anniversary year.'),
      v('base_rate', ['rbl-nova-tnc'], '2026-11-28', '4 RP per ₹200.'),
      v('channel', ['rbl-nova-tnc'], '2026-11-28', '12 RP per ₹200 only on eligible Nova portal purchases.'),
      v('cap', ['rbl-nova-tnc'], '2026-11-28', '30,000 accelerated RP per calendar month.'),
      v('cap_period', ['rbl-nova-tnc'], '2026-11-28', 'Calendar month.'),
      v('exclusions', ['rbl-nova-tnc'], '2026-11-28'),
      v('point_value', ['rbl-nova-tnc'], '2026-11-28', '1 RP = ₹1; points expire after 36 months.'),
      v('milestone', ['rbl-nova-tnc'], '2026-11-28', '₹10,000 e-gift card at ₹3 lakh per calendar quarter.'),
      v('transfer_ratio', ['rbl-miles-transfer-programme'], '2026-11-28', '2:1 across all 12 partners.'),
    ],
  },
  'rbl-world-safari-plus': {
    priority: 'high', rewardDestination: 'Reward Points',
    fields: [
      v('annual_fee', ['rbl-mitc'], '2026-11-28', '₹6,000 plus GST.'),
      v('base_rate', ['rbl-world-safari-plus-tnc'], '2026-11-28', '1 RP per ₹100 on other spends.'),
      v('rate:travel', ['rbl-world-safari-plus-tnc'], '2026-11-28', '2 RP per ₹100 on other domestic travel.'),
      v('channel', ['rbl-world-safari-plus-tnc'], '2026-11-28', '5 RP per ₹100 only on eligible RBL Rewards travel bookings.'),
      v('exclusions', ['rbl-world-safari-plus-tnc'], '2026-11-28'),
      v('point_value', ['rbl-world-safari-plus-page'], '2026-11-28', '₹0.10 on redemptions other than flights and hotels.'),
      v('travel_value', ['rbl-world-safari-plus-page'], '2026-11-28', '₹1 on flight and hotel bookings.'),
      v('milestone', ['rbl-world-safari-plus-tnc'], '2026-11-28', 'Club Marriott at ₹7.5 lakh and ₹20,000 voucher at ₹15 lakh per membership year.'),
      v('transfer_ratio', ['rbl-miles-transfer-programme'], '2026-11-28', '3:1 across all 12 partners; ₹99 plus taxes per transfer.'),
      { field: 'rate:international', status: 'unverified', sourceIds: ['rbl-world-safari-plus-tnc'], checkedAt: '2026-11-28', reviewerNote: 'No separate international rate or clear zero-earn rule is published; the base rate is used with a result caveat.' },
    ],
  },
  'rbl-iglobe': {
    priority: 'high', rewardDestination: 'Reward Points',
    fields: [
      v('annual_fee', ['rbl-iglobe-page'], '2026-11-28', '₹3,000 plus GST.'),
      v('base_rate', ['rbl-iglobe-tnc'], '2026-11-28', '5 RP per ₹100 domestically.'),
      v('rate:international', ['rbl-iglobe-tnc'], '2026-11-28', '10 RP per ₹100 internationally.'),
      v('exclusions', ['rbl-iglobe-tnc'], '2026-11-28', 'EMI, cash withdrawals, fees, charges and GST.'),
      v('milestone', ['rbl-iglobe-tnc'], '2026-11-28', '10,000 bonus RP at ₹5 lakh and another 10,000 RP at ₹8 lakh yearly.'),
      v('transfer_ratio', ['rbl-miles-transfer-programme'], '2026-11-28', '4:1 across all 12 partners.'),
      { field: 'point_value', status: 'unverified', sourceIds: ['rbl-iglobe-tnc'], checkedAt: '2026-11-28', reviewerNote: 'RBL does not publish a fixed value; ₹0.25 per RP is a catalogue estimate.' },
    ],
  },
  // No official source URL stored yet: every field stays missing (Unverified).
  'sbi-bpcl': { priority: 'high', rewardDestination: 'Reward points', fields: [] },
};


// The generic field describes only the explicitly named verified partners.
// Scoped fields support partner-specific evidence without upgrading reported rows.
const TRANSFER_PROVENANCE_GROUPS = [
  { cards: ['hdfc-infinia', 'hdfc-infinia-metal', 'hdfc-diners-black', 'hdfc-diners-black-metal', 'hdfc-regalia-gold', 'hdfc-regalia'], partners: hdfcTransferPartners },
  { cards: ['sbi-miles-elite', 'sbi-aurum'], partners: sbiTransferPartners },
  { cards: ['hsbc-premier', 'hsbc-travelone', 'hsbc-visa-platinum'], partners: hsbcTransferPartners },
  { cards: ['indusind-pinnacle', 'indusind-pioneer-heritage', 'indusind-legend'], partners: indusindTransferPartners },
  { cards: ['icici-emeralde-private', 'icici-times-black', 'icici-emeralde', 'icici-sapphiro', 'icici-rubyx', 'icici-coral', 'icici-platinum', 'icici-makemytrip', 'icici-manchester-united', 'icici-diamant'], partners: iciciTransferPartners },
  { cards: ['kotak-white-reserve', 'kotak-zen'], partners: kotakTransferPartners },
  { cards: ['au-zenith', 'au-altura-plus', 'au-vetta', 'au-lit'], partners: auTransferPartners },
  { cards: ['yes-marquee', 'yes-first-exclusive', 'yes-premia', 'yes-prosperity-edge', 'yes-ace', 'yes-first-preferred'], partners: yesTransferPartners },
];
for (const group of TRANSFER_PROVENANCE_GROUPS) {
  for (const cardId of group.cards) {
    const verified = group.partners(cardId).filter(p => p.ratioVerified && p.sourceIds?.length);
    if (!verified.length) continue;
    const old = CARD_PROVENANCE[cardId] ?? { priority: 'standard' as const, fields: [] };
    const sourceIds = [...new Set(verified.flatMap(p => p.sourceIds ?? []))];
    const scoped = verified.map(p => v(`transfer_ratio:${p.program}`, p.sourceIds ?? [], '2026-11-28', p.ratioLabel));
    const ruleSource = cardId === 'hdfc-infinia' || cardId === 'hdfc-infinia-metal' ? 'hdfc-infinia-transfer-terms'
      : cardId === 'hdfc-regalia-gold' ? 'hdfc-regalia-gold-transfer-terms' : undefined;
    if (ruleSource) sourceIds.push(ruleSource);
    CARD_PROVENANCE[cardId] = {
      ...old,
      fields: [
        ...old.fields.filter(f => f.field !== 'transfer_ratio' && !f.field.startsWith('transfer_ratio:')),
        v('transfer_ratio', sourceIds, '2026-11-28', `Verified only for: ${verified.map(p => `${p.program} ${p.ratioLabel}`).join('; ')}. Other listed ratios remain reported and are not used for conversions.`),
        ...scoped,
      ],
    };
  }
}

export function getCardProvenance(cardId: string): CardProvenance | undefined {
  return CARD_PROVENANCE[cardId];
}
