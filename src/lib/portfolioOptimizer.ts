// Portfolio Optimizer — pure module.
// Reuses rewardEngine.calculateReward so caps/exclusions/point-value logic stay in
// lock-step with SpendFlow. Models spend-based annual fee waivers (see scoreCombo);
// still does NOT model milestones, joining vouchers, or transfer-partner premium
// valuations — surfaced separately as upside.
//
// FEE-WAIVER CAVEAT: routing picks the best card per category independently of
// waiver attainment, then waivers are evaluated on that routing. We do NOT
// re-optimize routing to hit a waiver threshold; if a small extra spend on a
// card would have crossed its threshold, the engine will not detect it.

import { allCards as seedCards, type Category, type CreditCard } from "@/data/cards";
import { calculateReward } from "@/lib/rewardEngine";

// Categories the optimizer input surfaces. Order matches the UI.
export const OPTIMIZER_CATEGORIES: Category[] = [
  "online",
  "groceries",
  "dining",
  "fuel",
  "utilities",
  "travel",
  "upi",
  "entertainment",
  "fashion",
  "rent",
  "insurance",
  "education",
  "telecom",
  "other",
];

export type SpendMap = Partial<Record<Category, number>>;
export type FeeFilter = "any" | "free";
export type ComboSize = 1 | 2 | 3;

export interface CategoryRouting {
  category: Category;
  monthlySpend: number;
  cardId: string | null; // null if no card in the set earns on this category
  monthlyReward: number;
}

export interface ComboScore {
  cardIds: string[];
  routing: CategoryRouting[];
  monthlyGross: number;
  annualGross: number;
  annualFees: number;    // gross annual fees before waivers
  feesWaived: number;    // ₹ waived on routed spends
  annualNet: number;     // annualGross − annualFees + feesWaived
}

export interface OptimizerInput {
  spends: SpendMap;
  ownedCardIds: string[];
  comboSize: ComboSize;
  feeFilter: FeeFilter;
  cards?: CreditCard[]; // optional override (merged cards)
}

export interface OptimizerOutput {
  currentPortfolio: ComboScore | null;
  bestCombo: ComboScore;
  delta: number; // bestNet − currentNet (0 if no current)
  bestAddition: {
    cardId: string;
    incrementalAnnualNet: number;
    combo: ComboScore;
  } | null;
  milestoneUpside: {
    cardId: string;
    cardName: string;
    text: string;
  }[];
  candidatePoolSize: number;
}

// ── Reward calc: single (card, category, monthlyAmount) → monthly ₹ reward ──
// Uses the engine directly. Zero-spend or invalid inputs → 0.
// Memoized: calculateReward is a pure function of (card definition, amount,
// category), and card definitions do not mutate at runtime, so caching by
// (cardId + category + amount) cannot change outputs. Cleared when the map
// grows past a soft ceiling to bound worker memory across long sessions.
const REWARD_CACHE = new Map<string, number>();
const REWARD_CACHE_MAX = 50_000;

export function monthlyRewardFor(
  card: CreditCard,
  category: Category,
  monthlyAmount: number,
): number {
  if (!Number.isFinite(monthlyAmount) || monthlyAmount <= 0) return 0;
  const key = `${card.id}|${category}|${monthlyAmount}`;
  const cached = REWARD_CACHE.get(key);
  if (cached !== undefined) return cached;
  const res = calculateReward(card, monthlyAmount, category);
  const value = res.excluded ? 0 : Math.max(0, res.rewardValue);
  if (REWARD_CACHE.size >= REWARD_CACHE_MAX) REWARD_CACHE.clear();
  REWARD_CACHE.set(key, value);
  return value;
}

// Exposed for tests / worker restart. No production consumer should need this.
export function __clearMonthlyRewardCache(): void {
  REWARD_CACHE.clear();
}


// ── Score a fixed set of cards against a spend profile ──
// For each active category, route to the card in the set that yields the most.
export function scoreCombo(cards: CreditCard[], spends: SpendMap): ComboScore {
  const routing: CategoryRouting[] = [];
  let monthlyGross = 0;
  // Track routed monthly spend per card for fee-waiver evaluation.
  const routedMonthlyByCard = new Map<string, number>();
  for (const cat of OPTIMIZER_CATEGORIES) {
    const spend = spends[cat] ?? 0;
    if (!spend || spend <= 0) continue;
    let bestCard: CreditCard | null = null;
    let bestReward = 0;
    for (const c of cards) {
      const r = monthlyRewardFor(c, cat, spend);
      const isBetter = r > bestReward;
      // Deterministic tiebreak: on identical reward, prefer lexicographically smaller card id.
      // Only applies once a positive-earning candidate is set (r === 0 stays null).
      const isTieBreak =
        r === bestReward && r > 0 && bestCard !== null && c.id < bestCard.id;
      if (isBetter || isTieBreak) {
        bestReward = r;
        bestCard = c;
      }
    }
    routing.push({
      category: cat,
      monthlySpend: spend,
      cardId: bestCard?.id ?? null,
      monthlyReward: bestReward,
    });
    monthlyGross += bestReward;
    if (bestCard) {
      routedMonthlyByCard.set(bestCard.id, (routedMonthlyByCard.get(bestCard.id) ?? 0) + spend);
    }
  }
  const annualGross = monthlyGross * 12;
  const annualFees = cards.reduce((sum, c) => sum + (c.annualFee || 0), 0);
  // Fee-waiver: only spend the optimizer itself routed to this card counts.
  let feesWaived = 0;
  for (const c of cards) {
    if (!c.feeWaiver || !c.annualFee) continue;
    const routedAnnual = (routedMonthlyByCard.get(c.id) ?? 0) * 12;
    if (routedAnnual >= c.feeWaiver.spendRequired) feesWaived += c.annualFee;
  }
  const annualNet = annualGross - annualFees + feesWaived;
  return {
    cardIds: cards.map((c) => c.id),
    routing,
    monthlyGross,
    annualGross,
    annualFees,
    feesWaived,
    annualNet,
  };
}

// Deterministic tiebreak: higher net wins; ties → lower fee → alphabetical ids.
function comboBetter(a: ComboScore, b: ComboScore): boolean {
  if (a.annualNet !== b.annualNet) return a.annualNet > b.annualNet;
  if (a.annualFees - a.feesWaived !== b.annualFees - b.feesWaived) {
    return a.annualFees - a.feesWaived < b.annualFees - b.feesWaived;
  }
  return a.cardIds.slice().sort().join(",") < b.cardIds.slice().sort().join(",");
}

function passesFeeFilter(card: CreditCard, feeFilter: FeeFilter): boolean {
  if (feeFilter === "free") return (card.annualFee || 0) === 0;
  return true;
}

// ── Main optimizer ──
export function optimizePortfolio(input: OptimizerInput): OptimizerOutput {
  const { spends, ownedCardIds, comboSize, feeFilter } = input;
  const cards = (input.cards ?? seedCards).filter((c) => !c.discontinued);
  const byId = new Map(cards.map((c) => [c.id, c] as const));

  // Candidate pool for bestCombo search: filter-respecting.
  const searchPool: CreditCard[] = cards.filter((c) => passesFeeFilter(c, feeFilter));

  // Solo scores across pool (single-card combo net value for this profile).
  const soloScores = new Map<string, number>();
  for (const c of searchPool) {
    soloScores.set(c.id, scoreCombo([c], spends).annualNet);
  }

  // Choose pool for combo search — same for size 1 and 2; trimmed for size 3.
  let pool: CreditCard[];
  if (comboSize === 3) {
    const ranked = [...searchPool].sort(
      (a, b) => (soloScores.get(b.id) ?? 0) - (soloScores.get(a.id) ?? 0),
    );
    const top = ranked.slice(0, 45);
    const topIds = new Set(top.map((c) => c.id));
    // Include owned cards that pass the filter but got trimmed.
    for (const id of ownedCardIds) {
      const c = byId.get(id);
      if (c && passesFeeFilter(c, feeFilter) && !topIds.has(id)) {
        top.push(c);
        topIds.add(id);
      }
    }
    pool = top;
  } else {
    pool = searchPool;
  }

  // Enumerate combos.
  let best: ComboScore | null = null;
  const consider = (combo: CreditCard[]) => {
    const s = scoreCombo(combo, spends);
    if (!best || comboBetter(s, best)) best = s;
  };

  if (comboSize === 1) {
    for (const c of pool) consider([c]);
  } else if (comboSize === 2) {
    for (let i = 0; i < pool.length; i++) {
      for (let j = i + 1; j < pool.length; j++) {
        consider([pool[i], pool[j]]);
      }
    }
  } else {
    for (let i = 0; i < pool.length; i++) {
      for (let j = i + 1; j < pool.length; j++) {
        for (let k = j + 1; k < pool.length; k++) {
          consider([pool[i], pool[j], pool[k]]);
        }
      }
    }
  }

  // Fallback (shouldn't happen unless pool is empty): empty best combo.
  const bestCombo: ComboScore =
    best ?? {
      cardIds: [],
      routing: [],
      monthlyGross: 0,
      annualGross: 0,
      annualFees: 0,
      feesWaived: 0,
      annualNet: 0,
    };

  // Current portfolio (owned cards; ignores fee filter).
  const ownedCards = ownedCardIds
    .map((id) => byId.get(id))
    .filter((c): c is CreditCard => !!c);
  const currentPortfolio: ComboScore | null =
    ownedCards.length > 0 ? scoreCombo(ownedCards, spends) : null;

  const currentNet = currentPortfolio?.annualNet ?? 0;
  const delta = Math.max(0, bestCombo.annualNet - currentNet);

  // Best card to add next (single-card addition to owned set).
  let bestAddition: OptimizerOutput["bestAddition"] = null;
  if (ownedCards.length > 0) {
    const ownedIdSet = new Set(ownedCardIds);
    let bestInc = 0;
    let bestId: string | null = null;
    let bestNewCombo: ComboScore | null = null;
    for (const c of cards) {
      if (ownedIdSet.has(c.id)) continue;
      if (!passesFeeFilter(c, feeFilter)) continue;
      const combo = scoreCombo([...ownedCards, c], spends);
      const inc = combo.annualNet - currentNet;
      if (inc > bestInc) {
        bestInc = inc;
        bestId = c.id;
        bestNewCombo = combo;
      }
    }
    if (bestId && bestNewCombo && bestInc > 0) {
      bestAddition = {
        cardId: bestId,
        incrementalAnnualNet: bestInc,
        combo: bestNewCombo,
      };
    }
  }

  // Milestone upside — non-tallied.
  const milestoneUpside: OptimizerOutput["milestoneUpside"] = [];
  for (const id of bestCombo.cardIds) {
    const c = byId.get(id);
    if (!c) continue;
    const ms = c.milestones ?? (c.milestone ? [c.milestone] : []);
    for (const m of ms) {
      const period = m.period === "quarterly" ? "quarter" : m.period === "yearly" ? "year" : "month";
      const benefit =
        m.benefit > 0 ? `₹${m.benefit.toLocaleString("en-IN")}` : "voucher";
      const note = m.note ? ` (${m.note})` : "";
      milestoneUpside.push({
        cardId: c.id,
        cardName: c.name,
        text: `Spend ₹${m.spendRequired.toLocaleString("en-IN")} / ${period} → ${benefit}${note}`,
      });
    }
  }

  return {
    currentPortfolio,
    bestCombo,
    delta,
    bestAddition,
    milestoneUpside,
    candidatePoolSize: pool.length,
  };
}
