// ────────────────────────────────────────────────────────────────
//  Merchant directory for Spend Optimizer
//  This is intentionally a small, curated list. Merchant rewards
//  in India vary heavily by MCC, payment path (in-app vs UPI vs
//  wallet), and issuer exclusions. Keep entries conservative and
//  flag uncertainty via warningNote.
//
//  NOTE: We do not expose MCC to users. MCC is internal metadata
//  used only by merchantRuleResolver for accuracy/warnings.
// ────────────────────────────────────────────────────────────────

import type { Category } from './cards';

export interface Merchant {
  merchantId: string;
  displayName: string;
  defaultCategory: Category;
  aliases: string[];
  warningNote?: string;
  active: boolean;
}

export const merchants: Merchant[] = [
  {
    merchantId: 'amazon',
    displayName: 'Amazon',
    defaultCategory: 'online',
    aliases: ['amazon.in', 'amazon india'],
    warningNote: 'Reward behavior may differ for Amazon Pay balance loads, gift cards / vouchers, and third-party sellers. Verify card T&C.',
    active: true,
  },
  {
    merchantId: 'flipkart',
    displayName: 'Flipkart',
    defaultCategory: 'online',
    aliases: ['flipkart.com'],
    warningNote: 'Some issuers exclude gift cards, wallet loads, and select MCCs on Flipkart purchases.',
    active: true,
  },
  {
    merchantId: 'swiggy',
    displayName: 'Swiggy',
    defaultCategory: 'dining',
    aliases: ['swiggy food', 'swiggy instamart', 'instamart', 'dineout', 'swiggy dineout'],
    warningNote: 'Covers Swiggy Food, Instamart and Dineout. Swiggy Genie is listed separately because card offers can treat it differently.',
    active: true,
  },
  {
    merchantId: 'swiggy-genie',
    displayName: 'Swiggy Genie',
    defaultCategory: 'other',
    aliases: ['genie', 'swiggy genie', 'pick up and drop'],
    warningNote: 'Swiggy Genie is a pick-up and drop service. It is not part of Swiggy Food, Instamart or Dineout offers.',
    active: true,
  },
  {
    merchantId: 'zomato',
    displayName: 'Zomato',
    defaultCategory: 'dining',
    aliases: ['zomato gold', 'zomato dining'],
    active: true,
  },
  {
    merchantId: 'district',
    displayName: 'District Movies (app / website)',
    defaultCategory: 'entertainment',
    aliases: ['district', 'district movies', 'district app', 'district by zomato', 'district tickets'],
    warningNote: 'Movie tickets booked in the District app or website. Partner value back offers usually need an online card payment, not UPI.',
    active: true,
  },
  {
    merchantId: 'bigbasket',
    displayName: 'BigBasket',
    defaultCategory: 'groceries',
    aliases: ['bbnow', 'bb now', 'bigbasket.com'],
    active: true,
  },
  {
    merchantId: 'blinkit',
    displayName: 'Blinkit',
    defaultCategory: 'groceries',
    aliases: ['grofers'],
    active: true,
  },
  {
    merchantId: 'zepto',
    displayName: 'Zepto',
    defaultCategory: 'groceries',
    aliases: [],
    active: true,
  },
  {
    merchantId: 'myntra',
    displayName: 'Myntra',
    defaultCategory: 'fashion',
    aliases: [],
    active: true,
  },
  {
    merchantId: 'ajio',
    displayName: 'Ajio',
    defaultCategory: 'fashion',
    aliases: [],
    active: true,
  },
  {
    merchantId: 'nykaa',
    displayName: 'Nykaa',
    defaultCategory: 'fashion',
    aliases: ['nykaa fashion'],
    active: true,
  },
  {
    merchantId: 'makemytrip-hotels',
    displayName: 'MakeMyTrip — Hotels',
    defaultCategory: 'travel',
    aliases: ['mmt hotels', 'makemytrip hotel'],
    warningNote: 'Hotel bookings via the MakeMyTrip app/website. Card rewards differ from flight bookings.',
    active: true,
  },
  {
    merchantId: 'makemytrip-flights',
    displayName: 'MakeMyTrip — Flights',
    defaultCategory: 'travel',
    aliases: ['mmt flights', 'makemytrip flight'],
    warningNote: 'Flight bookings via the MakeMyTrip app/website. Card rewards differ from hotel bookings.',
    active: true,
  },
  {
    merchantId: 'cleartrip',
    displayName: 'Cleartrip',
    defaultCategory: 'travel',
    aliases: [],
    active: true,
  },
  {
    merchantId: 'ixigo',
    displayName: 'ixigo',
    defaultCategory: 'travel',
    aliases: [],
    active: true,
  },
  {
    merchantId: 'uber',
    displayName: 'Uber',
    defaultCategory: 'travel',
    aliases: ['uber rides', 'uber eats'],
    active: true,
  },
  {
    merchantId: 'ola',
    displayName: 'Ola',
    defaultCategory: 'travel',
    aliases: ['ola cabs'],
    active: true,
  },
  {
    merchantId: 'urban-company',
    displayName: 'Urban Company',
    defaultCategory: 'other',
    aliases: ['urban company', 'urbancompany', 'urban clap'],
    active: true,
  },
  {
    merchantId: 'tata-neu',
    displayName: 'Tata Neu (app/website)',
    defaultCategory: 'online',
    aliases: ['tataneu', 'tata neu app', 'croma', 'westside', 'tata cliq', 'bigbasket via tata neu', '1mg via tata neu', 'airasia india'],
    warningNote: 'Accelerated NeuCoins apply only when paying through the Tata Neu app/website on Tata brands. Buying directly on partner sites (e.g. croma.com) earns the base rate.',
    active: true,
  },
  {
    merchantId: 'indigo',
    displayName: 'IndiGo (goindigo.in / 6E app)',
    defaultCategory: 'travel',
    aliases: ['goindigo', '6e', 'indigo airlines'],
    warningNote: 'Accelerated 6E Rewards apply on IndiGo flight bookings via goindigo.in or the 6E app. OTA bookings usually earn the base rate.',
    active: true,
  },
  {
    merchantId: 'marriott',
    displayName: 'Marriott Bonvoy hotels',
    defaultCategory: 'travel',
    aliases: ['marriott', 'marriott bonvoy', 'jw marriott', 'le meridien', 'sheraton', 'westin', 'st regis', 'ritz carlton'],
    warningNote: 'Accelerated earn on participating Marriott Bonvoy properties booked direct (marriott.com or property). OTA bookings earn the base rate.',
    active: true,
  },
  {
    merchantId: 'yatra',
    displayName: 'Yatra (yatra.com / app)',
    defaultCategory: 'travel',
    aliases: ['yatra.com', 'yatra app'],
    warningNote: 'Accelerated Yatra rewards apply on bookings via yatra.com or the Yatra app.',
    active: true,
  },
  {
    merchantId: 'irctc',
    displayName: 'IRCTC (irctc.co.in / Rail Connect)',
    defaultCategory: 'travel',
    aliases: ['irctc.co.in', 'rail connect', 'indian railways'],
    warningNote: 'Accelerated rewards on rail ticket bookings via the IRCTC website/app. Convenience fee and PG charges are extra.',
    active: true,
  },
  {
    merchantId: 'easemytrip',
    displayName: 'EaseMyTrip (easemytrip.com / app)',
    defaultCategory: 'travel',
    aliases: ['emt', 'easemytrip.com'],
    warningNote: 'Accelerated rewards on bookings via easemytrip.com or the EaseMyTrip app.',
    active: true,
  },
  {
    merchantId: 'bookmyshow',
    displayName: 'BookMyShow',
    defaultCategory: 'online',
    aliases: ['bms', 'bookmyshow.com'],
    active: true,
  },
  {
    merchantId: 'cultfit',
    displayName: 'Cult.fit',
    defaultCategory: 'online',
    aliases: ['cult.fit', 'curefit', 'cure.fit'],
    active: true,
  },
  {
    merchantId: 'sonyliv',
    displayName: 'Sony LIV',
    defaultCategory: 'online',
    aliases: ['sony liv', 'sonyliv.com'],
    active: true,
  },
  {
    merchantId: 'tatacliq',
    displayName: 'Tata CLiQ',
    defaultCategory: 'online',
    aliases: ['tatacliq.com', 'tata cliq'],
    warningNote: 'Direct purchases on tatacliq.com. Paying via Tata Neu app uses a separate merchant entry.',
    active: true,
  },
  {
    merchantId: 'reliance-smart',
    displayName: 'Reliance Smart / SmartBazaar',
    defaultCategory: 'groceries',
    aliases: ['reliance smart superstore', 'smart bazaar', 'smartbazaar', 'reliance retail', 'smart superstore'],
    warningNote: 'Accelerated rewards depend on payment path (POS vs online) and issuer merchant tagging.',
    active: true,
  },
  {
    merchantId: 'oyo',
    displayName: 'OYO',
    defaultCategory: 'travel',
    aliases: ['oyo rooms', 'oyo.com', 'oyorooms'],
    active: true,
  },
  {
    merchantId: 'samsung-shop',
    displayName: 'Samsung Shop (Samsung.com / app / Exclusive Stores)',
    defaultCategory: 'electronics',
    aliases: ['samsung.com', 'samsung shop', 'samsung exclusive store', 'samsung india'],
    warningNote: 'Samsung purchases via Amazon / Flipkart / Croma do NOT qualify for the Samsung-shop accelerated rate.',
    active: true,
  },
  {
    merchantId: 'croma',
    displayName: 'Croma (croma.com / stores)',
    defaultCategory: 'electronics',
    aliases: ['croma.com', 'croma retail'],
    active: true,
  },
  {
    merchantId: 'reliance-digital',
    displayName: 'Reliance Digital',
    defaultCategory: 'electronics',
    aliases: ['reliancedigital.in', 'reliance digital retail'],
    active: true,
  },
  {
    merchantId: 'phonepe',
    displayName: 'PhonePe app',
    defaultCategory: 'utilities',
    aliases: ['phonepe app', 'phonepe recharge', 'phonepe bills', 'phonepe insurance', 'phonepe travel'],
    warningNote: 'Accelerated rewards apply only when the spend is made in the PhonePe app (recharges, utility and bill payments, travel and insurance via PhonePe). The same spends made outside PhonePe usually earn nothing on PhonePe co-brand cards.',
    active: true,
  },
  // ── Wholesale / B2B (MCC 5300) ──
  {
    merchantId: 'metro-cash-carry',
    displayName: 'Metro Cash & Carry',
    defaultCategory: 'wholesale',
    aliases: ['metro', 'metro wholesale', 'metro cash and carry', 'metro india'],
    warningNote: 'Metro typically processes as MCC 5300 (wholesale). Cards marked verified earn their base rate here; accelerated category rates (like online or grocery multipliers) do not apply.',
    active: true,
  },
  {
    merchantId: 'booker-wholesale',
    displayName: 'Booker Wholesale',
    defaultCategory: 'wholesale',
    aliases: ['booker'],
    warningNote: 'Wholesale (MCC 5300) spends are excluded or capped by many Indian issuers. Verify your card T&C before a large swipe.',
    active: true,
  },
  {
    merchantId: 'udaan',
    displayName: 'Udaan',
    defaultCategory: 'wholesale',
    aliases: ['udaan.com', 'udaan b2b'],
    warningNote: 'Wholesale (MCC 5300) spends are excluded or capped by many Indian issuers. Verify your card T&C before a large swipe.',
    active: true,
  },
  {
    merchantId: 'jiomart-wholesale',
    displayName: 'JioMart Wholesale',
    defaultCategory: 'wholesale',
    aliases: ['jiomart b2b', 'jio mart wholesale', 'jiomart partner'],
    warningNote: 'Wholesale (MCC 5300) spends are excluded or capped by many Indian issuers. Verify your card T&C before a large swipe.',
    active: true,
  },
  // ── Common everyday merchants ──
  {
    merchantId: 'dmart',
    displayName: 'DMart',
    defaultCategory: 'groceries',
    aliases: ['d-mart', 'd mart', 'avenue supermarts'],
    active: true,
  },
  {
    merchantId: 'apollo-pharmacy',
    displayName: 'Apollo Pharmacy',
    defaultCategory: 'pharmacy',
    aliases: ['apollo', 'apollo 24|7', 'apollo247'],
    active: true,
  },
  {
    merchantId: 'netmeds',
    displayName: 'Netmeds',
    defaultCategory: 'pharmacy',
    aliases: ['netmeds.com'],
    active: true,
  },
  {
    merchantId: 'airtel',
    displayName: 'Airtel',
    defaultCategory: 'telecom',
    aliases: ['airtel thanks', 'airtel postpaid', 'airtel prepaid', 'airtel dth', 'airtel xstream'],
    active: true,
  },
  {
    merchantId: 'jio',
    displayName: 'Jio',
    defaultCategory: 'telecom',
    aliases: ['reliance jio', 'jio recharge', 'myjio'],
    active: true,
  },
  {
    merchantId: 'petrol-pump',
    displayName: 'Petrol pump (HP / IOCL / BPCL)',
    defaultCategory: 'fuel',
    aliases: ['petrol', 'diesel', 'fuel', 'hp petrol', 'hpcl', 'iocl', 'indian oil', 'indianoil', 'bpcl', 'bharat petroleum', 'hindustan petroleum'],
    warningNote: 'Fuel earn varies sharply by issuer, pump network, and payment path (POS vs app). Many cards exclude fuel entirely; check card T&C.',
    active: true,
  },
  {
    merchantId: 'nobroker-rent',
    displayName: 'NoBroker Rent Pay',
    defaultCategory: 'rent',
    aliases: ['nobroker', 'no broker', 'nobroker pay'],
    warningNote: 'Rent payments through fintech routes carry a convenience fee and are excluded from rewards by most issuers.',
    active: true,
  },
  {
    merchantId: 'cred-rent',
    displayName: 'CRED Rent Pay',
    defaultCategory: 'rent',
    aliases: ['cred rent', 'credrent', 'cred pay rent'],
    warningNote: 'Rent payments through fintech routes carry a convenience fee and are excluded from rewards by most issuers.',
    active: true,
  },
];


/** Airtel Axis preferred partners: app/website only, value back needs an online card payment. */
export const PREFERRED_PARTNER_MERCHANTS = ['district', 'zomato', 'blinkit'] as const;
export const isPreferredPartnerMerchant = (id?: string) =>
  !!id && (PREFERRED_PARTNER_MERCHANTS as readonly string[]).includes(id);

export function getMerchant(id: string): Merchant | undefined {
  return merchants.find((m) => m.merchantId === id && m.active);
}

export function merchantsForCategory(category: Category): Merchant[] {
  return merchants.filter((m) => m.active && m.defaultCategory === category);
}
