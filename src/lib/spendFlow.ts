// Pure helpers for the answer-first Spend flow.
//
// The Spend page asks for two things only: an amount and what the user is
// buying. There is no submit button and no mandatory wallet setup. These
// helpers keep that interaction logic testable outside the component.

import type { CreditCard } from '@/data/cards';

/**
 * Cards the evaluation should rank.
 * Wallet filter on with saved cards ranks only those cards; every other case
 * (filter off, or filter on with nothing saved yet) ranks the full catalog so
 * a first-time user always gets an answer.
 */
export function effectiveOwnedIds(
  ownedIds: Set<string>,
  allCardIds: string[],
  onlyOwned: boolean,
): Set<string> {
  if (onlyOwned && ownedIds.size > 0) return ownedIds;
  return new Set(allCardIds);
}

/** True once an amount and a category are available. No submit step needed. */
export function canEvaluate(amount: number, category: string): boolean {
  return Number.isFinite(amount) && amount > 0 && category !== '';
}

/**
 * Monthly totals typed into the ephemeral "Already spent this month?" box.
 * Values are used for the current calculation only and are never saved.
 * Empty, zero, negative and non-numeric drafts are dropped.
 */
export function parseMonthlyTotals(
  drafts: Record<string, string>,
): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const [cardId, raw] of Object.entries(drafts)) {
    if (raw.trim() === '') continue; // blank = unknown, never zero
    const n = Number(raw);
    if (Number.isFinite(n) && n >= 0) totals[cardId] = n;
  }
  return totals;
}

/**
 * Cards in scope whose reward changes once a monthly spend threshold is
 * crossed (Axis Magnus style). Used to decide whether the small
 * "Rate changes after ₹X monthly spend" note is relevant to the current result.
 */
export function relevantTierCards(
  resultCardIds: Set<string>,
  cards: CreditCard[],
): CreditCard[] {
  return cards.filter((c) => !!c.monthlySpendTier && resultCardIds.has(c.id));
}

/**
 * Session-only context drafts ("Eligible spending already made this cycle",
 * "Base cashback earned this month"). Keeps only cards still in scope so a
 * removed or unrelated card never carries its amount forward. Never persisted.
 */
export function pruneContextDrafts(
  drafts: Record<string, string>,
  inScopeCardIds: Set<string>,
): Record<string, string> {
  const next: Record<string, string> = {};
  let changed = false;
  for (const [id, v] of Object.entries(drafts)) {
    if (inScopeCardIds.has(id)) next[id] = v;
    else changed = true;
  }
  return changed ? next : drafts;
}
