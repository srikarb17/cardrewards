import type { RedemptionOption, TransferPartner } from './redemptions';
import { transferSource, verifiedPartner, reportedPartner, transferOption, TRANSFER_ESTIMATE_NOTE } from './transferSupport';

export const SBI_TRANSFER_SOURCES = {
  'sbi-miles-transfer-terms': transferSource('sbi-miles-transfer-terms', 'SBI Card', 'SBI Miles rewards programme terms (undated)', 'https://www.sbicard.com/sbi-card-en/assets/docs/pdf/tnc/rewards-program-TnC-miles.pdf', 'rewards_terms'),
  'sbi-aurum-air-india': transferSource('sbi-aurum-air-india', 'SBI Card / Air India', 'Air India SBI Aurum transfer terms', 'https://www.airindia.com/in/en/maharaja-club/partner-offers/sbi-aurum.html'),
};
const MILES: [string, TransferPartner['type'], string, number][] = [
  ['Air Arabia Air Rewards','airline','Air Rewards points',2], ['AirAsia Rewards','airline','AirAsia points',1],
  ['Air Canada Aeroplan','airline','Aeroplan points',1], ['Air India Maharaja Club','airline','Maharaja Points',1],
  ['British Airways Club','airline','Avios',1], ['Cathay Asia Miles','airline','Asia Miles',1],
  ['Emirates Skywards','airline','Skywards miles',2], ['Ethiopian ShebaMiles','airline','ShebaMiles',2],
  ['Japan Airlines JAL','airline','JAL miles',2], ['Saudia AlFursan','airline','AlFursan miles',2],
  ['SpiceJet SpiceClub','airline','SpiceClub points',1], ['Thai Royal Orchid Plus','airline','Royal Orchid Plus miles',1],
  ['Turkish Miles&Smiles','airline','Miles&Smiles miles',2], ['United MileagePlus','airline','MileagePlus miles',2],
  ['Qantas Frequent Flyer','airline','Qantas Points',1], ['Vietnam Airlines Lotusmiles','airline','Lotusmiles',1],
  ['ALL Accor','hotel','ALL Reward points',2], ['IHG One Rewards','hotel','IHG One Rewards points',1],
  ['Club ITC','hotel','Club ITC points',2], ['Jumeirah One','hotel','Jumeirah One points',2],
  ['Orchid Rewards','hotel','Orchid Rewards points',1], ['Wyndham Rewards','hotel','Wyndham Rewards points',1],
  ['Shangri-La Circle','hotel','Shangri-La Circle points',6], ['Radisson Rewards','hotel','Radisson Rewards points',1],
];
export function sbiTransferPartners(cardId: string): TransferPartner[] {
  if (cardId === 'sbi-miles-elite') return MILES.map(([name,type,currency,ratio]) => ({ ...verifiedPartner(name,type,currency,ratio,['sbi-miles-transfer-terms'], { processingDays: 21, processingDayType: 'calendar', note: 'Transfers processed within up to 21 days.' }), ratioLabel: `${ratio}:1 (Travel Credits:partner units)` }));
  if (cardId !== 'sbi-aurum') return [];
  return [
    verifiedPartner('Air India Maharaja Club','airline','Maharaja Points',5,['sbi-aurum-air-india'], { minTransferPoints: 500, processingDays: 3, processingDayType: 'calendar', note: 'Credited in up to 3 days. A 5:1 transfer usually returns less than the ₹0.25 per Aurum point catalogue value.' }),
    reportedPartner('Qatar Airways Privilege Club','airline','Avios','5:1'),
    reportedPartner('Club ITC','hotel','Club ITC points','5:1'),
    reportedPartner('AirAsia Rewards','airline','AirAsia points','4:1'),
  ];
}
export function sbiTransferOption(base: RedemptionOption, cardId: string): RedemptionOption | undefined {
  const miles = cardId === 'sbi-miles-elite';
  const source = SBI_TRANSFER_SOURCES[miles ? 'sbi-miles-transfer-terms' : 'sbi-aurum-air-india'];
  return transferOption(base, sbiTransferPartners(cardId), {
    valuePerPoint: miles ? 1 : 0.2, estimatedVpp: miles ? 1 : 0.2,
    sourceUrl: source.url, sourceLabel: source.title,
    pointCurrency: miles ? 'Travel Credits' : 'Aurum Reward Points',
    conditions: miles ? ['The official programme describes Travel Credits as ₹1 for air miles or hotel points, ₹0.50 for travel bookings and ₹0.25 for the catalogue. This is not a fixed rupee value for every partner mile.', 'Transfers processed within up to 21 days.'] : ['Air India minimum: 500 Aurum points; credited in up to 3 days.', '1 Aurum point = ₹0.25 in the catalogue. A 5:1 transfer usually returns less; compare the actual award before transferring.'],
    warningNote: miles ? TRANSFER_ESTIMATE_NOTE : `Poor value in most cases versus the ₹0.25 catalogue rate. ${TRANSFER_ESTIMATE_NOTE}`,
  });
}
