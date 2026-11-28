import type { RedemptionOption, TransferPartner } from './redemptions';
import { transferSource, verifiedPartner, transferOption, TRANSFER_ESTIMATE_NOTE } from './transferSupport';

export const ICICI_TRANSFER_SOURCES = {
  'icici-air-india': transferSource('icici-air-india','ICICI Bank / Air India','Air India ICICI transfer ratios','https://airindia.com/in/en/maharaja-club/partner-offers/icici.html'),
  'icici-air-india-times-black': transferSource('icici-air-india-times-black','ICICI Bank / Air India','Air India ICICI Times Black ratio (Japanese locale)','https://www.airindia.com/jp/ja/maharaja-club/partner-offers/icici.html'),
};
export const ICICI_TRANSFER_CARDS = ['icici-emeralde-private','icici-times-black','icici-emeralde','icici-sapphiro','icici-rubyx','icici-coral','icici-platinum','icici-makemytrip','icici-manchester-united','icici-diamant'];
export function iciciTransferPartners(cardId: string): TransferPartner[] {
  if (!ICICI_TRANSFER_CARDS.includes(cardId)) return [];
  const premium = ['icici-emeralde-private','icici-times-black'].includes(cardId);
  return [verifiedPartner('Air India Maharaja Club','airline','Maharaja Points',premium ? 1 : 6,[cardId === 'icici-times-black' ? 'icici-air-india-times-black' : 'icici-air-india'], { minTransferPoints: premium ? undefined : 2000, processingDays: 5, processingDayType: 'working', note: `Credited within 5 working days. Air India is ICICI's only transfer partner.${premium ? '' : ' Poor value in most cases versus the ₹0.25 per point catalogue rate; compare the actual award.'}` })];
}
export function iciciTransferOption(base: RedemptionOption, cardId: string): RedemptionOption | undefined {
  const premium = ['icici-emeralde-private','icici-times-black'].includes(cardId);
  const source = ICICI_TRANSFER_SOURCES[cardId === 'icici-times-black' ? 'icici-air-india-times-black' : 'icici-air-india'];
  return transferOption(base, iciciTransferPartners(cardId), {
    method: 'Transfer to Air India Maharaja Club',
    sourceUrl: source.url, sourceLabel: source.title,
    valuePerPoint: premium ? 0.5 : 1 / 6, estimatedVpp: premium ? 0.5 : 1 / 6,
    minTransferPoints: premium ? undefined : 2000,
    transferRatio: premium ? '1:1 (Reward Points:Maharaja Points)' : '6:1 (Reward Points:Maharaja Points)',
    transferRatioNumeric: premium ? 1 : 1 / 6,
    conditions: ['Air India is the only ICICI transfer partner.', 'Credited within 5 working days.', ...(premium ? [] : ['Minimum 2,000 card points.', 'Poor value in most cases versus ₹0.25 per point in the catalogue. An award must return more than ₹1.50 per Maharaja Point to beat that rate.'])],
    warningNote: `${premium ? '' : 'Poor value in most cases versus the ₹0.25 catalogue rate. '}${TRANSFER_ESTIMATE_NOTE}`,
  });
}
