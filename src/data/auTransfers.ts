import type { RedemptionOption, TransferPartner } from './redemptions';
import { transferSource, verifiedPartner, reportedPartner, transferOption } from './transferSupport';

export const AU_TRANSFER_SOURCES = {
  'au-air-india': transferSource('au-air-india','AU Small Finance Bank / Air India','Air India AU credit card transfer terms','https://www.airindia.com/fr/en/maharaja-club/partner-offers/au-small-finance-bank-credit-cards.html'),
};
export const AU_TRANSFER_CARDS = ['au-zenith','au-altura-plus','au-vetta','au-lit','au-xcite-ace'];
export function auTransferPartners(cardId: string): TransferPartner[] {
  const rules: Partial<TransferPartner> = { processingDays: 7, processingDayType: 'working', irreversible: true, note: 'Credited within 7 working days; irreversible.' };
  if (cardId === 'au-xcite-ace') return [reportedPartner('Air India Maharaja Club','airline','Maharaja Points','6:1', { processingDays: 7, processingDayType: 'working', irreversible: true, note: 'The official page lists AU Bank Xcite, not Xcite Ace. Variant eligibility and ratio need confirmation. Credited within 7 working days; irreversible.' })];
  if (!AU_TRANSFER_CARDS.includes(cardId)) return [];
  return [verifiedPartner('Air India Maharaja Club','airline','Maharaja Points',cardId === 'au-zenith' ? 1.5 : 6,['au-air-india'],rules)];
}
export function auTransferOption(base: RedemptionOption, cardId: string): RedemptionOption | undefined {
  return transferOption(base, auTransferPartners(cardId), {
    method: 'Transfer to Air India Maharaja Club', sourceUrl: AU_TRANSFER_SOURCES['au-air-india'].url, sourceLabel: 'Air India AU transfer terms',
    valuePerPoint: cardId === 'au-zenith' ? 1 / 1.5 : 1 / 6, estimatedVpp: cardId === 'au-zenith' ? 1 / 1.5 : 1 / 6,
    conditions: ['Credited within 7 working days; irreversible.', 'Zenith+ uses 1.5 RP per Maharaja Point. Altura Plus, Vetta and LIT use 6:1.', 'Xcite Ace is reported only because the source names Xcite without confirming the Ace variant.', 'Altura and ixigo are not listed for transfer.'],
  });
}
