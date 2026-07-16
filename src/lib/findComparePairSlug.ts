// Order-insensitive lookup against the curated /compare/:pair routes.
// Uses popularComparisons as the single source of truth (same list used by
// scripts/prerender-seo.ts, ComparePicker, and CardCompare).
import { popularComparisons } from "@/data/comparisons";

const PAIR_SET: Set<string> = new Set(
  popularComparisons.map(([a, b]) => `${a}-vs-${b}`),
);

/**
 * Returns the canonical compare-page slug (e.g. "axis-ace-vs-sbi-cashback")
 * for the pair if it exists in the curated list, else null. Order-insensitive.
 * Same-card pairs always return null.
 */
export function findComparePairSlug(
  cardIdA: string,
  cardIdB: string,
): string | null {
  if (!cardIdA || !cardIdB || cardIdA === cardIdB) return null;
  const [x, y] = [cardIdA, cardIdB].sort();
  const slug = `${x}-vs-${y}`;
  return PAIR_SET.has(slug) ? slug : null;
}
