/**
 * Pure merge for owned-card id sets.
 *
 * Adds any ids from `incoming` that aren't already in `prev`.
 * Returns the SAME `prev` reference when nothing would change,
 * so React state setters can short-circuit re-renders.
 *
 * NOTE: This helper does NOT validate ids against the card dataset.
 * Callers must filter `incoming` against the known card ids first.
 */
export function mergeOwnedIds(prev: Set<string>, incoming: string[]): Set<string> {
  if (incoming.length === 0) return prev;
  let changed = false;
  const next = new Set(prev);
  for (const id of incoming) {
    if (!next.has(id)) {
      next.add(id);
      changed = true;
    }
  }
  return changed ? next : prev;
}
