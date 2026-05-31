// Display-only helpers for "last verified" trust indicators.
// No engine logic — purely formatting + freshness classification.

export type Freshness = 'fresh' | 'recent' | 'stale' | 'unknown' | 'pending' | 'discontinued';

export interface VerificationDisplay {
  freshness: Freshness;
  /** e.g. "Apr 1, 2026" */
  absolute: string;
  /** e.g. "12 days ago" */
  relative: string;
  /** Short status copy for chips. */
  label: string;
}

export interface VerificationFlags {
  needsLiveMITCFetch?: boolean;
  discontinued?: boolean;
}

const DAY = 1000 * 60 * 60 * 24;

export function describeVerification(
  lastVerified?: string,
  flagsOrNow: VerificationFlags | Date = {},
  now: Date = new Date(),
): VerificationDisplay {
  // Back-compat: previous signature was (lastVerified, now)
  let flags: VerificationFlags;
  let nowDate: Date;
  if (flagsOrNow instanceof Date) {
    flags = {};
    nowDate = flagsOrNow;
  } else {
    flags = flagsOrNow;
    nowDate = now;
  }

  // Discontinued takes precedence over pending — it's the more important signal.
  if (flags.discontinued) {
    return {
      freshness: 'discontinued',
      absolute: '',
      relative: '',
      label: 'Card discontinued for new applicants — existing holders only',
    };
  }
  if (flags.needsLiveMITCFetch) {
    return {
      freshness: 'pending',
      absolute: '',
      relative: '',
      label: 'Verification pending — confirm current rate with issuer',
    };
  }

  if (!lastVerified) {
    return {
      freshness: 'unknown',
      absolute: '',
      relative: '',
      label: 'Verification pending',
    };
  }

  const verified = new Date(lastVerified);
  const diffDays = Math.max(0, Math.floor((nowDate.getTime() - verified.getTime()) / DAY));

  let freshness: Freshness = 'fresh';
  if (diffDays > 180) freshness = 'stale';
  else if (diffDays > 60) freshness = 'recent';

  const absolute = verified.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  let relative: string;
  if (diffDays === 0) relative = 'today';
  else if (diffDays === 1) relative = '1 day ago';
  else if (diffDays < 30) relative = `${diffDays} days ago`;
  else if (diffDays < 60) relative = '~1 month ago';
  else if (diffDays < 365) relative = `~${Math.round(diffDays / 30)} months ago`;
  else relative = `~${Math.round(diffDays / 365)} year${diffDays >= 730 ? 's' : ''} ago`;

  const label =
    freshness === 'fresh' ? 'Recently verified' :
    freshness === 'recent' ? 'Verified within months' :
    'Re-verification due';

  return { freshness, absolute, relative, label };
}
