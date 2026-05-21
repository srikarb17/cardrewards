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
    aliases: ['swiggy food', 'swiggy instamart', 'instamart', 'dineout', 'genie'],
    warningNote: 'Behavior can vary across Swiggy Food, Instamart, Dineout, and Genie. Verify card-specific caps.',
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
];

export function getMerchant(id: string): Merchant | undefined {
  return merchants.find((m) => m.merchantId === id && m.active);
}

export function merchantsForCategory(category: Category): Merchant[] {
  return merchants.filter((m) => m.active && m.defaultCategory === category);
}
