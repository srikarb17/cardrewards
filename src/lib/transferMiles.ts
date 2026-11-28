import type { RedemptionOption, TransferPartner } from '@/data/redemptions';

/**
 * Converts a card point balance into partner programme currency.
 *
 * Rules:
 *  - A ratio is only ever taken from `unitsPerPoint` on the partner. A rupee
 *    valuation is never used to infer a ratio.
 *  - Partners without a ratio return `units: null` so the UI can show them as
 *    unverified instead of printing a made-up conversion.
 *  - Rupee ranges are estimates derived from the option's documented range.
 */
export interface TransferQuote {
  partner: TransferPartner;
  /** Card points actually transferable, after any published cap. */
  pointsUsed: number;
  /** Partner units received. null when the ratio is not verified data. */
  units: number | null;
  /** True when a published periodic cap limited the transferable points. */
  capped: boolean;
  /** True when the per-request limit reduced the entered balance. */
  requestLimited: boolean;
  /** True when points were rounded down to the required transfer increment. */
  roundedDown: boolean;
  /** True when the balance is below the published minimum transfer. */
  belowMinimum: boolean;
  /** Estimated rupee range for the transferred points. null when unknown. */
  valueLow: number | null;
  valueHigh: number | null;
}

/** The first option on a card that carries structured transfer partners. */
export function findTransferOption(options: RedemptionOption[]): RedemptionOption | undefined {
  return options.find(o => Array.isArray(o.transferPartners) && o.transferPartners.length > 0);
}

function valueRange(option: RedemptionOption): [number, number] | null {
  if (option.estValueRange) return option.estValueRange;
  const est = option.estimatedVpp;
  if (typeof est === 'number' && est > 0) return [est, est];
  return null;
}

export function buildTransferQuotes(option: RedemptionOption, points: number): TransferQuote[] {
  const partners = option.transferPartners ?? [];
  const balance = Number.isFinite(points) && points > 0 ? points : 0;
  const range = valueRange(option);

  const quotes: TransferQuote[] = partners.map(partner => {
    const cap = partner.capPoints ?? option.transferCapPoints;
    const requestCap = partner.maxTransferPointsPerRequest ?? option.maxTransferPointsPerRequest;
    const multiple = partner.transferMultiple ?? option.transferMultiple;
    const afterCaps = Math.min(balance, cap ?? balance, requestCap ?? balance);
    const pointsUsed = multiple != null && multiple > 1
      ? Math.floor(afterCaps / multiple) * multiple
      : afterCaps;
    const min = partner.minTransferPoints ?? option.minTransferPoints;
    const belowMinimum = min != null && balance < min;
    const hasRatio = partner.ratioVerified && typeof partner.unitsPerPoint === 'number' && partner.unitsPerPoint > 0;

    return {
      partner,
      pointsUsed,
      units: hasRatio ? pointsUsed * (partner.unitsPerPoint as number) : null,
      capped: cap != null && balance > cap,
      requestLimited: requestCap != null && balance > requestCap,
      roundedDown: pointsUsed < afterCaps,
      belowMinimum,
      valueLow: hasRatio && range ? pointsUsed * range[0] : null,
      valueHigh: hasRatio && range ? pointsUsed * range[1] : null,
    };
  });

  // Ordering is descriptive, not a ranking: partners with a verified ratio and a
  // known conversion come first, sorted by how many partner units you receive.
  return quotes.sort((a, b) => {
    const aKnown = a.units != null ? 1 : 0;
    const bKnown = b.units != null ? 1 : 0;
    if (aKnown !== bKnown) return bKnown - aKnown;
    const aVerified = a.partner.ratioVerified ? 1 : 0;
    const bVerified = b.partner.ratioVerified ? 1 : 0;
    if (aVerified !== bVerified) return bVerified - aVerified;
    return (b.units ?? 0) - (a.units ?? 0);
  });
}
