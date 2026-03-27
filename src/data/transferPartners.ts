// ============================================================
//  TRANSFER PARTNER DATA
//  Maps card IDs to their transfer partners with ratios and
//  estimated per-mile/point values in ₹ for optimal redemption.
//
//  Sources: pointsmath.com, cardexpert.in, milesahead.club (2025–2026)
// ============================================================

export interface TransferPartner {
  program: string;           // e.g. "Singapore Airlines KrisFlyer"
  type: 'airline' | 'hotel';
  alliance?: string;         // e.g. "Star Alliance"
  ratio: [number, number];   // [card points, partner points] e.g. [1, 1] = 1:1
  estimatedValue: number;    // ₹ per partner point (conservative)
  bestFor: string;           // short description of best use case
}

export interface TransferChain {
  steps: { from: string; to: string; ratio: [number, number] }[];
  finalProgram: string;
  estimatedValuePerCardPoint: number; // ₹ per original card point after all conversions
  bestFor: string;
}

export interface CardTransferData {
  directPartners: TransferPartner[];
  chains?: TransferChain[];  // multi-step transfer chains (e.g. Amex → Marriott → Airlines)
  bestRedemptionTip: string; // one-line tip for this card
}

// Conservative ₹ per mile/point estimates (based on business class sweet spots)
// These are achievable values, not theoretical maximums
const MILE_VALUES = {
  krisflyer: 1.50,        // SQ J/F sweet spots India-SEA
  flyingBlue: 1.20,       // AF promo rewards, partner awards
  avios: 1.00,            // BA/Qatar short-haul J
  aeroplan: 1.20,         // AC partner awards
  unitedMiles: 0.90,      // UA award flights
  etihadGuest: 1.00,      // EY partner awards
  turkishMiles: 1.00,     // TK Miles&Smiles
  airIndia: 0.70,         // AI awards (high requirements)
  marriottBonvoy: 0.70,   // Marriott hotels off-peak
  ihgRewards: 0.50,       // IHG 4th night free
  accor: 0.50,            // ALL hotels
  axisEdgeMile: 1.00,     // Axis EDGE mile = ₹1 via travel portal
};

// ─── HDFC INFINIA & DINERS CLUB BLACK ────────────────────
// Base: 1 RP per ₹30, ₹0.50/pt cashback, ₹1.00/pt SmartBuy
const hdfcPremiumPartners: CardTransferData = {
  directPartners: [
    {
      program: 'Singapore Airlines KrisFlyer',
      type: 'airline',
      alliance: 'Star Alliance',
      ratio: [1, 1],
      estimatedValue: MILE_VALUES.krisflyer,
      bestFor: 'Business class to SE Asia, Australia',
    },
    {
      program: 'Air France-KLM Flying Blue',
      type: 'airline',
      alliance: 'SkyTeam',
      ratio: [1, 1],
      estimatedValue: MILE_VALUES.flyingBlue,
      bestFor: 'Promo rewards, partner awards to Europe',
    },
    {
      program: 'British Airways Avios',
      type: 'airline',
      alliance: 'OneWorld',
      ratio: [2, 1],
      estimatedValue: MILE_VALUES.avios,
      bestFor: 'Short-haul Qatar/Cathay business class',
    },
    {
      program: 'Air Canada Aeroplan',
      type: 'airline',
      alliance: 'Star Alliance',
      ratio: [2, 1],
      estimatedValue: MILE_VALUES.aeroplan,
      bestFor: 'Star Alliance partner awards worldwide',
    },
    {
      program: 'Marriott Bonvoy',
      type: 'hotel',
      ratio: [2, 1],
      estimatedValue: MILE_VALUES.marriottBonvoy,
      bestFor: 'Hotel stays, 5th night free on awards',
    },
    {
      program: 'IHG One Rewards',
      type: 'hotel',
      ratio: [1, 1],
      estimatedValue: MILE_VALUES.ihgRewards,
      bestFor: 'IHG hotels with 4th night free',
    },
  ],
  chains: [
    {
      steps: [
        { from: 'HDFC RP', to: 'Marriott Bonvoy', ratio: [2, 1] },
        { from: 'Marriott Bonvoy', to: 'Airline Miles', ratio: [3, 1] },
      ],
      finalProgram: 'Airline Miles (via Marriott)',
      estimatedValuePerCardPoint: 0.42,  // 1 RP → 0.5 Marriott → 0.167 airline mile × ~₹2.5
      bestFor: 'Only if you get 5K bonus (60K→25K miles). Otherwise transfer directly.',
    },
  ],
  bestRedemptionTip: 'Transfer 1:1 to KrisFlyer or Flying Blue for ₹1.50/pt — 3× better than cashback.',
};

// ─── HDFC REGALIA GOLD ───────────────────────────────────
const hdfcRegaliaGoldPartners: CardTransferData = {
  directPartners: [
    {
      program: 'Singapore Airlines KrisFlyer',
      type: 'airline',
      alliance: 'Star Alliance',
      ratio: [2, 1],
      estimatedValue: MILE_VALUES.krisflyer,
      bestFor: 'Business class to SE Asia',
    },
    {
      program: 'Air France-KLM Flying Blue',
      type: 'airline',
      alliance: 'SkyTeam',
      ratio: [2, 1],
      estimatedValue: MILE_VALUES.flyingBlue,
      bestFor: 'Promo rewards to Europe',
    },
    {
      program: 'IHG One Rewards',
      type: 'hotel',
      ratio: [2, 1],
      estimatedValue: MILE_VALUES.ihgRewards,
      bestFor: 'IHG hotel stays',
    },
  ],
  bestRedemptionTip: 'Transfer 2:1 to KrisFlyer for ₹0.75/pt — still better than ₹0.30 cashback.',
};

// ─── AXIS MAGNUS ─────────────────────────────────────────
// EDGE Rewards: 5:4 ratio to all partners
const axisMagnusPartners: CardTransferData = {
  directPartners: [
    {
      program: 'Singapore Airlines KrisFlyer',
      type: 'airline',
      alliance: 'Star Alliance',
      ratio: [5, 4],
      estimatedValue: MILE_VALUES.krisflyer,
      bestFor: 'Business class to SE Asia, Australia',
    },
    {
      program: 'Air France-KLM Flying Blue',
      type: 'airline',
      alliance: 'SkyTeam',
      ratio: [5, 4],
      estimatedValue: MILE_VALUES.flyingBlue,
      bestFor: 'Europe via promo rewards',
    },
    {
      program: 'Qatar Airways Privilege Club',
      type: 'airline',
      alliance: 'OneWorld',
      ratio: [5, 4],
      estimatedValue: MILE_VALUES.etihadGuest,
      bestFor: 'Qatar business class',
    },
    {
      program: 'Marriott Bonvoy',
      type: 'hotel',
      ratio: [5, 4],
      estimatedValue: MILE_VALUES.marriottBonvoy,
      bestFor: 'Marriott hotel stays, 5th night free',
    },
  ],
  bestRedemptionTip: 'Transfer EDGE Rewards 5:4 to KrisFlyer for ₹1.20/pt — better than ₹0.50 cashback.',
};

// ─── AXIS RESERVE ────────────────────────────────────────
const axisReservePartners: CardTransferData = {
  directPartners: [
    {
      program: 'Singapore Airlines KrisFlyer',
      type: 'airline',
      alliance: 'Star Alliance',
      ratio: [5, 4],
      estimatedValue: MILE_VALUES.krisflyer,
      bestFor: 'Business/First class to SE Asia',
    },
    {
      program: 'Air France-KLM Flying Blue',
      type: 'airline',
      alliance: 'SkyTeam',
      ratio: [5, 4],
      estimatedValue: MILE_VALUES.flyingBlue,
      bestFor: 'Europe via promo rewards',
    },
    {
      program: 'Marriott Bonvoy',
      type: 'hotel',
      ratio: [5, 4],
      estimatedValue: MILE_VALUES.marriottBonvoy,
      bestFor: 'Hotel stays worldwide',
    },
  ],
  bestRedemptionTip: 'Transfer 5:4 to KrisFlyer for ₹1.20/pt — 2.4× better than cashback.',
};

// ─── AXIS ATLAS ──────────────────────────────────────────
// Atlas Miles: 1:2 ratio to all airline partners
const axisAtlasPartners: CardTransferData = {
  directPartners: [
    {
      program: 'Singapore Airlines KrisFlyer',
      type: 'airline',
      alliance: 'Star Alliance',
      ratio: [1, 2],
      estimatedValue: MILE_VALUES.krisflyer,
      bestFor: 'Double miles — best for SQ business class',
    },
    {
      program: 'Air France-KLM Flying Blue',
      type: 'airline',
      alliance: 'SkyTeam',
      ratio: [1, 2],
      estimatedValue: MILE_VALUES.flyingBlue,
      bestFor: 'Double miles for Europe promo rewards',
    },
    {
      program: 'Qatar Airways Privilege Club',
      type: 'airline',
      alliance: 'OneWorld',
      ratio: [1, 2],
      estimatedValue: MILE_VALUES.etihadGuest,
      bestFor: 'Qatar business class',
    },
    {
      program: 'Marriott Bonvoy',
      type: 'hotel',
      ratio: [2, 1],
      estimatedValue: MILE_VALUES.marriottBonvoy,
      bestFor: 'Hotel stays',
    },
  ],
  bestRedemptionTip: 'Transfer Atlas Miles 1:2 to KrisFlyer for ₹3.00/mile — exceptional value.',
};

// ─── MAPPING: Card ID → Transfer Data ────────────────────
export const transferPartnerMap: Record<string, CardTransferData> = {
  'hdfc-infinia': hdfcPremiumPartners,
  'hdfc-infinia-metal': hdfcPremiumPartners,
  'hdfc-diners-black': hdfcPremiumPartners,
  'hdfc-diners-black-metal': hdfcPremiumPartners,
  'hdfc-regalia-gold': hdfcRegaliaGoldPartners,
  'axis-magnus': axisMagnusPartners,
  'axis-reserve': axisReservePartners,
  'axis-atlas': axisAtlasPartners,
};

// ─── HELPER: Calculate best transfer value per card point ─
export function getBestTransferValue(cardId: string): {
  valuePerPoint: number;
  partner: TransferPartner;
  tip: string;
} | null {
  const data = transferPartnerMap[cardId];
  if (!data) return null;

  let bestValue = 0;
  let bestPartner: TransferPartner | null = null;

  for (const partner of data.directPartners) {
    const valuePerCardPoint = (partner.ratio[1] / partner.ratio[0]) * partner.estimatedValue;
    if (valuePerCardPoint > bestValue) {
      bestValue = valuePerCardPoint;
      bestPartner = partner;
    }
  }

  if (!bestPartner) return null;

  return {
    valuePerPoint: bestValue,
    partner: bestPartner,
    tip: data.bestRedemptionTip,
  };
}
