// Pure helpers for the card-vs-card comparison page.
// Reuses effectivePctFor from cardEffectiveRates so numbers stay in lock-step
// with the CardDetail "rewards at a glance" table.

import { allCards, categories, categoryLabels, type Category, type CreditCard } from "@/data/cards";
import { effectivePctFor, earnRatioFor } from "@/lib/cardEffectiveRates";

const SEP = "-vs-";

export interface ComparePair {
  a: string;
  b: string;
}

export function parseComparePair(pair: string | undefined): ComparePair | null {
  if (!pair || !pair.includes(SEP)) return null;
  const parts = pair.split(SEP);
  if (parts.length !== 2) return null;
  const [a, b] = parts;
  if (!a || !b || a === b) return null;
  const ids = new Set(allCards.map((c) => c.id));
  if (!ids.has(a) || !ids.has(b)) return null;
  return { a, b };
}

export function canonicalComparePath(a: string, b: string): string {
  const [x, y] = [a, b].sort();
  return `/compare/${x}${SEP}${y}`;
}

export function isCanonicalOrder(a: string, b: string): boolean {
  return [a, b].join("|") === [a, b].sort().join("|");
}

export interface ComparisonSide {
  excluded: boolean;
  pct: number;
  earnRatio?: string;
}

export interface ComparisonRow {
  key: string;
  label: string;
  isDefault?: boolean;
  a: ComparisonSide;
  b: ComparisonSide;
  winner: "a" | "b" | "tie";
}

function sideFor(card: CreditCard, category: Category | "default"): ComparisonSide {
  const excluded = category !== "default" && (card.excludedCategories ?? []).includes(category);
  if (excluded) return { excluded: true, pct: 0 };
  const rate =
    category === "default"
      ? card.defaultRate
      : card.categoryRates[category] ?? card.defaultRate;
  const pct = effectivePctFor(card, rate);
  return {
    excluded: false,
    pct,
    earnRatio: card.type === "cashback" ? undefined : earnRatioFor(card, rate),
  };
}

function pickWinner(a: ComparisonSide, b: ComparisonSide): "a" | "b" | "tie" {
  if (a.pct === b.pct) return "tie";
  return a.pct > b.pct ? "a" : "b";
}

export function buildComparisonRows(a: CreditCard, b: CreditCard): ComparisonRow[] {
  const rows: ComparisonRow[] = [];
  for (const cat of categories) {
    const sa = sideFor(a, cat);
    const sb = sideFor(b, cat);
    rows.push({
      key: cat,
      label: categoryLabels[cat],
      a: sa,
      b: sb,
      winner: pickWinner(sa, sb),
    });
  }
  const sa = sideFor(a, "default");
  const sb = sideFor(b, "default");
  rows.push({
    key: "default",
    label: "All other spends",
    isDefault: true,
    a: sa,
    b: sb,
    winner: pickWinner(sa, sb),
  });
  return rows;
}

export interface ComparisonSummary {
  aWins: number;
  bWins: number;
  ties: number;
}

export function summarizeComparison(rows: ComparisonRow[]): ComparisonSummary {
  let aWins = 0, bWins = 0, ties = 0;
  for (const r of rows) {
    if (r.winner === "a") aWins++;
    else if (r.winner === "b") bWins++;
    else ties++;
  }
  return { aWins, bWins, ties };
}
