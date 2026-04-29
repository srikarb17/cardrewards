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

// ── Airline Transfer Playbook ──────────────────────────────
// Deep-dive guide for users whose card has aspirational airline transfer options.
// Shows transfer partners, sweet-spot redemptions, and a step-by-step playbook
// to actually realise the higher per-point value (e.g. ₹2+/pt on business class).

interface PartnerSweetSpot {
  partner: string;
  ratio: string;
  sweetSpot: string;
  exampleRoute: string;
  milesNeeded: string;
  cashFare: string;
  effectiveValue: string;
}

const PARTNER_SWEET_SPOTS: PartnerSweetSpot[] = [
  {
    partner: 'Singapore Airlines KrisFlyer',
    ratio: '1:1',
    sweetSpot: 'Business class to SE Asia / Europe via Saver awards',
    exampleRoute: 'BLR → Singapore (Business)',
    milesNeeded: '~38,500 miles',
    cashFare: '₹85,000+',
    effectiveValue: '₹2.2/pt',
  },
  {
    partner: 'Air India Maharaja Club (Star Alliance)',
    ratio: '1:1',
    sweetSpot: 'Business to USA / Europe; partner awards on United, Lufthansa, ANA',
    exampleRoute: 'DEL → JFK (Business)',
    milesNeeded: '~90,000 miles',
    cashFare: '₹2,80,000+',
    effectiveValue: '₹3.1/pt',
  },
  {
    partner: 'Marriott Bonvoy',
    ratio: '1:1 (then 3:1 to airlines)',
    sweetSpot: '5-night hotel stays (5th night free) at Cat 4–6 hotels',
    exampleRoute: '5 nights at JW Marriott Maldives',
    milesNeeded: '~2,40,000 pts (4 nights paid)',
    cashFare: '₹4,00,000+',
    effectiveValue: '₹1.6/pt',
  },
];

// Small inline callout urging the user to try a transfer redemption once
// to see whether the aspirational ₹2+/pt ceiling is actually realisable for them.
const TryThisOnceCallout = ({
  points, guaranteedValue,
}: { points: number; guaranteedValue: number }) => {
  // Worked example math (kept lightweight & illustrative)
  const aspirationalAt2 = Math.round(points * 2);
  const upside = aspirationalAt2 - guaranteedValue;
  const conservativeAt080 = Math.round(points * 0.8);

  return (
    <div className="rounded-xl bg-reward/5 border border-reward/20 p-4 space-y-3">
      <div className="flex items-start gap-2.5">
        <Sparkles className="w-4 h-4 mt-0.5 flex-shrink-0 text-reward" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">Try this once — the upside is real</p>
          <p className="text-[11px] text-muted-foreground leading-relaxed mt-1">
            Our ranking uses a conservative <span className="font-mono font-semibold text-foreground">₹0.80/pt</span> for transfers
            (≈ ₹{conservativeAt080.toLocaleString('en-IN')}) so SmartBuy at ₹1/pt wins on paper. But if you actually pull off
            a premium-cabin award, the same {points.toLocaleString('en-IN')} points can stretch to{' '}
            <span className="font-mono font-semibold text-reward">~₹{aspirationalAt2.toLocaleString('en-IN')}</span>.
            Worth experimenting with one booking to see what's possible.
          </p>
        </div>
      </div>

      {/* Worked math */}
      <div className="rounded-lg bg-background/60 p-3 space-y-1.5">
        <p className="text-[10px] uppercase tracking-wide font-semibold text-muted-foreground">The math</p>
        <div className="font-mono text-[11px] text-foreground/80 leading-relaxed space-y-0.5 tabular-nums">
          <p>Business-class cash fare ≈ <span className="font-semibold">₹3,00,000</span></p>
          <p>Award seat ≈ <span className="font-semibold">120,000 miles</span></p>
          <p>→ ₹3,00,000 ÷ 1,20,000 = <span className="font-semibold text-reward">₹2.5/pt</span> extracted value</p>
        </div>
        <p className="text-[10px] text-muted-foreground/80 leading-relaxed pt-1 border-t border-border/50">
          Caveat: this only counts if you'd actually have paid cash for that business-class seat. If you'd otherwise
          fly economy, the real value drops to ~₹0.5/pt.
        </p>
      </div>

      {upside > 0 && (
        <div className="flex items-center justify-between gap-3 pt-1">
          <p className="text-[11px] text-muted-foreground">Potential upside vs guaranteed best:</p>
          <p className="font-mono font-bold text-sm text-reward tabular-nums">
            +₹{upside.toLocaleString('en-IN')}
          </p>
        </div>
      )}

      {/* Suggested low-risk experiment */}
      <div className="rounded-lg bg-secondary/30 p-3">
        <p className="text-[10px] uppercase tracking-wide font-semibold text-muted-foreground mb-1.5">
          Low-risk first experiment
        </p>
        <ol className="text-[11px] text-foreground/80 leading-relaxed space-y-1 list-decimal pl-4">
          <li>Pick one trip you'd genuinely consider flying business on (e.g. BLR→SIN, DEL→DXB).</li>
          <li>Search award space on the airline site <span className="italic">before</span> transferring any points.</li>
          <li>Transfer only the exact miles needed — never speculatively.</li>
          <li>Compare the cash fare you'd actually pay vs miles + taxes. That's your real ₹/pt.</li>
        </ol>
      </div>
    </div>
  );
};

const AirlineTransferPlaybook = ({
  sortedOptions, points,
}: { sortedOptions: RedemptionOption[]; points: number }) => {
  const [open, setOpen] = useState(false);
  const transferOption = sortedOptions.find(isAspirational);
  if (!transferOption) return null;

  // Project an aspirational value at ₹2/pt for premium-cabin awards
  const aspirationalValue = Math.round(points * 2);
  const guaranteedBest = sortedOptions.find((o) => !isAspirational(o));
  const guaranteedValue = guaranteedBest ? Math.round(guaranteedBest.valuePerPoint * points) : 0;

  return (
    <div className="premium-card overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full p-4 flex items-center gap-3 text-left"
        aria-expanded={open}
      >
        <div className="w-8 h-8 rounded-lg bg-reward/10 flex items-center justify-center flex-shrink-0">
          <Plane className="w-4 h-4 text-reward" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground">Maximize airline transfers</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Stretch points to <span className="font-semibold text-reward">₹2+/pt</span> on premium-cabin awards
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
            <div className="px-4 pb-4 border-t border-border pt-4 space-y-5">
              {/* Side-by-side: guaranteed vs aspirational */}
              <div>
                <p className="section-label mb-2.5">What your {points.toLocaleString('en-IN')} points could be worth</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-secondary/30">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <ShieldCheck className="w-3 h-3 text-emerald" />
                      <p className="text-[10px] uppercase tracking-wide font-semibold text-emerald">Guaranteed</p>
                    </div>
                    <p className="font-mono font-bold text-lg text-foreground tabular-nums">
                      ₹{guaranteedValue.toLocaleString('en-IN')}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {guaranteedBest?.method ?? 'Best fixed redemption'}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-reward/5 border border-reward/20">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <TrendingUp className="w-3 h-3 text-reward" />
                      <p className="text-[10px] uppercase tracking-wide font-semibold text-reward">Aspirational ceiling</p>
                    </div>
                    <p className="font-mono font-bold text-lg text-reward tabular-nums">
                      ~₹{aspirationalValue.toLocaleString('en-IN')}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Premium-cabin awards @ ~₹2/pt
                    </p>
                  </div>
                </div>
              </div>

              {/* Try-this-once experiment callout */}
              <TryThisOnceCallout points={points} guaranteedValue={guaranteedValue} />

              {/* The 5-step playbook */}
              <div>
                <p className="section-label mb-2.5">The playbook</p>
                <ol className="space-y-2.5">
                  {[
                    {
                      title: 'Pick the right partner',
                      body: 'Each transfer partner has different sweet spots. Singapore KrisFlyer is best for SE Asia/Europe business; Air India (Star Alliance) opens up United/Lufthansa awards to USA.',
                    },
                    {
                      title: 'Search award space FIRST',
                      body: 'Before transferring, confirm award seats are available on your dates using the airline site or tools like seats.aero / ExpertFlyer. Transfers are one-way and irreversible.',
                    },
                    {
                      title: 'Compare cash fare honestly',
                      body: 'The ₹2+/pt value only counts if you would actually pay cash for that business-class ticket. If you would have flown economy, the real value is ~₹0.5/pt — worse than SmartBuy.',
                    },
                    {
                      title: 'Transfer in batches',
                      body: 'Transfer only what you need for one booking. Points stuck in an airline program are exposed to devaluation and lose flexibility.',
                    },
                    {
                      title: 'Book immediately after transfer',
                      body: 'Award space can disappear in hours. Have the booking ready in another tab and confirm seats the moment miles land (2–5 business days).',
                    },
                  ].map((s, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="w-5 h-5 rounded-md bg-foreground/5 flex items-center justify-center flex-shrink-0 text-[9px] font-bold font-mono text-muted-foreground mt-0.5">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold text-foreground">{s.title}</p>
                        <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5">{s.body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Sweet-spot examples */}
              <div>
                <p className="section-label mb-2.5">Sweet-spot examples</p>
                <div className="space-y-2">
                  {PARTNER_SWEET_SPOTS.map((p) => (
                    <div key={p.partner} className="p-3 rounded-xl bg-secondary/30 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <p className="text-[12px] font-semibold text-foreground">{p.partner}</p>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-reward/10 text-reward font-semibold">
                          {p.effectiveValue}
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-foreground leading-relaxed">{p.sweetSpot}</p>
                      <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-border/50">
                        <div>
                          <p className="text-[9px] uppercase tracking-wide text-muted-foreground/70">Route</p>
                          <p className="text-[10px] font-medium text-foreground mt-0.5">{p.exampleRoute}</p>
                        </div>
                        <div>
                          <p className="text-[9px] uppercase tracking-wide text-muted-foreground/70">Miles</p>
                          <p className="text-[10px] font-mono font-medium text-foreground mt-0.5 tabular-nums">{p.milesNeeded}</p>
                        </div>
                        <div>
                          <p className="text-[9px] uppercase tracking-wide text-muted-foreground/70">Cash fare</p>
                          <p className="text-[10px] font-mono font-medium text-foreground mt-0.5 tabular-nums">{p.cashFare}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pitfalls */}
              <div className="p-3 rounded-xl bg-loss/5 border border-loss/20">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-loss" />
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-loss">Common pitfalls</p>
                    <ul className="text-[10px] text-muted-foreground leading-relaxed space-y-1 list-disc pl-3.5">
                      <li>Transferring before confirming award seats are available</li>
                      <li>Using miles for economy redemptions (~₹0.4–0.6/pt) — vouchers/SmartBuy beat this</li>
                      <li>Ignoring fuel surcharges (YQ) — Air India business to USA can add ₹40–60k in taxes</li>
                      <li>Hoarding miles — programs devalue every 12–18 months on average</li>
                    </ul>
                  </div>
                </div>
              </div>

              <p className="text-[10px] text-muted-foreground/70 leading-relaxed">
                Sweet-spot examples are illustrative based on current public award charts. Actual mileage, taxes, and award availability vary by airline and date. Always verify on the partner airline's site before transferring.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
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
