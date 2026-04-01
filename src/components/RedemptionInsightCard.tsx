import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { allCards } from '@/data/cards';
import { getRedemptionForCard } from '@/data/redemptions';
import { Sparkles, TrendingUp, TrendingDown, Minus, ArrowRight, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Props {
  selectedIds: Set<string>;
}

const RedemptionInsightCard = ({ selectedIds }: Props) => {
  const insights = useMemo(() => {
    const selected = allCards.filter(c => selectedIds.has(c.id));
    const rewardCards = selected.filter(c => c.type !== 'cashback');

    if (rewardCards.length === 0) return null;

    let bestValue = 0;
    let worstValue = Infinity;
    let totalValue = 0;
    let count = 0;
    let bestCard = '';
    let bestMethod = '';

    for (const card of rewardCards) {
      const redemption = getRedemptionForCard(card.id);
      if (!redemption) continue;

      for (const opt of redemption.options) {
        const val = opt.valuePerPoint;
        if (val > bestValue) {
          bestValue = val;
          bestCard = card.name;
          bestMethod = opt.method;
        }
        if (val < worstValue) worstValue = val;
        totalValue += val;
        count++;
      }
    }

    if (count === 0) return null;

    const avgValue = totalValue / count;
    // Simulate a sample points balance for display
    const samplePoints = 10000;
    const bestTotal = samplePoints * bestValue;
    const worstTotal = samplePoints * worstValue;
    const lossPercent = Math.round(((bestValue - worstValue) / bestValue) * 100);

    return { bestValue, worstValue: worstValue === Infinity ? 0 : worstValue, avgValue, bestCard, bestMethod, bestTotal, worstTotal, lossPercent, rewardCardCount: rewardCards.length };
  }, [selectedIds]);

  if (!insights) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.97 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-lg mt-5"
    >
      <div className="relative overflow-hidden rounded-2xl insight-card-gradient border border-white/[0.08]">
        {/* Glow effects */}
        <div className="absolute top-0 right-0 w-40 h-40 bg-[hsl(var(--reward-gold)/0.15)] rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-[hsl(var(--reward-gold)/0.08)] rounded-full blur-3xl translate-y-1/2 -translate-x-1/4" />

        <div className="relative p-5 md:p-7">
          {/* Header */}
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-8 h-8 rounded-xl bg-[hsl(var(--reward-gold)/0.15)] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[hsl(var(--reward-gold))]" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Maximize Your Rewards</h3>
              <p className="text-[11px] text-white/50">{insights.rewardCardCount} reward card{insights.rewardCardCount !== 1 ? 's' : ''} selected</p>
            </div>
          </div>

          {/* Main value display */}
          <div className="mb-5">
            <p className="text-[11px] uppercase tracking-wider text-white/40 mb-1.5 font-medium">Best possible value per 10,000 pts</p>
            <p className="text-3xl font-semibold font-mono text-[hsl(var(--reward-gold))] tracking-tight">
              ₹{insights.bestTotal.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-white/50 mt-1">
              via <span className="text-white/70 font-medium">{insights.bestMethod}</span> on {insights.bestCard}
            </p>
          </div>

          {/* Comparison bars */}
          <div className="space-y-2.5 mb-5">
            {/* Best */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 w-16 flex-shrink-0">
                <TrendingUp className="w-3 h-3 text-emerald-400" />
                <span className="text-[11px] text-white/50">Best</span>
              </div>
              <div className="flex-1 h-6 bg-white/[0.06] rounded-lg overflow-hidden relative">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}
                  className="h-full rounded-lg bg-gradient-to-r from-emerald-500/80 to-emerald-400/60"
                />
                <span className="absolute inset-0 flex items-center px-2.5 text-[11px] font-mono font-medium text-white">
                  ₹{insights.bestValue.toFixed(2)}/pt
                </span>
              </div>
            </div>

            {/* Average */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 w-16 flex-shrink-0">
                <Minus className="w-3 h-3 text-white/40" />
                <span className="text-[11px] text-white/50">Avg</span>
              </div>
              <div className="flex-1 h-6 bg-white/[0.06] rounded-lg overflow-hidden relative">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(insights.avgValue / insights.bestValue) * 100}%` }}
                  transition={{ duration: 0.6, delay: 0.3, ease: 'easeOut' }}
                  className="h-full rounded-lg bg-white/10"
                />
                <span className="absolute inset-0 flex items-center px-2.5 text-[11px] font-mono font-medium text-white/70">
                  ₹{insights.avgValue.toFixed(2)}/pt
                </span>
              </div>
            </div>

            {/* Worst */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 w-16 flex-shrink-0">
                <TrendingDown className="w-3 h-3 text-red-400" />
                <span className="text-[11px] text-white/50">Worst</span>
              </div>
              <div className="flex-1 h-6 bg-white/[0.06] rounded-lg overflow-hidden relative">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(insights.worstValue / insights.bestValue) * 100}%` }}
                  transition={{ duration: 0.6, delay: 0.4, ease: 'easeOut' }}
                  className="h-full rounded-lg bg-red-500/30"
                />
                <span className="absolute inset-0 flex items-center px-2.5 text-[11px] font-mono font-medium text-white/50">
                  ₹{insights.worstValue.toFixed(2)}/pt
                </span>
              </div>
            </div>
          </div>

          {/* Warning callout */}
          {insights.lossPercent > 0 && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-white/[0.04] border border-white/[0.06] mb-5">
              <AlertTriangle className="w-3.5 h-3.5 text-[hsl(var(--reward-gold))] mt-0.5 flex-shrink-0" />
              <p className="text-[11px] text-white/60 leading-relaxed">
                Most users lose up to <span className="text-[hsl(var(--reward-gold))] font-semibold">{insights.lossPercent}%</span> value by redeeming incorrectly. See the best options for your cards.
              </p>
            </div>
          )}

          {/* CTA */}
          <Link
            to="/redeem"
            className="w-full py-3 rounded-xl font-medium text-sm transition-all duration-200 bg-[hsl(var(--reward-gold))] text-[#1a1a1a] hover:brightness-110 flex items-center justify-center gap-2 shadow-lg shadow-[hsl(var(--reward-gold)/0.2)]"
          >
            View Best Redemption Options
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </motion.div>
  );
};

export default RedemptionInsightCard;
