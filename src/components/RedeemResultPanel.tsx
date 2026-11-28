import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RedemptionOption, ValueType } from '@/data/redemptions';
import { Trophy, Info, ChevronDown, Sparkles, AlertTriangle, ExternalLink, ShieldCheck, Clock, HelpCircle, Ban } from 'lucide-react';
import { Gift, Plane, ShoppingBag, CreditCard, Building2, ArrowRightLeft, Coins } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import CountUp from 'react-countup';

// The preview's CommonJS loader can expose this package as a default wrapper.
const AnimatedCountUp = typeof CountUp === 'function'
  ? CountUp
  : (CountUp as unknown as { default: typeof CountUp }).default;

const valueTypeBadge: Record<ValueType, { label: string; cls: string; Icon: React.ComponentType<{ className?: string }> }> = {
  verified:           { label: 'Bank-confirmed value',      cls: 'bg-emerald/10 text-emerald border-emerald/30',     Icon: ShieldCheck },
  estimated:          { label: 'Estimated',                  cls: 'bg-reward/10 text-reward border-reward/30',        Icon: AlertTriangle },
  partial:            { label: 'Partially verified',         cls: 'bg-reward/10 text-reward border-reward/30',        Icon: Clock },
  needs_verification: { label: 'Needs verification',         cls: 'bg-secondary text-muted-foreground border-border',  Icon: HelpCircle },
  unavailable:        { label: 'Avoid. Paused',             cls: 'bg-loss/10 text-loss border-loss/30',               Icon: Ban },
};

const ValueTypeBadge = ({ type }: { type: ValueType }) => {
  const b = valueTypeBadge[type];
  const I = b.Icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-medium ${b.cls}`}>
      <I className="w-3 h-3" />
      {b.label}
    </span>
  );
};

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
  warning?: string;
}

const RedeemResultPanel = ({ sortedOptions, points, bestValue, worstValue, notes, warning }: Props) => {
  const prefersReducedMotion = useReducedMotion();
  if (sortedOptions.length === 0) return null;

  const bestOption = sortedOptions[0];
  const bestValuePerPoint = bestOption.valuePerPoint;

  // Ordering is trust-aware, so the last entry is not necessarily the lowest value.
  // Pick the genuinely lowest-value usable route for the "Avoid" callout.
  const usableOptions = sortedOptions.filter(o => o.valueType !== 'unavailable');
  const lowestOption = usableOptions.length > 1
    ? usableOptions.reduce((lo, o) => (o.valuePerPoint < lo.valuePerPoint ? o : lo))
    : null;
  const lowestLoss = lowestOption ? Math.round(bestValue - lowestOption.valuePerPoint * points) : 0;

  // Trust summary across all options.
  const counts = sortedOptions.reduce(
    (acc, o) => {
      acc[o.valueType] = (acc[o.valueType] ?? 0) + 1;
      return acc;
    },
    {} as Record<ValueType, number>
  );
  const verifiedCount = counts.verified ?? 0;
  const estimatedCount = (counts.estimated ?? 0) + (counts.partial ?? 0);
  const needsCount = counts.needs_verification ?? 0;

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
            <h2 className="font-display text-xl sm:text-2xl text-foreground tracking-tight">
              {bestOption.method}
            </h2>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <p className="text-sm text-muted-foreground">₹{bestValuePerPoint}/point</p>
              <ValueTypeBadge type={bestOption.valueType} />
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <span className="block font-mono font-bold text-2xl sm:text-3xl text-emerald tabular-nums">
              {prefersReducedMotion ? (
                <>₹{Math.round(bestValue).toLocaleString('en-IN')}</>
              ) : (
                <AnimatedCountUp end={Math.round(bestValue)} duration={0.7} separator="," prefix="₹" preserveValue />
              )}
            </span>
            <p className="text-xs text-muted-foreground mt-0.5">estimated value</p>
          </div>
        </div>
        <div className="flex items-center gap-3 p-3 bg-secondary/30 rounded-xl">
          <Trophy className="w-4 h-4 text-emerald flex-shrink-0" />
          <p className="text-sm text-foreground">
            Redeem <span className="font-mono font-medium">{points.toLocaleString('en-IN')}</span> points via{' '}
            <span className="font-semibold">{bestOption.method}</span>
            {worstValue > 0 && worstValue < bestValue && (
              <span className="text-muted-foreground">
                {', saves ₹'}{Math.round(bestValue - worstValue).toLocaleString('en-IN')} vs worst option
              </span>
            )}
          </p>
        </div>
      </motion.div>

      {/* Trust summary across all redemption options */}
      <div className="premium-card p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0 text-foreground" />
          <div className="flex-1">
            <p className="section-label mb-1.5">Estimate basis</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              <span className="text-emerald font-medium">{verifiedCount} bank-confirmed</span>
              {estimatedCount > 0 && (
                <> · <span className="text-reward font-medium">{estimatedCount} estimated</span></>
              )}
              {needsCount > 0 && (
                <> · <span className="text-foreground/80 font-medium">{needsCount} pending verification</span></>
              )}
              {' '}option{sortedOptions.length === 1 ? '' : 's'}. Estimated values depend on award availability, taxes, hotel, dates and partner devaluations.
            </p>
          </div>
        </div>
      </div>


      {/* Card-level warning */}
      {warning && (
        <div className="premium-card p-4 border-loss/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-loss" />
            <div>
              <p className="section-label mb-1 text-loss">Important</p>
              <p className="text-xs leading-relaxed text-foreground/80">{warning}</p>
            </div>
          </div>
        </div>
      )}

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
      {lowestOption && lowestLoss > 0 && (
        <div className="premium-card p-4 border-loss/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-loss" />
            <div>
              <p className="section-label mb-1 text-loss">Avoid</p>
              <p className="text-sm text-muted-foreground">
                <span className="text-foreground font-medium">{lowestOption.method}</span>
                {' '}gives only ₹{Math.round(lowestOption.valuePerPoint * points).toLocaleString('en-IN')}{' '}
               , that's ₹{lowestLoss.toLocaleString('en-IN')} less than the top pick.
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
              idx={i}
              prefersReducedMotion={!!prefersReducedMotion}
            />
          ))}
        </div>
      </div>

      <p className="text-[10px] text-muted-foreground text-center pt-2 leading-relaxed">
        Redemption values are indicative and may vary.{" "}
        <Link to="/methodology" className="underline hover:text-foreground transition-colors">How we calculate</Link>
      </p>
    </div>
  );
};

const RedemptionOptionCard = ({
  option, rank, points, isBest, bestValue, idx, prefersReducedMotion,
}: {
  option: RedemptionOption; rank: number; points: number; isBest: boolean; bestValue: number;
  idx: number; prefersReducedMotion: boolean;
}) => {
  const [expanded, setExpanded] = useState(isBest);
  const value = Math.round(option.valuePerPoint * points);
  const IconComp = iconMap[option.icon] || Coins;
  const loss = Math.round(bestValue - value);

  const motionProps = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 8 },
        animate: isBest
          ? {
              opacity: 1,
              y: 0,
              boxShadow: [
                '0 0 0 0 transparent',
                '0 0 0 1.5px hsl(160 50% 38% / 0.2), 0 4px 16px -4px hsl(160 50% 38% / 0.08)',
              ],
            }
          : { opacity: 1, y: 0 },
        transition: isBest
          ? { duration: 0.6, delay: 0.4 }
          : { duration: 0.3, delay: Math.min(idx * 0.04, 0.4), ease: [0.25, 0.46, 0.45, 0.94] as const },
      };

  return (
    <motion.div {...motionProps} className={`premium-card overflow-hidden transition-all duration-200 ${isBest ? 'glow-accent' : ''}`}>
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
            {(option.valueType === 'estimated' || option.valueType === 'partial' || option.valueType === 'needs_verification') && (
              <AlertTriangle className="w-3 h-3 text-reward flex-shrink-0" aria-label="Not a fixed verified value" />
            )}
          </div>
          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
            <p className="text-[11px] text-muted-foreground">₹{option.valuePerPoint}/pt</p>
            <ValueTypeBadge type={option.valueType} />
          </div>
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

              {/* Verified vs estimated value summary */}
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                {option.officialVpp !== null && (
                  <span className="text-emerald">
                    Bank-confirmed: <span className="font-mono font-semibold">₹{option.officialVpp}</span>/pt
                  </span>
                )}
                {option.estimatedVpp !== null && option.estimatedVpp !== option.officialVpp && (
                  <span className="text-reward">
                    Best-use estimate: <span className="font-mono font-semibold">₹{option.estimatedVpp}</span>/pt
                  </span>
                )}
                <span className="text-muted-foreground">
                  Confidence: <span className="font-medium text-foreground/80 capitalize">{option.confidence}</span>
                </span>
              </div>

              {option.conditions && option.conditions.length > 0 && (
                <div className="bg-secondary/20 rounded-xl p-3.5">
                  <p className="section-label mb-2">Conditions</p>
                  <ul className="space-y-1.5">
                    {option.conditions.map((c, ci) => (
                      <li key={ci} className="text-[11px] leading-relaxed text-foreground/80 flex items-start gap-2">
                        <span className="w-1 h-1 rounded-full bg-muted-foreground mt-1.5 flex-shrink-0" />
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {(option.transferRatio || option.minTransferPoints || option.transferMultiple ||
                option.maxTransferPointsPerRequest || option.maxTransferRequestsPerMonth || option.transferCapPoints ||
                option.redemptionFee || option.cashRedemptionCap || option.travelRedemptionCap) && (
                <dl className="grid gap-1.5 text-[11px] bg-secondary/20 rounded-xl p-3.5">
                  {option.transferRatio && (
                    <div className="flex gap-2">
                      <dt className="text-muted-foreground flex-shrink-0">Transfer ratio</dt>
                      <dd className="text-foreground/80">{option.transferRatio}</dd>
                    </div>
                  )}
                  {option.minTransferPoints && (
                    <div className="flex gap-2">
                      <dt className="text-muted-foreground flex-shrink-0">Minimum</dt>
                      <dd className="text-foreground/80 font-mono">{option.minTransferPoints.toLocaleString('en-IN')} points</dd>
                    </div>
                  )}
                  {option.transferMultiple && (
                    <div className="flex gap-2">
                      <dt className="text-muted-foreground flex-shrink-0">Transfer increment</dt>
                      <dd className="text-foreground/80 font-mono">Multiples of {option.transferMultiple.toLocaleString('en-IN')} points</dd>
                    </div>
                  )}
                  {option.maxTransferPointsPerRequest && (
                    <div className="flex gap-2">
                      <dt className="text-muted-foreground flex-shrink-0">Per-request limit</dt>
                      <dd className="text-foreground/80 font-mono">{option.maxTransferPointsPerRequest.toLocaleString('en-IN')} points</dd>
                    </div>
                  )}
                  {option.maxTransferRequestsPerMonth && (
                    <div className="flex gap-2">
                      <dt className="text-muted-foreground flex-shrink-0">Monthly request limit</dt>
                      <dd className="text-foreground/80 font-mono">{option.maxTransferRequestsPerMonth} requests</dd>
                    </div>
                  )}
                  {option.transferCapPoints && (
                    <div className="flex gap-2">
                      <dt className="text-muted-foreground flex-shrink-0">Transfer cap</dt>
                      <dd className="text-foreground/80 font-mono">
                        {option.transferCapPoints.toLocaleString('en-IN')} points{option.transferCapPeriod ? ` per ${option.transferCapPeriod === 'yearly' ? 'year' : 'month'}` : ''}
                      </dd>
                    </div>
                  )}
                  {option.redemptionFee && (
                    <div className="flex gap-2">
                      <dt className="text-muted-foreground flex-shrink-0">Fee</dt>
                      <dd className="text-foreground/80">{option.redemptionFee}</dd>
                    </div>
                  )}
                  {option.cashRedemptionCap && (
                    <div className="flex gap-2">
                      <dt className="text-muted-foreground flex-shrink-0">Cash cap</dt>
                      <dd className="text-foreground/80">{option.cashRedemptionCap}</dd>
                    </div>
                  )}
                  {option.travelRedemptionCap && (
                    <div className="flex gap-2">
                      <dt className="text-muted-foreground flex-shrink-0">Travel cap</dt>
                      <dd className="text-foreground/80">{option.travelRedemptionCap}</dd>
                    </div>
                  )}
                </dl>
              )}

              {option.warningNote && (
                <div className="rounded-xl p-3 border border-reward/30 bg-reward/5">
                  <p className="text-[11px] leading-relaxed flex items-start gap-1.5 text-reward">
                    <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                    <span>{option.warningNote}</span>
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {option.sourceUrl && (
                  <a
                    href={option.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[11px] text-insight hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Source: {option.sourceLabel || 'Official page'}
                  </a>
                )}
                {option.lastVerified && (
                  <span className="text-[11px] text-muted-foreground">
                    Checked {new Date(option.lastVerified).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                )}
                <a
                  href={`mailto:bsrikar15@gmail.com?subject=${encodeURIComponent(`Redemption correction: ${option.method}`)}`}
                  className="text-[11px] text-muted-foreground hover:underline"
                >
                  Report a different rate
                </a>
              </div>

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
    </motion.div>
  );
};

export default RedeemResultPanel;
