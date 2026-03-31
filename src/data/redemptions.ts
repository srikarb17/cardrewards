// ─── REDEMPTION OPTIONS DATABASE ────────────────────────────
// Maps cards to their available redemption methods with value per point.
// Cashback cards are excluded (auto-credit, no points to redeem).

export interface RedemptionOption {
  method: string;
  description: string;
  valuePerPoint: number; // ₹ per reward point
  icon: 'gift' | 'plane' | 'shopping' | 'credit-card' | 'hotel' | 'transfer' | 'coins';
  tip?: string;
  isBest?: boolean;
}

export interface CardRedemption {
  cardId: string;
  options: RedemptionOption[];
  notes?: string;
}

// ── Issuer-level templates ──────────────────────────────────

const hdfcPremiumOptions: RedemptionOption[] = [
  { method: 'SmartBuy Travel', description: 'Book flights/hotels via HDFC SmartBuy portal. Best value for premium cards.', valuePerPoint: 1.00, icon: 'plane', isBest: true, tip: 'Use for flights on SmartBuy to get ₹1/pt — the highest value.' },
  { method: 'Transfer to Airlines', description: 'Transfer to InterMiles, Singapore Airlines KrisFlyer, or Marriott Bonvoy at 1:1 ratio.', valuePerPoint: 0.80, icon: 'transfer', tip: 'Best for international premium cabin redemptions (business/first class).' },
  { method: 'Amazon/Flipkart Vouchers', description: 'Redeem for e-commerce gift cards via SmartBuy catalog.', valuePerPoint: 0.50, icon: 'gift' },
  { method: 'Statement Credit', description: 'Convert points to statement credit directly.', valuePerPoint: 0.30, icon: 'credit-card' },
  { method: 'Product Catalog', description: 'Redeem for products from the HDFC rewards catalog.', valuePerPoint: 0.20, icon: 'shopping', tip: 'Worst value — avoid unless no other option.' },
];

const hdfcMidOptions: RedemptionOption[] = [
  { method: 'SmartBuy Travel', description: 'Book flights/hotels via HDFC SmartBuy portal.', valuePerPoint: 0.50, icon: 'plane', isBest: true, tip: 'SmartBuy gives the best bang for your points.' },
  { method: 'Amazon/Flipkart Vouchers', description: 'Redeem for gift cards via SmartBuy.', valuePerPoint: 0.30, icon: 'gift' },
  { method: 'Statement Credit', description: 'Convert to statement credit.', valuePerPoint: 0.20, icon: 'credit-card' },
  { method: 'Product Catalog', description: 'Redeem for products.', valuePerPoint: 0.15, icon: 'shopping' },
];

const hdfcBasicOptions: RedemptionOption[] = [
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart, and other brand vouchers.', valuePerPoint: 0.25, icon: 'gift', isBest: true },
  { method: 'Statement Credit', description: 'Convert to statement credit.', valuePerPoint: 0.20, icon: 'credit-card' },
  { method: 'Product Catalog', description: 'Redeem for products from HDFC catalog.', valuePerPoint: 0.15, icon: 'shopping' },
];

const iciciPremiumOptions: RedemptionOption[] = [
  { method: 'iShop Travel Redemption', description: 'Book flights and hotels via ICICI iShop portal for max value.', valuePerPoint: 1.00, icon: 'plane', isBest: true, tip: 'iShop travel gives up to 6X value on flights.' },
  { method: 'Transfer to ITC Hotels', description: 'Convert to ITC WelcomRewardz points at 2:1 ratio.', valuePerPoint: 0.50, icon: 'hotel' },
  { method: 'Amazon Pay Balance', description: 'Convert to Amazon Pay balance.', valuePerPoint: 0.40, icon: 'gift' },
  { method: 'Statement Credit', description: 'Adjust against card outstanding.', valuePerPoint: 0.25, icon: 'credit-card' },
  { method: 'Product Catalog', description: 'Redeem via ICICI rewards catalog.', valuePerPoint: 0.20, icon: 'shopping' },
];

const iciciMidOptions: RedemptionOption[] = [
  { method: 'iShop Travel', description: 'Book travel via ICICI iShop.', valuePerPoint: 0.50, icon: 'plane', isBest: true },
  { method: 'Amazon Pay Balance', description: 'Convert to Amazon Pay.', valuePerPoint: 0.25, icon: 'gift' },
  { method: 'Statement Credit', description: 'Adjust against bill.', valuePerPoint: 0.20, icon: 'credit-card' },
  { method: 'Product Catalog', description: 'Redeem for products.', valuePerPoint: 0.15, icon: 'shopping' },
];

const axisPremiumOptions: RedemptionOption[] = [
  { method: 'TRAVEL EDGE Portal', description: 'Book flights and hotels via Axis TRAVEL EDGE. EDGE Miles = ₹1 each.', valuePerPoint: 1.00, icon: 'plane', isBest: true, tip: 'EDGE Miles are worth ₹1 each on the travel portal — use them here.' },
  { method: 'Transfer to Airlines', description: 'Transfer to Vistara Club Vistara, InterMiles, or Singapore Airlines.', valuePerPoint: 0.80, icon: 'transfer', tip: 'Great for premium cabin awards.' },
  { method: 'Gift Vouchers', description: 'Convert to Amazon, Flipkart, or brand vouchers.', valuePerPoint: 0.50, icon: 'gift' },
  { method: 'Statement Credit', description: 'Adjust against card statement.', valuePerPoint: 0.30, icon: 'credit-card' },
  { method: 'Product Catalog', description: 'Axis eDGE rewards catalog.', valuePerPoint: 0.20, icon: 'shopping' },
];

const axisMidOptions: RedemptionOption[] = [
  { method: 'TRAVEL EDGE Portal', description: 'Book travel via TRAVEL EDGE.', valuePerPoint: 0.50, icon: 'plane', isBest: true },
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart vouchers.', valuePerPoint: 0.25, icon: 'gift' },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.20, icon: 'credit-card' },
  { method: 'Product Catalog', description: 'eDGE Rewards catalog.', valuePerPoint: 0.15, icon: 'shopping' },
];

const sbiPremiumOptions: RedemptionOption[] = [
  { method: 'Travel via Yatra/Partners', description: 'Book flights and hotels via SBI Card partner portals for max value.', valuePerPoint: 0.50, icon: 'plane', isBest: true, tip: 'Use for flight bookings to maximize value.' },
  { method: 'Transfer to ITC Hotels', description: 'Convert to ITC WelcomRewardz at 2:1.', valuePerPoint: 0.40, icon: 'hotel' },
  { method: 'Amazon/Flipkart Vouchers', description: 'Redeem for e-commerce gift cards.', valuePerPoint: 0.25, icon: 'gift' },
  { method: 'Statement Credit', description: 'Adjust against outstanding.', valuePerPoint: 0.25, icon: 'credit-card' },
  { method: 'Product Catalog', description: 'SBI rewards catalog.', valuePerPoint: 0.15, icon: 'shopping' },
];

const sbiAurumOptions: RedemptionOption[] = [
  { method: 'Travel Redemption', description: 'Book premium travel via SBI Card portal. Aurum cardholders get enhanced value.', valuePerPoint: 1.00, icon: 'plane', isBest: true, tip: 'Aurum points are worth ₹1/pt for travel — always use this.' },
  { method: 'Transfer to Airlines', description: 'Transfer to Air India, Vistara, or InterMiles.', valuePerPoint: 0.70, icon: 'transfer' },
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart, Tanishq, and more.', valuePerPoint: 0.50, icon: 'gift' },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.50, icon: 'credit-card' },
];

const sbiBasicOptions: RedemptionOption[] = [
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart, and other brand vouchers via SBI rewards catalog.', valuePerPoint: 0.25, icon: 'gift', isBest: true },
  { method: 'Statement Credit', description: 'Adjust against outstanding.', valuePerPoint: 0.25, icon: 'credit-card' },
  { method: 'Product Catalog', description: 'Redeem for merchandise.', valuePerPoint: 0.15, icon: 'shopping' },
];

const amexPremiumOptions: RedemptionOption[] = [
  { method: 'Transfer to Airlines', description: 'Transfer MR points to Air India Maharaja Club, Singapore KrisFlyer, British Airways Avios, Cathay Pacific Asia Miles at 1:1.', valuePerPoint: 2.00, icon: 'transfer', isBest: true, tip: 'Best for business/first class redemptions. Transfer to airlines for up to ₹2+/pt value.' },
  { method: 'Transfer to Marriott Bonvoy', description: 'Transfer to Marriott at 1:1. 3 Marriott pts for free night certificates.', valuePerPoint: 1.50, icon: 'hotel', tip: 'Good for luxury hotel stays.' },
  { method: 'Amex Travel Online', description: 'Book flights and hotels via Amex portal.', valuePerPoint: 1.00, icon: 'plane' },
  { method: 'Statement Credit', description: 'Pay With Points against statement.', valuePerPoint: 0.50, icon: 'credit-card' },
  { method: 'Gift Cards', description: 'Amazon, Flipkart vouchers.', valuePerPoint: 0.30, icon: 'gift' },
];

const amexMidOptions: RedemptionOption[] = [
  { method: 'Transfer to Airlines', description: 'Transfer MR points to Air India, Singapore Airlines at favorable ratios.', valuePerPoint: 0.50, icon: 'transfer', isBest: true, tip: 'Transfer to airline programs for best value.' },
  { method: 'Amex Travel Portal', description: 'Book travel via Amex.', valuePerPoint: 0.40, icon: 'plane' },
  { method: 'Amazon Pay Balance', description: 'Convert to Amazon Pay.', valuePerPoint: 0.30, icon: 'gift' },
  { method: 'Statement Credit', description: 'Pay with points.', valuePerPoint: 0.25, icon: 'credit-card' },
];

const idfcOptions: RedemptionOption[] = [
  { method: 'Travel Portal (Hotels)', description: 'Book hotels via IDFC First travel portal with 33% bonus value.', valuePerPoint: 0.33, icon: 'hotel', isBest: true, tip: 'Hotels on the travel portal give 33% bonus — best value for your points.' },
  { method: 'Travel Portal (Flights)', description: 'Book flights via IDFC First portal with 13% bonus.', valuePerPoint: 0.28, icon: 'plane', tip: '13% bonus on flights is decent, but hotels are better.' },
  { method: 'Gift Vouchers', description: 'Redeem for Amazon, Flipkart, and other gift cards.', valuePerPoint: 0.25, icon: 'gift' },
  { method: 'Statement Credit', description: 'Convert points to statement credit.', valuePerPoint: 0.25, icon: 'credit-card' },
  { method: 'Product Catalog', description: 'IDFC First rewards catalog products.', valuePerPoint: 0.20, icon: 'shopping' },
];

const idfcBasicOptions: RedemptionOption[] = [
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart gift cards.', valuePerPoint: 0.25, icon: 'gift', isBest: true },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.20, icon: 'credit-card' },
  { method: 'Product Catalog', description: 'Rewards catalog.', valuePerPoint: 0.15, icon: 'shopping' },
];

const indusindPremiumOptions: RedemptionOption[] = [
  { method: 'Travel Redemption', description: 'Book flights/hotels via IndusInd travel portal.', valuePerPoint: 1.00, icon: 'plane', isBest: true, tip: 'IndusInd premium cards offer ₹1/pt on travel.' },
  { method: 'Transfer to InterMiles', description: 'Transfer to InterMiles for airline redemptions.', valuePerPoint: 0.70, icon: 'transfer' },
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart, Myntra, etc.', valuePerPoint: 0.50, icon: 'gift' },
  { method: 'Statement Credit', description: 'Adjust against bill.', valuePerPoint: 0.30, icon: 'credit-card' },
];

const indusindMidOptions: RedemptionOption[] = [
  { method: 'Gift Vouchers', description: 'Brand vouchers via IndusInd portal.', valuePerPoint: 0.25, icon: 'gift', isBest: true },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.20, icon: 'credit-card' },
  { method: 'Product Catalog', description: 'Rewards catalog.', valuePerPoint: 0.15, icon: 'shopping' },
];

const kotakOptions: RedemptionOption[] = [
  { method: 'Travel via SmartBuy/Portal', description: 'Kotak travel redemption portal.', valuePerPoint: 0.40, icon: 'plane', isBest: true },
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart vouchers.', valuePerPoint: 0.25, icon: 'gift' },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.20, icon: 'credit-card' },
  { method: 'Product Catalog', description: 'Kotak rewards catalog.', valuePerPoint: 0.15, icon: 'shopping' },
];

const kotakBasicOptions: RedemptionOption[] = [
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart, brand vouchers.', valuePerPoint: 0.20, icon: 'gift', isBest: true },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.15, icon: 'credit-card' },
  { method: 'Product Catalog', description: 'Rewards catalog.', valuePerPoint: 0.10, icon: 'shopping' },
];

const genericRewardOptions: RedemptionOption[] = [
  { method: 'Gift Vouchers', description: 'Redeem for brand gift cards (Amazon, Flipkart, etc.).', valuePerPoint: 0.25, icon: 'gift', isBest: true },
  { method: 'Statement Credit', description: 'Convert to statement credit.', valuePerPoint: 0.20, icon: 'credit-card' },
  { method: 'Product Catalog', description: 'Redeem from rewards catalog.', valuePerPoint: 0.15, icon: 'shopping' },
];

const yesPremiumOptions: RedemptionOption[] = [
  { method: 'Travel Redemption', description: 'Book travel via Yes Bank portal.', valuePerPoint: 1.00, icon: 'plane', isBest: true },
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart vouchers.', valuePerPoint: 0.50, icon: 'gift' },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.30, icon: 'credit-card' },
];

const yesMidOptions: RedemptionOption[] = [
  { method: 'Travel Portal', description: 'Yes Bank travel redemption.', valuePerPoint: 0.50, icon: 'plane', isBest: true },
  { method: 'Gift Vouchers', description: 'Brand vouchers.', valuePerPoint: 0.25, icon: 'gift' },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.20, icon: 'credit-card' },
];

const yesBasicOptions: RedemptionOption[] = [
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart vouchers.', valuePerPoint: 0.20, icon: 'gift', isBest: true },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.15, icon: 'credit-card' },
  { method: 'Product Catalog', description: 'Rewards catalog.', valuePerPoint: 0.10, icon: 'shopping' },
];

const rblOptions: RedemptionOption[] = [
  { method: 'Travel Portal', description: 'Book travel via RBL portal.', valuePerPoint: 0.60, icon: 'plane', isBest: true },
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart vouchers.', valuePerPoint: 0.30, icon: 'gift' },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.20, icon: 'credit-card' },
];

const rblBasicOptions: RedemptionOption[] = [
  { method: 'Gift Vouchers', description: 'Brand vouchers.', valuePerPoint: 0.20, icon: 'gift', isBest: true },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.15, icon: 'credit-card' },
];

const hdfcMarriottOptions: RedemptionOption[] = [
  { method: 'Transfer to Marriott Bonvoy', description: 'Transfer to Marriott Bonvoy for free night awards at luxury properties. Best value on off-peak nights.', valuePerPoint: 0.75, icon: 'hotel', isBest: true, tip: 'Transfer to Marriott for free nights — best value for stays at ITC/Marriott properties.' },
  { method: 'SmartBuy Travel', description: 'Book flights/hotels via HDFC SmartBuy.', valuePerPoint: 0.50, icon: 'plane' },
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart vouchers.', valuePerPoint: 0.30, icon: 'gift' },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.20, icon: 'credit-card' },
];

const scapiaOptions: RedemptionOption[] = [
  { method: 'Scapia App Travel', description: 'Book flights and hotels via Scapia App. 100% value redemption.', valuePerPoint: 0.20, icon: 'plane', isBest: true, tip: 'Only redeem on Scapia App for full value. 5 coins = ₹1.' },
  { method: 'Statement Credit', description: 'Not recommended — low value.', valuePerPoint: 0.10, icon: 'credit-card' },
];

// ── Master mapping ──────────────────────────────────────────

export const cardRedemptions: CardRedemption[] = [
  // HDFC Premium
  { cardId: 'hdfc-infinia', options: hdfcPremiumOptions, notes: 'Infinia points are worth ₹1/pt on SmartBuy travel. Transfer to airlines for potential ₹2+/pt on business class.' },
  { cardId: 'hdfc-infinia-metal', options: hdfcPremiumOptions, notes: 'Same as Infinia — use SmartBuy for best value.' },
  { cardId: 'hdfc-diners-black', options: hdfcPremiumOptions, notes: 'Diners Black earns 3.33% on travel via SmartBuy. ₹1/pt on flights.' },
  { cardId: 'hdfc-diners-black-metal', options: hdfcPremiumOptions, notes: 'Same as Diners Black — SmartBuy travel for ₹1/pt.' },
  // HDFC Mid
  { cardId: 'hdfc-diners-privilege', options: hdfcMidOptions },
  { cardId: 'hdfc-regalia', options: hdfcMidOptions, notes: 'Regalia points are worth ₹0.50/pt on SmartBuy.' },
  { cardId: 'hdfc-regalia-gold', options: hdfcMidOptions },
  // HDFC Basic
  { cardId: 'hdfc-shoppers-stop', options: hdfcBasicOptions },
  // HDFC Travel
  { cardId: 'hdfc-marriott-bonvoy', options: hdfcMarriottOptions, notes: 'Marriott Bonvoy transfer is the primary value driver for this card.' },

  // ICICI Premium
  { cardId: 'icici-emeralde', options: iciciPremiumOptions, notes: 'Emeralde points are worth ₹1/pt via iShop travel. Transfer to ITC Hotels for luxury stays.' },
  { cardId: 'icici-sapphiro', options: iciciPremiumOptions },
  // ICICI Mid
  { cardId: 'icici-rubyx', options: iciciMidOptions },
  { cardId: 'icici-coral', options: iciciMidOptions },
  { cardId: 'icici-platinum', options: iciciMidOptions },
  { cardId: 'icici-makemytrip', options: iciciMidOptions, notes: 'MakeMyTrip card points are best used via the MMT platform.' },
  { cardId: 'icici-manchester-united', options: iciciMidOptions },

  // Axis Premium
  { cardId: 'axis-atlas', options: axisPremiumOptions, notes: 'EDGE Miles = ₹1 each on TRAVEL EDGE. No devaluation risk as they are ₹-denominated.' },
  { cardId: 'axis-magnus', options: axisPremiumOptions, notes: 'Magnus points can be transferred to airlines for premium cabin redemptions.' },
  { cardId: 'axis-reserve', options: axisPremiumOptions, notes: 'Reserve offers ₹1.20/pt travel value — among the best in India.' },
  { cardId: 'axis-citi-prestige', options: axisPremiumOptions },
  // Axis Mid
  { cardId: 'axis-neo', options: axisMidOptions },
  { cardId: 'axis-vistara', options: axisMidOptions, notes: 'Vistara card points can be transferred to Club Vistara for flight awards.' },
  { cardId: 'axis-privilege', options: axisMidOptions },
  { cardId: 'axis-select', options: axisMidOptions },

  // SBI Premium
  { cardId: 'sbi-aurum', options: sbiAurumOptions, notes: 'Aurum is SBI\'s best card for redemption value — ₹1/pt on travel.' },
  { cardId: 'sbi-elite', options: sbiPremiumOptions, notes: 'Elite points are worth ₹0.50/pt via travel partners.' },
  { cardId: 'sbi-miles-elite', options: sbiPremiumOptions, notes: 'Miles Elite points transfer well to airline partners.' },
  // SBI Basic
  { cardId: 'sbi-prime', options: sbiBasicOptions },
  { cardId: 'sbi-simply-click', options: sbiBasicOptions },
  { cardId: 'sbi-simply-save', options: sbiBasicOptions },
  { cardId: 'sbi-bpcl', options: sbiBasicOptions, notes: 'BPCL points can be redeemed for fuel vouchers — decent value at pumps.' },
  { cardId: 'sbi-yatra', options: sbiBasicOptions, notes: 'Yatra card points are best used for travel bookings.' },
  { cardId: 'sbi-pulse', options: sbiBasicOptions },

  // Amex Premium
  { cardId: 'amex-platinum-charge', options: amexPremiumOptions, notes: 'Amex MR points are among the most valuable in India. Transfer to airlines at 1:1 for ₹2+/pt value on premium cabins.' },
  { cardId: 'amex-plat-reserve', options: amexPremiumOptions },
  { cardId: 'amex-platinum-travel', options: amexMidOptions, notes: 'Transfer to airlines for best value.' },
  { cardId: 'amex-mrcc', options: amexMidOptions },
  { cardId: 'amex-gold', options: amexMidOptions },
  { cardId: 'amex-smartearn', options: amexMidOptions },

  // IDFC First
  { cardId: 'idfc-wealth', options: idfcOptions, notes: 'IDFC First Wealth points give 33% bonus on hotel bookings via their travel portal — the best redemption route.' },
  { cardId: 'idfc-select', options: idfcOptions, notes: 'Same redemption options as Wealth — hotels on travel portal are best.' },
  { cardId: 'idfc-classic', options: idfcBasicOptions },
  { cardId: 'idfc-millennia', options: idfcBasicOptions },
  { cardId: 'indigo-idfc', options: idfcOptions, notes: 'IndiGo IDFC points can be used for IndiGo flight bookings at enhanced value.' },

  // IndusInd
  { cardId: 'indusind-pinnacle', options: indusindPremiumOptions, notes: 'Pinnacle offers ₹1/pt on travel — strong redemption value.' },
  { cardId: 'indusind-legend', options: indusindPremiumOptions, notes: 'Legend points are worth ₹0.70/pt — decent for a mid-tier card.' },
  { cardId: 'indusind-platinum-aura', options: indusindMidOptions },
  { cardId: 'indusind-tiger', options: indusindMidOptions },

  // Kotak
  { cardId: 'kotak-privy-league', options: kotakOptions, notes: 'Privy League points work best on travel portal.' },
  { cardId: 'kotak-royale-signature', options: kotakOptions },
  { cardId: 'kotak-league-platinum', options: kotakBasicOptions },
  { cardId: 'kotak-veer', options: kotakBasicOptions },

  // Yes Bank
  { cardId: 'yes-first-exclusive', options: yesPremiumOptions, notes: 'Yes First Exclusive offers ₹1/pt on travel — excellent value.' },
  { cardId: 'yes-premia', options: yesMidOptions },
  { cardId: 'yes-marquee', options: yesMidOptions },
  { cardId: 'yes-first-preferred', options: yesBasicOptions },

  // RBL
  { cardId: 'rbl-world-safari', options: rblOptions, notes: 'Safari card points are optimized for travel redemptions.' },
  { cardId: 'rbl-icon', options: rblOptions },

  // Others
  { cardId: 'bob-premier', options: genericRewardOptions },
  { cardId: 'canara-insignia', options: genericRewardOptions },
  { cardId: 'federal-celesta', options: genericRewardOptions },
  { cardId: 'federal-imperio', options: genericRewardOptions },
  { cardId: 'hsbc-visa-platinum', options: genericRewardOptions },
  { cardId: 'union-regalia', options: genericRewardOptions },
  { cardId: 'pnb-rupay-select', options: genericRewardOptions },
  { cardId: 'indian-bank-signature', options: genericRewardOptions },
  { cardId: 'scapia-federal', options: scapiaOptions, notes: 'Only redeem via Scapia App travel. 5 Scapia Coins = ₹1.' },
];

export function getRedemptionForCard(cardId: string): CardRedemption | null {
  return cardRedemptions.find(r => r.cardId === cardId) ?? null;
}
