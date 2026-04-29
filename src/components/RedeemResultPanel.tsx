import { useState } from 'react';
import { RedemptionOption } from '@/data/redemptions';
import { Trophy, Info, ChevronDown, Sparkles, AlertTriangle, ShieldCheck, TrendingUp } from 'lucide-react';
import { Gift, Plane, ShoppingBag, CreditCard, Building2, ArrowRightLeft, Coins } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  gift: Gift,
  plane: Plane,
  shopping: ShoppingBag,
  'credit-card': CreditCard,
  hotel: Building2,
  transfer: ArrowRightLeft,
  coins: Coins,
};

interface Props {
  sortedOptions: RedemptionOption[];
  points: number;
  bestValue: number;
  worstValue: number;
  notes?: string;
}

const RedeemResultPanel = ({ sortedOptions, points, bestValue, worstValue, notes }: Props) => {
  if (sortedOptions.length === 0) return null;

  const bestOption = sortedOptions[0];
  const bestValuePerPoint = bestOption.valuePerPoint;

  return (
    <div className="space-y-4">
      {/* Hero Best Redemption */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="premium-card-elevated p-5 sm:p-6"
      >
        <p className="section-label mb-4">Best redemption path</p>
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="font-display text-xl sm:text-2xl text-foreground tracking-tight">
              {bestOption.method}
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              ₹{bestValuePerPoint}/point
            </p>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="font-mono font-bold text-2xl sm:text-3xl text-emerald tabular-nums">
              ₹{Math.round(bestValue).toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">estimated value</p>
          </div>
        </div>
        {/* Conversion breakdown */}
        <div className="p-4 bg-secondary/30 rounded-xl mb-3">
          <p className="section-label mb-2.5">Conversion breakdown</p>
          <div className="flex items-center justify-between gap-2 font-mono text-sm tabular-nums flex-wrap">
            <div className="text-center">
              <p className="text-base sm:text-lg font-semibold text-foreground">{points.toLocaleString('en-IN')}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide mt-0.5">points</p>
            </div>
            <span className="text-muted-foreground/60 text-base">×</span>
            <div className="text-center">
              <p className="text-base sm:text-lg font-semibold text-foreground">₹{bestValuePerPoint}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide mt-0.5">per point</p>
            </div>
            <span className="text-muted-foreground/60 text-base">=</span>
            <div className="text-center">
              <p className="text-base sm:text-lg font-semibold text-emerald">₹{Math.round(bestValue).toLocaleString('en-IN')}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide mt-0.5">value</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-secondary/30 rounded-xl">
          <Trophy className="w-4 h-4 text-emerald flex-shrink-0" />
          <p className="text-sm text-foreground">
            Redeem via <span className="font-semibold">{bestOption.method}</span>
            {worstValue > 0 && worstValue < bestValue && (
              <span className="text-muted-foreground">
                {' '}— saves ₹{Math.round(bestValue - worstValue).toLocaleString('en-IN')} vs worst option
              </span>
            )}
          </p>
        </div>
      </motion.div>

      {/* Notes */}
      {notes && (
        <div className="premium-card p-4">
          <div className="flex items-start gap-3">
            <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-insight" />
            <p className="text-xs leading-relaxed text-insight">
              {notes}
            </p>
          </div>
        </div>
      )}

      {/* Lowest-value warning */}
      {sortedOptions.length > 1 && (
        <div className="premium-card p-4 border-loss/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-loss" />
            <div>
              <p className="section-label mb-1 text-loss">Avoid</p>
              <p className="text-sm text-muted-foreground">
                <span className="text-foreground font-medium">{sortedOptions[sortedOptions.length - 1].method}</span>
                {' '}gives only ₹{Math.round(sortedOptions[sortedOptions.length - 1].valuePerPoint * points).toLocaleString('en-IN')}{' '}
                — that's ₹{Math.round(bestValue - sortedOptions[sortedOptions.length - 1].valuePerPoint * points).toLocaleString('en-IN')} less than the best option.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* All Options Ranked */}
      <div>
        <p className="section-label mb-3 px-1">All Redemption Options</p>
        <div className="space-y-2">
          {sortedOptions.map((option, i) => (
            <RedemptionOptionCard
              key={option.method}
              option={option}
              rank={i + 1}
              points={points}
              isBest={i === 0}
              bestValue={bestValue}
            />
          ))}
        </div>
      </div>

      {/* Valuation Assumptions */}
      <ValuationAssumptions sortedOptions={sortedOptions} bestOption={bestOption} />

      {/* Airline transfer playbook — only when card has transfer options */}
      {sortedOptions.some(isAspirational) && (
        <AirlineTransferPlaybook sortedOptions={sortedOptions} points={points} />
      )}

      <p className="text-[10px] text-muted-foreground/40 text-center pt-2 leading-relaxed">
        Redemption values are indicative and may vary. Check your card issuer's portal for exact rates.
      </p>
    </div>
  );
};

// Classify a redemption method as guaranteed (locked-in by issuer) or aspirational (depends on availability/cash-fare comparison)
const isAspirational = (option: RedemptionOption) => {
  const m = option.method.toLowerCase();
  return option.icon === 'transfer' || m.includes('transfer') || m.includes('airline') || m.includes('miles');
};

const ValuationAssumptions = ({
  sortedOptions, bestOption,
}: { sortedOptions: RedemptionOption[]; bestOption: RedemptionOption }) => {
  const [open, setOpen] = useState(false);
  const bestKind = isAspirational(bestOption) ? 'aspirational' : 'guaranteed';

  return (
    <div className="premium-card overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full p-4 flex items-center gap-3 text-left"
        aria-expanded={open}
      >
        <Info className="w-4 h-4 text-muted-foreground flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground">Valuation assumptions</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Best path uses a <span className="font-medium text-foreground">{bestKind}</span> rate of ₹{bestOption.valuePerPoint}/pt
          </p>
        </div>
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 border-t border-border pt-3 space-y-3">
              {/* Legend */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="flex items-start gap-2 p-2.5 rounded-lg bg-secondary/30">
                  <ShieldCheck className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-emerald" />
                  <div>
                    <p className="text-[11px] font-semibold text-foreground">Guaranteed</p>
                    <p className="text-[10px] text-muted-foreground leading-relaxed">
                      Locked-in rate from the issuer's portal — vouchers, statement credit, SmartBuy/EDGE travel.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2 p-2.5 rounded-lg bg-secondary/30">
                  <TrendingUp className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-reward" />
                  <div>
                    <p className="text-[11px] font-semibold text-foreground">Aspirational</p>
                    <p className="text-[10px] text-muted-foreground leading-relaxed">
                      Airline/hotel transfers — only realised if award seats are available and you'd pay cash for that fare.
                    </p>
                  </div>
                </div>
              </div>

              {/* Per-option breakdown */}
              <div className="space-y-1.5">
                {sortedOptions.map((opt) => {
                  const aspirational = isAspirational(opt);
                  return (
                    <div key={opt.method} className="flex items-center justify-between gap-3 py-1.5 border-b border-border/50 last:border-0">
                      <div className="flex items-center gap-2 min-w-0">
                        {aspirational ? (
                          <TrendingUp className="w-3 h-3 flex-shrink-0 text-reward" />
                        ) : (
                          <ShieldCheck className="w-3 h-3 flex-shrink-0 text-emerald" />
                        )}
                        <span className="text-[11px] text-foreground truncate">{opt.method}</span>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className={`text-[9px] uppercase tracking-wide font-semibold ${aspirational ? 'text-reward' : 'text-emerald'}`}>
                          {aspirational ? 'Aspirational' : 'Guaranteed'}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-foreground tabular-nums">
                          ₹{opt.valuePerPoint}/pt
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-[10px] text-muted-foreground/70 leading-relaxed">
                Aspirational rates shown are conservative estimates. Real-world transfer value can be higher for premium-cabin awards, but only if you'd otherwise pay cash for that ticket.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const RedemptionOptionCard = ({
  option, rank, points, isBest, bestValue
}: {
  option: RedemptionOption; rank: number; points: number; isBest: boolean; bestValue: number;
}) => {
  const [expanded, setExpanded] = useState(isBest);
  const value = Math.round(option.valuePerPoint * points);
  const IconComp = iconMap[option.icon] || Coins;
  const loss = Math.round(bestValue - value);

  return (
    <div className={`premium-card overflow-hidden transition-all duration-200 ${isBest ? 'glow-accent' : ''}`}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-4 flex items-center gap-3 text-left"
      >
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold font-mono ${
          isBest ? 'bg-emerald text-emerald-foreground' : 'bg-secondary text-muted-foreground'
        }`}>
          {rank}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <IconComp className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
            <p className="font-medium text-sm text-foreground truncate">{option.method}</p>
          </div>
          <p className="text-[11px] text-muted-foreground">₹{option.valuePerPoint}/pt</p>
        </div>
        <div className="text-right flex-shrink-0 flex items-center gap-3">
          <div>
            <span className={`font-mono font-semibold text-lg tabular-nums ${isBest ? 'text-emerald' : 'text-foreground'}`}>
              ₹{value.toLocaleString('en-IN')}
            </span>
            {!isBest && loss > 0 && (
              <p className="text-[10px] font-mono text-loss">
                −₹{loss.toLocaleString('en-IN')}
              </p>
            )}
          </div>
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
              <p className="text-xs text-muted-foreground leading-relaxed">{option.description}</p>
              {option.steps && option.steps.length > 0 && (
                <div className="bg-secondary/20 rounded-xl p-3.5">
                  <p className="section-label mb-2">How to redeem</p>
                  <ol className="space-y-2">
                    {option.steps.map((step, si) => (
                      <li key={si} className="flex items-start gap-2.5 text-[11px] leading-relaxed text-foreground/80">
                        <span className="w-5 h-5 rounded-md bg-foreground/5 flex items-center justify-center flex-shrink-0 text-[9px] font-bold font-mono text-muted-foreground mt-0.5">
                          {si + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              {option.tip && (
                <div className="bg-secondary/20 rounded-xl p-3.5">
                  <p className="text-[11px] leading-relaxed flex items-start gap-1.5">
                    <Sparkles className="w-3 h-3 mt-0.5 flex-shrink-0 text-reward" />
                    <span className="text-reward">{option.tip}</span>
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default RedeemResultPanel;
