import type { RedemptionOption, TransferPartner } from './redemptions';
import { transferSource, verifiedPartner, reportedPartner, transferOption } from './transferSupport';

export const HSBC_TRANSFER_SOURCES = {
  'hsbc-rewards-platform': transferSource('hsbc-rewards-platform','HSBC India','HSBC rewards platform press release, 14 May 2025','https://www.about.hsbc.bank.in/-/media/india/en/news-and-media/250514-hsbc-rewards-platform-2025.pdf','issuer_pdf'),
  'hsbc-rewards-transfer-terms': transferSource('hsbc-rewards-transfer-terms','HSBC India','HSBC combined rewards terms','https://hsbc.co.in/content/dam/hsbc/in/documents/combined-rewards-tc-final-17th-dec.pdf','rewards_terms'),
  'hsbc-air-india': transferSource('hsbc-air-india','HSBC India / Air India','Air India HSBC India transfer terms','https://www.airindia.com/in/en/maharaja-club/partner-offers/hsbc-india.html'),
  'hsbc-accor': transferSource('hsbc-accor','HSBC India / Accor','Accor HSBC India transfer conditions','https://all.accor.com/a/en/loyalty-program/partners/conditions/hsbcindia.html'),
};
const REPORTED: [string,TransferPartner['type'],string,string,string][] = [
  ['Singapore Airlines KrisFlyer','airline','KrisFlyer miles','1:1','2:1'],
  ['British Airways Club','airline','Avios','1:1','2:1'], ['Qatar Airways Privilege Club','airline','Avios','1:1','2:1'],
  ['Etihad Guest','airline','Etihad Guest miles','1:1','2:1'], ['Flying Blue','airline','Flying Blue Miles','1:1','2:1'],
  ['EVA Air Infinity MileageLands','airline','EVA Air miles','1:1','2:1'], ['Japan Airlines JAL','airline','JAL miles','1:1','2:1'],
  ['Qantas Frequent Flyer','airline','Qantas Points','1:1','2:1'], ['Thai Royal Orchid Plus','airline','Royal Orchid Plus miles','1:1','2:1'],
  ['Vietnam Airlines Lotusmiles','airline','Lotusmiles','1:1','2:1'], ['AirAsia Rewards','airline','AirAsia points','1 point = 3 points','1 point = 2 points'],
  ['Hainan Fortune Wings Club','airline','Fortune Wings points','2:1','4:1'], ['Turkish Miles&Smiles','airline','Miles&Smiles miles','2:1','4:1'],
  ['United MileagePlus','airline','MileagePlus miles','2:1','3:1'], ['Marriott Bonvoy','hotel','Bonvoy points','1:1','2:1'],
  ['IHG One Rewards','hotel','IHG One Rewards points','1:1','2:1'], ['Wyndham Rewards','hotel','Wyndham Rewards points','1:1','2:1'],
  ['Shangri-La Circle','hotel','Shangri-La Circle points','5:1','10:1'],
];
export function hsbcTransferPartners(cardId: string): TransferPartner[] {
  if (!['hsbc-premier','hsbc-travelone','hsbc-visa-platinum'].includes(cardId)) return [];
  const platinum = cardId === 'hsbc-visa-platinum';
  return [
    verifiedPartner('Air India Maharaja Club','airline','Maharaja Points',platinum ? 2 : 1,['hsbc-air-india'], { processingDays: 5, processingDayType: 'working', irreversible: true, note: 'Air India transfers may take 5 working days. HSBC India app only; irreversible.' }),
    verifiedPartner('ALL Accor','hotel','ALL Reward points',platinum ? 2 : 1,['hsbc-accor'], { processingDays: 1, processingDayType: 'working', irreversible: true, note: 'Transfers are instant or within one working day. HSBC India app only; irreversible.' }),
    ...REPORTED.map(([name,type,currency,ratio,platinumRatio]) => reportedPartner(name,type,currency,platinum ? platinumRatio : ratio, { processingDays: name.includes('Hainan') ? 5 : name.includes('JAL') ? 10 : 1, processingDayType: 'working', irreversible: true, note: name.includes('Hainan') ? 'May take 5 working days.' : name.includes('JAL') ? 'May take 10 working days.' : 'Transfers are instant or within one working day; confirm in the app.' })),
  ];
}
export function hsbcTransferOption(base: RedemptionOption, cardId: string): RedemptionOption | undefined {
  return transferOption(base, hsbcTransferPartners(cardId), {
    sourceUrl: HSBC_TRANSFER_SOURCES['hsbc-rewards-transfer-terms'].url, sourceLabel: 'HSBC rewards terms and official partner pages',
    pointCurrency: 'HSBC Reward Points',
    conditions: ['HSBC officially states 1:1 for most partners on Premier and TravelOne, but this does not verify every partner-specific ratio.', 'No redemption caps. Transfers only through the HSBC India app; irreversible.', 'Instant or within one working day except Hainan (5 working days), JAL (10) and Air India (5).'],
    steps: ['Open the HSBC India app', 'Open Rewards and choose a transfer partner', 'Check the ratio and award availability before making an irreversible transfer'],
  });
}
