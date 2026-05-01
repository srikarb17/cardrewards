import { useState } from 'react';
import { EngineOutput, CardResult } from '@/lib/rewardEngine';
import { Zap, TrendingUp, AlertTriangle, ChevronDown, Ban, Trophy, ShieldCheck, Clock, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { describeVerification } from '@/lib/verification';

interface Props {
  result: EngineOutput;
  amount: number;
}

function getReasonLabel(result: CardResult): string | null {
  const { card, breakdown, excluded } = result;
  if (excluded) return 'Excluded for this category';
  if (breakdown.capApplied) return 'Lower because monthly cap may apply';
  if (card.type === 'cashback' && card.cashbackCap && breakdown.baseReward >= card.cashbackCap) {
    return 'Lower because monthly cashback cap may apply';
  }
  // Category-specific multiplier wins over default
  // Detect via baseExplanation containing a higher rate keyword, or simply a categoryRates entry
  const hasCategoryBoost = Object.keys(card.categoryRates ?? {}).length > 0
    && breakdown.baseReward > 0
    && card.defaultRate !== undefined
    && /category|accelerated|bonus|x on|multiplier/i.test(breakdown.baseExplanation);
  if (hasCategoryBoost) return 'Best because category multiplier applies';
  return null;
}

const CardBreakdown = ({ result, rank, isBest }: { result: CardResult; rank: number; isBest: boolean }) => {
  const [expanded, setExpanded] = useState(isBest);
  const { card, rewardValue, excluded, breakdown } = result;
  const reasonLabel = getReasonLabel(result);

  return (
    <div className={`premium-card overflow-hidden transition-all duration-200 ${isBest ? 'glow-accent' : ''} ${excluded ? 'opacity-35' : ''}`}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-4 flex items-center gap-3 text-left"
      >
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold font-mono ${
          isBest ? 'bg-emerald text-emerald-foreground' : excluded ? 'bg-secondary' : 'bg-secondary text-muted-foreground'
        }`}>
          {excluded ? <Ban className="w-3.5 h-3.5" /> : rank}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm text-foreground truncate">{card.name}</p>
          <p className="text-[11px] text-muted-foreground">{card.issuer} · {card.type}</p>
          <div className="flex flex-wrap gap-1 mt-1">
            {reasonLabel && (
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                {reasonLabel}
              </span>
            )}
            {breakdown.capApplied && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-reward/10 text-reward text-[9px] font-medium uppercase tracking-wide">
                <Info className="w-2.5 h-2.5" /> Cap applies
              </span>
            )}
            {excluded && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-loss/10 text-loss text-[9px] font-medium uppercase tracking-wide">
                <Ban className="w-2.5 h-2.5" /> Excluded category
              </span>
            )}
            {breakdown.warning && (
              <span className="inline-block px-1.5 py-0.5 rounded-md bg-loss/10 text-loss text-[9px] font-bold uppercase tracking-wide">
                {breakdown.warning}
              </span>
            )}
          </div>
        </div>
        <div className="text-right flex-shrink-0 flex items-center gap-3">
          {excluded ? (
            <span className="px-2 py-1 rounded-md bg-loss/10 text-loss text-[10px] font-bold uppercase tracking-wide">
              ₹0 · Excluded
            </span>
          ) : (
            <span className={`font-mono font-semibold text-lg tabular-nums ${isBest ? 'text-emerald' : 'text-foreground'}`}>
              ₹{rewardValue.toLocaleString('en-IN')}
            </span>
          )}
          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} />
        </div>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-2.5 border-t border-border pt-3">
              <div className="bg-secondary/30 rounded-xl p-3.5">
                <p className="text-xs font-medium text-foreground mb-0.5">
                  {card.type === 'cashback' ? 'Cashback' : 'Reward Points'}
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
    </div>
  );
};

const SpendResultPanel = ({ result, amount }: Props) => {
  const allOwned = result.allOwned ?? [];
  const bestMarket = result.bestMarket ?? null;
  const insight = result.insight ?? '';
  const bestOwned = allOwned.find(r => !r.excluded) ?? null;

  const isLossInsight = insight.includes('leaving') || insight.includes('losing');
  const isTipInsight = insight.includes('Tip');

  const effectiveReturn = bestOwned && amount > 0
    ? ((bestOwned.rewardValue / amount) * 100).toFixed(2)
    : null;

  const allExcluded = allOwned.length > 0 && !bestOwned;

  return (
    <div className="space-y-4">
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

      {/* Hero Best Card */}
      {bestOwned && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="premium-card-elevated p-5 sm:p-6"
        >
          <p className="section-label mb-4">Best card for this spend</p>
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h3 className="font-display text-xl sm:text-2xl text-foreground tracking-tight">
                {bestOwned.card.name}
              </h3>
              <p className="text-sm text-muted-foreground mt-1">{bestOwned.card.issuer}</p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="font-mono font-bold text-2xl sm:text-3xl text-emerald tabular-nums">
                ₹{bestOwned.rewardValue.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">estimated reward</p>
            </div>
          </div>
          {effectiveReturn && (
            <div className="flex items-center gap-3 p-3 bg-secondary/30 rounded-xl">
              <Trophy className="w-4 h-4 text-emerald flex-shrink-0" />
              <p className="text-sm text-foreground">
                <span className="font-mono font-semibold text-emerald">{effectiveReturn}%</span>
                <span className="text-muted-foreground ml-1.5">effective return on ₹{amount.toLocaleString('en-IN')}</span>
              </p>
            </div>
          )}
        </motion.div>
      )}

      {/* Insight */}
      <div className={`premium-card p-4 ${isLossInsight ? 'border-loss/30' : ''}`}>
        <div className="flex items-start gap-3">
          {isLossInsight ? (
            <AlertTriangle className="w-4 h-4 text-loss mt-0.5 flex-shrink-0" />
          ) : (
            <Zap className="w-4 h-4 text-foreground mt-0.5 flex-shrink-0" />
          )}
          <div>
            <p className="section-label mb-1.5">Why it wins</p>
            <p className={`text-sm leading-relaxed ${isLossInsight ? 'loss-text' : isTipInsight ? 'insight-text' : 'text-foreground'}`}>
              {insight}
            </p>
          </div>
        </div>
      </div>

      {/* Runner-ups (or full list when all excluded) */}
      {allOwned.length > (allExcluded ? 0 : 1) && (
        <div>
          <p className="section-label mb-3 px-1">
            {allExcluded ? 'Your cards' : 'Full ranked comparison'}
          </p>
          <div className="space-y-2">
            {(allExcluded ? allOwned : allOwned.slice(1)).map((r, i) => {
              const activeRank = allExcluded ? 0 : i + 2;
              return (
                <CardBreakdown
                  key={r.card.id}
                  result={r}
                  rank={r.excluded ? 0 : activeRank}
                  isBest={false}
                />
              );
            })}
          </div>
        </div>
      )}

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

      {bestOwned && (() => {
        const v = describeVerification(bestOwned.card.lastVerified);
        const tone =
          v.freshness === 'fresh' ? 'text-emerald border-emerald/30 bg-emerald/5' :
          v.freshness === 'recent' ? 'text-foreground/70 border-border bg-secondary/30' :
          v.freshness === 'stale' ? 'text-reward border-reward/30 bg-reward/5' :
          'text-muted-foreground border-border bg-secondary/30';
        return (
          <div className={`rounded-xl border ${tone} p-3 space-y-2`}>
            <div className="flex items-center gap-2 text-[11px]">
              {v.freshness === 'unknown' ? (
                <Clock className="w-3.5 h-3.5 flex-shrink-0" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />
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
      <p className="text-[10px] text-muted-foreground/40 text-center pt-1 leading-relaxed">
        Reward rates are indicative and may change. Verify with your card issuer.
      </p>
    </div>
  );
};

export default SpendResultPanel;
