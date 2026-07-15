// Pure helpers for the Card Detail page's "rewards at a glance" table.
// Mirrors the reward engine's schema convention:
//   cashback → rate is percentage.
//   rewards / travel → rate is ₹-per-point (spend ratio).
//   effective %  = (pointConversion / rate) * 100

import type { CreditCard, Category } from "@/data/cards";
import { categoryLabels } from "@/data/cards";

export interface EffectiveRateRow {
  key: string;          // 'default' or category id
  label: string;
  rate: number;         // raw stored value (percent for cashback, ₹/pt otherwise)
  effectivePct: number; // effective % value-back using cashback / pointConversion
  earnRatio?: string;   // rewards/travel only e.g. "1 RP per ₹30"
  travelPct?: number;   // travel cards only — pct at travelConversion
  isDefault?: boolean;
}

export function effectivePctFor(card: CreditCard, rate: number): number {
  if (card.type === "cashback") return rate > 0 ? rate : 0;
  if (!Number.isFinite(rate) || rate <= 0) return 0;
  const pv = card.pointConversion ?? 0.25;
  return (pv / rate) * 100;
}

export function travelPctFor(card: CreditCard, rate: number): number | undefined {
  if (card.type !== "travel") return undefined;
  if (!Number.isFinite(rate) || rate <= 0) return 0;
  const tv = card.travelConversion ?? card.pointConversion ?? 0.25;
  return (tv / rate) * 100;
}

export function earnRatioFor(card: CreditCard, rate: number): string | undefined {
  if (card.type === "cashback") return undefined;
  if (!Number.isFinite(rate) || rate <= 0) return undefined;
  return `1 pt per ₹${Math.round(rate).toLocaleString("en-IN")}`;
}

export function buildEffectiveRateTable(card: CreditCard): EffectiveRateRow[] {
  const rows: EffectiveRateRow[] = [];
  const excluded = new Set(card.excludedCategories ?? []);
  for (const [cat, rate] of Object.entries(card.categoryRates)) {
    if (excluded.has(cat)) continue;
    rows.push({
      key: cat,
      label: categoryLabels[cat as Category] ?? cat,
      rate,
      effectivePct: effectivePctFor(card, rate),
      earnRatio: earnRatioFor(card, rate),
      travelPct: travelPctFor(card, rate),
    });
  }
  rows.sort((a, b) => b.effectivePct - a.effectivePct);
  rows.push({
    key: "default",
    label: "All other spends",
    rate: card.defaultRate,
    effectivePct: effectivePctFor(card, card.defaultRate),
    earnRatio: earnRatioFor(card, card.defaultRate),
    travelPct: travelPctFor(card, card.defaultRate),
    isDefault: true,
  });
  return rows;
}

export function formatEffectivePct(pct: number): string {
  if (!Number.isFinite(pct) || pct <= 0) return "—";
  return `${pct.toFixed(2).replace(/\.?0+$/, "")}%`;
}
