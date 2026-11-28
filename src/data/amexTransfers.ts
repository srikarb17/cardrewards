import type { RedemptionOption, TransferPartner } from './redemptions';
import { reportedPartner, transferOption, TRANSFER_ESTIMATE_NOTE } from './transferSupport';

const REPORTED: [string,TransferPartner['type'],string,string][] = [
  ['Marriott Bonvoy','hotel','Bonvoy points','1:1'],
  ['Singapore Airlines KrisFlyer','airline','KrisFlyer miles','2:1'],
  ['British Airways Club','airline','Avios','2:1'],
  ['Qatar Airways Privilege Club','airline','Avios','2:1'],
  ['Cathay Asia Miles','airline','Asia Miles','2:1'],
  ['Air India Maharaja Club','airline','Maharaja Points','2:1'],
  ['Virgin Atlantic Flying Club','airline','Virgin Points','800 MR = 640 points'],
  ['Hilton Honors','hotel','Hilton Honors points','1,000 MR = 1,500 points'],
];
export const AMEX_TRANSFER_CARDS = ['amex-platinum-charge','amex-plat-reserve','amex-platinum-travel','amex-mrcc','amex-gold','amex-smartearn'];
export function amexTransferPartners(cardId: string): TransferPartner[] {
  if (!AMEX_TRANSFER_CARDS.includes(cardId)) return [];
  return REPORTED.map(([name,type,currency,ratio]) => reportedPartner(name,type,currency,ratio, { irreversible: true, note: `The India transfer table is behind login. Confirm in your Amex account; transfers only to an account in your own name and irreversible.${name.includes('Virgin') || name.includes('Hilton') ? ' Reported ratio changed in August 2026.' : ''}` }));
}
export function amexTransferOption(base: RedemptionOption, cardId: string): RedemptionOption | undefined {
  return transferOption(base, amexTransferPartners(cardId), {
    sourceUrl: 'https://www.americanexpress.com/in/rewards/membership-rewards/', sourceLabel: 'Amex Membership Rewards (ratio table behind login)',
    pointCurrency: 'Membership Rewards points',
    description: 'All listed Amex India ratios are reported, not officially confirmed from a publicly accessible transfer table. No partner conversion is calculated.',
    conditions: ['All ratios are reported because Amex India publishes the transfer table only behind login.', 'Hilton: reported 1,000 MR = 1,500 points; Virgin Atlantic: reported 800 MR = 640 points, changed August 2026.', 'Transfers only to your own loyalty account; irreversible.', 'Flying Blue is not in the checked 2026 partner list.'],
    warningNote: `Ratios need official verification. ${TRANSFER_ESTIMATE_NOTE}`,
    steps: ['Sign in to Amex India Membership Rewards', 'Open the transfer table and confirm the current ratio', 'Check award availability before transferring'],
  });
}
