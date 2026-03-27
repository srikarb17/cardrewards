import { useState } from 'react';
import { EngineOutput, CardResult } from '@/lib/rewardEngine';
import { ChevronDown, TrendingUp, AlertTriangle, Lightbulb } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Props {
  result: EngineOutput;
}

const CardBreakdown = ({ result, rank, isBest }: { result: CardResult; rank: number; isBest: boolean }) => {
  const [expanded, setExpanded] = useState(isBest);
  const { card, rewardValue, excluded, breakdown } = result;

  return (
    <div className={`rounded-2xl border transition-all duration-200 ${
      isBest ? 'border-foreground/15 bg-foreground/[0.03]' : 'border-border bg-card'
    } ${excluded ? 'opacity-40' : ''}`}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-4 flex items-center gap-3 text-left"
      >
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-[12px] font-bold font-mono ${
          isBest ? 'bg-foreground text-background' : 'bg-secondary text-muted-foreground'
        }`}>
          {excluded ? '—' : rank}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-[14px] text-foreground truncate">{card.name}</p>
          <p className="text-[12px] text-muted-foreground">{card.issuer} · {card.type}</p>
        </div>
        <div className="text-right flex-shrink-0 flex items-center gap-2">
          {excluded ? (
            <span className="text-[12px] text-muted-foreground">Excluded</span>
          ) : (
            <span className={`font-mono font-semibold text-[18px] ${isBest ? 'text-foreground' : 'text-foreground'}`}>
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
              <div className="bg-secondary rounded-xl p-3">
                <p className="text-[12px] font-medium text-foreground mb-0.5">
                  {card.type === 'cashback' ? 'Cashback' : 'Reward Points'}
                  {!excluded && <span className="ml-2 font-mono text-muted-foreground">₹{breakdown.baseReward.toLocaleString('en-IN')}</span>}
                </p>
                <p className="text-[11px] text-muted-foreground leading-relaxed">{breakdown.baseExplanation}</p>
              </div>

              {breakdown.travelValue !== undefined && (
                <div className="bg-secondary rounded-xl p-3">
                  <p className="text-[12px] font-medium text-foreground mb-0.5">
                    Travel Redemption
                    <span className="ml-2 font-mono text-muted-foreground">₹{breakdown.travelValue.toLocaleString('en-IN')}</span>
                    {breakdown.travelValue > breakdown.baseReward && (
                      <span className="ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-foreground/10 text-foreground">BETTER</span>
                    )}
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">{breakdown.travelExplanation}</p>
                </div>
              )}

              {breakdown.milestoneBonus !== undefined && (
                <div className="bg-secondary rounded-xl p-3">
                  <p className="text-[12px] font-medium text-foreground mb-0.5">
                    Milestone Bonus
                    <span className="ml-2 font-mono text-muted-foreground">₹{breakdown.milestoneBonus.toLocaleString('en-IN')}</span>
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">{breakdown.milestoneExplanation}</p>
                </div>
              )}

              {!excluded && (breakdown.travelValue !== undefined || breakdown.milestoneBonus !== undefined) && (
                <div className="flex justify-between items-center pt-1">
                  <span className="text-[12px] text-muted-foreground">Total Value</span>
                  <span className="font-mono font-bold text-[15px] text-foreground">₹{rewardValue.toLocaleString('en-IN')}</span>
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

  const isLoss = insight.includes('losing');

  return (
    <div className="space-y-5">
      {/* Insight */}
      <div className={`rounded-2xl p-4 ${isLoss ? 'bg-[hsl(var(--loss-red)/0.08)] border border-[hsl(var(--loss-red)/0.15)]' : 'bg-secondary'}`}>
        <div className="flex items-start gap-3">
          {isLoss ? (
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-[hsl(var(--loss-red))]" />
          ) : (
            <Lightbulb className="w-4 h-4 mt-0.5 flex-shrink-0 text-muted-foreground" />
          )}
          <p className={`text-[14px] leading-relaxed ${isLoss ? 'loss-text font-medium' : 'text-foreground'}`}>
            {insight}
          </p>
        </div>
      </div>

      {/* Owned cards ranked */}
      <div>
        <h3 className="text-[13px] font-medium text-muted-foreground uppercase tracking-wide mb-3">
          Your Cards — Ranked
        </h3>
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

      {/* Market suggestion */}
      {bestMarket && (
        <div className="rounded-2xl border border-[hsl(var(--reward-gold)/0.2)] bg-[hsl(var(--reward-gold)/0.05)] p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-reward" />
            <span className="text-[13px] font-medium text-reward uppercase tracking-wide">Better Card Available</span>
          </div>
          <div className="flex items-baseline justify-between mb-2">
            <div>
              <p className="font-semibold text-[16px] text-foreground">{bestMarket.card.name}</p>
              <p className="text-[12px] text-muted-foreground mt-0.5">
                {bestMarket.card.issuer} · ₹{bestMarket.card.annualFee.toLocaleString('en-IN')}/yr
              </p>
            </div>
            <p className="font-mono font-bold text-[22px] text-reward">₹{bestMarket.rewardValue.toLocaleString('en-IN')}</p>
          </div>
          <p className="text-[12px] text-muted-foreground leading-relaxed">{bestMarket.breakdown.baseExplanation}</p>
          {bestMarket.breakdown.milestoneExplanation && (
            <p className="text-[12px] text-muted-foreground leading-relaxed mt-1">{bestMarket.breakdown.milestoneExplanation}</p>
          )}
        </div>
      )}
    </div>
  );
};

export default ResultPanel;
