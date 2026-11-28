import type { RedemptionOption, TransferPartner } from './redemptions';
import { transferSource, verifiedPartner, reportedPartner, transferOption } from './transferSupport';

export const INDUSIND_TRANSFER_SOURCES = {
  'indusind-air-india': transferSource('indusind-air-india','IndusInd Bank / Air India','Air India IndusInd transfer ratios','https://www.airindia.com/fr/en/maharaja-club/partner-offers/indusind-bank-credit-cards.html'),
  'indusind-air-india-terms': transferSource('indusind-air-india-terms','IndusInd Bank','IndusInd Air India transfer terms','https://www.indusind.bank.in/in/en/personal/air-india-tnc.html','rewards_terms'),
  'indusind-air-india-redemption': transferSource('indusind-air-india-redemption','IndusInd Bank','IndusInd Maharaja redemption schedule','https://www.indusind.bank.in/in/en/personal/redemption-on-airlines-maharaja-points100x100.html','issuer_page'),
  'indusind-krisflyer-redemption': transferSource('indusind-krisflyer-redemption','IndusInd Bank','IndusInd KrisFlyer redemption terms','https://www.indusind.bank.in/in/en/personal/krisflyer-redemption-on-airlines-200x100.html','issuer_page'),
  'indusind-heritage-transfers': transferSource('indusind-heritage-transfers','IndusInd Bank','Pioneer Heritage transfer benefits','https://www.indusind.bank.in/pioneer/personal-banking/cards/pioneer-heritage-credit-card.html','issuer_page'),
};
const KRISFLYER: Record<string,string> = { 'indusind-pinnacle':'2:1','indusind-legend':'4:1','indusind-nexxt':'4:1','indusind-tiger':'4:1','indusind-platinum-aura':'4:1' };
export function indusindTransferPartners(cardId: string): TransferPartner[] {
  const airRules: Partial<TransferPartner> = { minTransferPoints: 500, transferMultiple: 100, capPoints: 25000, capPeriod: 'monthly', processingDays: 4, processingDayType: 'working', irreversible: true, note: 'Maximum 25,000 RP per calendar month. About 4 working days; irreversible.' };
  const krisRules: Partial<TransferPartner> = { minTransferPoints: 500, transferMultiple: 100, capPoints: 10000, capPeriod: 'monthly', note: 'Maximum 10,000 RP per calendar month.' };
  const partners: TransferPartner[] = [];
  if (['indusind-pinnacle','indusind-pioneer-heritage','indusind-legend'].includes(cardId)) partners.push(verifiedPartner('Air India Maharaja Club','airline','Maharaja Points',cardId === 'indusind-legend' ? 4 : 2,['indusind-air-india','indusind-air-india-terms'],airRules));
  if (cardId === 'indusind-tiger') partners.push(reportedPartner('Air India Maharaja Club','airline','Maharaja Points','1:1 or 2:1 (conflicting official pages)', { ...airRules, note: 'Official Air India and IndusInd pages conflict: one lists 1:1, another 2:1. No conversion is calculated. Minimum 500 RP in multiples of 100; max 25,000 RP per calendar month; about 4 working days; irreversible.' }));
  if (cardId === 'indusind-pioneer-heritage') partners.push(verifiedPartner('Singapore Airlines KrisFlyer','airline','KrisFlyer miles',2,['indusind-krisflyer-redemption','indusind-heritage-transfers'],krisRules));
  else if (KRISFLYER[cardId]) partners.push(reportedPartner('Singapore Airlines KrisFlyer','airline','KrisFlyer miles',KRISFLYER[cardId],krisRules));
  return partners;
}
export function indusindTransferOption(base: RedemptionOption, cardId: string): RedemptionOption | undefined {
  return transferOption(base, indusindTransferPartners(cardId), {
    sourceUrl: INDUSIND_TRANSFER_SOURCES['indusind-air-india'].url, sourceLabel: 'Official IndusInd and Air India programme pages',
    minTransferPoints: 500, transferMultiple: 100,
    conditions: ['Minimum 500 RP in multiples of 100.', 'Air India: max 25,000 RP per calendar month; about 4 working days; irreversible.', 'KrisFlyer: max 10,000 RP per calendar month.', 'Tiger Air India ratios conflict across official pages and stay reported.', 'InterMiles ended 21 January 2025; Club Vistara ended 31 October 2024. Neither is listed as a current transfer partner.'],
  });
}
