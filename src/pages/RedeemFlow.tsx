import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { allCards } from '@/data/cards';
import { getRedemptionForCard } from '@/data/redemptions';
import { Coins, ChevronDown, Search, ArrowLeft, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import RedeemResultPanel from '@/components/RedeemResultPanel';

const RedeemFlow = () => {
  const [selectedCardId, setSelectedCardId] = useState('');
  const [points, setPoints] = useState('');
  const [showCardDropdown, setShowCardDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCards = useMemo(() =>
    allCards.filter(c =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.issuer.toLowerCase().includes(searchQuery.toLowerCase())
    ),
    [searchQuery]
  );

  const selectedCard = allCards.find(c => c.id === selectedCardId);
  const redemption = selectedCardId ? getRedemptionForCard(selectedCardId) : null;
  const POINTS_MAX = 10_000_000;
  const parsedPoints = points === '' ? null : Number(points);
  const pointsNum = parsedPoints && Number.isFinite(parsedPoints) && parsedPoints > 0 ? parsedPoints : 0;

  // Friendly validation messages
  let pointsError: string | null = null;
  if (points !== '') {
    if (!Number.isFinite(parsedPoints as number)) {
      pointsError = 'Please enter a valid number of points.';
    } else if ((parsedPoints as number) <= 0) {
      pointsError = 'Points must be greater than zero.';
    } else if ((parsedPoints as number) > POINTS_MAX) {
      pointsError = `That looks too high — try a value under ${POINTS_MAX.toLocaleString('en-IN')}.`;
    }
  }

  const sortedOptions = useMemo(() => {
    if (!redemption) return [];
    return [...redemption.options].sort((a, b) => b.valuePerPoint - a.valuePerPoint);
  }, [redemption]);

  const bestValue = sortedOptions.length > 0 ? sortedOptions[0].valuePerPoint * pointsNum : 0;
  const worstValue = sortedOptions.length > 0 ? sortedOptions[sortedOptions.length - 1].valuePerPoint * pointsNum : 0;

  const hasResults = redemption && pointsNum > 0 && !pointsError;

  return (
    <div className="min-h-screen bg-background pt-14">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 md:py-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-8 md:mb-12"
        >
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors mb-4">
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl text-foreground tracking-tight leading-tight">
            Redeem smarter, not just faster.
          </h1>
          <p className="text-muted-foreground mt-2 text-sm sm:text-base leading-relaxed max-w-lg">
            See which redemption path gives your rewards the highest real-world value before you cash out or transfer.
          </p>
        </motion.div>

        {/* Desktop: split layout. Mobile: stacked */}
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 lg:items-start">
          {/* Input Panel */}
          <div className="w-full lg:w-[420px] lg:flex-shrink-0">
            <div className="premium-card-elevated p-5 sm:p-7">
              {/* Card Selector */}
              <div className="mb-6">
                <label className="section-label mb-3 block">Rewards Program</label>
                <div className="relative">
                  <button
                    onClick={() => setShowCardDropdown(!showCardDropdown)}
                    className="w-full premium-input text-left text-sm flex items-center justify-between"
                  >
                    <span className={selectedCard ? 'text-foreground' : 'text-muted-foreground/30'}>
                      {selectedCard ? `${selectedCard.name}` : 'Choose a card...'}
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
                        className="absolute z-50 top-full mt-1.5 w-full bg-card border border-border rounded-xl shadow-lg max-h-72 overflow-hidden"
                      >
                        <div className="p-2.5 border-b border-border">
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                            <input
                              type="text"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              placeholder="Search cards..."
                              className="w-full bg-secondary/50 rounded-lg pl-9 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/35 focus:outline-none"
                              autoFocus
                            />
                          </div>
                        </div>
                        <div className="overflow-y-auto max-h-52 custom-scroll">
                          {filteredCards.map(card => (
                            <button
                              key={card.id}
                              onClick={() => {
                                setSelectedCardId(card.id);
                                setShowCardDropdown(false);
                                setSearchQuery('');
                              }}
                              className={`w-full px-4 py-2.5 text-left text-sm hover:bg-accent transition-colors flex items-center justify-between ${
                                card.id === selectedCardId ? 'bg-accent text-foreground' : 'text-foreground'
                              }`}
                            >
                              <span className="truncate">{card.name}</span>
                              <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">
                                {card.type === 'cashback' && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground font-medium">Cashback</span>
                                )}
                                <span className="text-[11px] text-muted-foreground">{card.issuer}</span>
                              </div>
                            </button>
                          ))}
                          {filteredCards.length === 0 && (
                            <p className="px-4 py-6 text-sm text-muted-foreground text-center">No cards found</p>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Points Input */}
              <div className="mb-6">
                <label className="section-label mb-3 block">Your Reward Points</label>
                <div className="relative">
                  <Coins className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={points ? Number(points).toLocaleString('en-IN') : ''}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^0-9]/g, '');
                      setPoints(raw);
                    }}
                    placeholder="e.g. 1,00,000"
                    aria-invalid={!!pointsError}
                    aria-describedby={pointsError ? 'points-error' : undefined}
                    className={`premium-input pl-4 pr-11 text-base font-mono font-semibold tabular-nums ${
                      pointsError ? 'border-loss/60 focus:ring-loss/20' : ''
                    }`}
                  />
                </div>
                {pointsError && (
                  <p id="points-error" className="mt-2 flex items-start gap-1.5 text-xs text-loss">
                    <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                    <span>{pointsError}</span>
                  </p>
                )}
                {!selectedCardId && points !== '' && !pointsError && (
                  <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
                    <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                    <span>Pick a card above to see your redemption value.</span>
                  </p>
                )}
              </div>

              {/* CTA */}
              {selectedCardId && selectedCard?.type !== 'cashback' && redemption && !points && (
                <div className="premium-card p-4 bg-secondary/20">
                  <p className="text-xs text-muted-foreground leading-relaxed text-center">
                    Enter your points balance above to see the best redemption path.
                  </p>
                </div>
              )}

              {/* Cashback notice */}
              {selectedCardId && selectedCard?.type === 'cashback' && (
                <div className="premium-card p-5 text-center space-y-1.5">
                  <p className="text-sm font-medium text-foreground">💳 This is a cashback card</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Cashback is automatically credited to your statement — no points to redeem.
                  </p>
                </div>
              )}

              {selectedCardId && selectedCard?.type !== 'cashback' && !redemption && (
                <div className="premium-card p-5 text-center space-y-1.5 border-loss/20">
                  <div className="flex items-center justify-center gap-2 text-loss">
                    <AlertCircle className="w-4 h-4" />
                    <p className="text-sm font-medium">Reward data unavailable</p>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    We don't have verified redemption rates for <span className="text-foreground font-medium">{selectedCard?.name}</span> yet. Try another card while we work on adding it.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Results Panel */}
          <div className="flex-1 min-w-0">
            <AnimatePresence mode="wait">
              {hasResults ? (
                <motion.div
                  key={`${selectedCardId}-${points}`}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3, delay: 0.05 }}
                  className="lg:sticky lg:top-20"
                >
                  <RedeemResultPanel
                    sortedOptions={sortedOptions}
                    points={pointsNum}
                    bestValue={bestValue}
                    worstValue={worstValue}
                    notes={redemption?.notes}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="premium-card p-8 sm:p-12 text-center hidden lg:block"
                >
                  <p className="text-muted-foreground/40 text-sm">
                    Select a card and enter your points balance to see the best redemption strategy.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RedeemFlow;
