import { useState } from 'react';
import { EngineOutput, CardResult } from '@/lib/rewardEngine';
import { CreditCard, Zap, TrendingUp, AlertTriangle, ChevronDown, ChevronUp, Award, Ban, Plane, Target } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Props {
  result: EngineOutput;
}

const CardBreakdown = ({ result, rank, isBest }: { result: CardResult; rank: number; isBest: boolean }) => {
  const [expanded, setExpanded] = useState(isBest);
  const { card, rewardValue, excluded, breakdown } = result;

  return (
    <div className={`glass-card overflow-hidden transition-all ${isBest ? 'glow-accent border-primary/30' : ''} ${excluded ? 'opacity-50' : ''}`}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-4 flex items-center gap-3 text-left"
      >
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold font-mono ${
          isBest ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'
        }`}>
          {excluded ? <Ban className="w-3.5 h-3.5" /> : rank}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-foreground truncate">{card.name}</p>
          <p className="text-xs text-muted-foreground">{card.issuer} • {card.type}</p>
        </div>
        <div className="text-right flex-shrink-0 flex items-center gap-2">
          {excluded ? (
            <span className="text-xs text-muted-foreground">Excluded</span>
          ) : (
            <span className={`font-mono font-semibold text-lg ${isBest ? 'text-primary' : 'text-foreground'}`}>
              ₹{rewardValue.toLocaleString('en-IN')}
            </span>
          )}
          {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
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
            <div className="px-4 pb-4 space-y-3 border-t border-border pt-3">
              {/* Base reward */}
              <div className="flex items-start gap-2.5">
                <Award className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs font-medium text-foreground">
                    {card.type === 'cashback' ? 'Cashback' : 'Reward Points'}
                    {!excluded && <span className="ml-2 font-mono text-primary">₹{breakdown.baseReward.toLocaleString('en-IN')}</span>}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{breakdown.baseExplanation}</p>
                </div>
              </div>

              {/* Travel value */}
              {breakdown.travelValue !== undefined && (
                <div className="flex items-start gap-2.5">
                  <Plane className="w-4 h-4 text-insight mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-foreground">
                      Travel Redemption
                      <span className="ml-2 font-mono text-insight">₹{breakdown.travelValue.toLocaleString('en-IN')}</span>
                      {breakdown.travelValue > breakdown.baseReward && (
                        <span className="ml-1.5 text-primary text-[10px] font-semibold">BETTER</span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{breakdown.travelExplanation}</p>
                  </div>
                </div>
              )}

              {/* Milestone */}
              {breakdown.milestoneBonus !== undefined && (
                <div className="flex items-start gap-2.5">
                  <Target className="w-4 h-4 text-reward mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-foreground">
                      Milestone Bonus
                      <span className="ml-2 font-mono text-reward">₹{breakdown.milestoneBonus.toLocaleString('en-IN')}</span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{breakdown.milestoneExplanation}</p>
                  </div>
                </div>
              )}

              {/* Total */}
              {!excluded && (breakdown.travelValue !== undefined || breakdown.milestoneBonus !== undefined) && (
                <div className="pt-2 border-t border-border flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">Total Effective Value</span>
                  <span className="font-mono font-bold text-primary">₹{rewardValue.toLocaleString('en-IN')}</span>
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
      {/* Smart Insight - at top */}
      <div className={`glass-card p-4 ${isLossInsight ? 'border-loss/30' : ''}`}>
        <div className="flex items-center gap-2 mb-1.5">
          {isLossInsight ? (
            <AlertTriangle className="w-4 h-4 text-loss" />
          ) : (
            <Zap className="w-4 h-4 text-insight" />
          )}
          <span className="text-xs uppercase tracking-widest text-muted-foreground">Smart Insight</span>
        </div>
        <p className={`text-sm leading-relaxed ${isLossInsight ? 'loss-text' : isTipInsight ? 'insight-text' : 'text-foreground'}`}>
          {insight}
        </p>
      </div>

      {/* All owned cards ranked */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <CreditCard className="w-4 h-4 text-primary" />
          <span className="text-xs uppercase tracking-widest text-muted-foreground">Your Cards — Ranked</span>
        </div>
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
        <div className="glass-card p-5 border-reward/30">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-reward" />
            <span className="text-xs uppercase tracking-widest text-reward">Better Card in Market</span>
          </div>
          <div className="flex items-baseline justify-between mb-2">
            <div>
              <p className="font-semibold text-foreground">{bestMarket.card.name}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{bestMarket.card.issuer} • ₹{bestMarket.card.annualFee.toLocaleString('en-IN')}/yr</p>
            </div>
            <p className="font-mono font-semibold text-2xl text-reward">₹{bestMarket.rewardValue.toLocaleString('en-IN')}</p>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">{bestMarket.breakdown.baseExplanation}</p>
          {bestMarket.breakdown.milestoneExplanation && (
            <p className="text-xs text-muted-foreground leading-relaxed mt-1">{bestMarket.breakdown.milestoneExplanation}</p>
          )}
        </div>
      )}

      {/* Disclaimer */}
      <p className="text-[10px] text-muted-foreground/60 text-center mt-4 leading-relaxed">
        Reward rates are indicative and may change. Please verify with your card issuer for the latest terms.
      </p>
    </div>
  );
};

export default ResultPanel;
