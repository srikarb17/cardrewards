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
  steps?: string[];
  warning?: string; // method-level caveat (estimate, capped, paused, etc.)
}

export interface CardRedemption {
  cardId: string;
  options: RedemptionOption[];
  notes?: string;
  warning?: string; // card/group-level caveat shown prominently
}

// ── Issuer-level templates ──────────────────────────────────

const hdfcPremiumOptions: RedemptionOption[] = [
  { method: 'SmartBuy Travel', description: 'Book flights/hotels via HDFC SmartBuy portal. Best value for premium cards.', valuePerPoint: 1.00, icon: 'plane', isBest: true, tip: 'Use for flights on SmartBuy to get ₹1/pt — the highest value.',
    warning: 'Monthly cap applies: Infinia 15,000 RP, Diners Black Metal/BizBlack Metal 10,000 RP, Diners Black 7,500 RP, Regalia/Diners Privilege/BizPower 4,000 RP. Travel redemption capped at 70% of booking value.',
    steps: ['Log in to HDFC NetBanking or HDFC SmartBuy (smartbuy.hdfcbank.com)', 'Go to SmartBuy → Flights or Hotels', 'Search & select your booking', 'At checkout, choose "Pay with Reward Points"', 'Points will be deducted at ₹1/pt value'] },
  { method: 'Transfer to Airlines', description: 'Transfer to InterMiles, Singapore Airlines KrisFlyer, or Marriott Bonvoy at 1:1 ratio.', valuePerPoint: 0.80, icon: 'transfer', tip: 'Best for international premium cabin redemptions (business/first class).',
    warning: 'Estimate only. Issuer confirms transfer availability, but rupee value varies by award availability, taxes, route, dates and partner devaluation. Not a fixed verified VPP.',
    steps: ['Log in to HDFC NetBanking → Cards → Reward Points', 'Click "Transfer Points" and select airline partner (InterMiles/KrisFlyer/Marriott)', 'Enter your airline loyalty program membership number', 'Choose number of points to transfer (1:1 ratio)', 'Points appear in airline account within 2-5 business days', 'Book award flights on the airline\'s website using transferred points'] },
  { method: 'Amazon/Flipkart Vouchers', description: 'Redeem for e-commerce gift cards via SmartBuy catalog.', valuePerPoint: 0.50, icon: 'gift',
    steps: ['Go to SmartBuy → Gift Vouchers/Cards section', 'Select Amazon/Flipkart/other brand', 'Choose voucher denomination', 'Pay with reward points at checkout', 'Voucher code will be sent to your registered email'] },
  { method: 'Statement Credit', description: 'Convert points to statement credit directly.', valuePerPoint: 0.30, icon: 'credit-card',
    steps: ['Log in to HDFC NetBanking → Cards → Reward Points', 'Select "Redeem for Statement Credit"', 'Enter number of points to redeem', 'Credit will appear on your next statement'] },
  { method: 'Product Catalog', description: 'Redeem for products from the HDFC rewards catalog.', valuePerPoint: 0.20, icon: 'shopping', tip: 'Worst value — avoid unless no other option.',
    steps: ['Log in to HDFC NetBanking → Cards → Reward Points → Catalog', 'Browse products and select item', 'Confirm redemption — product ships in 7-15 days'] },
];

const hdfcMidOptions: RedemptionOption[] = [
  { method: 'SmartBuy Travel', description: 'Book flights/hotels via HDFC SmartBuy portal.', valuePerPoint: 0.50, icon: 'plane', isBest: true, tip: 'SmartBuy gives the best bang for your points.',
    warning: 'Monthly cap: Regalia/Diners Privilege/BizPower 4,000 RP. Travel redemption capped at 70% of booking value.',
    steps: ['Log in to HDFC SmartBuy (smartbuy.hdfcbank.com)', 'Search for flights or hotels', 'At checkout, select "Pay with Reward Points"', 'Points deducted at ₹0.50/pt'] },
  { method: 'Amazon/Flipkart Vouchers', description: 'Redeem for gift cards via SmartBuy.', valuePerPoint: 0.35, icon: 'gift',
    steps: ['Go to SmartBuy → Gift Vouchers', 'Select brand and denomination', 'Pay with reward points', 'Voucher code sent via email'] },
  { method: 'Statement Credit', description: 'Convert to statement credit.', valuePerPoint: 0.20, icon: 'credit-card',
    steps: ['HDFC NetBanking → Cards → Reward Points', 'Select "Statement Credit"', 'Enter points and confirm'] },
  { method: 'Product Catalog', description: 'Redeem for products.', valuePerPoint: 0.15, icon: 'shopping',
    steps: ['NetBanking → Cards → Reward Points → Catalog', 'Browse and select product', 'Confirm — ships in 7-15 days'] },
];

const hdfcBasicOptions: RedemptionOption[] = [
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart, and other brand vouchers.', valuePerPoint: 0.25, icon: 'gift', isBest: true,
    steps: ['HDFC NetBanking → Cards → Reward Points', 'Go to Gift Vouchers section', 'Select brand and denomination', 'Redeem — voucher code sent via email'] },
  { method: 'Statement Credit', description: 'Convert to statement credit.', valuePerPoint: 0.20, icon: 'credit-card',
    steps: ['NetBanking → Cards → Reward Points', 'Select "Statement Credit"', 'Enter points and confirm'] },
  { method: 'Product Catalog', description: 'Redeem for products from HDFC catalog.', valuePerPoint: 0.15, icon: 'shopping',
    steps: ['NetBanking → Cards → Reward Points → Catalog', 'Browse and select', 'Confirm — ships in 7-15 days'] },
];

const iciciPremiumOptions: RedemptionOption[] = [
  { method: 'Transfer to Air India', description: 'Transfer points to Air India Maharaja Club at 1:1 ratio. Best value for premium cabin awards.', valuePerPoint: 0.50, icon: 'transfer', isBest: true, tip: 'Air India transfers give ~₹0.50/pt or more for business/first class awards — the highest ICICI redemption value.',
    warning: 'Estimate only. Rupee value depends on award availability, route, taxes and partner devaluation. Not a fixed verified VPP.',
    steps: ['ICICI Internet Banking → Cards → Rewards → Transfer Points', 'Select Air India Maharaja Club', 'Enter your frequent flyer number', 'Transfer at 1:1 ratio', 'Points credited in 3-7 days', 'Book award flights on airindia.com for best value'] },
  { method: 'Transfer to ITC Hotels', description: 'Convert to ITC WelcomRewardz points at 2:1 ratio.', valuePerPoint: 0.50, icon: 'hotel', tip: 'Good for luxury hotel stays at ITC properties.',
    warning: 'Estimate only. Free-night value varies by hotel, date and category.',
    steps: ['ICICI Internet Banking → Cards → Rewards', 'Select "Transfer to ITC WelcomRewardz"', 'Enter your ITC WelcomRewardz membership ID', 'Choose points to transfer (2 ICICI pts = 1 ITC pt)', 'Use ITC points for free nights at ITC Hotels/Welcomhotels'] },
  { method: 'Amazon Pay Balance', description: 'Convert to Amazon Pay balance via iMobile.', valuePerPoint: 0.40, icon: 'gift',
    steps: ['ICICI iMobile → Cards → Rewards', 'Select "Amazon Pay Balance"', 'Enter points to convert', 'Balance added to your linked Amazon account instantly'] },
  { method: 'iShop (Travel/Products/Vouchers)', description: 'Redeem via ICICI iShop portal for flights, products, or vouchers. All options give ₹0.25/pt.', valuePerPoint: 0.25, icon: 'shopping', tip: 'iShop gives only ₹0.25/pt regardless of category — transfers are 2X better value.',
    steps: ['Log in to ICICI Internet Banking or iMobile app', 'Go to Cards → Rewards → iShop', 'Browse flights, products, or eVouchers', 'Use slider to select how many points to redeem', 'All redemptions valued at ₹0.25/pt'] },
  { method: 'Merchant Checkout', description: 'Use points at merchant checkout (e.g. Apple iShop, online stores). Standard ₹0.25/pt.', valuePerPoint: 0.25, icon: 'credit-card',
    steps: ['At any ICICI-partnered merchant checkout', 'Select "Redeem Points" option', 'Use slider to choose how many points to redeem (₹0.25/pt)', 'OTP sent to registered mobile to confirm'] },
  { method: 'Statement Credit', description: 'Adjust against card outstanding.', valuePerPoint: 0.25, icon: 'credit-card',
    steps: ['Internet Banking → Cards → Rewards', 'Select "Statement Credit"', 'Enter points and confirm'] },
];

const iciciMidOptions: RedemptionOption[] = [
  { method: 'Amazon Pay Balance', description: 'Convert to Amazon Pay balance.', valuePerPoint: 0.40, icon: 'gift', isBest: true, tip: 'Amazon Pay conversion gives the best value for mid-tier ICICI cards.',
    steps: ['iMobile → Cards → Rewards → Amazon Pay', 'Enter points to convert', 'Balance added to Amazon account'] },
  { method: 'iShop (Travel/Products/Vouchers)', description: 'Redeem via iShop portal. All categories give ₹0.25/pt.', valuePerPoint: 0.25, icon: 'shopping',
    steps: ['ICICI Internet Banking → Cards → Rewards → iShop', 'Browse flights, products, or eVouchers', 'Redeem with points (₹0.25/pt)'] },
  { method: 'Merchant Checkout', description: 'Points at merchant checkout (₹0.25/pt).', valuePerPoint: 0.25, icon: 'credit-card',
    steps: ['At merchant checkout → Select "Redeem Points"', 'Use slider for point amount (₹0.25/pt)', 'OTP confirmation required'] },
  { method: 'Statement Credit', description: 'Adjust against bill.', valuePerPoint: 0.20, icon: 'credit-card',
    steps: ['Internet Banking → Cards → Rewards → Statement Credit', 'Enter points and confirm'] },
];

// EDGE Miles cards (Atlas, Horizon): rupee-denominated miles, redeemed on TRAVEL EDGE.
const axisEdgeMilesOptions: RedemptionOption[] = [
  { method: 'TRAVEL EDGE Portal', description: 'Book flights and hotels via Axis TRAVEL EDGE. EDGE Miles = ₹1 each.', valuePerPoint: 1.00, icon: 'plane', isBest: true, tip: 'EDGE Miles are worth ₹1 each on the travel portal — use them here.',
    steps: ['Visit traveledge.axisbank.com or use Axis Mobile app', 'Log in with your Axis credentials', 'Search for flights or hotels', 'At payment, select "Pay with EDGE Miles"', 'Each EDGE Mile = ₹1 value'] },
  { method: 'Transfer to Airline/Hotel Partners', description: 'Transfer EDGE Miles to airline & hotel partners (e.g. Air India Maharaja Club, Marriott Bonvoy, Accor) at published ratios.', valuePerPoint: 1.00, icon: 'transfer', tip: 'Best for premium cabin awards. Vistara has merged into Air India (Nov 2024).',
    warning: 'Estimate only. Rupee value depends on award availability, taxes, route and partner devaluation. Not a fixed verified VPP.',
    steps: ['Axis Mobile app → Cards → EDGE Miles', 'Select "Transfer to Partner"', 'Choose airline/hotel partner', 'Enter your loyalty program ID', 'Select miles to transfer', 'Miles credited within 3-7 business days', 'Book award flights/nights on the partner website'] },
];

// EDGE Rewards cards (Magnus, Reserve, Privilege, Select): traditional reward points.
const axisEdgeRewardsPremiumOptions: RedemptionOption[] = [
  { method: 'TRAVEL EDGE Portal', description: 'Book flights and hotels via Axis TRAVEL EDGE using EDGE Reward Points.', valuePerPoint: 0.40, icon: 'plane', isBest: true, tip: 'Travel portal typically gives the highest VPP for EDGE Rewards.',
    steps: ['Visit traveledge.axisbank.com or use Axis Mobile app', 'Search for flights or hotels', 'At checkout, pay with EDGE Reward Points'] },
  { method: 'Transfer to Airline/Hotel Partners', description: 'Transfer EDGE Reward Points to partners like Air India Maharaja Club, Marriott Bonvoy and others.', valuePerPoint: 0.50, icon: 'transfer', tip: 'Best for premium cabin awards. Vistara has merged into Air India (Nov 2024) — use Maharaja Club instead.',
    warning: 'Estimate only. Rupee value varies by award availability, taxes, route and partner devaluation. Magnus & several premium cards were devalued after 2024 — verify current ratios in Axis Mobile.',
    steps: ['Axis Mobile app → Cards → EDGE Rewards', 'Select "Transfer to Partner"', 'Choose airline/hotel partner', 'Enter your loyalty program ID', 'Select points to transfer', 'Points credited within 3-7 business days', 'Book award flights/nights on the partner website'] },
  { method: 'Gift Vouchers', description: 'Convert to Amazon, Flipkart, or brand vouchers.', valuePerPoint: 0.20, icon: 'gift',
    steps: ['Axis Mobile → Cards → EDGE Rewards → Gift Cards', 'Select brand and amount', 'Redeem with EDGE points', 'Voucher code sent via email/SMS'] },
  { method: 'Statement Credit', description: 'Adjust against card statement.', valuePerPoint: 0.20, icon: 'credit-card',
    steps: ['Axis Mobile → Cards → EDGE Rewards', 'Select "Statement Credit"', 'Enter points and confirm'] },
  { method: 'Product Catalog', description: 'Axis EDGE rewards catalog.', valuePerPoint: 0.15, icon: 'shopping',
    steps: ['EDGE Rewards portal → Catalog', 'Browse and select product', 'Confirm — ships in 7-15 days'] },
];

const axisMidOptions: RedemptionOption[] = [
  { method: 'TRAVEL EDGE Portal', description: 'Book travel via TRAVEL EDGE.', valuePerPoint: 0.50, icon: 'plane', isBest: true,
    steps: ['Visit traveledge.axisbank.com', 'Search flights/hotels', 'Pay with EDGE points at checkout'] },
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart vouchers.', valuePerPoint: 0.25, icon: 'gift',
    steps: ['Axis Mobile → EDGE Rewards → Gift Cards', 'Select brand, redeem with points'] },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.20, icon: 'credit-card',
    steps: ['Axis Mobile → EDGE Rewards → Statement Credit', 'Enter points and confirm'] },
  { method: 'Product Catalog', description: 'eDGE Rewards catalog.', valuePerPoint: 0.15, icon: 'shopping',
    steps: ['EDGE Rewards → Catalog → Select item → Confirm'] },
];

// Standard SBI Reward Points (Elite, Prime, Aurum, Simply Save/Click, etc.)
const sbiPremiumOptions: RedemptionOption[] = [
  { method: 'Travel via Yatra/Partners', description: 'Book flights and hotels via SBI Card partner portals for max value.', valuePerPoint: 0.50, icon: 'plane', isBest: true, tip: 'Use for flight bookings to maximize value.',
    steps: ['Log in to sbicard.com → Rewards → Travel', 'Or visit Yatra.com and link your SBI Card', 'Search and book travel', 'Pay with reward points at checkout'] },
  { method: 'Transfer to ITC Hotels', description: 'Convert to ITC WelcomRewardz at 2:1.', valuePerPoint: 0.40, icon: 'hotel',
    warning: 'Estimate only. Free-night value depends on hotel, date and category.',
    steps: ['sbicard.com → Rewards → Transfer Points', 'Select ITC WelcomRewardz', 'Enter your ITC membership ID', 'Transfer at 2:1 ratio', 'Book free nights at ITC Hotels'] },
  { method: 'Amazon/Flipkart Vouchers', description: 'Redeem for e-commerce gift cards.', valuePerPoint: 0.25, icon: 'gift',
    steps: ['sbicard.com → Rewards → Gift Cards', 'Select Amazon/Flipkart', 'Choose denomination and redeem', 'Voucher sent via email'] },
  { method: 'Statement Credit', description: 'Adjust against outstanding.', valuePerPoint: 0.25, icon: 'credit-card',
    steps: ['sbicard.com → Rewards → Statement Credit', 'Enter points and confirm'] },
  { method: 'Product Catalog', description: 'SBI rewards catalog.', valuePerPoint: 0.15, icon: 'shopping',
    steps: ['sbicard.com → Rewards → Catalog', 'Browse and redeem'] },
];

const sbiAurumOptions: RedemptionOption[] = [
  { method: 'Travel Redemption', description: 'Book premium travel via SBI Card portal. Aurum cardholders get enhanced value.', valuePerPoint: 1.00, icon: 'plane', isBest: true, tip: 'Aurum points are worth ₹1/pt for travel — always use this.',
    steps: ['Log in to sbicard.com → Rewards', 'Select "Book Travel" option', 'Search flights or hotels', 'Pay with Aurum reward points (₹1/pt)', 'Booking confirmation sent via email'] },
  { method: 'Transfer to Airlines', description: 'Transfer to Air India Maharaja Club or other airline partners. Vistara has merged into Air India (Nov 2024).', valuePerPoint: 0.70, icon: 'transfer',
    warning: 'Estimate only. Rupee value depends on award availability, taxes and route.',
    steps: ['sbicard.com → Rewards → Transfer Points', 'Select airline partner (Air India Maharaja Club)', 'Enter your frequent flyer number', 'Choose points to transfer', 'Points credited in 3-7 days', 'Book award flights on airline website'] },
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart, Tanishq, and more.', valuePerPoint: 0.50, icon: 'gift',
    steps: ['sbicard.com → Rewards → Gift Cards', 'Select brand and denomination', 'Redeem — voucher sent via email'] },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.50, icon: 'credit-card',
    steps: ['sbicard.com → Rewards → Statement Credit', 'Enter points and confirm'] },
];

const sbiBasicOptions: RedemptionOption[] = [
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart, and other brand vouchers via SBI rewards catalog.', valuePerPoint: 0.25, icon: 'gift', isBest: true,
    steps: ['Log in to sbicard.com → Rewards → Gift Cards', 'Select brand and denomination', 'Redeem with points — voucher sent via email'] },
  { method: 'Statement Credit', description: 'Adjust against outstanding.', valuePerPoint: 0.25, icon: 'credit-card',
    steps: ['sbicard.com → Rewards → Statement Credit', 'Enter points and confirm'] },
  { method: 'Product Catalog', description: 'Redeem for merchandise.', valuePerPoint: 0.15, icon: 'shopping',
    steps: ['sbicard.com → Rewards → Catalog', 'Browse, select, and confirm'] },
];

// SBI MILES family (Miles, Miles Prime, Miles Elite): Travel Credits, NOT Reward Points.
// 1 Travel Credit = ₹1 against eligible travel spends on the SBI Card travel portal.
const sbiMilesOptions: RedemptionOption[] = [
  { method: 'Travel Credit Adjustment', description: 'Travel Credits are auto-adjusted against eligible flight & hotel transactions on the SBI Card travel portal at ₹1 per credit.', valuePerPoint: 1.00, icon: 'plane', isBest: true, tip: 'Travel Credits are not reward points — they only redeem against travel transactions.',
    steps: ['Make eligible flight/hotel bookings (any merchant)', 'Log in to sbicard.com → Rewards → Travel Credits', 'Select the eligible travel transaction', 'Apply Travel Credits to offset the spend (1 credit = ₹1)', 'Adjustment reflected in next statement'] },
];

const amexPremiumOptions: RedemptionOption[] = [
  { method: 'Transfer to Airlines', description: 'Transfer MR points to Air India Maharaja Club, Singapore KrisFlyer, British Airways Avios, Cathay Pacific Asia Miles at 1:1.', valuePerPoint: 2.00, icon: 'transfer', isBest: true, tip: 'Best for business/first class redemptions. Transfer to airlines for up to ₹2+/pt value.',
    warning: 'Estimate only. Travel With Points is paused effective 27 Jan 2026 — verify partner availability and rupee value with Amex before transferring. Award value depends on availability, taxes and route.',
    steps: ['Log in to americanexpress.com/india → Membership Rewards', 'Click "Transfer Points" → Select airline partner', 'Available partners: Air India Maharaja Club, Singapore KrisFlyer, British Airways Avios, Cathay Pacific Asia Miles', 'Enter your airline frequent flyer membership number', 'Select number of MR points to transfer (1 MR = 1 airline mile)', 'Points transfer within 1-3 business days', 'Go to the airline\'s website → search for award flights', 'Book using your transferred miles (business/first class gives best ₹/pt value)'] },
  { method: 'Transfer to Marriott Bonvoy', description: 'Transfer to Marriott at 1:1. 3 Marriott pts for free night certificates.', valuePerPoint: 1.50, icon: 'hotel', tip: 'Good for luxury hotel stays.',
    warning: 'Estimate only. Travel With Points is paused effective 27 Jan 2026 — verify partner availability before transferring. Free-night value depends on hotel, date and category.',
    steps: ['americanexpress.com/india → Membership Rewards → Transfer Points', 'Select "Marriott Bonvoy" as partner', 'Enter your Marriott Bonvoy membership number', 'Transfer at 1:1 ratio (1 MR = 1 Marriott point)', 'Points appear in Marriott account in 2-5 days', 'Search for award nights on marriott.com', 'Book free nights — off-peak nights give best value'] },
  { method: 'Amex Travel Online', description: 'Book flights and hotels via Amex portal.', valuePerPoint: 1.00, icon: 'plane',
    steps: ['americanexpress.com/india → Travel → Book Travel', 'Search for flights or hotels', 'At checkout, select "Pay with Membership Rewards"', 'Points redeemed at ₹1/pt value'] },
  { method: 'Statement Credit', description: 'Pay With Points against statement.', valuePerPoint: 0.50, icon: 'credit-card',
    steps: ['americanexpress.com/india → Membership Rewards', 'Select "Pay With Points"', 'Choose eligible transactions to offset', 'Points deducted at ₹0.50/pt'] },
  { method: 'Gift Cards', description: 'Amazon, Flipkart vouchers.', valuePerPoint: 0.40, icon: 'gift',
    steps: ['Membership Rewards → Gift Cards', 'Select brand and denomination', 'Redeem — voucher sent via email'] },
];

const amexMidOptions: RedemptionOption[] = [
  { method: 'Transfer to Airlines', description: 'Transfer MR points to Air India, Singapore Airlines at favorable ratios.', valuePerPoint: 0.50, icon: 'transfer', isBest: true, tip: 'Transfer to airline programs for best value.',
    warning: 'Estimate only. Travel With Points is paused effective 27 Jan 2026 — verify partner availability before transferring. Rupee value depends on award availability and route.',
    steps: ['americanexpress.com/india → Membership Rewards → Transfer Points', 'Select airline partner (Air India/Singapore Airlines)', 'Enter frequent flyer number', 'Transfer points — credited in 1-3 days', 'Book award flights on airline website'] },
  { method: 'Amex Travel Portal', description: 'Book travel via Amex.', valuePerPoint: 0.40, icon: 'plane',
    steps: ['Amex Travel → Search flights/hotels', 'Pay with MR points at checkout'] },
  { method: 'Amazon Pay Balance', description: 'Convert to Amazon Pay.', valuePerPoint: 0.30, icon: 'gift',
    steps: ['Membership Rewards → Amazon Pay', 'Link Amazon account and convert points'] },
  { method: 'Statement Credit', description: 'Pay with points.', valuePerPoint: 0.25, icon: 'credit-card',
    steps: ['Membership Rewards → Pay With Points', 'Select transactions and confirm'] },
];

const idfcOptions: RedemptionOption[] = [
  { method: 'Travel Portal (Hotels)', description: 'Book hotels via IDFC FIRST travel portal. Standard redemption value is ₹0.25/point. The "33% bonus" you may see is a bonus *earn* rate on hotel spends, not a redemption uplift.', valuePerPoint: 0.25, icon: 'hotel', isBest: true, tip: 'Use the travel portal for travel — but VPP stays ₹0.25/pt.',
    warning: '33% bonus = bonus earn rate on hotel spend, not a redemption uplift. Redemption value is ₹0.25/point.',
    steps: ['Log in to IDFC FIRST Bank app or my.idfcfirstbank.com', 'Go to Cards → Rewards → Travel Portal', 'Select "Hotels" tab', 'Search for your destination and dates', 'Pay with reward points (₹0.25/pt) — bonus earn applies on the spend portion'] },
  { method: 'Travel Portal (Flights)', description: 'Book flights via IDFC FIRST portal. Standard redemption value is ₹0.25/point. The "13% bonus" is a bonus *earn* rate on flight spends, not a redemption uplift.', valuePerPoint: 0.25, icon: 'plane',
    warning: '13% bonus = bonus earn rate on flight spend, not a redemption uplift. Redemption value is ₹0.25/point.',
    steps: ['IDFC FIRST app → Cards → Rewards → Travel Portal', 'Select "Flights" tab', 'Search flights and select', 'Pay with reward points (₹0.25/pt)'] },
  { method: 'Gift Vouchers', description: 'Redeem for Amazon, Flipkart, and other gift cards.', valuePerPoint: 0.25, icon: 'gift',
    steps: ['IDFC FIRST app → Cards → Rewards → Gift Cards', 'Select brand (Amazon/Flipkart/others)', 'Choose denomination', 'Redeem with points — voucher code sent via email/SMS'] },
  { method: 'Statement Credit', description: 'Convert points to statement credit.', valuePerPoint: 0.25, icon: 'credit-card',
    steps: ['IDFC FIRST app → Cards → Rewards', 'Select "Statement Credit"', 'Enter number of points', 'Credit applied to next billing cycle'] },
  { method: 'Product Catalog', description: 'IDFC FIRST rewards catalog products.', valuePerPoint: 0.20, icon: 'shopping',
    steps: ['IDFC FIRST app → Cards → Rewards → Catalog', 'Browse products', 'Select and confirm — shipped in 10-15 days'] },
];

const idfcBasicOptions: RedemptionOption[] = [
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart gift cards.', valuePerPoint: 0.25, icon: 'gift', isBest: true,
    steps: ['IDFC FIRST app → Cards → Rewards → Gift Cards', 'Select brand and denomination', 'Redeem — voucher sent via email'] },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.20, icon: 'credit-card',
    steps: ['IDFC FIRST app → Rewards → Statement Credit', 'Enter points and confirm'] },
  { method: 'Product Catalog', description: 'Rewards catalog.', valuePerPoint: 0.15, icon: 'shopping',
    steps: ['Rewards → Catalog → Browse and redeem'] },
];

const indusindPremiumOptions: RedemptionOption[] = [
  { method: 'Travel Redemption', description: 'Book flights/hotels via IndusInd travel portal.', valuePerPoint: 1.00, icon: 'plane', isBest: true, tip: 'IndusInd premium cards offer ₹1/pt on travel.',
    steps: ['Log in to IndusInd Bank website → Cards → Rewards', 'Select "Travel" option', 'Search and book flights/hotels', 'Pay with reward points (₹1/pt)'] },
  { method: 'Transfer to KrisFlyer', description: 'Transfer to Singapore Airlines KrisFlyer miles.', valuePerPoint: 0.70, icon: 'transfer', tip: 'KrisFlyer replaced InterMiles as the transfer partner.',
    steps: ['IndusInd → Cards → Rewards → Transfer Points', 'Select KrisFlyer as partner', 'Enter your KrisFlyer membership ID', 'Transfer points — credited in 3-7 days', 'Book flights on singaporeair.com'] },
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart, Myntra, etc.', valuePerPoint: 0.50, icon: 'gift',
    steps: ['IndusInd → Rewards → Gift Cards', 'Select brand and denomination', 'Redeem with points', 'Note: ₹149 + GST redemption fee applies per transaction'] },
  { method: 'Cash Credit', description: 'Convert to cash credit (capped at 50% of balance).', valuePerPoint: 0.30, icon: 'credit-card', tip: 'Cash credit capped at 50% of your total points balance.',
    steps: ['IndusInd → Rewards → Cash Credit', 'Enter points (max 50% of balance)', 'Credit applied to next statement', '₹149 + GST redemption fee applies'] },
];

const indusindMidOptions: RedemptionOption[] = [
  { method: 'Gift Vouchers', description: 'Brand vouchers via IndusInd IndusMoments portal.', valuePerPoint: 0.25, icon: 'gift', isBest: true,
    steps: ['IndusInd → Cards → Rewards → Gift Cards', 'Select brand and redeem', '₹149 + GST redemption fee applies'] },
  { method: 'Cash Credit', description: 'Cash credit (capped at 50% of balance).', valuePerPoint: 0.20, icon: 'credit-card', tip: 'Cash credit limited to 50% of your points balance.',
    steps: ['IndusInd → Rewards → Cash Credit', 'Enter points (max 50% of balance) and confirm', '₹149 + GST fee applies'] },
  { method: 'Product Catalog', description: 'Rewards catalog.', valuePerPoint: 0.15, icon: 'shopping',
    steps: ['IndusInd → Rewards → Catalog → Browse and redeem', '₹149 + GST fee applies'] },
];

// Kotak — June 2025 devaluation: cash credit ₹0.07/pt; non-cash (shopping/recharge/vouchers) ₹0.10/pt.
const kotakOptions: RedemptionOption[] = [
  { method: 'Gift Vouchers / Shopping / Recharge', description: 'Redeem points for brand vouchers, shopping or mobile recharge via Kotak rewards. ₹0.10/pt under June 2025 rates.', valuePerPoint: 0.10, icon: 'gift', isBest: true,
    warning: 'June 2025 devaluation: non-cash redemptions (shopping, vouchers, mobile recharge) capped at ₹0.10/point.',
    steps: ['Kotak Net Banking → Cards → Rewards', 'Select Gift Cards / Shopping / Mobile Recharge', 'Choose item and redeem at ₹0.10/pt'] },
  { method: 'Cash / Statement Credit', description: 'Convert to cash credit against your statement. ₹0.07/pt under June 2025 rates.', valuePerPoint: 0.07, icon: 'credit-card',
    warning: 'June 2025 devaluation: cash redemption value lowered to ₹0.07/point.',
    steps: ['Kotak → Rewards → Cash Credit / Statement Credit', 'Enter points and confirm at ₹0.07/pt'] },
  { method: 'Travel Portal', description: 'Book travel via Kotak portal — uses the same shopping rate of ₹0.10/pt unless a card-specific uplift applies.', valuePerPoint: 0.10, icon: 'plane',
    warning: 'June 2025 devaluation. No verified travel-specific uplift; assume ₹0.10/pt unless your card explicitly offers more.',
    steps: ['Kotak Net Banking → Cards → Rewards → Travel', 'Search flights/hotels and book with points'] },
];

const kotakBasicOptions: RedemptionOption[] = [
  { method: 'Gift Vouchers / Shopping / Recharge', description: 'Brand vouchers, shopping, mobile recharge via Kotak rewards.', valuePerPoint: 0.10, icon: 'gift', isBest: true,
    warning: 'June 2025 devaluation: non-cash redemptions capped at ₹0.10/point.',
    steps: ['Kotak → Rewards → Gift Cards / Shopping', 'Select brand and redeem with points'] },
  { method: 'Cash / Statement Credit', description: 'Cash redemption against statement.', valuePerPoint: 0.07, icon: 'credit-card',
    warning: 'June 2025 devaluation: cash redemption value lowered to ₹0.07/point.',
    steps: ['Kotak → Rewards → Cash Credit', 'Enter points and confirm at ₹0.07/pt'] },
];

const genericRewardOptions: RedemptionOption[] = [
  { method: 'Gift Vouchers', description: 'Redeem for brand gift cards (Amazon, Flipkart, etc.).', valuePerPoint: 0.25, icon: 'gift', isBest: true,
    steps: ['Log in to your bank\'s website or app', 'Navigate to Cards → Rewards/Points', 'Select Gift Vouchers section', 'Choose brand and denomination', 'Redeem — voucher code sent via email'] },
  { method: 'Statement Credit', description: 'Convert to statement credit.', valuePerPoint: 0.20, icon: 'credit-card',
    steps: ['Bank website/app → Cards → Rewards', 'Select "Statement Credit"', 'Enter points and confirm'] },
  { method: 'Product Catalog', description: 'Redeem from rewards catalog.', valuePerPoint: 0.15, icon: 'shopping',
    steps: ['Bank website/app → Cards → Rewards → Catalog', 'Browse products and redeem'] },
];

// YES Bank — public sources only support up to ₹0.25/point. Capped accordingly across tiers.
const yesPremiumOptions: RedemptionOption[] = [
  { method: 'Travel / Gift Vouchers', description: 'Redeem points for travel bookings or brand vouchers via the YES Bank rewards portal at ₹0.25/point.', valuePerPoint: 0.25, icon: 'plane', isBest: true,
    warning: 'Public YES Bank source supports only up to ₹0.25/point. Higher rates (₹1, ₹0.50, ₹0.30/pt) are not verified.',
    steps: ['Log in to YES Bank Net Banking → Cards → Rewards', 'Choose Travel or Gift Cards', 'Redeem points at ₹0.25/pt'] },
  { method: 'Statement Credit', description: 'Convert points to statement credit.', valuePerPoint: 0.20, icon: 'credit-card',
    steps: ['YES Bank → Rewards → Statement Credit', 'Enter points and confirm'] },
];

const yesMidOptions: RedemptionOption[] = [
  { method: 'Travel / Gift Vouchers', description: 'Travel bookings or brand vouchers via YES Bank rewards portal.', valuePerPoint: 0.25, icon: 'gift', isBest: true,
    warning: 'Public YES Bank source supports only up to ₹0.25/point.',
    steps: ['YES Bank → Rewards → Travel / Gift Cards', 'Redeem at ₹0.25/pt'] },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.20, icon: 'credit-card',
    steps: ['YES Bank → Rewards → Statement Credit', 'Confirm redemption'] },
];

const yesBasicOptions: RedemptionOption[] = [
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart vouchers.', valuePerPoint: 0.20, icon: 'gift', isBest: true,
    warning: 'Public YES Bank source supports only up to ₹0.25/point.',
    steps: ['YES Bank → Rewards → Gift Cards', 'Select brand and redeem'] },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.15, icon: 'credit-card',
    steps: ['YES Bank → Rewards → Statement Credit', 'Enter points and confirm'] },
  { method: 'Product Catalog', description: 'Rewards catalog.', valuePerPoint: 0.10, icon: 'shopping',
    steps: ['YES Bank → Rewards → Catalog → Browse and redeem'] },
];

const rblOptions: RedemptionOption[] = [
  { method: 'Travel Portal', description: 'Book travel via RBL portal.', valuePerPoint: 0.60, icon: 'plane', isBest: true,
    steps: ['Log in to RBL Bank website → Cards → Rewards', 'Select Travel section', 'Search flights/hotels and book with points'] },
  { method: 'Gift Vouchers', description: 'Amazon, Flipkart vouchers.', valuePerPoint: 0.30, icon: 'gift',
    steps: ['RBL → Rewards → Gift Cards', 'Select brand and redeem'] },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.20, icon: 'credit-card',
    steps: ['RBL → Rewards → Statement Credit', 'Enter points and confirm'] },
];

const rblBasicOptions: RedemptionOption[] = [
  { method: 'Gift Vouchers', description: 'Brand vouchers.', valuePerPoint: 0.20, icon: 'gift', isBest: true,
    steps: ['RBL → Rewards → Gift Cards', 'Select brand and redeem'] },
  { method: 'Statement Credit', description: 'Statement credit.', valuePerPoint: 0.15, icon: 'credit-card',
    steps: ['RBL → Rewards → Statement Credit', 'Confirm redemption'] },
];

// HDFC Marriott Bonvoy: card earns Marriott Bonvoy points DIRECTLY (not HDFC Reward Points).
// Therefore SmartBuy/vouchers/statement credit do NOT apply.
const hdfcMarriottOptions: RedemptionOption[] = [
  { method: 'Marriott Bonvoy Free Nights', description: 'Use Marriott Bonvoy points (earned directly on the card) for free award nights at Marriott properties worldwide.', valuePerPoint: 0.75, icon: 'hotel', isBest: true, tip: 'Off-peak award nights and Cat 4-5 properties typically give the best ₹/pt value.',
    warning: 'Estimate only. Free-night rupee value depends on hotel, date, category and Marriott devaluation. Card earns Marriott Bonvoy points directly — these are NOT HDFC Reward Points.',
    steps: ['Log in to your Marriott Bonvoy account on marriott.com or the Bonvoy app', 'Search for award nights at your destination', 'Filter by points-only or Cash + Points', 'Book your award night using the points earned on this card'] },
  { method: 'Hotel + Air Package', description: 'Combine Marriott Bonvoy points for a hotel stay + airline transfer to a frequent flyer program.', valuePerPoint: 0.50, icon: 'transfer',
    warning: 'Estimate only. Bonvoy → airline transfer ratios and award seat availability vary by partner.',
    steps: ['Log in to your Marriott Bonvoy account', 'Choose "Hotel + Air Package" or "Transfer Points to Airline"', 'Select your airline partner and enter membership number', 'Transfer at the published Bonvoy ratio'] },
];

// Scapia — only Scapia App travel; no verified statement-credit route.
const scapiaOptions: RedemptionOption[] = [
  { method: 'Scapia App Travel', description: 'Book flights and hotels via Scapia App. 5 Scapia Coins = ₹1.', valuePerPoint: 0.20, icon: 'plane', isBest: true, tip: 'Only redeem on Scapia App for full value. 5 coins = ₹1.',
    steps: ['Open the Scapia App on your phone', 'Go to Travel section', 'Search for flights or hotels', 'At checkout, pay with Scapia Coins (5 coins = ₹1)', 'Booking confirmation sent via app and email'] },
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
  // HDFC Millennia
  { cardId: 'hdfc-millennia', options: [
    { method: 'Statement Credit', description: 'Convert points to statement credit at 1 point = ₹1.', valuePerPoint: 1.00, icon: 'credit-card', isBest: true, tip: 'Statement credit gives full ₹1/pt — the best redemption for Millennia.',
      steps: ['HDFC NetBanking → Cards → Reward Points', 'Select "Statement Credit"', 'Enter points and confirm', 'Credit applied to your next statement at ₹1/pt'] },
    { method: 'SmartBuy Travel/Vouchers', description: 'Book flights/hotels or buy vouchers via HDFC SmartBuy. 1 point = ₹0.30.', valuePerPoint: 0.30, icon: 'plane', tip: 'SmartBuy gives only ₹0.30/pt. Max 50% of transaction payable via points. ₹99 + GST redemption fee.',
      steps: ['Log in to HDFC SmartBuy (smartbuy.hdfcbank.com)', 'Search flights/hotels (via Goibibo) or gift vouchers', 'At checkout, select "Pay with Reward Points"', 'Slide to choose how many points to use (max 50% of fare)', 'Note: ₹99 + GST redemption fee charged per transaction', 'Points deducted at ₹0.30/pt'] },
    { method: 'Product Catalog', description: 'Redeem for products from HDFC catalog.', valuePerPoint: 0.15, icon: 'shopping',
      steps: ['NetBanking → Cards → Reward Points → Catalog', 'Browse and select', 'Confirm — ships in 7-15 days'] },
  ], notes: 'Millennia statement credit gives ₹1/pt — much better than SmartBuy (₹0.30/pt). Always prefer statement credit.' },
  // HDFC Basic
  { cardId: 'hdfc-shoppers-stop', options: hdfcBasicOptions },
  // HDFC Travel
  { cardId: 'hdfc-marriott-bonvoy', options: hdfcMarriottOptions, notes: 'This card earns Marriott Bonvoy points DIRECTLY (not HDFC Reward Points). Use Bonvoy free nights as the primary redemption.', warning: 'Card earns Marriott Bonvoy points directly — SmartBuy, vouchers and statement-credit redemption routes do NOT apply here.' },

  // ICICI Premium
  { cardId: 'icici-emeralde', options: iciciPremiumOptions, notes: 'Emeralde earns 3% base rewards. Use ICICI iShop portal for ₹1/pt on travel. Merchant checkout (e.g. Apple iShop) gives only ₹0.25/pt.' },
  { cardId: 'icici-sapphiro', options: iciciPremiumOptions },
  // ICICI Mid
  { cardId: 'icici-rubyx', options: iciciMidOptions },
  { cardId: 'icici-coral', options: iciciMidOptions },
  { cardId: 'icici-platinum', options: iciciMidOptions },
  { cardId: 'icici-makemytrip', options: iciciMidOptions, notes: 'MakeMyTrip card points are best used via the MMT platform.' },
  { cardId: 'icici-manchester-united', options: iciciMidOptions },
  { cardId: 'icici-times-black', options: iciciPremiumOptions, notes: 'Times Black earns 2% base value. iShop portal gives ₹1/pt for travel and ₹0.60/pt for vouchers. Avoid merchant checkout (₹0.25/pt).' },

  // Axis EDGE Miles cards (rupee-denominated miles, NOT EDGE Reward Points)
  { cardId: 'axis-atlas', options: axisEdgeMilesOptions, notes: 'EDGE Miles = ₹1 each on TRAVEL EDGE. No devaluation risk as they are ₹-denominated. Mechanics differ from EDGE Reward cards (Magnus/Reserve/Privilege/Select).' },
  // Axis EDGE Rewards cards (traditional points, transfer to partners)
  { cardId: 'axis-magnus', options: axisEdgeRewardsPremiumOptions, notes: 'EDGE Reward Points. Magnus was devalued post-2024 — verify current transfer ratios in Axis Mobile.' },
  { cardId: 'axis-reserve', options: axisEdgeRewardsPremiumOptions, notes: 'EDGE Reward Points. Travel value depends on the partner you transfer to and award availability.' },
  { cardId: 'axis-citi-prestige', options: axisEdgeRewardsPremiumOptions, notes: 'EDGE Reward Points (post Citi-Axis migration).' },
  // Axis Mid
  { cardId: 'axis-neo', options: axisMidOptions },
  { cardId: 'axis-vistara', options: axisMidOptions, notes: 'Vistara has merged into Air India (12 Nov 2024). Club Vistara points migrated to Air India Maharaja Club — redeem there.', warning: 'Vistara flights and Club Vistara migrated into Air India effective 12 Nov 2024. Use Air India Maharaja Club for award redemptions.' },
  { cardId: 'axis-privilege', options: axisEdgeRewardsPremiumOptions, notes: 'EDGE Reward Points — premium tier mechanics, separated from EDGE Miles.' },
  { cardId: 'axis-select', options: axisEdgeRewardsPremiumOptions, notes: 'EDGE Reward Points — premium tier mechanics, separated from EDGE Miles.' },
  { cardId: 'axis-lic-signature', options: [
    { method: 'Gift Cards (Amazon/Flipkart)', description: 'Redeem reward points for Amazon, Flipkart, or Axis Bank gift cards at 1:1 value (1000 pts = ₹1000).', valuePerPoint: 1.00, icon: 'gift', isBest: true, tip: '1 point = ₹1 on gift cards — this is the best and simplest redemption.',
      steps: ['Call Axis Bank customer care at 1800 419 0064', 'Request reward points redemption for e-vouchers/gift cards', 'Choose Amazon/Flipkart/Axis Bank gift card', 'Provide denomination (1000 pts = ₹1000)', 'Gift card code sent via email/SMS within 3-5 days'] },
    { method: 'TRAVEL EDGE Portal', description: 'Book flights and hotels via Axis TRAVEL EDGE portal.', valuePerPoint: 0.50, icon: 'plane',
      steps: ['Visit traveledge.axisbank.com', 'Log in with Axis credentials', 'Search flights/hotels', 'Pay with reward points at checkout'] },
    { method: 'Statement Credit', description: 'Convert points to statement credit.', valuePerPoint: 0.30, icon: 'credit-card',
      steps: ['Call Axis Bank at 1800 419 0064', 'Request statement credit redemption', 'Points deducted at ₹0.30/pt'] },
    { method: 'Product Catalog', description: 'Redeem from LIC rewards catalog (electronics, appliances, etc.).', valuePerPoint: 0.50, icon: 'shopping',
      steps: ['Call Axis Bank customer care', 'Ask for LIC rewards catalog', 'Select product and confirm', 'Product shipped in 10-15 days'] },
  ], notes: 'LIC Signature gives 1:1 value on gift cards (1000 pts = ₹1000 Amazon). Always redeem for gift cards.' },

  { cardId: 'sbi-aurum', options: sbiAurumOptions, notes: 'Aurum is SBI\'s best card for redemption value — ₹1/pt on travel.' },
  { cardId: 'sbi-elite', options: sbiPremiumOptions, notes: 'Elite earns standard SBI Reward Points — ₹0.50/pt via travel partners. Different mechanics from the SBI MILES family.' },
  { cardId: 'sbi-miles-elite', options: sbiMilesOptions, notes: 'SBI MILES family uses Travel Credits, NOT standard SBI Reward Points. 1 Travel Credit = ₹1, redeemable only against eligible travel transactions on the SBI Card portal.' },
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
  { cardId: 'indusind-pinnacle', options: indusindPremiumOptions, notes: 'Pinnacle offers ₹1/pt on travel. KrisFlyer is the transfer partner (InterMiles removed). ₹149+GST redemption fee per transaction.' },
  { cardId: 'indusind-legend', options: indusindPremiumOptions, notes: 'Legend has been devalued. KrisFlyer transfer available. Cash credit capped at 50% of balance. ₹149+GST fee per redemption.' },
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

  // New additions
  { cardId: 'hdfc-6e-rewards-xl', options: hdfcMidOptions, notes: '6E Rewards are best used for IndiGo flight bookings — 5% value on IndiGo, 3% on dining/groceries.' },
  { cardId: 'hdfc-diners-bizblack', options: hdfcPremiumOptions, notes: 'BizBlack offers ₹1/pt via SmartBuy — ideal for business expense optimization.' },
  { cardId: 'idfc-mayura', options: idfcOptions, notes: 'Mayura points are worth ₹0.50/pt. Use travel portal for best value.' },
  { cardId: 'hsbc-travelone', options: genericRewardOptions, notes: 'Transfer points to airline/hotel partners for best travel value.' },
  { cardId: 'hsbc-premier', options: genericRewardOptions, notes: 'Premier points transfer to multiple airline & hotel partners at good rates.' },
  { cardId: 'axis-aura', options: axisMidOptions },
  { cardId: 'axis-rewards', options: axisMidOptions },
  { cardId: 'kotak-insignia', options: kotakOptions, notes: 'Insignia offers top-tier Kotak redemption value via travel portal.' },
  { cardId: 'sbi-irctc', options: sbiBasicOptions, notes: 'IRCTC points are best used for train bookings on the IRCTC portal.' },
  { cardId: 'indusind-pioneer-heritage', options: indusindPremiumOptions, notes: 'Pioneer Heritage points transfer to airline partners for premium value.' },

  // Niche / co-branded additions
  { cardId: 'icici-emeralde-private', options: iciciPremiumOptions, notes: 'Same premium redemption as Emeralde — iShop travel for ₹1/pt.' },
  { cardId: 'axis-myzone-kp', options: axisMidOptions },
  { cardId: 'hdfc-bizpower', options: hdfcBasicOptions },
  { cardId: 'sbi-simply-save-rupay', options: sbiBasicOptions },
  { cardId: 'axis-flipkart-super-elite', options: axisMidOptions },
  { cardId: 'kotak-white-reserve', options: kotakOptions, notes: 'White Reserve points are best redeemed for travel with 0% forex.' },
  { cardId: 'indusind-duo', options: indusindMidOptions },
  { cardId: 'sbi-irctc-premier', options: sbiPremiumOptions, notes: 'Premier version offers 10% value on IRCTC train bookings.' },
  { cardId: 'bob-irctc', options: genericRewardOptions },
];

export function getRedemptionForCard(cardId: string): CardRedemption | null {
  return cardRedemptions.find(r => r.cardId === cardId) ?? null;
}
