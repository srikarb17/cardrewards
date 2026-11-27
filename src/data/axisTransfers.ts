import type { RedemptionOption, TransferPartner } from './redemptions';

export const AXIS_TRANSFER_SOURCE = 'https://traveledge.axis.bank.in/travel/common/termsandcondition';
export const AXIS_PARTNER_GROUPS = {
  A: ['ALL Accor', 'Aeroplan', 'Flying Blue', 'Air India Maharaja Club', 'British Airways Club', 'Cathay', 'Ethiopian', 'Etihad Guest', 'Finnair Plus', 'JAL', 'Qantas', 'Qatar Privilege Club', 'Singapore KrisFlyer', 'Royal Orchid Plus', 'Turkish', 'United MileagePlus', 'Lotusmiles', 'Wyndham'],
  B: ['Air Asia', 'Hilton Honors', 'IHG One Rewards', 'IndiGo BluChip', 'Miles & More', 'Orchid Rewards', 'Postcard Sunshine Club', 'Radisson Rewards', 'SpiceJet'],
} as const;

type Schedule = 'atlas' | 'premium' | 'horizon';
const REDUCED = new Set(['ALL Accor', 'British Airways Club', 'Cathay', 'Finnair Plus', 'IndiGo BluChip', 'Qatar Privilege Club', 'Lotusmiles']);
const ATLAS_ONE_TO_ONE = new Set(['Miles & More', 'Orchid Rewards', 'Radisson Rewards']);
const HOTELS = new Set(['ALL Accor', 'Wyndham', 'Hilton Honors', 'IHG One Rewards', 'Orchid Rewards', 'Postcard Sunshine Club', 'Radisson Rewards']);
const CURRENCIES: Record<string, string> = {
  'ALL Accor': 'ALL Reward points', Aeroplan: 'Aeroplan points', 'Flying Blue': 'Flying Blue Miles',
  'Air India Maharaja Club': 'Maharaja Points', 'British Airways Club': 'Avios', Cathay: 'Asia Miles',
  Ethiopian: 'ShebaMiles', 'Etihad Guest': 'Etihad Guest miles', 'Finnair Plus': 'Avios', JAL: 'JAL miles',
  Qantas: 'Qantas Points', 'Qatar Privilege Club': 'Avios', 'Singapore KrisFlyer': 'KrisFlyer miles',
  'Royal Orchid Plus': 'Royal Orchid Plus miles', Turkish: 'Miles&Smiles miles', 'United MileagePlus': 'MileagePlus miles',
  Lotusmiles: 'Lotusmiles', Wyndham: 'Wyndham Rewards points', 'Air Asia': 'AirAsia points',
  'Hilton Honors': 'Hilton Honors points', 'IHG One Rewards': 'IHG One Rewards points', 'IndiGo BluChip': 'BluChips',
  'Miles & More': 'Miles & More miles', 'Orchid Rewards': 'Orchid Rewards points',
  'Postcard Sunshine Club': 'Sunshine points', 'Radisson Rewards': 'Radisson Rewards points', SpiceJet: 'SpiceClub points',
};

export function axisTransferPartners(schedule: Schedule): TransferPartner[] {
  const pointCurrency = schedule === 'premium' ? 'EDGE RP' : 'EDGE Miles';
  return (['A', 'B'] as const).flatMap(group => AXIS_PARTNER_GROUPS[group].map(program => {
    const reduced = REDUCED.has(program);
    const unitsPerPoint = schedule === 'premium' ? (reduced ? 0.2 : 0.4)
      : schedule === 'horizon' ? (reduced ? 0.5 : 1)
      : ATLAS_ONE_TO_ONE.has(program) ? 1 : reduced ? 0.5 : 2;
    const ratio = schedule === 'premium' ? (reduced ? '5:1' : '5:2')
      : unitsPerPoint === 0.5 ? '2:1' : unitsPerPoint === 1 ? '1:1' : '1:2';
    const capPoints = schedule === 'atlas' ? (group === 'A' ? 30000 : 120000) : (group === 'A' ? 100000 : 400000);
    const intro = schedule === 'atlas' ? '1:2' : schedule === 'premium' ? '5:2' : '1:1';
    return {
      program, type: HOTELS.has(program) ? 'hotel' as const : 'airline' as const,
      currency: CURRENCIES[program], unitsPerPoint, ratioLabel: `${ratio} (${pointCurrency}:partner)`,
      ratioVerified: true, capPoints, capPeriod: 'yearly' as const, group,
      note: `Group ${group}: shared annual cap of ${capPoints.toLocaleString('en-IN')} ${pointCurrency} per customer ID, not a separate allowance per partner.${program === 'IndiGo BluChip' ? ` Introductory ${intro} offer is listed; conversion uses the standard ratio. Confirm offer eligibility and validity before transferring.` : ''}`,
    };
  }));
}

export function axisTransferOption(base: RedemptionOption, schedule: Schedule): RedemptionOption {
  const premium = schedule === 'premium';
  const atlas = schedule === 'atlas';
  const ratios = premium ? '5:2 most partners; 5:1 Accor, BA, Cathay, Finnair, IndiGo, Qatar and Lotusmiles'
    : atlas ? '1:2 most partners; 2:1 Accor, BA, Cathay, Finnair, IndiGo, Qatar and Lotusmiles; 1:1 Miles & More, Orchid Rewards and Radisson'
    : '1:1 most partners; 2:1 Accor, BA, Cathay, Finnair, IndiGo, Qatar and Lotusmiles';
  const cap = atlas ? '1,50,000 total, 30,000 Group A and 1,20,000 Group B' : '5,00,000 total, 1,00,000 Group A and 4,00,000 Group B';
  return {
    ...base, description: `Transfer to current Axis airline and hotel partners. ${ratios}.`,
    sourceUrl: AXIS_TRANSFER_SOURCE, sourceLabel: 'Axis Travel EDGE transfer terms',
    transferRatio: ratios, transferRatioNumeric: premium ? 0.4 : atlas ? 2 : 1,
    transferCapPoints: atlas ? 150000 : 500000, transferCapPeriod: 'yearly',
    pointCurrency: premium ? 'EDGE Reward Points' : 'EDGE Miles',
    transferPartners: axisTransferPartners(schedule),
    conditions: [
      `${cap} card points or miles per year per customer ID. Group allowances are shared across partners.`,
      `Group A: ${AXIS_PARTNER_GROUPS.A.join(', ')}.`,
      `Group B: ${AXIS_PARTNER_GROUPS.B.join(', ')}.`,
      'IndiGo introductory ratios are conditional offers; standard ratios are used for conversions.',
      'Club ITC and Marriott are not current transfer partners.',
    ],
    warningNote: 'Transfer ratios are officially sourced. Rupee values remain estimates and depend on the award, availability and taxes. Confirm remaining shared allowances and introductory-offer eligibility before transferring.',
    warning: undefined, tip: 'Compare the partner currency, award requirements and remaining shared transfer allowance before transferring.',
  };
}