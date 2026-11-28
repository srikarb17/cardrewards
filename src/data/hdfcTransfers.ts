import type { RedemptionOption, TransferPartner } from './redemptions';
import { transferSource, verifiedPartner, reportedPartner, transferOption } from './transferSupport';

export const HDFC_TRANSFER_SOURCES = {
  'hdfc-redemption-form': transferSource('hdfc-redemption-form', 'HDFC Bank', 'HDFC rewards redemption form', 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/claim-rewards/rewards-redemption-form.pdf', 'issuer_pdf'),
  'hdfc-air-india': transferSource('hdfc-air-india', 'HDFC Bank / Air India', 'Air India HDFC transfer ratios', 'https://www.airindia.com/in/en/maharaja-club/partner-offers/hdfc-bank-credit-cards.html'),
  'hdfc-cathay': transferSource('hdfc-cathay', 'HDFC Bank / Cathay', 'Cathay HDFC transfer ratios', 'https://www.cathaypacific.com/cx/en_AE/our-partners/hdfc-bank.html'),
  'hdfc-accor': transferSource('hdfc-accor', 'HDFC Bank / Accor', 'Accor HDFC transfer conditions', 'https://all.accor.com/loyalty-program/partners/conditions/hdfc/index.en.shtml'),
  'hdfc-turkish': transferSource('hdfc-turkish', 'HDFC Bank / Turkish Airlines', 'Turkish Airlines HDFC transfer ratios', 'https://www.turkishairlines.com/es-es/miles-and-smiles/program-partners/finance/hdfc-bank'),
  'hdfc-infinia-transfer-terms': transferSource('hdfc-infinia-transfer-terms', 'HDFC Bank', 'Infinia rewards programme terms', 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/infinia-credit-card/rewards-points-program-terms-and-conditions.pdf', 'rewards_terms'),
  'hdfc-regalia-gold-transfer-terms': transferSource('hdfc-regalia-gold-transfer-terms', 'HDFC Bank', 'Regalia Gold rewards programme terms', 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/regalia-gold-credit-card/rewards-points-program-terms-and-conditions.pdf', 'rewards_terms'),
};
const PREMIUM = ['hdfc-infinia', 'hdfc-infinia-metal', 'hdfc-diners-black', 'hdfc-diners-black-metal'];
const REPORTED: [string, TransferPartner['type'], string, string, string][] = [
  ['Air Canada Aeroplan', 'airline', 'Aeroplan points', '2:1', '3:1'],
  ['AirAsia Rewards', 'airline', 'AirAsia points', '1:1', '2:1'],
  ['British Airways Club', 'airline', 'Avios', '2:1', '3:1'],
  ['Etihad Guest', 'airline', 'Etihad Guest miles', '2:1', '3:1'],
  ['Finnair Plus', 'airline', 'Avios', '1:1', '2:1'],
  ['Flying Blue', 'airline', 'Flying Blue Miles', '1:1', '2:1'],
  ['Avianca LifeMiles', 'airline', 'LifeMiles', '2:1', '2:1'],
  ['Vietnam Airlines Lotusmiles', 'airline', 'Lotusmiles', '1:1', '2:1'],
  ['United MileagePlus', 'airline', 'MileagePlus miles', '2:1', '2:1'],
  ['Qatar Airways Privilege Club', 'airline', 'Avios', '2:1', '3:1'],
  ['Thai Royal Orchid Plus', 'airline', 'Royal Orchid Plus miles', '2:1', '3:1'],
  ['SpiceJet SpiceClub', 'airline', 'SpiceClub points', '1:1', '2:1'],
  ['IHG One Rewards', 'hotel', 'IHG One Rewards points', '1:1', '2:1'],
  ['Club ITC', 'hotel', 'Club ITC points', '2:1', '2:1'],
  ['Marriott Bonvoy', 'hotel', 'Bonvoy points', '2:1', '3:1'],
  ['Radisson Rewards', 'hotel', 'Radisson Rewards points', '1:1', '2:1'],
  ['Wyndham Rewards', 'hotel', 'Wyndham Rewards points', '1:1', '2:1'],
];
export function hdfcTransferPartners(cardId: string): TransferPartner[] {
  const premium = PREMIUM.includes(cardId);
  const gold = cardId === 'hdfc-regalia-gold';
  const fee = premium || cardId === 'hdfc-diners-bizblack' ? 'Handling fee waived' : '₹99 + tax per redemption';
  const rules: Partial<TransferPartner> = { minTransferPoints: 100, transferMultiple: 100, fee };
  if (cardId === 'hdfc-infinia' || cardId === 'hdfc-infinia-metal') {
    Object.assign(rules, { capPoints: 150000, capPeriod: 'monthly', note: 'Shared 1,50,000 RP per calendar month across SmartBuy flights, hotels and miles transfers. This is not a separate transfer allowance. Confirm the remaining allowance.' });
  }
  if (gold) Object.assign(rules, { capPoints: 50000, capPeriod: 'monthly', note: 'Miles transfers capped at 50,000 RP per month.' });
  if (cardId === 'hdfc-regalia') return [verifiedPartner('Singapore Airlines KrisFlyer', 'airline', 'KrisFlyer miles', 2, ['hdfc-redemption-form'], rules)];
  if (['hdfc-diners-privilege', 'hdfc-diners-bizblack'].includes(cardId)) {
    return [reportedPartner('Singapore Airlines KrisFlyer', 'airline', 'KrisFlyer miles', 'ratio unavailable', { ...rules, note: 'No official ratio found. Confirm in SmartBuy before transferring.' })];
  }
  if (!premium && !gold) return [];
  return [
    premium ? verifiedPartner('Singapore Airlines KrisFlyer', 'airline', 'KrisFlyer miles', 1, ['hdfc-redemption-form'], rules)
      : reportedPartner('Singapore Airlines KrisFlyer', 'airline', 'KrisFlyer miles', '2:1', rules),
    verifiedPartner('Air India Maharaja Club', 'airline', 'Maharaja Points', gold ? 3 : 2, ['hdfc-air-india'], rules),
    verifiedPartner('Cathay Asia Miles', 'airline', 'Asia Miles', gold ? 3 : 2, ['hdfc-cathay'], rules),
    verifiedPartner('ALL Accor', 'hotel', 'ALL Reward points', 2, ['hdfc-accor'], rules),
    verifiedPartner('Turkish Miles&Smiles', 'airline', 'Miles&Smiles miles', 2, ['hdfc-turkish'], rules),
    ...REPORTED.map(([name, type, currency, premiumRatio, goldRatio]) => reportedPartner(name, type, currency, gold ? goldRatio : premiumRatio, rules)),
  ];
}
export function hdfcTransferOption(base: RedemptionOption, cardId: string): RedemptionOption | undefined {
  const partners = hdfcTransferPartners(cardId);
  const infinia = ['hdfc-infinia', 'hdfc-infinia-metal'].includes(cardId);
  const gold = cardId === 'hdfc-regalia-gold';
  return transferOption(base, partners, {
    sourceUrl: HDFC_TRANSFER_SOURCES['hdfc-redemption-form'].url, sourceLabel: 'HDFC redemption form and official partner terms',
    minTransferPoints: 100, transferMultiple: 100,
    transferCapPoints: infinia ? 150000 : gold ? 50000 : undefined,
    transferCapPeriod: infinia || gold ? 'monthly' : undefined,
    redemptionFee: partners[0]?.fee,
    conditions: ['Minimum 100 points in multiples of 100.', ...(infinia ? ['Shared 1,50,000 RP calendar-month allowance across SmartBuy flights, hotels and miles transfer. Confirm remaining allowance.'] : []), ...(gold ? ['Miles transfer cap: 50,000 RP per month.'] : []), 'The ₹99 + tax handling fee is waived for Infinia, Infinia Metal, Diners Black, Diners Black Metal, Biz Black, PhonePe Ultimo and PhonePe Uno. This fee waiver does not establish transfer eligibility for other cards.', 'Only ratios from the official redemption form or partner programme pages are verified; SmartBuy login-only ratios remain reported.'],
    steps: ['Open HDFC SmartBuy or NetBanking rewards', 'Choose the partner and enter your loyalty ID', 'Check the live ratio and remaining monthly allowance before confirming'],
  });
}
