import { useState } from 'react';
import { EngineOutput, CardResult } from '@/lib/rewardEngine';
import { Zap, TrendingUp, AlertTriangle, ChevronDown, Ban } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Props {
  result: EngineOutput;
}

const CardBreakdown = ({ result, rank, isBest }: { result: CardResult; rank: number; isBest: boolean }) => {
  const [expanded, setExpanded] = useState(isBest);
  const { card, rewardValue, excluded, breakdown } = result;

  return (
    <div className={`editorial-card overflow-hidden transition-all duration-200 ${isBest ? 'glow-accent' : ''} ${excluded ? 'opacity-35' : ''}`}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-4 flex items-center gap-3 text-left"
      >
        <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-[11px] font-bold font-mono ${
          isBest ? 'bg-emerald text-emerald-foreground' : excluded ? 'bg-secondary' : 'bg-secondary text-muted-foreground'
        }`}>
          {excluded ? <Ban className="w-3 h-3" /> : rank}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm text-foreground truncate">{card.name}</p>
          <p className="text-[11px] text-muted-foreground">{card.issuer} · {card.type}</p>
        </div>
        <div className="text-right flex-shrink-0 flex items-center gap-2.5">
          {excluded ? (
            <span className="text-[11px] text-muted-foreground italic">Excluded</span>
          ) : (
            <span className={`font-mono font-semibold text-lg tabular-nums ${isBest ? 'text-emerald' : 'text-foreground'}`}>
              ₹{rewardValue.toLocaleString('en-IN')}
            </span>
          )}
          <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} />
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
              <div className="bg-secondary/40 rounded-lg p-3">
                <p className="text-xs font-medium text-foreground mb-0.5">
                  {card.type === 'cashback' ? 'Cashback' : 'Reward Points'}
                  {!excluded && <span className="ml-2 font-mono text-muted-foreground">₹{breakdown.baseReward.toLocaleString('en-IN')}</span>}
                </p>
                <p className="text-[11px] text-muted-foreground leading-relaxed">{breakdown.baseExplanation}</p>
              </div>

              {breakdown.travelValue !== undefined && (
                <div className="bg-secondary/40 rounded-lg p-3">
                  <p className="text-xs font-medium text-foreground mb-0.5">
                    Travel Redemption
                    <span className="ml-2 font-mono text-insight">₹{breakdown.travelValue.toLocaleString('en-IN')}</span>
                    {breakdown.travelValue > breakdown.baseReward && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded bg-emerald/10 text-emerald text-[9px] font-bold uppercase tracking-wide">Better</span>
                    )}
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">{breakdown.travelExplanation}</p>
                </div>
              )}

              {breakdown.milestoneBonus !== undefined && (
                <div className="bg-secondary/40 rounded-lg p-3 border border-dashed border-border">
                  <p className="text-xs font-medium text-foreground mb-0.5">
                    Milestone Bonus <span className="text-[10px] uppercase tracking-wide text-muted-foreground ml-1">conditional</span>
                    <span className="ml-2 font-mono text-reward">+₹{breakdown.milestoneBonus.toLocaleString('en-IN')}</span>
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">{breakdown.milestoneExplanation}</p>
                </div>
              )}

              {!excluded && breakdown.travelValue !== undefined && (
                <div className="pt-2.5 border-t border-border flex justify-between items-center">
                  <span className="text-[11px] text-muted-foreground">Total Effective Value</span>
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

const ResultPanel = ({ result }: Props) => {
  const allOwned = result.allOwned ?? [];
  const bestMarket = result.bestMarket ?? null;
  const insight = result.insight ?? '';

  const isLossInsight = insight.includes('leaving') || insight.includes('losing');
  const isTipInsight = insight.includes('Tip');

  return (
    <div className="space-y-4">
      {/* Insight */}
      <div className={`editorial-card p-4 ${isLossInsight ? 'border-loss/30' : ''}`}>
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

      {/* Ranked cards */}
      <div>
        <p className="section-label mb-2.5 px-1">Your Cards — Ranked</p>
        <div className="space-y-2">
          {allOwned.map((r, i) => {
            const activeRank = allOwned.filter((x, j) => j < i && !x.excluded).length + 1;
            return (
              <CardBreakdown
                key={r.card.id}
                result={r}
                rank={r.excluded ? 0 : activeRank}
                isBest={i === 0 && !r.excluded}
              />
            );
          })}
        </div>
      </div>

      {/* Better Market Card */}
      {bestMarket && (
        <div className="editorial-card p-4 border-reward/25">
          <div className="flex items-start gap-3 mb-3">
            <TrendingUp className="w-4 h-4 text-reward mt-0.5 flex-shrink-0" />
            <p className="section-label text-reward">Better Card Available</p>
          </div>
          <div className="flex items-baseline justify-between mb-2">
            <div>
              <p className="font-medium text-sm text-foreground">{bestMarket.card.name}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {bestMarket.card.issuer} · ₹{bestMarket.card.annualFee.toLocaleString('en-IN')}/yr
              </p>
            </div>
            <p className="font-mono font-semibold text-xl text-reward tabular-nums">₹{bestMarket.rewardValue.toLocaleString('en-IN')}</p>
          </div>
          <div className="bg-secondary/40 rounded-lg p-3 mt-2">
            <p className="text-[11px] text-muted-foreground leading-relaxed">{bestMarket.breakdown.baseExplanation}</p>
            {bestMarket.breakdown.milestoneExplanation && (
              <p className="text-[11px] text-muted-foreground leading-relaxed mt-1">{bestMarket.breakdown.milestoneExplanation}</p>
            )}
          </div>
        </div>
      )}

      <p className="text-[10px] text-muted-foreground/40 text-center pt-2 leading-relaxed">
        Reward rates are indicative and may change. Verify with your card issuer.
      </p>
    </div>
  );
};

export default ResultPanel;
