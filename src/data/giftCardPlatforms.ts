// ─────────────────────────────────────────────────────────────────────────────
// Gift-card platform directory (Batch 16).
//
// This file lists where users can buy gift cards in India. Listing a platform
// here is NOT a claim that a deal is currently live — that lives in
// giftCardDeals.ts with verified discount, fee and timing.
//
// Verification rules (project rule, do not relax):
//   • Only mark verificationStatus = 'verified_source' when the platform is
//     a known, currently-operating gift-card source confirmed against its own
//     site/app/policy page.
//   • Use 'needs_deal_verification' when the platform exists but we have no
//     freshly-verified live deal.
//   • Never copy specific discount % into this file — that belongs in
//     giftCardDeals.ts and must come from official platform pages or
//     admin-supplied screenshots.
// ─────────────────────────────────────────────────────────────────────────────

export type GiftCardPlatformType =
  | 'bank_portal'
  | 'marketplace'
  | 'wallet_app'
  | 'rewards_app'
  | 'brand_direct';

export type GiftCardVerificationStatus =
  | 'verified_source'
  | 'needs_deal_verification';

export interface GiftCardPlatform {
  platformId: string;
  platformName: string;
  platformType: GiftCardPlatformType;
  websiteUrl?: string;
  appUrl?: string;
  sourceUrl: string;
  lastChecked: string;
  verificationStatus: GiftCardVerificationStatus;
  notes?: string;
}

export const giftCardPlatforms: GiftCardPlatform[] = [
  {
    platformId: 'hdfc-smartbuy-gyftr',
    platformName: 'HDFC SmartBuy (Gyftr)',
    platformType: 'bank_portal',
    websiteUrl: 'https://offers.smartbuy.hdfcbank.com/giftcards',
    sourceUrl: 'https://offers.smartbuy.hdfcbank.com/giftcards',
    lastChecked: '2026-05-03',
    verificationStatus: 'needs_deal_verification',
    notes: 'HDFC bank-only portal. Brand-level discounts and ₹/RP-level offers vary by week.',
  },
  {
    platformId: 'gyftr-direct',
    platformName: 'Gyftr (direct)',
    platformType: 'marketplace',
    websiteUrl: 'https://www.gyftr.com/',
    sourceUrl: 'https://www.gyftr.com/',
    lastChecked: '2026-05-03',
    verificationStatus: 'needs_deal_verification',
  },
  {
    platformId: 'woohoo',
    platformName: 'Woohoo',
    platformType: 'marketplace',
    websiteUrl: 'https://www.woohoo.in/',
    sourceUrl: 'https://www.woohoo.in/',
    lastChecked: '2026-05-03',
    verificationStatus: 'needs_deal_verification',
  },
  {
    platformId: 'amazon-gift-card-store',
    platformName: 'Amazon Gift Card Store',
    platformType: 'marketplace',
    websiteUrl: 'https://www.amazon.in/gift-cards',
    sourceUrl: 'https://www.amazon.in/gift-cards',
    lastChecked: '2026-05-03',
    verificationStatus: 'needs_deal_verification',
    notes: 'Most third-party brands sold at face value with occasional bank/card-linked offers.',
  },
  {
    platformId: 'paytm-gift-cards',
    platformName: 'Paytm Gift Cards',
    platformType: 'wallet_app',
    websiteUrl: 'https://paytm.com/gift-cards',
    sourceUrl: 'https://paytm.com/gift-cards',
    lastChecked: '2026-05-03',
    verificationStatus: 'needs_deal_verification',
  },
  {
    platformId: 'phonepe-gift-cards',
    platformName: 'PhonePe Gift Cards',
    platformType: 'wallet_app',
    websiteUrl: 'https://www.phonepe.com/',
    sourceUrl: 'https://www.phonepe.com/',
    lastChecked: '2026-05-03',
    verificationStatus: 'needs_deal_verification',
  },
  {
    platformId: 'park-plus',
    platformName: 'Park+',
    platformType: 'rewards_app',
    appUrl: 'https://parkplus.io/',
    sourceUrl: 'https://parkplus.io/',
    lastChecked: '2026-05-03',
    verificationStatus: 'needs_deal_verification',
    notes: 'In-app brand vouchers. Discounts and inventory rotate frequently.',
  },
  {
    platformId: 'magicpin',
    platformName: 'magicpin',
    platformType: 'rewards_app',
    websiteUrl: 'https://magicpin.in/vouchers/',
    sourceUrl: 'https://magicpin.in/vouchers/',
    lastChecked: '2026-05-03',
    verificationStatus: 'needs_deal_verification',
  },
  {
    platformId: 'hubble',
    platformName: 'Hubble Money',
    platformType: 'rewards_app',
    appUrl: 'https://hubble.money/',
    sourceUrl: 'https://hubble.money/',
    lastChecked: '2026-05-03',
    verificationStatus: 'needs_deal_verification',
  },
  {
    platformId: 'zingoy',
    platformName: 'Zingoy',
    platformType: 'marketplace',
    websiteUrl: 'https://www.zingoy.com/gift-cards',
    sourceUrl: 'https://www.zingoy.com/gift-cards',
    lastChecked: '2026-05-03',
    verificationStatus: 'needs_deal_verification',
  },
  {
    platformId: 'freecharge',
    platformName: 'Freecharge',
    platformType: 'wallet_app',
    websiteUrl: 'https://www.freecharge.in/',
    sourceUrl: 'https://www.freecharge.in/',
    lastChecked: '2026-05-03',
    verificationStatus: 'needs_deal_verification',
  },
  {
    platformId: 'mobikwik',
    platformName: 'MobiKwik',
    platformType: 'wallet_app',
    websiteUrl: 'https://www.mobikwik.com/',
    sourceUrl: 'https://www.mobikwik.com/',
    lastChecked: '2026-05-03',
    verificationStatus: 'needs_deal_verification',
  },
  {
    platformId: 'xoxoday-plum',
    platformName: 'Xoxoday Plum',
    platformType: 'marketplace',
    websiteUrl: 'https://www.xoxoday.com/plum',
    sourceUrl: 'https://www.xoxoday.com/plum',
    lastChecked: '2026-05-03',
    verificationStatus: 'needs_deal_verification',
    notes: 'Primarily B2B / rewards distribution, but also used by individuals.',
  },
  {
    platformId: 'cred-store',
    platformName: 'CRED Store',
    platformType: 'rewards_app',
    appUrl: 'https://cred.club/',
    sourceUrl: 'https://cred.club/',
    lastChecked: '2026-05-03',
    verificationStatus: 'needs_deal_verification',
  },
  {
    platformId: 'savesage',
    platformName: 'SaveSage',
    platformType: 'rewards_app',
    appUrl: 'https://savesage.club/',
    sourceUrl: 'https://savesage.club/',
    lastChecked: '2026-05-03',
    verificationStatus: 'needs_deal_verification',
  },
];

export function getPlatform(platformId: string): GiftCardPlatform | undefined {
  return giftCardPlatforms.find((p) => p.platformId === platformId);
}
