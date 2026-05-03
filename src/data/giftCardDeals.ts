// ─────────────────────────────────────────────────────────────────────────────
// Gift-card deal data (Batch 16).
//
// IMPORTANT — verification rule:
//   We do NOT add deals from blogs, Reddit, YouTube or aggregator pages.
//   A deal only enters this file once it has been confirmed against the
//   official platform/app/page or an admin-supplied screenshot, with a
//   sourceUrl and lastVerified date.
//
//   While the Indian gift-card market is highly time-sensitive (offers rotate
//   weekly), we ship the file empty rather than invent values. The optimizer
//   in src/lib/giftCardDealOptimizer.ts handles the "no verified deal yet"
//   case explicitly.
//
//   Admins can append entries below as deals are verified.
// ─────────────────────────────────────────────────────────────────────────────

export interface GiftCardDeal {
  dealId: string;
  platformId: string;
  giftCardBrand: string;
  giftCardCategory?: string;
  platformDiscountPercent?: number;
  platformDiscountFlatAmount?: number;
  minVoucherAmount?: number;
  maxVoucherAmount?: number;
  /** Cap on the absolute discount (e.g. "10% up to ₹500"). */
  maxDiscountAmount?: number;
  processingFeePercent?: number;
  processingFeeFlatAmount?: number;
  gstOnProcessingFee?: boolean;
  dealStartDate?: string;
  dealEndDate?: string;
  sourceUrl: string;
  lastVerified: string;
  active: boolean;
  warningNote?: string;
}

export const giftCardDeals: GiftCardDeal[] = [
  // No officially-verified live deals at this time.
  // Append entries here only with a sourceUrl pointing to the platform/app
  // page or an admin-supplied screenshot, and an explicit lastVerified date.
];

export function getActiveDealsForBrand(brand: string): GiftCardDeal[] {
  const target = brand.trim().toLowerCase();
  return giftCardDeals.filter(
    (d) => d.active && d.giftCardBrand.trim().toLowerCase() === target,
  );
}

export function listVerifiedBrands(): string[] {
  const set = new Set<string>();
  for (const d of giftCardDeals) if (d.active) set.add(d.giftCardBrand);
  return Array.from(set).sort();
}
