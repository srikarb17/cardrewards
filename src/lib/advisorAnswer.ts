// ────────────────────────────────────────────────────────────────
//  Card Advisor: structured intent -> grounded answer.
//
//  Every number here comes from the existing engines and verified
//  data files. This module performs no reward maths of its own.
// ────────────────────────────────────────────────────────────────

import { categoryLabels, type Category, type CreditCard } from '@/data/cards';
import { getRedemptionForCard, type CardRedemption, type RedemptionOption } from '@/data/redemptions';
import { evaluate, type CardResult } from './rewardEngine';
import { sortRedemptionOptions } from './redemptionSort';
import { buildTransferQuotes, findTransferOption, type TransferQuote } from './transferMiles';
import type { AdvisorIntent } from './advisorParse';

export interface ClarifyAnswer {
  kind: 'clarify';
  question: string;
  intent: AdvisorIntent;
}

export interface SpendAnswer {
  kind: 'spend';
  amount: number;
  category: Category;
  categoryLabel: string;
  merchantLabel?: string;
  /** 'owned' when the user named their cards, 'catalog' otherwise. */
  scope: 'owned' | 'catalog';
  best: CardResult;
  others: CardResult[];
  reason: string;
  /** Cards in this answer whose rate changes past a monthly spend threshold. */
  tierCards: CreditCard[];
  intent: AdvisorIntent;
}

export interface RedeemAnswer {
  kind: 'redeem';
  card: CreditCard;
  points: number;
  redemption: CardRedemption;
  options: RedemptionOption[];
  best: RedemptionOption;
  bestValue: number;
  transferOption?: RedemptionOption;
  transferQuotes: TransferQuote[];
  intent: AdvisorIntent;
}

export interface EmptyAnswer {
  kind: 'empty';
  message: string;
  intent: AdvisorIntent;
}

export type AdvisorAnswer = ClarifyAnswer | SpendAnswer | RedeemAnswer | EmptyAnswer;

function rupees(n: number): string {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

function buildReason(best: CardResult, runnerUp: CardResult | undefined, label: string): string {
  const base = best.breakdown.merchantApplied
    ? `${best.card.name} has a verified rate for ${best.breakdown.merchantApplied}.`
    : `${best.card.name} earns the most on ${label.toLowerCase()}.`;
  if (!runnerUp || runnerUp.rewardValue <= 0) return base;
  const gap = best.rewardValue - runnerUp.rewardValue;
  if (gap <= 0) return `${base} ${runnerUp.card.name} works out the same on this spend.`;
  return `${base} That is ${rupees(gap)} more than ${runnerUp.card.name} on this spend.`;
}

export interface AnswerOptions {
  /** Ephemeral calendar-month spend already made per card. Never persisted. */
  priorMonthlySpend?: Record<string, number>;
}

export function buildAdvisorAnswer(
  intent: AdvisorIntent,
  cards: CreditCard[],
  opts: AnswerOptions = {},
): AdvisorAnswer {
  if (intent.kind === 'redeem') return buildRedeemAnswer(intent, cards);
  return buildSpendAnswer(intent, cards, opts);
}

function buildSpendAnswer(
  intent: AdvisorIntent,
  cards: CreditCard[],
  opts: AnswerOptions,
): AdvisorAnswer {
  if (intent.amount === undefined && !intent.category) {
    return {
      kind: 'clarify',
      question: 'How much are you spending, and what is the purchase for?',
      intent,
    };
  }
  if (intent.amount === undefined) {
    return { kind: 'clarify', question: 'How much are you spending?', intent };
  }
  if (!intent.category) {
    return {
      kind: 'clarify',
      question: 'What is the purchase for? For example Amazon, groceries, flights or fuel.',
      intent,
    };
  }

  const restrictToOwned = intent.ownedCardIds.length > 0 && !intent.wantsAlternatives;
  const scope: SpendAnswer['scope'] = restrictToOwned ? 'owned' : 'catalog';
  const consideredIds = restrictToOwned
    ? new Set(intent.ownedCardIds)
    : new Set(cards.map((c) => c.id));

  const output = evaluate(
    intent.amount,
    intent.category,
    consideredIds,
    cards,
    intent.merchantId,
    undefined,
    opts.priorMonthlySpend,
  );

  const ranked = output.allOwned;
  if (ranked.length === 0) {
    return {
      kind: 'empty',
      message: 'I could not find a card to work this out with. Try naming a card you hold.',
      intent,
    };
  }

  const label = intent.merchantLabel ?? categoryLabels[intent.category];
  const best = ranked.find((r) => !r.excluded && r.rewardValue > 0);
  if (!best) {
    return {
      kind: 'empty',
      message: `None of these cards earns rewards on ${label}. Try a different card for this spend.`,
      intent,
    };
  }
  const others = ranked.filter((r) => r !== best);

  return {
    kind: 'spend',
    amount: intent.amount,
    category: intent.category,
    categoryLabel: categoryLabels[intent.category],
    merchantLabel: intent.merchantLabel,
    scope,
    best,
    others,
    reason: buildReason(best, others[0], label),
    tierCards: ranked.map((r) => r.card).filter((c) => !!c.monthlySpendTier),
    intent,
  };
}

function buildRedeemAnswer(intent: AdvisorIntent, cards: CreditCard[]): AdvisorAnswer {
  if (intent.ownedCardIds.length === 0) {
    return {
      kind: 'clarify',
      question: 'Which card are the points on?',
      intent,
    };
  }
  const card = cards.find((c) => c.id === intent.ownedCardIds[0]);
  if (!card) {
    return { kind: 'clarify', question: 'Which card are the points on?', intent };
  }
  if (intent.points === undefined) {
    return {
      kind: 'clarify',
      question: `How many ${card.name} points do you have?`,
      intent,
    };
  }

  const redemption = getRedemptionForCard(card.id);
  if (!redemption || redemption.options.length === 0) {
    return {
      kind: 'empty',
      message: `We have not verified redemption options for ${card.name} yet, so there is nothing reliable to show.`,
      intent,
    };
  }

  const options = sortRedemptionOptions(redemption.options);
  const best = options[0];
  const transferOption = findTransferOption(options);

  return {
    kind: 'redeem',
    card,
    points: intent.points,
    redemption,
    options,
    best,
    bestValue: best.valuePerPoint * intent.points,
    transferOption,
    transferQuotes: transferOption ? buildTransferQuotes(transferOption, intent.points) : [],
    intent,
  };
}
