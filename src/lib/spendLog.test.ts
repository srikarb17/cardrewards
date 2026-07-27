import { describe, it, expect, beforeEach } from 'vitest';
import {
  currentCycleKey,
  addEntry,
  deleteEntry,
  loadSpendLog,
  clearCycle,
  entriesForCardInCycle,
} from './spendLog';

beforeEach(() => {
  localStorage.clear();
});

describe('spendLog', () => {
  it('currentCycleKey formats YYYY-MM from a passed date', () => {
    expect(currentCycleKey(new Date('2026-07-15T10:00:00Z'))).toBe('2026-07');
    expect(currentCycleKey(new Date('2026-01-01T00:00:00Z'))).toBe('2026-01');
    expect(currentCycleKey(new Date('2026-12-31T23:59:59Z'))).toBe('2026-12');
  });

  it('addEntry assigns cycleKey from the passed now', () => {
    const e = addEntry('hdfc-infinia', 'dining', 1200, new Date('2026-03-10T05:00:00Z'));
    expect(e.cycleKey).toBe('2026-03');
    expect(e.cardId).toBe('hdfc-infinia');
    expect(e.amount).toBe(1200);
    expect(loadSpendLog()).toHaveLength(1);
  });

  it('filters entries per card + cycle', () => {
    addEntry('a', 'dining', 100, new Date('2026-03-10T00:00:00Z'));
    addEntry('a', 'dining', 200, new Date('2026-04-10T00:00:00Z'));
    addEntry('b', 'dining', 300, new Date('2026-03-10T00:00:00Z'));
    const entries = loadSpendLog();
    const marchA = entriesForCardInCycle(entries, 'a', '2026-03');
    expect(marchA).toHaveLength(1);
    expect(marchA[0].amount).toBe(100);
  });

  it('deleteEntry removes by id', () => {
    const e1 = addEntry('a', 'dining', 100, new Date('2026-03-10T00:00:00Z'));
    addEntry('a', 'dining', 200, new Date('2026-03-11T00:00:00Z'));
    const after = deleteEntry(e1.id);
    expect(after).toHaveLength(1);
    expect(after[0].amount).toBe(200);
  });

  it('clearCycle removes entries in that cycle only', () => {
    addEntry('a', 'dining', 100, new Date('2026-03-10T00:00:00Z'));
    addEntry('a', 'dining', 200, new Date('2026-04-10T00:00:00Z'));
    const after = clearCycle('2026-03');
    expect(after).toHaveLength(1);
    expect(after[0].cycleKey).toBe('2026-04');
  });
});
