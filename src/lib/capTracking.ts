// Pure cap + milestone tracking derived from logged spend entries.
// Does not modify the reward engine; calls calculateReward per entry.

import { calculateReward, type PreferencesMap } from './rewardEngine';
import type { CreditCard, Category, Milestone, CategoryCap } from '@/data/cards';
import type { SpendLogEntry } from './spendLog';

export type CapStatus = 'ok' | 'warn' | 'reached';

export function statusFor(pct: number): CapStatus {
  if (pct >= 1) return 'reached';
  if (pct >= 0.8) return 'warn';
  return 'ok';
}

export interface CapUsage {
  key: string;                  // stable id, e.g. 'overall' or `cat:${category}`
  label: string;
  used: number;                 // ₹ value
  cap: number;                  // ₹ value
  unit: 'rupees' | 'points';
  pct: number;                  // clamped 0..1
  status: CapStatus;
  over: boolean;
  period: 'monthly' | 'quarterly' | 'yearly';
  categoryScope?: Category;
}

export interface MilestoneProgress {
  spent: number;
  required: number;
  remaining: number;
  pct: number;
  benefit: number;
  period: 'monthly' | 'quarterly' | 'yearly';
  note?: string;
  unlocked: boolean;
}

export interface CardTrackerSummary {
  cardId: string;
  hasNothingToTrack: boolean;
  caps: CapUsage[];
  milestones: MilestoneProgress[];      // all tiers, unlocked + pending, in ascending required order
  nextMilestone?: MilestoneProgress;    // first unmet
}

// Given the current cycle key (YYYY-MM), return the set of cycle keys that
// contribute spend towards a milestone of the given period.
export function relevantCycleKeys(
  currentCycleKey: string,
  period: 'monthly' | 'quarterly' | 'yearly',
): Set<string> {
  const [yStr, mStr] = currentCycleKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr); // 1..12
  if (!Number.isFinite(y) || !Number.isFinite(m)) return new Set([currentCycleKey]);
  const set = new Set<string>();
  const fmt = (yy: number, mm: number) => `${yy}-${String(mm).padStart(2, '0')}`;
  if (period === 'monthly') {
    set.add(currentCycleKey);
  } else if (period === 'quarterly') {
    const qStart = Math.floor((m - 1) / 3) * 3 + 1; // 1, 4, 7, 10
    for (let i = 0; i < 3; i++) set.add(fmt(y, qStart + i));
  } else {
    for (let mm = 1; mm <= 12; mm++) set.add(fmt(y, mm));
  }
  return set;
}

function entriesInScope(
  entries: SpendLogEntry[],
  cardId: string,
  currentCycleKey: string,
  period: 'monthly' | 'quarterly' | 'yearly',
): SpendLogEntry[] {
  const keys = relevantCycleKeys(currentCycleKey, period);
  return entries.filter((e) => e.cardId === cardId && keys.has(e.cycleKey));
}

// Calendar-month spend accumulated on this card before each entry, so cards with a
// progressive monthly spend tier (e.g. Axis Magnus above ₹1,50,000) are valued in the
// tracker exactly as the reward engine values them.
function priorMonthlySpendMap(entries: SpendLogEntry[], cardId: string): Map<string, number> {
  const map = new Map<string, number>();
  const running = new Map<string, number>();
  const ordered = entries
    .filter((e) => e.cardId === cardId)
    .slice()
    .sort((a, b) => (a.loggedAt < b.loggedAt ? -1 : a.loggedAt > b.loggedAt ? 1 : a.id < b.id ? -1 : 1));
  for (const e of ordered) {
    const prior = running.get(e.cycleKey) ?? 0;
    map.set(e.id, prior);
    running.set(e.cycleKey, prior + e.amount);
  }
  return map;
}

function rewardValue(
  card: CreditCard,
  entry: SpendLogEntry,
  preferences?: PreferencesMap,
  priorMonthlySpend: number = 0,
): number {
  const r = calculateReward(card, entry.amount, entry.category, undefined, preferences, priorMonthlySpend);
  return r.excluded ? 0 : r.rewardValue;
}

function clamp01(x: number): number {
  if (!Number.isFinite(x) || x <= 0) return 0;
  return x > 1 ? 1 : x;
}

function categoryLabelFallback(c: Category | string): string {
  return String(c).replace(/_/g, ' ').replace(/\b\w/g, (s) => s.toUpperCase());
}

function unitValue(cap: CategoryCap, card: CreditCard): number {
  if (cap.unit === 'rupees') return cap.cap;
  // points → rupees using the card's pointConversion (fallback 0.25)
  return cap.cap * (card.pointConversion ?? 0.25);
}

export function computeCardTracker(
  card: CreditCard,
  allEntries: SpendLogEntry[],
  currentCycleKey: string,
  preferences?: PreferencesMap,
): CardTrackerSummary {
  const caps: CapUsage[] = [];
  const milestones: MilestoneProgress[] = [];
  const priorSpend = priorMonthlySpendMap(allEntries, card.id);

  // Overall cashback cap - monthly by convention.
  if (card.cashbackCap && card.cashbackCap > 0) {
    const scoped = entriesInScope(allEntries, card.id, currentCycleKey, 'monthly');
    const used = scoped.reduce((sum, e) => sum + rewardValue(card, e, preferences, priorSpend.get(e.id) ?? 0), 0);
    const pct = clamp01(used / card.cashbackCap);
    caps.push({
      key: 'overall',
      label: 'Overall cashback cap',
      used,
      cap: card.cashbackCap,
      unit: 'rupees',
      pct,
      status: statusFor(used / card.cashbackCap),
      over: used >= card.cashbackCap,
      period: 'monthly',
    });
  }

  // Per-category caps.
  if (card.categoryCaps && card.categoryCaps.length > 0) {
    for (const cc of card.categoryCaps) {
      const capRupees = unitValue(cc, card);
      if (capRupees <= 0) continue;
      const scoped = entriesInScope(allEntries, card.id, currentCycleKey, cc.period).filter(
        (e) => e.category === cc.category,
      );
      const used = scoped.reduce((sum, e) => sum + rewardValue(card, e, preferences, priorSpend.get(e.id) ?? 0), 0);
      const rawPct = used / capRupees;
      caps.push({
        key: `cat:${cc.category}:${cc.period}`,
        label: `${categoryLabelFallback(cc.category)} cap`,
        used,
        cap: capRupees,
        unit: cc.unit,
        pct: clamp01(rawPct),
        status: statusFor(rawPct),
        over: used >= capRupees,
        period: cc.period,
        categoryScope: cc.category as Category,
      });
    }
  }

  // TODO: cashbackSubCaps (online/offline bucket attribution) - CardResult does not
  // currently expose which sub-cap bucket the reward fell into, so skipped in v1.

  // Milestones (single + multi-tier).
  // Precedence must match rewardEngine.calculateReward: when milestones[] is
  // present it is the authoritative tier list and the legacy single `milestone`
  // field is ignored. Concatenating both would double count a card that carries
  // the legacy field alongside the tier list.
  const rawMilestones: Milestone[] = (
    card.milestones && card.milestones.length > 0
      ? card.milestones
      : card.milestone
        ? [card.milestone]
        : []
  )
    .slice()
    .sort((a, b) => a.spendRequired - b.spendRequired);

  for (const m of rawMilestones) {
    const scoped = entriesInScope(allEntries, card.id, currentCycleKey, m.period);
    const spent = scoped.reduce((sum, e) => sum + e.amount, 0);
    const pct = clamp01(spent / m.spendRequired);
    milestones.push({
      spent,
      required: m.spendRequired,
      remaining: Math.max(0, m.spendRequired - spent),
      pct,
      benefit: m.benefit,
      period: m.period,
      note: m.note,
      unlocked: spent >= m.spendRequired,
    });
  }

  const nextMilestone = milestones.find((m) => !m.unlocked);
  const hasNothingToTrack = caps.length === 0 && milestones.length === 0;

  return {
    cardId: card.id,
    hasNothingToTrack,
    caps,
    milestones,
    nextMilestone,
  };
}
