import { useCallback, useEffect, useRef, useState } from 'react';
import type { CreditCard } from '@/data/cards';

const STORAGE_KEY = 'spendsmart.ownedCards.v1';

function readFromStorage(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return new Set(parsed.filter((x): x is string => typeof x === 'string'));
    return new Set();
  } catch {
    return new Set();
  }
}

function writeToStorage(ids: Set<string>) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore quota / privacy-mode errors
  }
}

/**
 * Persists the user's owned card IDs in localStorage.
 * Once `cards` finishes loading, prunes any IDs that no longer exist in the dataset.
 */
export function useOwnedCards(cards: CreditCard[], cardsLoading: boolean) {
  const [ownedIds, setOwnedIdsState] = useState<Set<string>>(() => readFromStorage());
  const cleanedRef = useRef(false);

  // Persist on every change
  useEffect(() => {
    writeToStorage(ownedIds);
  }, [ownedIds]);

  // Cleanup invalid IDs once cards are loaded
  useEffect(() => {
    if (cardsLoading || cleanedRef.current || cards.length === 0) return;
    cleanedRef.current = true;
    const valid = new Set(cards.map((c) => c.id));
    setOwnedIdsState((prev) => {
      let changed = false;
      const next = new Set<string>();
      prev.forEach((id) => {
        if (valid.has(id)) next.add(id);
        else changed = true;
      });
      return changed ? next : prev;
    });
  }, [cards, cardsLoading]);

  const toggle = useCallback((id: string) => {
    setOwnedIdsState((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const clearAll = useCallback(() => {
    setOwnedIdsState(new Set());
  }, []);

  return { ownedIds, toggle, clearAll, setOwnedIds: setOwnedIdsState };
}
