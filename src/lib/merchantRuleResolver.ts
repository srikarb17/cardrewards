// ────────────────────────────────────────────────────────────────
//  Merchant Rule Resolver
//
//  Given a card + transaction context, decide whether a verified
//  merchant-specific rule should override the existing
//  category/default reward logic.
//
//  Conservative defaults: when in doubt, fall back rather than
//  guess. We never invent rules from category data alone.
// ────────────────────────────────────────────────────────────────

import { getActiveRules, type MerchantRewardRule } from '@/data/merchantRewardRules';

export type ResolveContext = {
  cardId: string;
  category: string;
  merchantId?: string;
  sourceId?: string;
  mcc?: string;
  paymentChannel?:
    | 'online'
    | 'pos'
    | 'in_app'
    | 'issuer_portal'
    | 'wallet'
    | 'upi'
    | 'unknown';
};

export type ResolverResult =
  | { kind: 'apply'; rule: MerchantRewardRule; warning?: string }
  | { kind: 'exclude'; rule: MerchantRewardRule; reason: string; channelOnly?: boolean }
  | { kind: 'fallback'; reason?: string }
  | { kind: 'do_not_apply'; reason: string };

function ruleMatches(rule: MerchantRewardRule, ctx: ResolveContext): boolean {
  if (rule.cardId !== ctx.cardId) return false;
  if (rule.category !== ctx.category) return false;
  if (rule.merchantId && rule.merchantId !== ctx.merchantId) return false;
  if (rule.sourceId && rule.sourceId !== ctx.sourceId) return false;
  return true;
}

export function resolveMerchantRule(ctx: ResolveContext): ResolverResult {
  // No merchant context at all → category/default behavior
  if (!ctx.merchantId && !ctx.sourceId) {
    return { kind: 'fallback' };
  }

  const candidates = getActiveRules().filter((r) => ruleMatches(r, ctx));
  if (candidates.length === 0) {
    return { kind: 'fallback' };
  }

  // Prefer the most specific match (merchant_specific > source_specific > mcc_specific > issuer_category)
  const priority: Record<MerchantRewardRule['mccBasis'], number> = {
    merchant_specific: 0,
    source_specific: 1,
    mcc_specific: 2,
    issuer_category: 3,
  };
  candidates.sort((a, b) => priority[a.mccBasis] - priority[b.mccBasis]);
  const rule = candidates[0];

  // Hard exclusions first
  if (rule.rewardType === 'excluded') {
    return {
      kind: 'exclude',
      rule,
      reason: 'Excluded for this merchant/source.',
    };
  }

  // Payment-channel exclusion
  if (
    ctx.paymentChannel &&
    rule.excludedPaymentChannels?.includes(ctx.paymentChannel as never)
  ) {
    return {
      kind: 'exclude',
      rule,
      reason: `${ctx.paymentChannel === 'upi' ? 'UPI' : ctx.paymentChannel} payments are not eligible for this merchant benefit.`,
      channelOnly: true,
    };
  }

  // Payment-channel allowlist
  if (
    rule.paymentChannels &&
    rule.paymentChannels.length > 0 &&
    ctx.paymentChannel &&
    !rule.paymentChannels.includes(ctx.paymentChannel)
  ) {
    return {
      kind: 'do_not_apply',
      reason: 'Payment channel not eligible for merchant rule.',
    };
  }

  // MCC exclusion
  if (ctx.mcc && rule.excludedMccs?.includes(ctx.mcc)) {
    return {
      kind: 'exclude',
      rule,
      reason: 'Excluded MCC for this merchant rule.',
    };
  }

  // MCC allowlist with known MCC
  if (
    ctx.mcc &&
    rule.applicableMccs &&
    rule.applicableMccs.length > 0 &&
    !rule.applicableMccs.includes(ctx.mcc)
  ) {
    return {
      kind: 'do_not_apply',
      reason: 'Transaction MCC outside merchant rule scope.',
    };
  }

  // MCC required but unknown
  if (rule.requiresKnownMcc && !ctx.mcc) {
    switch (rule.unknownMccPolicy) {
      case 'do_not_apply':
        return {
          kind: 'do_not_apply',
          reason: 'Merchant rule requires verified MCC; MCC unknown.',
        };
      case 'fallback_to_category':
        return {
          kind: 'fallback',
          reason: 'MCC unknown — falling back to category reward.',
        };
      case 'apply_with_warning':
      default:
        return {
          kind: 'apply',
          rule,
          warning: 'MCC unknown; merchant rule shown with caution.',
        };
    }
  }

  return { kind: 'apply', rule, warning: rule.warningNote };
}
