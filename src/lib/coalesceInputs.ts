// Pure helper for worker input coalescing.
//
// When a burst of debounced runs is queued (user typing across many fields),
// only the LATEST input matters. Intermediate inputs are discarded without
// ever being computed. Exported as a pure function so the coalescing rule
// can be unit tested without spinning up a worker.
export function pickLatestInput<T>(queue: readonly T[]): T | null {
  if (queue.length === 0) return null;
  return queue[queue.length - 1];
}
