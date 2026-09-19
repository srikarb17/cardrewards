import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getRedemptionForCard } from '@/data/redemptions';
import { sortRedemptionOptions } from '@/lib/redemptionSort';
import { Coins, ChevronDown, Search, ArrowLeft, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import RedeemResultPanel from '@/components/RedeemResultPanel';
import TransferMilesPanel from '@/components/TransferMilesPanel';
import RequestCardDialog from '@/components/RequestCardDialog';
import FeedbackButton from '@/components/FeedbackButton';
import { useMergedCards } from '@/hooks/useCardOverrides';
import CardDataBanner from '@/components/CardDataBanner';
import { useSeo } from '@/hooks/useSeo';
import { track } from '@/lib/analytics';


const RedeemFlow = () => {
  const [selectedCardId, setSelectedCardId] = useState('');
  const [points, setPoints] = useState('');
  const [showCardDropdown, setShowCardDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { cards, loading: cardsLoading } = useMergedCards();

  useSeo({
    title: 'Redeem Optimizer. Best value for your points | SpendSmart',
    description: 'See which redemption path gives your reward points, miles or cashback the highest real rupee value.',
    canonicalPath: '/redeem',
  });

  const filteredCards = useMemo(() =>
    cards.filter(c =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.issuer.toLowerCase().includes(searchQuery.toLowerCase())
    ),
    [searchQuery, cards]
  );

  const selectedCard = cards.find(c => c.id === selectedCardId);
  const redemption = selectedCardId ? getRedemptionForCard(selectedCardId) : null;
  const pointsNum = parseFloat(points) || 0;

  // Trust-aware ordering: verified routes are not pushed below unverified ones
  // that only win on a modelled value, and unavailable routes always sort last.
  const sortedOptions = useMemo(() => {
    if (!redemption) return [];
    return sortRedemptionOptions(redemption.options);
  }, [redemption]);

  // Exclude 'unavailable' options (e.g. Amex Travel With Points paused, valuePerPoint 0)
  // from the best/worst-value computation so a paused route doesn't collapse worstValue to ₹0.
  // They still appear in the sorted list with their existing warning.
  const valuedOptions = useMemo(
    () => sortedOptions.filter(o => o.valueType !== 'unavailable'),
    [sortedOptions]
  );
  // Ordering is trust-aware, so the first/last entries are not necessarily the
  // highest/lowest rupee value. Derive the value extremes from the values themselves.
  const bestValue = valuedOptions.length > 0 ? valuedOptions[0].valuePerPoint * pointsNum : 0;
  const worstValue = valuedOptions.length > 0
    ? Math.min(...valuedOptions.map(o => o.valuePerPoint)) * pointsNum
    : 0;

  const hasResults = redemption && pointsNum > 0;

  useEffect(() => {
    if (!hasResults) return;
    track('redeem_result_viewed', {
      card_id: selectedCardId || null,
      options_count: sortedOptions.length,
    });
  }, [hasResults, selectedCardId, sortedOptions.length]);

  // Funnel: user landed on /redeem.
  useEffect(() => {
    track('redeem_flow_started', {});
  }, []);


  return (
    <div className="min-h-screen bg-background pt-14">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 md:py-12">
        <CardDataBanner />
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
                <label id="redeem-card-label" className="section-label mb-3 block">Rewards Program</label>
                <div className="relative">
                  <button
                    onClick={() => setShowCardDropdown(!showCardDropdown)}
                    aria-haspopup="listbox"
                    aria-expanded={showCardDropdown}
                    aria-labelledby="redeem-card-label"
                    className="w-full premium-input text-left text-sm flex items-center justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                  >
                    <span className={selectedCard ? 'text-foreground' : 'text-muted-foreground/30'}>
                      {selectedCard ? `${selectedCard.name}` : 'Choose a card...'}
                    </span>
                    <ChevronDown aria-hidden className={`w-4 h-4 text-muted-foreground transition-transform ${showCardDropdown ? 'rotate-180' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {showCardDropdown && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15 }}
                        className="absolute z-50 top-full mt-1.5 w-full bg-card border border-border rounded-xl shadow-lg max-h-72 overflow-hidden"
                        role="dialog"
                        aria-label="Choose a rewards card"
                      >
                        <div className="p-2.5 border-b border-border">
                          <div className="relative">
                            <Search aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                            <label htmlFor="redeem-card-search" className="sr-only">Search cards</label>
                            <input
                              id="redeem-card-search"
                              type="text"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              placeholder="Search cards..."
                              className="w-full bg-secondary/50 rounded-lg pl-9 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                              autoFocus
                              onKeyDown={(e) => { if (e.key === 'Escape') setShowCardDropdown(false); }}
                            />
                          </div>
                        </div>
                        <div className="overflow-y-auto max-h-52 custom-scroll" role="listbox" aria-label="Cards">
                          {cardsLoading && filteredCards.length === 0 && (
                            <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground" role="status" aria-live="polite">
                              <Loader2 aria-hidden className="w-4 h-4 animate-spin" />
                              Loading cards…
                            </div>
                          )}
                          {filteredCards.map(card => (
                            <button
                              key={card.id}
                              onClick={() => {
                                setSelectedCardId(card.id);
                                setShowCardDropdown(false);
                                setSearchQuery('');
                              }}
                              role="option"
                              aria-selected={card.id === selectedCardId}
                              className={`w-full px-4 py-2.5 text-left text-sm hover:bg-accent focus-visible:outline-none focus-visible:bg-accent transition-colors flex items-center justify-between ${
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
                          {!cardsLoading && filteredCards.length === 0 && (
                            <div className="px-4 py-6 text-center space-y-1" role="status">
                              <p className="text-sm text-foreground">No cards match "{searchQuery}"</p>
                              <p className="text-xs text-muted-foreground">Try a different name or issuer.</p>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Points Input */}
              <div className="mb-6">
                <label htmlFor="redeem-points" className="section-label mb-3 block">Your Reward Points</label>
                <div className="relative">
                  <Coins aria-hidden className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
                  <input
                    id="redeem-points"
                    type="text"
                    inputMode="numeric"
                    aria-label="Reward point balance"
                    value={points ? Number(points).toLocaleString('en-IN') : ''}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^0-9]/g, '');
                      setPoints(raw);
                    }}
                    placeholder="e.g. 1,00,000"
                    className="premium-input pl-4 pr-11 text-base font-mono font-semibold tabular-nums"
                  />
                </div>
              </div>

              {/* CTA */}
              {selectedCardId && selectedCard?.type !== 'cashback' && redemption && (
                <div className="premium-card p-4 bg-secondary/20">
                  <p className="text-xs text-muted-foreground leading-relaxed text-center">
                    Enter your points balance above to see the best redemption path.
                  </p>
                </div>
              )}

              {/* Case A: Cashback card. No redemption decision to make */}
              {selectedCardId && selectedCard?.type === 'cashback' && (
                <div className={`premium-card p-5 space-y-3 ${selectedCard.rewardCurrencyNote ? 'border-reward/30 bg-reward/5' : 'border-emerald/20 bg-emerald/5'}`}>
                  <div className="flex items-start gap-2.5">
                    <span className="text-base leading-none mt-0.5">{selectedCard.rewardCurrencyNote ? '⚠️' : '💳'}</span>
                    <div className="space-y-1.5">
                      {selectedCard.rewardCurrencyNote ? (
                        <>
                          <p className="text-sm font-medium text-foreground">
                            {selectedCard.name} rewards are not statement cashback
                          </p>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {selectedCard.rewardCurrencyNote}
                          </p>
                          {selectedCard.warningNote && (
                            <p className="text-[11px] text-muted-foreground/80 leading-relaxed pt-1">
                              {selectedCard.warningNote}
                            </p>
                          )}
                        </>
                      ) : (
                        <>
                          <p className="text-sm font-medium text-foreground">
                            {selectedCard.name} gives direct cashback
                          </p>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            This card automatically credits cashback to your statement. There's nothing to redeem or optimize. Your rewards are already in rupees.
                          </p>
                          {typeof selectedCard.defaultRate === 'number' && selectedCard.defaultRate > 0 && (
                            <p className="text-xs text-muted-foreground leading-relaxed">
                              You earn {selectedCard.defaultRate}% back on most spends, credited to your card statement.
                            </p>
                          )}
                        </>
                      )}
                      <Link
                        to={`/spend`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground hover:gap-2 transition-all pt-1"
                      >
                        Try the Spend Optimizer instead →
                      </Link>
                    </div>
                  </div>
                </div>
              )}

              {/* Case B: Rewards/travel card with no redemption mapping yet */}
              {selectedCardId && selectedCard && selectedCard.type !== 'cashback' && !redemption && (
                <div className="premium-card p-5 space-y-3 border-reward/20 bg-reward/5">
                  <div className="flex items-start gap-2.5">
                    <Loader2 className="w-4 h-4 mt-0.5 flex-shrink-0 text-reward" />
                    <div className="space-y-2 flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        Redemption guide coming soon for {selectedCard.name}
                      </p>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        We haven't mapped this card's point-redemption options yet. As a general rule: statement credit and vouchers give a guaranteed value, while airline/hotel transfers can be worth more but depend on availability.
                      </p>
                      <div className="pt-1">
                        <RequestCardDialog
                          source="redemption_guide"
                          prefillCardName={selectedCard.name}
                          prefillIssuer={selectedCard.issuer}
                          prefillComments={`Requesting redemption mapping for ${selectedCard.name} (${selectedCard.id}).`}
                          trigger={
                            <button
                              type="button"
                              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-md text-xs font-medium bg-foreground text-background hover:bg-foreground/90 transition-colors"
                            >
                              Request this card's redemption guide
                            </button>
                          }
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* Results Panel */}
          <div className="flex-1 min-w-0" aria-live="polite" aria-atomic="false">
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
                    warning={redemption?.warning}
                  />
                  <TransferMilesPanel options={redemption?.options ?? []} points={pointsNum} />
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="premium-card p-8 sm:p-12 text-center hidden lg:block"
                >
                  <p className="text-muted-foreground text-sm">
                    Select a card and enter your points balance to see the best redemption strategy.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Estimated-value caveat, pushed below the first answer */}
            {hasResults && (
              <div className="mt-5 max-w-2xl rounded-xl border border-reward/30 bg-reward/5 p-3 text-[11px] leading-relaxed text-reward flex items-start gap-2">
                <span aria-hidden>⚠️</span>
                <span>
                  Reward values marked <strong>Estimated</strong> are not fixed by the bank. Actual value depends on route, hotel, award availability, taxes, voucher inventory, portal pricing and issuer devaluations.
                </span>
              </div>
            )}
          </div>
        </div>
        {/* Mobile bottom safe-area spacer (parity with SpendFlow) */}
        <div className="h-6 lg:hidden" aria-hidden />
      </div>
      <FeedbackButton variant="floating" surface="redeem_flow" cardId={selectedCardId || undefined} />
    </div>
  );
};

export default RedeemFlow;
