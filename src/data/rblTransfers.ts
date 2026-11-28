import type { RedemptionOption, TransferPartner } from './redemptions';

export const RBL_TRANSFER_SOURCE = 'https://webassets.rbl.bank.in/document/credit-cards/rbl-miles-transfer-programme.pdf';
export const RBL_TRANSFER_CHECKED_AT = '2026-11-28';

export type RblTransferCard = 'rbl-lumiere' | 'rbl-nova' | 'rbl-insignia' | 'rbl-world-safari-plus' | 'rbl-iglobe';

export const RBL_TRANSFER_RATIOS: Record<RblTransferCard, number> = {
  'rbl-lumiere': 1,
  'rbl-nova': 2,
  'rbl-insignia': 3,
  'rbl-world-safari-plus': 3,
  'rbl-iglobe': 4,
};

export const RBL_TRANSFER_PARTNERS = [
  { program: 'Air India Maharaja Club', type: 'airline', currency: 'Maharaja Points', workingDays: 10 },
  { program: 'IndiGo BluChip', type: 'airline', currency: 'BluChips', workingDays: 1 },
  { program: 'AirAsia Rewards', type: 'airline', currency: 'AirAsia points', workingDays: 10 },
  { program: 'Ethiopian ShebaMiles', type: 'airline', currency: 'ShebaMiles', workingDays: 1 },
  { program: 'SpiceJet SpiceClub', type: 'airline', currency: 'SpiceClub points', workingDays: 1 },
  { program: 'Air Arabia Air Rewards', type: 'airline', currency: 'Air Rewards points', workingDays: 1 },
  { program: 'Club ITC', type: 'hotel', currency: 'Club ITC points', workingDays: 10 },
  { program: 'Orchid Rewards', type: 'hotel', currency: 'Orchid Rewards points', workingDays: 1 },
  { program: 'Radisson Rewards', type: 'hotel', currency: 'Radisson Rewards points', workingDays: 1 },
  { program: 'Vietnam Airlines Lotusmiles', type: 'airline', currency: 'Lotusmiles', workingDays: 1 },
  { program: 'Philippine Airlines Mabuhay Miles', type: 'airline', currency: 'Mabuhay Miles', workingDays: 10 },
  { program: 'Qatar Airways Privilege Club', type: 'airline', currency: 'Avios', workingDays: 1 },
] as const;

const SERVICE_STEPS: Record<RblTransferCard, string[]> = {
  'rbl-lumiere': [
    'Open the Miles Transfer module on rblrewards.rbl.bank.in',
    'Alternatively contact selectcircle@rbl.bank.in or +91 93246 60000',
    'Choose a partner and enter card points in the required multiple',
  ],
  'rbl-nova': [
    'Open the Miles Transfer module on rblrewards.rbl.bank.in',
    'Choose a partner and enter card points in the required multiple',
  ],
  'rbl-insignia': [
    'Open the Miles Transfer module on rblrewards.rbl.bank.in',
    'Alternatively contact insignia@rbl.bank.in or +91 22 6232 7777',
    'Choose a partner and enter card points in the required multiple',
  ],
  'rbl-world-safari-plus': [
    'Open the Miles Transfer module on rblrewards.rbl.bank.in',
    'Alternatively call +91 22 6232 7777',
    'Choose a partner and enter card points in the required multiple',
  ],
  'rbl-iglobe': [
    'Open the Miles Transfer module on rblrewards.rbl.bank.in',
    'Choose a partner and enter card points in the required multiple',
  ],
};

export function rblTransferPartners(cardId: RblTransferCard): TransferPartner[] {
  const ratio = RBL_TRANSFER_RATIOS[cardId];
  const fee = cardId === 'rbl-world-safari-plus' ? '₹99 + taxes per transfer request' : undefined;
  return RBL_TRANSFER_PARTNERS.map(partner => ({
    program: partner.program,
    type: partner.type,
    currency: partner.currency,
    unitsPerPoint: 1 / ratio,
    ratioLabel: `${ratio} Reward Points : 1 ${partner.currency}`,
    ratioVerified: true,
    transferMultiple: ratio,
    maxTransferPointsPerRequest: 50000,
    maxTransferRequestsPerMonth: 2,
    fee,
    note: `Transfer may take up to ${partner.workingDays} working ${partner.workingDays === 1 ? 'day' : 'days'}. No minimum, but use multiples of ${ratio} Reward Points. Maximum 50,000 Reward Points per request and 2 requests per cardholder per month. Primary cardmember only; the card and partner account names must match. Transfers are final. Failed transfers are re-credited in 24 to 48 working hours.`,
  }));
}

export function rblTransferOption(base: RedemptionOption, cardId: RblTransferCard): RedemptionOption {
  const ratio = RBL_TRANSFER_RATIOS[cardId];
  const fee = cardId === 'rbl-world-safari-plus' ? '₹99 + taxes per transfer request' : undefined;
  return {
    ...base,
    description: `Transfer to 12 airline and hotel partners at ${ratio} Reward Points per partner mile or point.`,
    sourceUrl: RBL_TRANSFER_SOURCE,
    sourceLabel: 'RBL Miles Transfer Programme',
    lastVerified: RBL_TRANSFER_CHECKED_AT,
    transferRatio: `${ratio}:1 (Reward Points:partner mile or point)`,
    transferRatioNumeric: 1 / ratio,
    transferMultiple: ratio,
    maxTransferPointsPerRequest: 50000,
    maxTransferRequestsPerMonth: 2,
    redemptionFee: fee,
    pointCurrency: 'Reward Points',
    transferPartners: rblTransferPartners(cardId),
    conditions: [
      `No minimum transfer, but points must be in multiples of ${ratio}.`,
      'Maximum 50,000 Reward Points per request and 2 requests per cardholder per month.',
      'Primary cardmember only. The account must be active with no overdue amount, and names on the card and partner account must match.',
      'Transfers are final and irreversible. Failed transfers are re-credited in 24 to 48 working hours.',
      ...(fee ? [fee] : []),
      'RBL may change transfer ratios without notice.',
    ],
    warningNote: 'Transfer ratios are official. Rupee values are estimates only, never official partner values, and depend on the award, availability, fees and taxes. Confirm the ratio in RBL Rewards before transferring.',
    warning: undefined,
    tip: 'Check the partner award and its taxes before making an irreversible transfer.',
    steps: SERVICE_STEPS[cardId],
  };
}
