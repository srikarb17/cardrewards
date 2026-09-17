import type { RedemptionOption, ValueType } from '@/data/redemptions';

/** Higher is more trustworthy. */
const TRUST_RANK: Record<ValueType, number> = {
  verified: 4,
  estimated: 3,
  partial: 3,
  needs_verification: 2,
  unavailable: 0,
};

/** Values within this relative distance are treated as comparable. */
const COMPARABLE_BAND = 0.25;

export function trustRank(type: ValueType): number {
  return TRUST_RANK[type] ?? 0;
}

function comparable(a: number, b: number): boolean {
  const larger = Math.max(Math.abs(a), Math.abs(b));
  if (larger === 0) return true;
  return Math.abs(a - b) / larger <= COMPARABLE_BAND;
}

/**
 * Trust-aware ordering of redemption options.
 *
 * Rules, in order:
 *  1. Unavailable routes always sort last.
 *  2. A verified route never sits below an unverified one that only wins on a modelled value.
 *  3. When two options carry comparable value, the more trusted one wins.
 *  4. Otherwise the higher rupee value wins.
 */
export function sortRedemptionOptions(options: RedemptionOption[]): RedemptionOption[] {
  return [...options].sort((a, b) => {
    const ta = trustRank(a.valueType);
    const tb = trustRank(b.valueType);

    if ((ta === 0) !== (tb === 0)) return ta === 0 ? 1 : -1;

    const aVerified = a.valueType === 'verified';
    const bVerified = b.valueType === 'verified';
    const aUnverified = a.valueType === 'needs_verification';
    const bUnverified = b.valueType === 'needs_verification';

    if (aVerified && bUnverified) return -1;
    if (bVerified && aUnverified) return 1;

    if (ta !== tb && comparable(a.valuePerPoint, b.valuePerPoint)) return tb - ta;

    if (a.valuePerPoint !== b.valuePerPoint) return b.valuePerPoint - a.valuePerPoint;

    return tb - ta;
  });
}
