// ────────────────────────────────────────────────────────────────
//  Spend search matcher.
//
//  Given a query string, returns ranked matches against merchants
//  (from src/data/merchants.ts) and categories (categoryLabels
//  plus curated synonyms).
//
//  Pure, client-side, dependency-free. Unit tested.
// ────────────────────────────────────────────────────────────────

import { categoryLabels, type Category } from '@/data/cards';
import { merchants, type Merchant } from '@/data/merchants';

export type SpendSearchMatch =
  | {
      kind: 'merchant';
      merchant: Merchant;
      category: Category;
      label: string;
      sublabel: string;
      score: number;
    }
  | {
      kind: 'category';
      category: Category;
      label: string;
      sublabel: string;
      score: number;
    };

// Category synonyms. Keys are lower-cased query fragments users may type.
export const categorySynonyms: Record<Category, string[]> = {
  online: ['online', 'ecommerce', 'e-commerce', 'shopping online', 'online shopping'],
  groceries: ['groceries', 'grocery', 'kirana', 'supermarket', 'sabzi', 'vegetables'],
  dining: ['dining', 'restaurant', 'food', 'eating out', 'cafe', 'coffee', 'zomato', 'swiggy'],
  travel: ['travel', 'flight', 'flights', 'hotel', 'hotels', 'trip', 'booking', 'holiday', 'vacation'],
  utilities: ['utilities', 'bill', 'bills', 'electricity', 'water', 'gas', 'broadband', 'wifi'],
  insurance: ['insurance', 'premium', 'policy'],
  rent: ['rent', 'rental', 'landlord', 'house rent'],
  upi: ['upi', 'scan', 'qr', 'gpay', 'phonepe upi', 'paytm upi'],
  fuel: ['fuel', 'petrol', 'diesel', 'gas station'],
  entertainment: ['entertainment', 'movie', 'movies', 'cinema', 'concert', 'ott', 'streaming'],
  fashion: ['fashion', 'clothes', 'apparel', 'shoes', 'accessories'],
  electronics: ['electronics', 'gadgets', 'mobile', 'laptop', 'tv', 'appliances'],
  pharmacy: ['pharmacy', 'medicine', 'medicines', 'chemist', 'drugstore', 'medical'],
  education: ['education', 'tuition', 'school fee', 'college fee', 'course'],
  government: ['government', 'tax', 'taxes', 'municipal', 'passport'],
  telecom: ['telecom', 'recharge', 'postpaid', 'prepaid', 'mobile bill', 'sim'],
  departmental_stores: ['departmental stores', 'department store', 'hypermarket'],
  international: ['international', 'forex', 'abroad', 'foreign', 'overseas'],
  wholesale: ['wholesale', 'b2b', 'bulk', 'cash and carry', 'business'],
  other: ['other', 'offline', 'misc', 'miscellaneous'],
};

function tokenScore(haystack: string, needle: string): number {
  const h = haystack.toLowerCase();
  const n = needle.toLowerCase().trim();
  if (!n) return 0;
  if (h === n) return 100;
  if (h.startsWith(n)) return 80;
  if (h.includes(` ${n}`) || h.includes(`${n} `)) return 65;
  if (h.includes(n)) return 50;
  // Very light fuzzy: all chars of needle appear in order in haystack.
  let i = 0;
  for (const ch of h) {
    if (ch === n[i]) i++;
    if (i === n.length) return 25;
  }
  return 0;
}

function bestScoreOverAliases(displayName: string, aliases: readonly string[], q: string): number {
  let best = tokenScore(displayName, q);
  for (const a of aliases) {
    const s = tokenScore(a, q);
    if (s > best) best = s;
  }
  return best;
}

export function searchSpend(query: string, limit = 6): SpendSearchMatch[] {
  const q = query.trim().toLowerCase();
  if (q.length < 1) return [];

  const results: SpendSearchMatch[] = [];

  // Merchants.
  for (const m of merchants) {
    if (!m.active) continue;
    const score = bestScoreOverAliases(m.displayName, m.aliases, q);
    if (score <= 0) continue;
    results.push({
      kind: 'merchant',
      merchant: m,
      category: m.defaultCategory,
      label: m.displayName,
      sublabel: `Merchant, ${categoryLabels[m.defaultCategory]}`,
      score: score + 5, // slight preference for merchant hits
    });
  }

  // Categories.
  for (const cat of Object.keys(categoryLabels) as Category[]) {
    const label = categoryLabels[cat];
    const synonyms = categorySynonyms[cat] ?? [];
    const score = bestScoreOverAliases(label, synonyms, q);
    if (score <= 0) continue;
    results.push({
      kind: 'category',
      category: cat,
      label,
      sublabel: 'Category',
      score,
    });
  }

  results.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));

  // De-dupe: keep the highest-scoring entry per (kind + id).
  const seen = new Set<string>();
  const out: SpendSearchMatch[] = [];
  for (const r of results) {
    const key = r.kind === 'merchant' ? `m:${r.merchant.merchantId}` : `c:${r.category}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
    if (out.length >= limit) break;
  }
  return out;
}
