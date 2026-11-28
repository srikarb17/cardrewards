import type { RedemptionOption, TransferPartner } from './redemptions';
import { transferSource, verifiedPartner, transferOption, TRANSFER_ESTIMATE_NOTE } from './transferSupport';

export const KOTAK_TRANSFER_SOURCES = {
  'kotak-accor': transferSource('kotak-accor','Kotak Mahindra Bank / Accor','Accor Kotak credit card transfer conditions','https://all.accor.com/a/en/loyalty-program/partners/credit-card-rewards/kotak.html'),
};
export function kotakTransferPartners(cardId: string): TransferPartner[] {
  if (!['kotak-white-reserve','kotak-zen'].includes(cardId)) return [];
  return [verifiedPartner('ALL Accor','hotel','ALL Reward points',cardId === 'kotak-white-reserve' ? 2 : 12,['kotak-accor'], { note: cardId === 'kotak-zen' ? 'Poor-value 12:1 ratio. Compare the actual hotel saving with other redemptions before transferring.' : 'Accor is the only verified partner listed for this card.' })];
}
export function kotakTransferOption(base: RedemptionOption, cardId: string): RedemptionOption | undefined {
  return transferOption(base, kotakTransferPartners(cardId), {
    method: 'Transfer to ALL Accor', sourceUrl: KOTAK_TRANSFER_SOURCES['kotak-accor'].url, sourceLabel: 'Accor Kotak transfer conditions',
    valuePerPoint: cardId === 'kotak-zen' ? 1 / 12 : 0.5, estimatedVpp: cardId === 'kotak-zen' ? 1 / 12 : 0.5,
    conditions: ['Accor is the only partner listed for White Reserve and Zen.', 'Kotak Air Miles are earned only on Air+ and Solitaire, neither of which is in this catalogue.', ...(cardId === 'kotak-zen' ? ['Poor-value 12:1 ratio; compare the actual hotel saving before transferring.'] : [])],
    warningNote: `${cardId === 'kotak-zen' ? 'Poor-value 12:1 ratio. ' : ''}${TRANSFER_ESTIMATE_NOTE}`,
  });
}
