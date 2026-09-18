// Local-first spend log kept for data compatibility with earlier versions.
// localStorage is authoritative; Supabase mirror is best-effort (fire-and-forget)
// and reuses the persistent session id from userPreferences.

import type { Category } from '@/data/cards';
import { getPrefSessionId } from './userPreferences';
import { sessionScopedSupabase } from './sessionClient';

export interface SpendLogEntry {
  id: string;
  cardId: string;
  category: Category;
  amount: number;
  loggedAt: string; // ISO
  cycleKey: string; // YYYY-MM
}

const LS_KEY = 'ss_spend_log_v1';

export function currentCycleKey(now: Date = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function safeRead(): SpendLogEntry[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e): e is SpendLogEntry =>
        e &&
        typeof e.id === 'string' &&
        typeof e.cardId === 'string' &&
        typeof e.category === 'string' &&
        typeof e.amount === 'number' &&
        typeof e.loggedAt === 'string' &&
        typeof e.cycleKey === 'string',
    );
  } catch {
    return [];
  }
}

function safeWrite(entries: SpendLogEntry[]) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(entries));
  } catch {
    /* ignore quota */
  }
}

export function loadSpendLog(): SpendLogEntry[] {
  return safeRead();
}

function newId(): string {
  try {
    return (crypto.randomUUID?.() ?? `e_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`).slice(0, 64);
  } catch {
    return `e_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function addEntry(
  cardId: string,
  category: Category,
  amount: number,
  now: Date = new Date(),
): SpendLogEntry {
  const entry: SpendLogEntry = {
    id: newId(),
    cardId,
    category,
    amount,
    loggedAt: now.toISOString(),
    cycleKey: currentCycleKey(now),
  };
  const next = [...safeRead(), entry];
  safeWrite(next);
  void persistRemoteInsert(entry);
  return entry;
}

export function deleteEntry(id: string): SpendLogEntry[] {
  const next = safeRead().filter((e) => e.id !== id);
  safeWrite(next);
  void persistRemoteDelete(id);
  return next;
}

export function clearCycle(cycleKey: string, cardId?: string): SpendLogEntry[] {
  const before = safeRead();
  const toRemove = before.filter(
    (e) => e.cycleKey === cycleKey && (cardId ? e.cardId === cardId : true),
  );
  const next = before.filter((e) => !toRemove.includes(e));
  safeWrite(next);
  void Promise.all(toRemove.map((e) => persistRemoteDelete(e.id)));
  return next;
}

// ── Monthly totals (low friction path) ───────────────────────────────────
// Instead of logging every swipe, a user can state one running total per card
// per calendar month. It is stored as a single synthetic entry so every existing
// cap, milestone and tier calculation keeps working untouched.

export const MONTHLY_TOTAL_PREFIX = 'mt_';

export function monthlyTotalId(cycleKey: string, cardId: string): string {
  return `${MONTHLY_TOTAL_PREFIX}${cycleKey}_${cardId}`;
}

export function isMonthlyTotalEntry(entry: SpendLogEntry): boolean {
  return entry.id.startsWith(MONTHLY_TOTAL_PREFIX);
}

export function getMonthlyTotalEntry(
  entries: SpendLogEntry[],
  cardId: string,
  cycleKey: string,
): SpendLogEntry | undefined {
  return entries.find((e) => e.id === monthlyTotalId(cycleKey, cardId));
}

export function getMonthlyTotal(
  entries: SpendLogEntry[],
  cardId: string,
  cycleKey: string,
): number {
  return getMonthlyTotalEntry(entries, cardId, cycleKey)?.amount ?? 0;
}

/** Set (or clear, when amount <= 0) the single monthly total for a card. */
export function setMonthlyTotal(
  cardId: string,
  amount: number,
  cycleKey: string = currentCycleKey(),
  category: Category = 'other',
): SpendLogEntry[] {
  const id = monthlyTotalId(cycleKey, cardId);
  const rest = safeRead().filter((e) => e.id !== id);
  void persistRemoteDelete(id);

  if (!Number.isFinite(amount) || amount <= 0) {
    safeWrite(rest);
    return rest;
  }

  const entry: SpendLogEntry = {
    id,
    cardId,
    category,
    amount,
    // Anchored to the start of the cycle so it counts as spend that happened
    // before any individually logged swipe in the same month.
    loggedAt: `${cycleKey}-01T00:00:00.000Z`,
    cycleKey,
  };
  const next = [...rest, entry];
  safeWrite(next);
  void persistRemoteInsert(entry);
  return next;
}

export function entriesForCardInCycle(
  entries: SpendLogEntry[],
  cardId: string,
  cycleKey: string,
): SpendLogEntry[] {
  return entries.filter((e) => e.cardId === cardId && e.cycleKey === cycleKey);
}

// ── Remote mirror (fire-and-forget) ───────────────────────────────────────
async function persistRemoteInsert(entry: SpendLogEntry) {
  try {
    const session_id = getPrefSessionId();
    const db = sessionScopedSupabase(session_id);
    await (db as any).from('user_spend_log').insert({
      session_id,
      entry_id: entry.id,
      card_id: entry.cardId,
      category: entry.category,
      amount: entry.amount,
      logged_at: entry.loggedAt,
      cycle_key: entry.cycleKey,
    });
  } catch {
    /* ignore */
  }
}

async function persistRemoteDelete(entryId: string) {
  try {
    const session_id = getPrefSessionId();
    await (sessionScopedSupabase(session_id) as any)
      .from('user_spend_log')
      .delete()
      .eq('session_id', session_id)
      .eq('entry_id', entryId);
  } catch {
    /* ignore */
  }
}

// Best-effort remote hydrate — never overwrites local entries.
export async function hydrateSpendLogFromRemote(): Promise<SpendLogEntry[]> {
  const local = safeRead();
  try {
    const session_id = getPrefSessionId();
    const { data } = await (sessionScopedSupabase(session_id) as any)
      .from('user_spend_log')
      .select('entry_id, card_id, category, amount, logged_at, cycle_key')
      .eq('session_id', session_id);
    if (!Array.isArray(data)) return local;
    const byId = new Map(local.map((e) => [e.id, e]));
    let changed = false;
    for (const row of data) {
      if (!row?.entry_id || byId.has(row.entry_id)) continue;
      byId.set(row.entry_id, {
        id: row.entry_id,
        cardId: row.card_id,
        category: row.category as Category,
        amount: Number(row.amount),
        loggedAt: row.logged_at,
        cycleKey: row.cycle_key,
      });
      changed = true;
    }
    const next = Array.from(byId.values());
    if (changed) safeWrite(next);
    return next;
  } catch {
    return local;
  }
}
