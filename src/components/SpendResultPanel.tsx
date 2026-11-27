import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EngineOutput, CardResult } from '@/lib/rewardEngine';
import {
  Zap, TrendingUp, AlertTriangle, ChevronDown, Ban, Trophy, ShieldCheck, Clock, Info,
  Sparkles, Plane, Calculator, ArrowDownRight,
} from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import CountUp from 'react-countup';
import { describeVerification } from '@/lib/verification';
import ReportRewardDialog from '@/components/ReportRewardDialog';
import { ResultVerificationBadge } from '@/components/CardDataVerification';
import ResultPreferenceDialog from '@/components/ResultPreferenceDialog';
import { track } from '@/lib/analytics';

// Match Redeem's interop guard: the sandbox may expose CountUp as a default-export object.
const AnimatedCountUp = typeof CountUp === 'function'
  ? CountUp
  : (CountUp as unknown as { default: typeof CountUp }).default;

interface Props {
  result: EngineOutput;
  amount: number;
  category?: string;
  /** 'catalog' ranks every supported card; 'wallet' ranks only the user's saved cards. */
  scope?: 'wallet' | 'catalog';
}

// ─── Compact, scannable per-row reason ──────────────────────────────
type ReasonTone = 'win' | 'neutral' | 'caution' | 'block';
interface RowReason {
  label: string;
  tone: ReasonTone;
  Icon: React.ComponentType<{ className?: string }>;
}

function getRowReason(result: CardResult, isBest: boolean): RowReason | null {
  const { card, breakdown, excluded } = result;

  if (excluded) {
    return { label: 'Category excluded', tone: 'block', Icon: Ban };
  }
  if (breakdown.merchantApplied && breakdown.merchantNote && breakdown.baseReward > 0 && !breakdown.merchantNote.startsWith('No verified') && !/Using |normal reward/.test(breakdown.merchantNote)) {
    return { label: `Merchant rule: ${breakdown.merchantApplied}`, tone: 'win', Icon: Sparkles };
  }
  if (breakdown.warning) {
    return { label: breakdown.warning, tone: 'caution', Icon: AlertTriangle };
  }
  if (breakdown.capApplied) {
    return { label: 'Reward clipped by issuer cap', tone: 'caution', Icon: Info };
  }
  if (
    card.type === 'cashback' &&
    card.cashbackCap &&
    breakdown.baseReward >= card.cashbackCap
  ) {
    return { label: 'Hit monthly cashback cap', tone: 'caution', Icon: Info };
  }
  if (isBest) {
    const hasCategoryBoost =
      Object.keys(card.categoryRates ?? {}).length > 0 && breakdown.baseReward > 0;
    if (hasCategoryBoost) {
      return { label: 'Higher reward rate for this category', tone: 'win', Icon: Sparkles };
    }
    return { label: 'Best of your selected cards', tone: 'win', Icon: Trophy };
  }
  if (breakdown.travelValue && breakdown.redeemViaTravelBetter) {
    return { label: 'Worth more if redeemed via travel', tone: 'neutral', Icon: Plane };
  }
  return { label: 'Lower reward rate for this category', tone: 'neutral', Icon: ArrowDownRight };
}

const reasonToneClass: Record<ReasonTone, string> = {
  win: 'bg-emerald/10 text-emerald',
  neutral: 'bg-secondary text-muted-foreground',
  caution: 'bg-reward/10 text-reward',
  block: 'bg-loss/10 text-loss',
};

// ─── Per-card row ───────────────────────────────────────────────────
const CardBreakdown = ({ result, rank, isBest, idx = 0, prefersReducedMotion = false, category }: { result: CardResult; rank: number; isBest: boolean; idx?: number; prefersReducedMotion?: boolean; category?: string }) => {
  const [expanded, setExpanded] = useState(isBest);
  const { card, rewardValue, excluded, breakdown } = result;
  const reason = getRowReason(result, isBest);
  const showWholesaleVerified = category === 'wholesale' && card.wholesaleVerified;
  const showWholesaleWarning = category === 'wholesale' && !card.wholesaleVerified;

  const motionProps = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.3, delay: Math.min(idx * 0.04, 0.4), ease: [0.25, 0.46, 0.45, 0.94] as const },
      };

  return (
    <motion.div {...motionProps} className={`premium-card overflow-hidden transition-all duration-200 ${isBest ? 'glow-accent' : ''} ${excluded ? 'opacity-60' : ''}`}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-4 sm:p-5 flex items-start gap-3 sm:gap-4 text-left"
        aria-expanded={expanded}
      >
        <div className={`w-10 h-10 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center flex-shrink-0 text-sm sm:text-xs font-bold font-mono ${
          isBest ? 'bg-emerald text-emerald-foreground' : excluded ? 'bg-secondary text-muted-foreground' : 'bg-secondary text-muted-foreground'
        }`}>
          {excluded ? <Ban className="w-4 h-4" /> : rank}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-medium text-sm sm:text-base text-foreground truncate">{card.name}</p>
            {excluded ? (
              <span className="px-2 py-0.5 rounded-md bg-loss/10 text-loss text-[10px] font-bold uppercase tracking-wide flex-shrink-0">
                ₹0
              </span>
            ) : (
              <span className={`font-mono font-semibold text-base sm:text-lg tabular-nums flex-shrink-0 ${isBest ? 'text-emerald' : 'text-foreground'}`}>
                ₹{rewardValue.toLocaleString('en-IN')}
              </span>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">{card.issuer} · {card.type}</p>
          {breakdown.indicative && (
            <p className="text-[11px] text-muted-foreground mt-0.5">Estimate, not exact. Assumes no eligible spending yet this period.</p>
          )}
          {breakdown.rewardCurrency && (
            <p className="text-[11px] text-muted-foreground mt-0.5">{breakdown.rewardCurrency.units.toLocaleString('en-IN')} {breakdown.rewardCurrency.name}, estimated at ₹{breakdown.rewardCurrency.estimatedRupeesPerUnit} each.</p>
          )}
          {breakdown.conditionalUpTo !== undefined && (
            <p className="text-[11px] text-muted-foreground mt-0.5">Conditional: up to ₹{breakdown.conditionalUpTo.toLocaleString('en-IN')} depending on base cashback earned this month.</p>
          )}
          {breakdown.conditionalOptions && (
            <ul className="text-[11px] text-muted-foreground mt-0.5 space-y-0.5">
              <li>{breakdown.conditionalHeading ?? 'Conditional, depends on where you book:'}</li>
              {breakdown.conditionalOptions.map((o) => (
                <li key={o.label}>₹{o.value.toLocaleString('en-IN')} if {o.label.charAt(0).toLowerCase() + o.label.slice(1)}</li>
              ))}
            </ul>
          )}
          {reason && (
            <span
              className={`mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium ${reasonToneClass[reason.tone]}`}
            >
              <reason.Icon className="w-3 h-3" />
              {reason.label}
            </span>
          )}
          {showWholesaleVerified && (
            <span className="mt-2 ml-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald/10 text-emerald">
              <ShieldCheck className="w-3 h-3" />
              Verified: earns base rate on wholesale (MCC 5300)
            </span>
          )}
          {showWholesaleWarning && (
            <span className="mt-2 ml-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-reward/10 text-reward">
              <AlertTriangle className="w-3 h-3" />
              Wholesale earn not verified for this card
            </span>
          )}
        </div>

        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform duration-200 mt-1 flex-shrink-0 ${expanded ? 'rotate-180' : ''}`} />
      </button>
      <div className="px-4 sm:px-5 -mt-2 pb-2 pl-[4.25rem] sm:pl-[4.5rem]">
        <ResultVerificationBadge result={result} category={category ?? 'other'} />
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 sm:px-5 pb-4 space-y-2.5 border-t border-border pt-3">
              {showWholesaleVerified && (
                <div className="rounded-xl p-3 text-[11px] leading-relaxed flex items-start gap-2 bg-emerald/10 text-emerald">
                  <ShieldCheck className="w-3 h-3 mt-0.5 flex-shrink-0" />
                  <span>SpendSmart has verified that this card earns its base rate on MCC 5300 wholesale spends per the issuer's published T&C. Accelerated category rates (like online or grocery multipliers) do not apply here.</span>
                </div>
              )}
              {showWholesaleWarning && (
                <div className="rounded-xl p-3 text-[11px] leading-relaxed flex items-start gap-2 bg-reward/10 text-reward">
                  <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                  <span>Wholesale (MCC 5300) spends are excluded or capped by many issuers. Verify your card's T&C before a large swipe.</span>
                </div>
              )}
              {breakdown.merchantNote && (
                <div className={`rounded-xl p-3 text-[11px] leading-relaxed flex items-start gap-2 ${
                  breakdown.merchantApplied && breakdown.baseReward > 0
                    ? 'bg-emerald/10 text-emerald'
                    : 'bg-secondary/40 text-muted-foreground'
                }`}>
                  <Info className="w-3 h-3 mt-0.5 flex-shrink-0" />
                  <span>{breakdown.merchantNote}</span>
                </div>
              )}
              {breakdown.rewardDestination && (
                <div className="rounded-xl p-3 text-[11px] leading-relaxed flex items-start gap-2 bg-secondary/40 text-foreground/90">
                  <Info className="w-3 h-3 mt-0.5 flex-shrink-0" />
                  <span>
                    Partner wallet value back, credited to: {breakdown.rewardDestination}. Statement cashback on this spend: ₹{(breakdown.statementCashback ?? 0).toLocaleString('en-IN')}. These amounts are not combined.
                  </span>
                </div>
              )}
              {breakdown.cardNote && (
                <div className="rounded-xl p-3 text-[11px] leading-relaxed flex items-start gap-2 bg-reward/5 border border-reward/20 text-foreground/90">
                  <Info className="w-3 h-3 mt-0.5 flex-shrink-0 text-reward" />
                  <span>{breakdown.cardNote}</span>
                </div>
              )}
              <div className="bg-secondary/30 rounded-xl p-3.5">
                <p className="text-xs font-medium text-foreground mb-0.5">
                  {breakdown.rewardDestination ? 'Partner wallet value back' : card.type === 'cashback' ? 'Cashback' : 'Reward Points'}
                  {!excluded && <span className="ml-2 font-mono text-muted-foreground">₹{breakdown.baseReward.toLocaleString('en-IN')}</span>}
                </p>
                <p className="text-[11px] text-muted-foreground leading-relaxed">{breakdown.baseExplanation}</p>
              </div>

              {breakdown.travelValue !== undefined && (
                <div className="bg-secondary/30 rounded-xl p-3.5">
                  <p className="text-xs font-medium text-foreground mb-0.5">
                    Travel Redemption
                    <span className="ml-2 font-mono text-insight">₹{breakdown.travelValue.toLocaleString('en-IN')}</span>
                    {breakdown.travelValue > breakdown.baseReward && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded-md bg-emerald/10 text-emerald text-[9px] font-bold uppercase tracking-wide">Better</span>
                    )}
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">{breakdown.travelExplanation}</p>
                </div>
              )}

              {breakdown.milestoneBonus !== undefined && (
                <div className="bg-secondary/30 rounded-xl p-3.5 border border-dashed border-border">
                  <p className="text-xs font-medium text-foreground mb-0.5">
                    Milestone Bonus <span className="text-[10px] uppercase tracking-wide text-muted-foreground ml-1">conditional</span>
                    <span className="ml-2 font-mono text-reward">+₹{breakdown.milestoneBonus.toLocaleString('en-IN')}</span>
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">{breakdown.milestoneExplanation}</p>
                </div>
              )}

              {!excluded && breakdown.travelValue !== undefined && (
                <div className="pt-3 border-t border-border flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">Total Effective Value</span>
                  <span className="font-mono font-bold text-emerald text-base">₹{rewardValue.toLocaleString('en-IN')}</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// ─── Hero "Why this card wins" reasons (display-only) ──────────────
function buildWinReasons(best: CardResult, runnerUp: CardResult | null, scope: 'wallet' | 'catalog'): string[] {
  const reasons: string[] = [];
  const { card, breakdown, rewardValue } = best;
  const catalog = scope === 'catalog';

  if (Object.keys(card.categoryRates ?? {}).length > 0 && breakdown.baseReward > 0) {
    reasons.push(catalog
      ? 'Higher reward rate for this category than any other card we support.'
      : 'Higher reward rate for this category vs your other cards.');
  }
  if (breakdown.redeemViaTravelBetter && breakdown.travelValue) {
    reasons.push(`Reward points are worth more (₹${breakdown.travelValue.toLocaleString('en-IN')}) when redeemed via travel.`);
  }
  if (runnerUp && !runnerUp.excluded && rewardValue > runnerUp.rewardValue) {
    const delta = rewardValue - runnerUp.rewardValue;
    if (delta > 0) {
      reasons.push(catalog
        ? `Earns ₹${delta.toLocaleString('en-IN')} more than the next-best card (${runnerUp.card.name}).`
        : `Earns ₹${delta.toLocaleString('en-IN')} more than your next-best card (${runnerUp.card.name}).`);
    }
  }
  if (breakdown.milestoneBonus) {
    reasons.push(`Adds toward a conditional milestone bonus of ₹${breakdown.milestoneBonus.toLocaleString('en-IN')} (not included in this estimate).`);
  }
  if (!breakdown.capApplied && !breakdown.warning && reasons.length === 0) {
    reasons.push(catalog
      ? 'The highest reward of any card we support for this transaction.'
      : 'Best of your selected cards for this transaction.');
  }
  if (breakdown.capApplied) {
    reasons.push(`Note: ${breakdown.capApplied}.`);
  }
  return reasons;
}

// ─── Main panel ────────────────────────────────────────────────────
const SpendResultPanel = ({ result, amount, category, scope = 'wallet' }: Props) => {
  const prefersReducedMotion = useReducedMotion();
  const allOwned = result.allOwned ?? [];
  const bestMarket = result.bestMarket ?? null;
  const insight = result.insight ?? '';
  const rankableOwned = allOwned.filter(r => !r.excluded);
  const bestOwned = rankableOwned[0] ?? null;
  const runnerUp = rankableOwned[1] ?? null;

  const isLossInsight = insight.includes('leaving') || insight.includes('losing');
  const isTipInsight = insight.includes('Tip');

  const effectiveReturn = bestOwned && amount > 0
    ? ((bestOwned.rewardValue / amount) * 100).toFixed(2)
    : null;

  const allExcluded = allOwned.length > 0 && !bestOwned;
  const winReasons = bestOwned ? buildWinReasons(bestOwned, runnerUp, scope) : [];
  const primaryReason = bestOwned
    ? (winReasons[0] ?? 'Best card for this spend.')
    : '';
  // The headline already shows the primary reason; the disclosure lists the rest.
  const detailReasons = winReasons.filter((r) => r !== primaryReason);

  const [whyOpen, setWhyOpen] = useState(false);
  const scrollToAllCards = () => {
    document.getElementById('ss-all-cards')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Privacy-friendly: log category + counts only. Never amount.
  useEffect(() => {
    if (allOwned.length === 0) return;
    track('spend_result_viewed', {
      category: category ?? null,
      owned_count: allOwned.length,
      best_card_id: bestOwned?.card.id ?? null,
      excluded_all: allExcluded,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, allOwned.length, bestOwned?.card.id]);

  return (
    <div className="space-y-5">
      {/* All-excluded banner */}
      {allExcluded && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="premium-card-elevated p-5 sm:p-6 border-loss/30"
        >
          <div className="flex items-start gap-3">
            <Ban className="w-5 h-5 text-loss mt-0.5 flex-shrink-0" />
            <div>
              <p className="section-label mb-1.5 text-loss">No rewards on this category</p>
              <p className="text-sm text-foreground leading-relaxed">
                None of your selected cards earn rewards on this transaction category. You'll earn ₹0 cashback regardless of which card you use.
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* ─── TIER 1: Hero Best Card. Name, rupees, one reason, details behind "Why?" ─── */}
      {bestOwned && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={
            prefersReducedMotion
              ? { opacity: 1, scale: 1 }
              : {
                  opacity: 1,
                  scale: 1,
                  boxShadow: [
                    '0 0 0 0 transparent',
                    '0 0 0 1.5px hsl(160 50% 38% / 0.2), 0 4px 16px -4px hsl(160 50% 38% / 0.08)',
                  ],
                }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0.3 }
              : { duration: 0.6, delay: 0.4 }
          }
          className="premium-card-elevated p-5 sm:p-7 space-y-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="section-label mb-2">
                {scope === 'catalog' ? 'Best card in India for this spend' : 'Best card for this spend'}
              </p>
              <h2 className="font-display text-xl sm:text-2xl text-foreground tracking-tight truncate">
                {bestOwned.card.name}
              </h2>
              <p className="text-sm text-muted-foreground mt-1">{bestOwned.card.issuer}</p>
            </div>
            <div className="text-right flex-shrink-0">
              <span className="block font-mono font-bold text-2xl sm:text-3xl text-emerald tabular-nums">
                {prefersReducedMotion ? (
                  <>₹{bestOwned.rewardValue.toLocaleString('en-IN')}</>
                ) : (
                  <AnimatedCountUp end={bestOwned.rewardValue} duration={0.7} separator="," prefix="₹" preserveValue />
                )}
              </span>
              <p className="text-xs text-muted-foreground mt-0.5">
                {bestOwned.breakdown.rewardDestination ? 'partner wallet value back' : 'estimated reward'}
              </p>
              {bestOwned.breakdown.rewardDestination && (
                <div className="text-[11px] text-muted-foreground mt-1 max-w-[10rem] sm:max-w-[16rem] ml-auto space-y-0.5" data-testid="top-reward-destination">
                  <p className="text-foreground/90">Credited to: {bestOwned.breakdown.rewardDestination}</p>
                  <p>Statement cashback on this spend: ₹{(bestOwned.breakdown.statementCashback ?? 0).toLocaleString('en-IN')}</p>
                  <p>These two amounts are not combined.</p>
                </div>
              )}
              {bestOwned.breakdown.rewardCurrency && (
                <p className="text-[11px] text-muted-foreground mt-1 max-w-[16rem] ml-auto" data-testid="top-reward-currency">
                  {bestOwned.breakdown.rewardCurrency.units.toLocaleString('en-IN')} {bestOwned.breakdown.rewardCurrency.name}. Rupee value is an estimate at ₹{bestOwned.breakdown.rewardCurrency.estimatedRupeesPerUnit} per coin, and the ranking depends on it.
                </p>
              )}
              {bestOwned.breakdown.indicative && (
                <p className="text-[11px] text-muted-foreground mt-0.5 max-w-[14rem] ml-auto">
                  Estimate, not exact. Assumes no eligible spending yet this period.
                </p>
              )}
              {bestOwned.breakdown.conditionalUpTo !== undefined && (
                <p className="text-[11px] text-muted-foreground mt-0.5 max-w-[14rem] ml-auto">
                  Conditional: up to ₹{bestOwned.breakdown.conditionalUpTo.toLocaleString('en-IN')} depending on base cashback earned this month.
                </p>
              )}
              {bestOwned.breakdown.conditionalOptions && (
                <ul className="text-[11px] text-muted-foreground mt-0.5 max-w-[16rem] ml-auto space-y-0.5">
                  <li>{bestOwned.breakdown.conditionalHeading ?? 'Conditional, depends on where you book:'}</li>
                  {bestOwned.breakdown.conditionalOptions.map((o) => (
                    <li key={o.label}>₹{o.value.toLocaleString('en-IN')} if {o.label.charAt(0).toLowerCase() + o.label.slice(1)}</li>
                  ))}
                </ul>
              )}
              <div className="mt-1.5 flex justify-end">
                <ReportRewardDialog
                  cardId={bestOwned.card.id}
                  cardName={bestOwned.card.name}
                  category={category}
                  amount={amount}
                  shownReward={bestOwned.rewardValue}
                />
              </div>
            </div>
          </div>

          <p className="text-sm text-foreground/90 leading-relaxed">{primaryReason}</p>

          <ResultVerificationBadge result={bestOwned} category={category ?? 'other'} />

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setWhyOpen(!whyOpen)}
              aria-expanded={whyOpen}
              className="premium-btn-outline px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
            >
              Why this card?
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${whyOpen ? 'rotate-180' : ''}`} />
            </button>
            <button
              onClick={scrollToAllCards}
              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors"
            >
              See all cards
            </button>
          </div>

          <AnimatePresence initial={false}>
            {whyOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="pt-4 border-t border-border space-y-4">
                  {/* Why this card wins */}
                  {detailReasons.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <Sparkles className="w-4 h-4 text-emerald" />
                        <p className="section-label">Why this card wins</p>
                      </div>
                      <ul className="space-y-2">
                        {detailReasons.map((r, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-foreground/90 leading-relaxed">
                            <span className="mt-1.5 w-1 h-1 rounded-full bg-emerald flex-shrink-0" />
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Wholesale caveats */}
                  {category === 'wholesale' && bestOwned.card.wholesaleVerified && (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald/10 text-emerald">
                      <ShieldCheck className="w-3 h-3" />
                      Verified: earns base rate on wholesale (MCC 5300)
                    </span>
                  )}
                  {category === 'wholesale' && !bestOwned.card.wholesaleVerified && (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-reward/10 text-reward">
                      <AlertTriangle className="w-3 h-3" />
                      Wholesale earn not verified for this card
                    </span>
                  )}

                  {effectiveReturn && (
                    <div className="flex items-center gap-3 p-3 bg-secondary/40 rounded-xl">
                      <Trophy className="w-4 h-4 text-emerald flex-shrink-0" />
                      <p className="text-sm text-foreground">
                        <span className="font-mono font-semibold text-emerald">{effectiveReturn}%</span>
                        <span className="text-muted-foreground ml-1.5">effective return on ₹{amount.toLocaleString('en-IN')}</span>
                      </p>
                    </div>
                  )}

                  {/* Card-level note (e.g. on-app vs off-app earning rules for co-branded cards) */}
                  {bestOwned.breakdown.cardNote && (
                    <div className="flex items-start gap-2.5 p-3.5 bg-reward/5 border border-reward/20 rounded-xl">
                      <Info className="w-4 h-4 text-reward mt-0.5 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] uppercase tracking-wide text-reward font-medium mb-1">Important. Read before swiping</p>
                        <p className="text-xs text-foreground/90 leading-relaxed">{bestOwned.breakdown.cardNote}</p>
                      </div>
                    </div>
                  )}

                  {/* Preference prompt. Actionable inline shortcut to elevate the rate */}
                  {(bestOwned.breakdown.preferenceHint || bestOwned.breakdown.preferenceApplied) && (
                    <>
                      {bestOwned.breakdown.preferenceApplied ? (
                        <div className="flex items-start gap-2.5 p-3 bg-emerald/5 border border-emerald/20 rounded-xl">
                          <Sparkles className="w-4 h-4 text-emerald mt-0.5 flex-shrink-0" />
                          <p className="text-xs text-foreground/90 leading-relaxed flex-1">
                            {bestOwned.breakdown.preferenceApplied}
                          </p>
                        </div>
                      ) : (
                        <div className="flex items-start gap-2.5 p-3.5 bg-reward/5 border border-reward/20 rounded-xl">
                          <Sparkles className="w-4 h-4 text-reward mt-0.5 flex-shrink-0" />
                          <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                            <p className="text-xs text-foreground/90 leading-relaxed">
                              {bestOwned.breakdown.preferenceHint}
                            </p>
                            <ResultPreferenceDialog
                              cardId={bestOwned.card.id}
                              cardName={bestOwned.card.name}
                            />
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {/* How this estimate was calculated */}
                  <div>
                    <p className="text-xs font-medium text-foreground mb-2 inline-flex items-center gap-2">
                      <Calculator className="w-3.5 h-3.5" />
                      How this estimate was calculated
                    </p>
                    <div className="space-y-2.5">
                      <div className="bg-secondary/30 rounded-xl p-3.5">
                        <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">Base reward</p>
                        <p className="text-xs text-foreground/90 leading-relaxed">{bestOwned.breakdown.baseExplanation}</p>
                      </div>

                      {bestOwned.breakdown.capApplied && (
                        <div className="bg-reward/5 border border-reward/20 rounded-xl p-3.5">
                          <p className="text-[11px] uppercase tracking-wide text-reward mb-1">Cap applied</p>
                          <p className="text-xs text-foreground/90 leading-relaxed">{bestOwned.breakdown.capApplied}.</p>
                        </div>
                      )}

                      {bestOwned.breakdown.travelExplanation && (
                        <div className="bg-secondary/30 rounded-xl p-3.5">
                          <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">If redeemed via travel</p>
                          <p className="text-xs text-foreground/90 leading-relaxed">{bestOwned.breakdown.travelExplanation}</p>
                        </div>
                      )}

                      {bestOwned.breakdown.milestoneExplanation && (
                        <div className="bg-secondary/30 rounded-xl p-3.5 border border-dashed border-border">
                          <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">Milestone bonus (conditional)</p>
                          <p className="text-xs text-foreground/90 leading-relaxed">{bestOwned.breakdown.milestoneExplanation}</p>
                        </div>
                      )}

                      {effectiveReturn && (
                        <div className="flex justify-between items-center pt-1 px-1">
                          <span className="text-[11px] uppercase tracking-wide text-muted-foreground">Effective return</span>
                          <span className="font-mono font-semibold text-emerald text-sm">{effectiveReturn}%</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Verification status */}
                  {(() => {
                    const v = describeVerification(bestOwned.card.lastVerified, {
                      needsLiveMITCFetch: bestOwned.card.needsLiveMITCFetch,
                      discontinued: bestOwned.card.discontinued,
                    });
                    const isWarning = v.freshness === 'pending' || v.freshness === 'discontinued';
                    const tone =
                      v.freshness === 'fresh' ? 'text-emerald border-emerald/30 bg-emerald/5' :
                      v.freshness === 'recent' ? 'text-foreground/70 border-border bg-secondary/30' :
                      v.freshness === 'stale' ? 'text-reward border-reward/30 bg-reward/5' :
                      isWarning ? 'text-amber-700 dark:text-amber-300 border-amber-500/40 bg-amber-500/10' :
                      'text-muted-foreground border-border bg-secondary/30';
                    return (
                      <div className={`rounded-xl border ${tone} p-3 space-y-2`}>
                        <div className="flex items-start gap-2 text-[11px] flex-wrap">
                          {isWarning || v.freshness === 'unknown' ? (
                            <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                          ) : (
                            <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                          )}
                          <span className="font-medium">{v.label}</span>
                          {v.absolute && (
                            <span className="text-muted-foreground">
                              · {v.absolute} ({v.relative})
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-muted-foreground leading-relaxed">
                          Estimates use issuer-published rates from MITC and product pages. Actual reward varies by MCC code, monthly cap, billing cycle and exclusions. Confirm with your card before a large purchase.
                        </p>
                      </div>
                    );
                  })()}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}



      {/* Engine insight */}
      <div className={`premium-card p-4 ${isLossInsight ? 'border-loss/30' : ''}`}>
        <div className="flex items-start gap-3">
          {isLossInsight ? (
            <AlertTriangle className="w-4 h-4 text-loss mt-0.5 flex-shrink-0" />
          ) : (
            <Zap className="w-4 h-4 text-foreground mt-0.5 flex-shrink-0" />
          )}
          <div>
            <p className="section-label mb-1.5">Insight</p>
            <p className={`text-sm leading-relaxed ${isLossInsight ? 'loss-text' : isTipInsight ? 'insight-text' : 'text-foreground'}`}>
              {insight}
            </p>
          </div>
        </div>
      </div>

      {/* ─── TIER 2: Full ranked comparison ─── */}
      {(() => {
        const excludedRows = allOwned.filter(r => r.excluded);
        const ranked = allExcluded ? excludedRows : rankableOwned.slice(1).concat(excludedRows);
        const totalShown = ranked.length;
        if (totalShown === 0) return null;
        return (
          <div className="pt-2 scroll-mt-20" id="ss-all-cards">
            <div className="flex items-baseline justify-between mb-3 px-1">
              <p className="section-label">
                {allExcluded ? 'Your cards' : 'Full ranked comparison'}
              </p>
              <span className="text-[10px] text-muted-foreground/70">
                {totalShown} card{totalShown === 1 ? '' : 's'}
              </span>
            </div>
            <div className="space-y-2">
              {ranked.map((r, i) => (
                <CardBreakdown
                  key={r.card.id}
                  result={r}
                  rank={r.excluded ? 0 : (allExcluded ? 0 : i + 2)}
                  isBest={false}
                  idx={i}
                  prefersReducedMotion={!!prefersReducedMotion}
                  category={category}
                />
              ))}
            </div>
          </div>
        );
      })()}


      {/* Better Market Card */}
      {bestMarket && (
        <div className="premium-card p-4 sm:p-5 border-reward/25">
          <div className="flex items-start gap-3 mb-3">
            <TrendingUp className="w-4 h-4 text-reward mt-0.5 flex-shrink-0" />
            <p className="section-label text-reward">Better Card Available</p>
          </div>
          <div className="flex items-baseline justify-between mb-3">
            <div>
              <p className="font-medium text-sm text-foreground">{bestMarket.card.name}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {bestMarket.card.issuer} · ₹{bestMarket.card.annualFee.toLocaleString('en-IN')}/yr
              </p>
            </div>
            <p className="font-mono font-semibold text-xl text-reward tabular-nums">₹{bestMarket.rewardValue.toLocaleString('en-IN')}</p>
          </div>
          <div className="bg-secondary/30 rounded-xl p-3.5">
            <p className="text-[11px] text-muted-foreground leading-relaxed">{bestMarket.breakdown.baseExplanation}</p>
          </div>
        </div>
      )}

      {/* ─── TIER 3: Quiet footnotes. Details live inside the "Why this card?" disclosure ─── */}
      <div className="pt-2 space-y-2">
        <div className="flex items-center justify-between gap-3 pt-1 flex-wrap">
          <p className="text-[10px] text-muted-foreground leading-relaxed">
            Reward rates are indicative and may change.{" "}
            <Link to="/methodology" className="underline hover:text-foreground transition-colors">How we calculate</Link>
          </p>
          {bestOwned && (
            <ReportRewardDialog
              cardId={bestOwned.card.id}
              cardName={bestOwned.card.name}
              category={category}
              amount={amount}
              shownReward={bestOwned.rewardValue}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default SpendResultPanel;
