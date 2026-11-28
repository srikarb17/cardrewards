import type { RedemptionOption, TransferPartner } from './redemptions';
import { transferSource, verifiedPartner, transferOption, TRANSFER_ESTIMATE_NOTE } from './transferSupport';

export const YES_TRANSFER_SOURCES = {
  'yes-air-india': transferSource('yes-air-india','YES Bank / Air India','Air India YES Bank transfer terms','https://www.airindia.com/fr/en/maharaja-club/partner-offers/yes-bank-credit-cards.html'),
};
export const YES_TRANSFER_CARDS = ['yes-marquee','yes-first-exclusive','yes-premia','yes-prosperity-edge','yes-ace','yes-first-preferred'];
export function yesTransferPartners(cardId: string): TransferPartner[] {
  if (!YES_TRANSFER_CARDS.includes(cardId)) return [];
  return [verifiedPartner('Air India Maharaja Club','airline','Maharaja Points',10,['yes-air-india'], { firstTransferMinPoints: 2000, processingDays: 7, processingDayType: 'working', irreversible: true, note: 'First conversion needs at least 2,000 card points. Credited within 7 working days; irreversible. Poor-value 10:1 ratio versus the catalogue in most cases.' })];
}
export function yesTransferOption(base: RedemptionOption, cardId: string): RedemptionOption | undefined {
  return transferOption(base, yesTransferPartners(cardId), {
    method: 'Transfer to Air India Maharaja Club', sourceUrl: YES_TRANSFER_SOURCES['yes-air-india'].url, sourceLabel: 'Air India YES Bank transfer terms',
    valuePerPoint: 0.1, estimatedVpp: 0.1,
    conditions: ['First conversion requires at least 2,000 card points; this is not stated as a minimum for every subsequent transfer.', 'Credited within 7 working days; irreversible.', 'Poor-value 10:1 ratio. Compare the award saving with catalogue redemption before transferring.', 'RESERV maps to FIRST Exclusive, ELITE+ to Premia, SELECT to Prosperity Edge and ACE to yes-ace.', 'PaisaSave is not listed for transfer.'],
    warningNote: `Poor-value 10:1 ratio in most cases. ${TRANSFER_ESTIMATE_NOTE}`,
  });
}
