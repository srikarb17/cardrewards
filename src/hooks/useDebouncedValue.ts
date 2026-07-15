import { useEffect, useState } from "react";

/**
 * Returns a debounced copy of `value` that only updates after `delayMs` of quiet.
 * Use `flushKey` to force an immediate sync (e.g. bump on blur to fire now).
 */
export function useDebouncedValue<T>(value: T, delayMs: number, flushKey?: unknown): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);

  // Force immediate sync when flushKey changes.
  useEffect(() => {
    if (flushKey === undefined) return;
    setDebounced(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flushKey]);

  return debounced;
}
