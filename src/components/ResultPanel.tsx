import { EngineOutput } from '@/lib/rewardEngine';
import { CreditCard, Zap, TrendingUp, AlertTriangle } from 'lucide-react';

interface Props {
  result: EngineOutput;
}

const ResultPanel = ({ result }: Props) => {
  const { bestOwned, bestMarket, insight } = result;

  const isLossInsight = insight.includes('leaving') || insight.includes('losing');
  const isTipInsight = insight.includes('Tip');

  return (
    <div className="space-y-4">
      {/* Best Owned Card */}
      {bestOwned && (
        <div className="glass-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <CreditCard className="w-4 h-4 text-primary" />
            <span className="text-xs uppercase tracking-widest text-muted-foreground">Best Card You Own</span>
          </div>
          <div className="flex items-baseline justify-between">
            <div>
              <p className="font-semibold text-foreground">{bestOwned.card.name}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{bestOwned.card.issuer}</p>
            </div>
            <p className="reward-value text-2xl">₹{bestOwned.rewardValue}</p>
          </div>
          <p className="text-xs text-muted-foreground mt-2 font-mono">{bestOwned.reason}</p>
        </div>
      )}

      {/* Better Market Card */}
      {bestMarket && (
        <div className="glass-card p-5 border-reward/30">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-reward" />
            <span className="text-xs uppercase tracking-widest text-reward">Better Card in Market</span>
          </div>
          <div className="flex items-baseline justify-between">
            <div>
              <p className="font-semibold text-foreground">{bestMarket.card.name}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{bestMarket.card.issuer} • ₹{bestMarket.card.annualFee}/yr</p>
            </div>
            <p className="font-mono font-semibold text-2xl text-reward">₹{bestMarket.rewardValue}</p>
          </div>
          <p className="text-xs text-muted-foreground mt-2 font-mono">{bestMarket.reason}</p>
          {bestOwned && (
            <div className="mt-3 inline-block px-2.5 py-1 rounded-md bg-reward/10 text-reward text-xs font-medium">
              {Math.round((bestMarket.rewardValue / bestOwned.rewardValue - 1) * 100)}% more rewards
            </div>
          )}
        </div>
      )}

      {/* Smart Insight */}
      <div className={`glass-card p-5 ${isLossInsight ? 'border-loss/30' : ''}`}>
        <div className="flex items-center gap-2 mb-2">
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
    </div>
  );
};

export default ResultPanel;
