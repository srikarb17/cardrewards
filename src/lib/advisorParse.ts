// ────────────────────────────────────────────────────────────────
//  Card Advisor: natural language question -> structured intent.
//
//  Pure and deterministic. This file never decides a reward value;
//  it only extracts what the user said so the existing engines can
//  answer. Anything it cannot read stays undefined so the UI can
//  ask one short follow-up question.
// ────────────────────────────────────────────────────────────────

import type { Category, CreditCard } from '@/data/cards';
import { searchSpend } from './spendSearch';

export type AdvisorIntentKind = 'spend' | 'redeem';

export interface AdvisorIntent {
  kind: AdvisorIntentKind;
  /** Rupee amount for a spend question. */
  amount?: number;
  /** Point balance for a redemption question. */
  points?: number;
  category?: Category;
  merchantId?: string;
  merchantLabel?: string;
  /** Card ids the user explicitly said they hold. */
  ownedCardIds: string[];
  /** True when the user asked for options beyond the cards they hold. */
  wantsAlternatives: boolean;
  /** What is still needed before the question can be answered. */
  missing: ('amount' | 'category' | 'points' | 'card')[];
  raw: string;
}

const REDEEM_WORDS = [
  'redeem', 'redemption', 'convert', 'transfer',
  'what can i do with', 'what do i do with', 'best use',
  'burn', 'cash out', 'miles',
];

const ALTERNATIVE_WORDS = [
  'alternative', 'alternatives', 'other card', 'other cards',
  'any better', 'better card', 'should i get', 'which card exists',
  'best card overall', 'across all cards',
];

/** Strips Indian digit grouping and reads k / lakh / L / cr suffixes. */
export function parseAmount(text: string): number | undefined {
  const t = text.toLowerCase().replace(/,/g, '');
  const re = /(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(k|lakhs?|lacs?|lac|l|crores?|cr)?\b/g;
  let match: RegExpExecArray | null;
  const found: { value: number; explicit: boolean; index: number }[] = [];
  while ((match = re.exec(t)) !== null) {
    const n = Number(match[1]);
    if (!Number.isFinite(n) || n <= 0) continue;
    const unit = match[2];
    let value = n;
    let explicit = false;
    if (unit) {
      explicit = true;
      if (unit === 'k') value = n * 1_000;
      else if (unit.startsWith('cr')) value = n * 10_000_000;
      else value = n * 100_000; // lakh / lac / l
    }
    const prefixed = /(?:₹|rs\.?|inr)\s*$/.test(t.slice(0, match.index));
    found.push({ value, explicit: explicit || prefixed, index: match.index });
  }
  if (found.length === 0) return undefined;
  const explicitHit = found.find((f) => f.explicit);
  if (explicitHit) return explicitHit.value;
  // No unit or currency marker: only trust a number that is plausibly money.
  const plausible = found.find((f) => f.value >= 100);
  return plausible?.value;
}

/** Point balance, e.g. "80,000 Axis Atlas points" or "1.5 lakh EDGE Miles". */
export function parsePoints(text: string): number | undefined {
  const t = text.toLowerCase().replace(/,/g, '');
  // Allows a card name between the number and the currency word,
  // e.g. "80000 axis atlas points".
  const re =
    /(\d+(?:\.\d+)?)\s*(k|lakhs?|lacs?|lac|l\b)?\s*(?:[a-z.]+\s+){0,4}?(?:points?|pts|miles?|rp|neucoins?)\b/;
  const m = re.exec(t);
  if (!m) return undefined;
  const n = Number(m[1]);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  const unit = m[2];
  if (unit === 'k') return n * 1_000;
  if (unit) return n * 100_000;
  return n;
}

function normalizeToken(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Matches card names the user typed. A card matches only when every
 * significant word of its name appears in the question, so "Infinia"
 * alone matches HDFC Infinia but "HDFC" alone matches nothing.
 */
export function matchOwnedCards(text: string, cards: CreditCard[]): string[] {
  const hay = ` ${normalizeToken(text)} `;
  const generic = new Set(['bank', 'credit', 'card', 'the', 'hdfc', 'axis', 'sbi', 'icici', 'amex', 'american', 'express', 'kotak', 'yes', 'idfc', 'first', 'indusind', 'hsbc', 'bob', 'standard', 'chartered', 'rbl', 'au', 'federal', 'idbi', 'pnb']);
  const hits: { id: string; score: number }[] = [];

  for (const card of cards) {
    const words = normalizeToken(card.name).split(' ').filter(Boolean);
    const distinctive = words.filter((w) => !generic.has(w) && w.length > 2);
    if (distinctive.length === 0) continue;
    const allPresent = distinctive.every((w) => hay.includes(` ${w} `) || hay.includes(` ${w}`));
    if (!allPresent) continue;
    hits.push({ id: card.id, score: distinctive.join(' ').length });
  }

  // Prefer the most specific name when one card name contains another
  // (e.g. "Axis Atlas" vs a hypothetical "Atlas"), and drop a hit whose
  // distinctive words are all part of a longer matched name
  // (e.g. "Regalia Gold" beats a card whose only distinctive word is "gold").
  const distinctiveOf = (id: string) => {
    const words = normalizeToken(byId.get(id)!.name).split(' ').filter(Boolean);
    return words.filter((w) => !generic.has(w) && w.length > 2);
  };
  const byId = new Map(cards.map((c) => [c.id, c]));
  const filtered = hits.filter((hit) => {
    const mine = distinctiveOf(hit.id);
    return !hits.some(
      (other) =>
        other.id !== hit.id &&
        other.score > hit.score &&
        mine.every((w) => distinctiveOf(other.id).includes(w)),
    );
  });
  filtered.sort((a, b) => b.score - a.score);
  const chosen: string[] = [];
  for (const hit of filtered) {
    const name = normalizeToken(byId.get(hit.id)!.name);
    const subsumed = chosen.some((id) => normalizeToken(byId.get(id)!.name).includes(name));
    if (!subsumed) chosen.push(hit.id);
  }
  return chosen;
}

/** Removes card names so merchant search does not match words inside them. */
function stripCardNames(text: string, ids: string[], cards: CreditCard[]): string {
  let out = text;
  for (const id of ids) {
    const card = cards.find((c) => c.id === id);
    if (!card) continue;
    for (const word of card.name.split(/\s+/)) {
      out = out.replace(new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'ig'), ' ');
    }
  }
  return out;
}

const STOP_PHRASES = [
  'i have', 'i hold', 'i own', 'i am', "i'm", 'spending', 'spend', 'should i use',
  'which card', 'what should', 'what card', 'best card', 'for', 'on', 'at', 'the',
  'my', 'me', 'use', 'a', 'an', 'and', 'with', 'to', 'points', 'rewards',
];

/** Finds the merchant or category the user is buying from. */
export function matchPurchase(
  text: string,
): { category: Category; merchantId?: string; label: string } | null {
  const cleaned = text
    .toLowerCase()
    .replace(/(?:₹|rs\.?|inr)?\s*\d[\d,.]*\s*(k|lakhs?|lacs?|lac|l|crores?|cr)?/g, ' ')
    .replace(/[?.!]/g, ' ');

  const tokens = cleaned.split(/\s+/).filter(Boolean);
  const phrases: string[] = [];
  for (let size = 3; size >= 1; size--) {
    for (let i = 0; i + size <= tokens.length; i++) {
      const phrase = tokens.slice(i, i + size).join(' ');
      if (STOP_PHRASES.includes(phrase)) continue;
      if (phrase.length < 3) continue;
      phrases.push(phrase);
    }
  }

  let best: { category: Category; merchantId?: string; label: string; score: number } | null = null;
  for (const phrase of phrases) {
    const matches = searchSpend(phrase, 1);
    if (matches.length === 0) continue;
    const m = matches[0];
    // Require a strong hit so stray words do not resolve to a category.
    if (m.score < 60) continue;
    const score = m.score + phrase.length;
    if (!best || score > best.score) {
      best =
        m.kind === 'merchant'
          ? { category: m.category, merchantId: m.merchant.merchantId, label: m.label, score }
          : { category: m.category, label: m.label, score };
    }
  }
  if (!best) return null;
  return { category: best.category, merchantId: best.merchantId, label: best.label };
}

export function parseAdvisorQuestion(text: string, cards: CreditCard[]): AdvisorIntent {
  const raw = text.trim();
  const lower = raw.toLowerCase();

  const ownedCardIds = matchOwnedCards(raw, cards);
  const points = parsePoints(raw);
  const isRedeem =
    REDEEM_WORDS.some((w) => lower.includes(w)) || (points !== undefined && !/spend|buy|purchas/.test(lower));

  const wantsAlternatives = ALTERNATIVE_WORDS.some((w) => lower.includes(w));

  if (isRedeem) {
    const missing: AdvisorIntent['missing'] = [];
    if (ownedCardIds.length === 0) missing.push('card');
    if (points === undefined) missing.push('points');
    return { kind: 'redeem', points, ownedCardIds, wantsAlternatives, missing, raw };
  }

  const amount = parseAmount(raw);
  const purchase = matchPurchase(stripCardNames(raw, ownedCardIds, cards));

  const missing: AdvisorIntent['missing'] = [];
  if (amount === undefined) missing.push('amount');
  if (!purchase) missing.push('category');

  return {
    kind: 'spend',
    amount,
    category: purchase?.category,
    merchantId: purchase?.merchantId,
    merchantLabel: purchase?.merchantId ? purchase.label : undefined,
    ownedCardIds,
    wantsAlternatives,
    missing,
    raw,
  };
}
