// Result-level verification: which ranking-critical fields a specific result
// relied on, and whether each one has fresh official issuer evidence.
// Never derives status from sourceUrl, lastVerified or wholesaleVerified alone.

import type { CreditCard, Category } from '@/data/cards';
import {
  FRESHNESS_DAYS,
  SOURCES,
  getCardProvenance,
  type SourceReference,
  type VerificationStatus,
  type DataPriority,
} from '@/data/provenance';
import { getActiveRules } from '@/data/merchantRewardRules';
import type { CardResult } from './rewardEngine';

export interface CommunityReportFlag {
  cardId: string;
  category?: string | null;
  field?: string | null;
  count: number;
}

export interface ResultVerification {
  status: VerificationStatus;
  checkedAt?: string;         // oldest checkedAt among the fields used
  effectiveFrom?: string;
  sources: SourceReference[];
  fieldsUsed: string[];
  missingFields: string[];
  staleFields: string[];
  communityReports: CommunityReportFlag[];
  confidenceExplanation: string;
  priority: DataPriority;
}

const DAY = 86_400_000;

export const UNVERIFIED_EXPLANATION = 'SpendSmart has not yet completed field-by-field source verification for this card.';
export const UNVERIFIED_ADVICE = 'Confirm this benefit with the issuer before relying on it.';

/** Lower is more trustworthy. Used only to break exact reward ties. */
export const STATUS_TRUST_RANK: Record<VerificationStatus, number> = {
  verified: 0, partially_verified: 1, recheck_due: 2, community_reported: 3, unverified: 4,
};

export const FIELD_LABELS: Record<string, string> = {
  annual_fee: 'Annual fee',
  fee_waiver: 'Fee-waiver threshold',
  base_rate: 'Base earn rate',
  cap: 'Reward cap',
  cap_period: 'Cap period',
  exclusions: 'Excluded categories',
  channel: 'Payment-channel restriction',
  reward_destination: 'Reward destination',
  point_value: 'Point-to-rupee value',
  travel_value: 'Travel redemption value',
  transfer_ratio: 'Transfer ratio',
  milestone: 'Milestone value',
  tier: 'Spend slabs',
  booking_channel: 'Booking channel (Amazon Pay or elsewhere)',
  swiggy_service: 'Swiggy service bucket',
  vpa_classification: 'UPI merchant ID / VPA recognition',
  upi_treatment: 'UPI treatment for this spend',
  flipkart_plus_status: 'Flipkart Plus status',
};

export function fieldLabel(field: string): string {
  if (field.startsWith('rate:')) return `Earn rate (${field.slice(5).replace(/_/g, ' ')})`;
  if (field.startsWith('merchant:')) return `Merchant rule (${field.slice(9)})`;
  return FIELD_LABELS[field] ?? field;
}

/** Ranking-critical fields that a Spend result for this card/category depends on. */
export function fieldsUsedFor(
  card: CreditCard,
  category: Category | string,
  result?: Pick<CardResult, 'excluded' | 'breakdown'>,
  merchantId?: string,
): string[] {
  const fields: string[] = ['exclusions'];
  if (result?.excluded) return fields;
  // A preference override (e.g. Amazon Prime) can skip the merchant rule in the
  // engine, but the result still rests on that merchant rule's evidence.
  const hasMerchantRule = !!merchantId && getActiveRules().some(
    (r) => r.cardId === card.id && r.merchantId === merchantId && r.category === category,
  );
  if (merchantId && (result?.breakdown.merchantApplied || hasMerchantRule)) {
    fields.push(`merchant:${merchantId}`);
  } else if (card.categoryRates[category] !== undefined) {
    fields.push(`rate:${category}`);
  } else {
    fields.push('base_rate');
  }
  const hasCashbackCap = card.type === 'cashback' && (!!card.cashbackCap || !!card.cashbackSubCaps?.length);
  const catCap = card.categoryCaps?.find((c) => c.category === category);
  if (hasCashbackCap || catCap) fields.push('cap', 'cap_period');
  if (catCap?.dynamicMultipleOfBaseCashback !== undefined || (category === 'telecom' || category === 'utilities') && card.id === 'axis-airtel') {
    fields.push('channel');
  }
  if ((category === 'online' && card.onlineCashbackSlabs?.length) || card.monthlySpendTier) fields.push('tier');
  if (card.type !== 'cashback') fields.push('point_value');
  fields.push('reward_destination');
  // Result-specific gaps reported by the engine (booking channel, Swiggy service,
  // UPI/VPA treatment). They have no field-level evidence, so they lower only this result.
  for (const f of result?.breakdown.unresolvedFields ?? []) fields.push(f);
  return Array.from(new Set(fields));
}

function capPeriodKnown(card: CreditCard, category: string): boolean {
  const catCap = card.categoryCaps?.find((c) => c.category === category);
  if (catCap) return !!catCap.periodBasis;
  return !!card.capPeriodBasis;
}

const OFFICIAL_HOSTS = [
  'sbicard.com', 'axisbank.com', 'axis.bank.in', 'hdfcbank.com', 'hdfc.bank.in', 'icicibank.com',
  'americanexpress.com', 'kotak.com', 'indusind.com', 'yesbank.in', 'bankofbaroda.in', 'bobcard.co.in',
  'sc.com', 'hsbc.co.in', 'rblbank.com', 'idfcfirstbank.com', 'aubank.in', 'federalbank.co.in',
];
export function isOfficialIssuerUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    return OFFICIAL_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

export interface ResultVerificationInput {
  card: CreditCard;
  category: Category | string;
  merchant?: string;
  result?: Pick<CardResult, 'excluded' | 'breakdown'>;
  fieldsUsed?: string[];
  calculationDate?: Date;
  communityReports?: CommunityReportFlag[];
}

export function getResultVerification(input: ResultVerificationInput): ResultVerification {
  const { card, category, merchant, result } = input;
  const now = input.calculationDate ?? new Date();
  const prov = getCardProvenance(card.id);
  const priority: DataPriority = prov?.priority ?? 'standard';
  const threshold = FRESHNESS_DAYS[priority];
  const fieldsUsed = input.fieldsUsed ?? fieldsUsedFor(card, category, result, merchant);

  const missing: string[] = [];
  const stale: string[] = [];
  const sourceIds = new Set<string>();
  const extraSources: SourceReference[] = [];
  let oldest: string | undefined;
  let effectiveFrom: string | undefined;
  let sourcedCount = 0;

  const consider = (field: string, checkedAt?: string) => {
    sourcedCount++;
    if (checkedAt) {
      if (!oldest || checkedAt < oldest) oldest = checkedAt;
      const age = Math.floor((now.getTime() - new Date(checkedAt).getTime()) / DAY);
      if (age > threshold) stale.push(field);
    } else {
      stale.push(field);
    }
  };

  for (const field of fieldsUsed) {
    if (field.startsWith('merchant:')) {
      const mId = field.slice(9);
      const rules = getActiveRules().filter((r) => r.cardId === card.id && r.merchantId === mId);
      const rule = rules.find((r) => r.category === category) ?? rules[0];
      if (rule && rule.confidence === 'official' && isOfficialIssuerUrl(rule.sourceUrl)) {
        extraSources.push({
          id: `rule:${rule.ruleId}`, sourceType: 'issuer_page', title: `${card.issuer} merchant terms`,
          url: rule.sourceUrl, issuer: card.issuer, checkedAt: rule.lastVerified,
        });
        consider(field, rule.lastVerified);
      } else {
        missing.push(field);
      }
      continue;
    }
    if (field === 'cap_period' && !capPeriodKnown(card, String(category))) {
      missing.push(field);
      continue;
    }
    const fv = prov?.fields.find((f) => f.field === field && f.status === 'verified' && f.sourceIds.length > 0);
    if (!fv) {
      missing.push(field);
      continue;
    }
    fv.sourceIds.forEach((id) => sourceIds.add(id));
    if (fv.effectiveFrom && (!effectiveFrom || fv.effectiveFrom > effectiveFrom)) effectiveFrom = fv.effectiveFrom;
    consider(field, fv.checkedAt);
  }

  const sources = [
    ...Array.from(sourceIds).map((id) => SOURCES[id]).filter((s): s is SourceReference => !!s),
    ...extraSources,
  ];

  const communityReports = (input.communityReports ?? []).filter(
    (r) => r.cardId === card.id && r.count > 0 && (!r.category || r.category === category),
  );

  let status: VerificationStatus;
  let confidenceExplanation: string;
  if (sourcedCount === 0) {
    status = 'unverified';
    confidenceExplanation = UNVERIFIED_EXPLANATION;
  } else if (stale.length > 0) {
    status = 'recheck_due';
    confidenceExplanation = `Some evidence is older than the ${threshold}-day recheck window for this card.`;
  } else if (missing.length > 0) {
    status = 'partially_verified';
    confidenceExplanation = 'Some fields used here have official issuer evidence; others still need to be confirmed.';
  } else {
    status = 'verified';
    confidenceExplanation = 'Every field used in this result has a current official issuer source.';
  }
  if (communityReports.length > 0) {
    status = 'community_reported';
    confidenceExplanation = 'A user has reported a possible change that has not yet been confirmed from an official issuer source. The calculation is unchanged until it is reviewed.';
  }

  return {
    status,
    checkedAt: oldest,
    effectiveFrom,
    sources,
    fieldsUsed,
    missingFields: missing,
    staleFields: stale,
    communityReports,
    confidenceExplanation,
    priority,
  };
}

/** Card-level summary (directory, detail, compare): based on the card's base-rate result. */
export function getCardVerification(
  card: CreditCard,
  opts: { calculationDate?: Date; communityReports?: CommunityReportFlag[] } = {},
): ResultVerification {
  const fieldsUsed = ['annual_fee', 'base_rate', 'exclusions', 'reward_destination'];
  if (card.type !== 'cashback') fieldsUsed.push('point_value');
  return getResultVerification({ card, category: 'other', fieldsUsed, ...opts });
}

export const STATUS_LABELS: Record<VerificationStatus, string> = {
  verified: 'Verified',
  partially_verified: 'Partially verified',
  recheck_due: 'Recheck due',
  community_reported: 'Community report',
  unverified: 'Unverified',
};

/** Payload for "Report incorrect data". Deliberately excludes amounts and wallet data. */
export interface CorrectionPayload {
  card_id: string;
  card_name: string;
  category: string | null;
  merchant: string | null;
  questioned_field: string | null;
  displayed_status: VerificationStatus;
  source_url: string | null;
  calculated_at: string;
}

export function buildCorrectionPayload(args: {
  card: CreditCard;
  category?: string;
  merchant?: string;
  field?: string;
  verification: ResultVerification;
  calculatedAt?: Date;
}): CorrectionPayload {
  return {
    card_id: args.card.id,
    card_name: args.card.name,
    category: args.category ?? null,
    merchant: args.merchant ?? null,
    questioned_field: args.field ?? null,
    displayed_status: args.verification.status,
    source_url: args.verification.sources[0]?.url ?? args.card.sourceUrl ?? null,
    calculated_at: (args.calculatedAt ?? new Date()).toISOString(),
  };
}
