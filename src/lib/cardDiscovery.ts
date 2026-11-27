import { cardMatchesSearch } from "./cardSearch";
// Display-only helpers for the Cards discovery page.
// Pure functions over allCards — does NOT modify rewardEngine logic.

import type { CreditCard, Category } from "@/data/cards";
import { categoryLabels } from "@/data/cards";

export type FeeBucket = "all" | "free" | "low" | "mid" | "premium";
export type RewardStyle = "all" | "cashback" | "rewards" | "travel";

export const FEE_BUCKETS: { value: FeeBucket; label: string; min: number; max: number }[] = [
  { value: "all", label: "Any fee", min: -1, max: Infinity },
  { value: "free", label: "Free / LTF", min: 0, max: 0 },
  { value: "low", label: "Under ₹1,000", min: 1, max: 999 },
  { value: "mid", label: "₹1,000–4,999", min: 1000, max: 4999 },
  { value: "premium", label: "₹5,000+", min: 5000, max: Infinity },
];

export function bucketFor(fee: number): FeeBucket {
  if (fee <= 0) return "free";
  if (fee < 1000) return "low";
  if (fee < 5000) return "mid";
  return "premium";
}

/** Top N highest-rate categories for a card, formatted for display. */
export function topCategoriesFor(card: CreditCard, n = 3): { category: Category; label: string; rate: number }[] {
  const entries = Object.entries(card.categoryRates) as [Category, number][];
  // For cashback: higher % is better. For rewards/travel: lower spend-per-point is better.
  const sorted = [...entries].sort((a, b) => {
    if (card.type === "cashback") return b[1] - a[1];
    return a[1] - b[1];
  });
  return sorted.slice(0, n).map(([category, rate]) => ({
    category,
    label: categoryLabels[category] ?? category,
    rate,
  }));
}

export interface CardFilters {
  search: string;
  issuer: string; // "all" or specific issuer
  reward: RewardStyle;
  fee: FeeBucket;
  category: string; // "all" or category id — must appear in top categories
  hideDiscontinued: boolean;
}

export const DEFAULT_FILTERS: CardFilters = {
  search: "",
  issuer: "all",
  reward: "all",
  fee: "all",
  category: "all",
  hideDiscontinued: true,
};

export function filterCards(cards: CreditCard[], filters: CardFilters): CreditCard[] {
  const q = filters.search.trim().toLowerCase();
  const bucket = FEE_BUCKETS.find((b) => b.value === filters.fee) ?? FEE_BUCKETS[0];
  return cards.filter((c) => {
    if (filters.hideDiscontinued && c.discontinued) return false;
    if (filters.issuer !== "all" && c.issuer !== filters.issuer) return false;
    if (filters.reward !== "all" && c.type !== filters.reward) return false;
    if (filters.fee !== "all") {
      if (c.annualFee < bucket.min || c.annualFee > bucket.max) return false;
    }
    if (filters.category !== "all") {
      const top = topCategoriesFor(c, 5).map((t) => t.category as string);
      if (!top.includes(filters.category)) return false;
    }
    if (q) {
      if (!cardMatchesSearch(c, q)) return false;
    }
    return true;
  });
}

export function uniqueIssuers(cards: CreditCard[]): string[] {
  return Array.from(new Set(cards.map((c) => c.issuer))).sort((a, b) => a.localeCompare(b));
}

export function formatRate(card: CreditCard, rate: number): string {
  if (card.type === "cashback") return `${rate}% back`;
  // rewards / travel = ₹ per point
  if (rate <= 0) return "—";
  // Convert to "X pts per ₹100" for friendlier display
  const ptsPer100 = (100 / rate).toFixed(1).replace(/\.0$/, "");
  return `${ptsPer100} pts / ₹100`;
}

export function formatAnnualFee(fee: number): string {
  if (!fee || fee <= 0) return "Free / LTF";
  return `₹${fee.toLocaleString("en-IN")}`;
}

/**
 * "Popular cards" — a small curated subset for the home page.
 * We pick well-known cards across reward styles. Falls back to the first
 * matching cards in the dataset if specific IDs aren't present.
 */
export function popularCards(cards: CreditCard[], n = 6): CreditCard[] {
  const preferredIds = [
    "hdfc-infinia",
    "hdfc-millennia",
    "axis-atlas",
    "icici-amazon-pay",
    "amex-platinum-travel",
    "sbi-cashback",
    "axis-magnus",
    "hdfc-regalia",
  ];
  const byId = new Map(cards.map((c) => [c.id, c]));
  const picks: CreditCard[] = [];
  for (const id of preferredIds) {
    const c = byId.get(id);
    if (c && !c.discontinued) picks.push(c);
    if (picks.length >= n) break;
  }
  if (picks.length < n) {
    for (const c of cards) {
      if (picks.includes(c) || c.discontinued) continue;
      picks.push(c);
      if (picks.length >= n) break;
    }
  }
  return picks;
}
