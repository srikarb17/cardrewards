import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { allCards } from '@/data/cards';
import { getRedemptionForCard, RedemptionOption } from '@/data/redemptions';
import { Gift, Plane, ShoppingBag, CreditCard, Building2, ArrowRightLeft, Coins, Sparkles, ArrowLeft, Trophy, Info, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';

const iconMap = {
  gift: Gift,
  plane: Plane,
  shopping: ShoppingBag,
  'credit-card': CreditCard,
  hotel: Building2,
  transfer: ArrowRightLeft,
  coins: Coins,
};

const Redeem = () => {
  const [selectedCardId, setSelectedCardId] = useState('');
  const [points, setPoints] = useState('');
  const [showCardDropdown, setShowCardDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Show all cards — cashback cards will get an explanatory message
  const redeemableCards = useMemo(() => allCards, []);

  const filteredCards = useMemo(() =>
    redeemableCards.filter(c =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.issuer.toLowerCase().includes(searchQuery.toLowerCase())
    ),
    [redeemableCards, searchQuery]
  );

  const selectedCard = allCards.find(c => c.id === selectedCardId);
  const redemption = selectedCardId ? getRedemptionForCard(selectedCardId) : null;
  const pointsNum = parseFloat(points) || 0;

  const sortedOptions = useMemo(() => {
    if (!redemption) return [];
    return [...redemption.options].sort((a, b) => b.valuePerPoint - a.valuePerPoint);
  }, [redemption]);

  const bestValue = sortedOptions.length > 0 ? sortedOptions[0].valuePerPoint * pointsNum : 0;
  const worstValue = sortedOptions.length > 0 ? sortedOptions[sortedOptions.length - 1].valuePerPoint * pointsNum : 0;

  return (
    <div className="min-h-screen bg-background flex flex-col items-center px-4 sm:px-6 py-10 md:py-16">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center mb-8"
      >
        <Link to="/" className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground text-xs mb-4 transition-colors">
          <ArrowLeft className="w-3 h-3" />
          Back to SpendSmart
        </Link>
        <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground">
          Redeem Points
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm max-w-sm mx-auto">
          Maximize the value of your reward points
        </p>
      </motion.div>

      <div className="w-full max-w-lg">
        <div className="glass-card-elevated p-5 md:p-7">
          {/* Card Selector */}
          <div className="mb-5">
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2 block font-medium">
              Select Your Card
            </label>
            <div className="relative">
              <button
                onClick={() => setShowCardDropdown(!showCardDropdown)}
                className="w-full bg-secondary/60 border border-border rounded-xl px-4 py-3 text-left text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-foreground/10 focus:border-foreground/20 transition-all flex items-center justify-between"
              >
                <span className={selectedCard ? 'text-foreground' : 'text-muted-foreground/50'}>
                  {selectedCard ? `${selectedCard.name} (${selectedCard.issuer})` : 'Choose a reward card...'}
                </span>
                <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${showCardDropdown ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {showCardDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15 }}
                    className="absolute z-50 top-full mt-1 w-full bg-card border border-border rounded-xl shadow-lg max-h-60 overflow-hidden"
                  >
                    <div className="p-2 border-b border-border">
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search cards..."
                        className="w-full bg-secondary/60 rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
                        autoFocus
                      />
                    </div>
                    <div className="overflow-y-auto max-h-48 custom-scroll">
                      {filteredCards.map(card => (
                        <button
                          key={card.id}
                          onClick={() => {
                            setSelectedCardId(card.id);
                            setShowCardDropdown(false);
                            setSearchQuery('');
                          }}
                          className={`w-full px-3 py-2 text-left text-sm hover:bg-accent transition-colors flex items-center justify-between ${
                            card.id === selectedCardId ? 'bg-accent text-foreground' : 'text-foreground'
                          }`}
                        >
                          <span>{card.name}</span>
                          <div className="flex items-center gap-1.5">
                            {card.type === 'cashback' && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground font-medium">Cashback</span>
                            )}
                            <span className="text-[11px] text-muted-foreground">{card.issuer}</span>
                          </div>
                        </button>
                      ))}
                      {filteredCards.length === 0 && (
                        <p className="px-3 py-4 text-sm text-muted-foreground text-center">No reward cards found</p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Points Input */}
          <div className="mb-5">
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2 block font-medium">
              Your Reward Points
            </label>
            <div className="relative">
              <Coins className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="number"
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                placeholder="e.g. 100000"
                className="w-full bg-secondary/60 border border-border rounded-xl pl-10 pr-4 py-3.5 text-xl font-mono font-semibold text-foreground placeholder:text-muted-foreground/30 focus:outline-none focus:ring-2 focus:ring-foreground/10 focus:border-foreground/20 transition-all"
              />
            </div>
          </div>

          {/* Cashback / no redemption data message */}
          {selectedCardId && selectedCard?.type === 'cashback' && (
            <div className="glass-card p-4 text-center space-y-1">
              <p className="text-sm font-medium text-foreground">💳 This is a cashback card</p>
              <p className="text-[12px] text-muted-foreground leading-relaxed">
                Cashback is automatically credited to your statement — no points to redeem! Your rewards are already applied.
              </p>
            </div>
          )}
          {selectedCardId && selectedCard?.type !== 'cashback' && !redemption && (
            <div className="glass-card p-4 text-center">
              <p className="text-sm text-muted-foreground">
                Redemption data not available for this card yet.
              </p>
            </div>
          )}
        </div>

        {/* Results */}
        <AnimatePresence mode="wait">
          {redemption && pointsNum > 0 && (
            <motion.div
              key={`${selectedCardId}-${points}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
              className="mt-4 space-y-3"
            >
              {/* Value Summary */}
              <div className="glass-card p-4">
                <div className="flex items-start gap-2.5">
                  <Trophy className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: 'hsl(var(--emerald))' }} />
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium mb-1">Best Strategy</p>
                    <p className="text-[13px] leading-relaxed text-foreground">
                      Redeem via <span className="font-semibold">{sortedOptions[0]?.method}</span> to get{' '}
                      <span className="font-mono font-semibold" style={{ color: 'hsl(var(--emerald))' }}>
                        ₹{Math.round(bestValue).toLocaleString('en-IN')}
                      </span>{' '}
                      from your {pointsNum.toLocaleString('en-IN')} points.
                      {worstValue > 0 && (
                        <span className="text-muted-foreground">
                          {' '}You'd lose ₹{Math.round(bestValue - worstValue).toLocaleString('en-IN')} using the worst option.
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* Card Notes */}
              {redemption.notes && (
                <div className="glass-card p-4">
                  <div className="flex items-start gap-2.5">
                    <Info className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: 'hsl(var(--insight-blue))' }} />
                    <p className="text-[12px] leading-relaxed" style={{ color: 'hsl(var(--insight-blue))' }}>
                      {redemption.notes}
                    </p>
                  </div>
                </div>
              )}

              {/* Ranked Options */}
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium mb-2 px-1">
                  Redemption Options — Ranked by Value
                </p>
                <div className="space-y-1.5">
                  {sortedOptions.map((option, i) => (
                    <RedemptionOptionCard
                      key={option.method}
                      option={option}
                      rank={i + 1}
                      points={pointsNum}
                      isBest={i === 0}
                      bestValue={bestValue}
                    />
                  ))}
                </div>
              </div>

              {/* Disclaimer */}
              <p className="text-[10px] text-muted-foreground/50 text-center pt-2 leading-relaxed">
                Redemption values are indicative and may vary. Check your card issuer's portal for exact rates.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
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
  const IconComp = iconMap[option.icon];
  const loss = Math.round(bestValue - value);

  return (
    <div className={`glass-card overflow-hidden transition-all duration-200 ${isBest ? 'glow-accent' : ''}`}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-3.5 flex items-center gap-3 text-left"
      >
        <div className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 text-[11px] font-bold font-mono ${
          isBest ? 'bg-emerald text-emerald-foreground' : 'bg-secondary text-muted-foreground'
        }`}>
          {rank}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <IconComp className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
            <p className="font-medium text-[13px] text-foreground truncate">{option.method}</p>
          </div>
          <p className="text-[11px] text-muted-foreground">₹{option.valuePerPoint}/pt</p>
        </div>
        <div className="text-right flex-shrink-0 flex items-center gap-2">
          <div>
            <span className={`font-mono font-semibold text-base ${isBest ? '' : 'text-foreground'}`} style={isBest ? { color: 'hsl(var(--emerald))' } : {}}>
              ₹{value.toLocaleString('en-IN')}
            </span>
            {!isBest && loss > 0 && (
              <p className="text-[10px] font-mono" style={{ color: 'hsl(var(--loss-red))' }}>
                −₹{loss.toLocaleString('en-IN')}
              </p>
            )}
          </div>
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
            <div className="px-3.5 pb-3.5 space-y-2.5 border-t border-border pt-3">
              <p className="text-[12px] text-muted-foreground leading-relaxed">{option.description}</p>
              {option.steps && option.steps.length > 0 && (
                <div className="bg-secondary/40 rounded-xl p-3">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium mb-2">How to redeem</p>
                  <ol className="space-y-1.5">
                    {option.steps.map((step, si) => (
                      <li key={si} className="flex items-start gap-2 text-[11px] leading-relaxed text-foreground/80">
                        <span className="w-4 h-4 rounded-full bg-foreground/10 flex items-center justify-center flex-shrink-0 text-[9px] font-bold font-mono text-muted-foreground mt-0.5">
                          {si + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              {option.tip && (
                <div className="bg-secondary/50 rounded-xl p-3">
                  <p className="text-[11px] leading-relaxed flex items-start gap-1.5">
                    <Sparkles className="w-3 h-3 mt-0.5 flex-shrink-0" style={{ color: 'hsl(var(--reward-gold))' }} />
                    <span style={{ color: 'hsl(var(--reward-gold))' }}>{option.tip}</span>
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

export default Redeem;
