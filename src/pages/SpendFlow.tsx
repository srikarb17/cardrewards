import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { categories, categoryLabels, Category } from '@/data/cards';
import { merchants, merchantsForCategory } from '@/data/merchants';
import { evaluate, EngineOutput } from '@/lib/rewardEngine';
import SpendResultPanel from '@/components/SpendResultPanel';
import SpendCardSelector from '@/components/SpendCardSelector';
import { ArrowRight, Sparkles, ArrowLeft, Loader2, ArrowLeftRight, Lightbulb, Wand2, Info } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMergedCards } from '@/hooks/useCardOverrides';
import CardDataBanner from '@/components/CardDataBanner';
import { useOwnedCards } from '@/hooks/useOwnedCards';
import { useSeo } from '@/hooks/useSeo';
import { SAMPLE_OWNED_CARD_IDS } from '@/data/sampleCards';
import { track } from '@/lib/analytics';
import FeedbackButton from '@/components/FeedbackButton';
import { loadPreferences, hydratePreferencesFromRemote, type PreferencesMap } from '@/lib/userPreferences';


const amountPresets = [500, 2000, 5000, 10000];

const SpendFlow = () => {
  const [searchParams] = useSearchParams();
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<Category | ''>('');
  const [merchantId, setMerchantId] = useState<string>('');
  const [result, setResult] = useState<EngineOutput | null>(null);
  const [step, setStep] = useState<'cards' | 'evaluate'>('cards');
  const [preferences, setPreferences] = useState<PreferencesMap>(() => loadPreferences());
  const { cards, loading: cardsLoading } = useMergedCards();
  const { ownedIds, toggle: toggleCard, clearAll, setOwnedIds } = useOwnedCards(cards, cardsLoading);

  // Hydrate preferences from DB on mount (best-effort; localStorage is authoritative).
  useEffect(() => {
    let cancelled = false;
    hydratePreferencesFromRemote().then((p) => { if (!cancelled) setPreferences(p); });
    const onChange = () => setPreferences(loadPreferences());
    window.addEventListener('ss:preferences-changed', onChange);
    return () => { cancelled = true; window.removeEventListener('ss:preferences-changed', onChange); };
  }, []);

  // Funnel: user landed on /spend.
  useEffect(() => {
    track('spend_flow_started', {});
  }, []);

  // Wrap toggle so we can emit card_selected on additions (count only — no card id needed).
  const handleToggleCard = (id: string) => {
    const wasSelected = ownedIds.has(id);
    toggleCard(id);
    if (!wasSelected) {
      track('card_selected', { count: ownedIds.size + 1, action: 'added' });
    }
  };


  const eligibleMerchants = useMemo(() => {
    if (!category) return [] as typeof merchants;
    const filtered = merchantsForCategory(category);
    return filtered.length > 0 ? filtered : merchants.filter((m) => m.active);
  }, [category]);

  useSeo({
    title: 'Spend Optimizer — Best card for this purchase | SpendSmart',
    description: 'Enter your spend amount and category, and SpendSmart ranks the cards you own by real estimated reward value.',
    canonicalPath: '/spend',
  });

  useEffect(() => {
    const cat = searchParams.get('category') as Category | null;
    if (cat && (categories as readonly string[]).includes(cat)) {
      setCategory(cat);
    }
    const cardParam = searchParams.get('card');
    if (cardParam && cards.some((c) => c.id === cardParam)) {
      setOwnedIds((prev) => {
        if (prev.has(cardParam)) return prev;
        const next = new Set(prev);
        next.add(cardParam);
        return next;
      });
    }
  }, [searchParams, cards, setOwnedIds]);

  const handleClearAll = () => {
    clearAll();
    setResult(null);
  };

  const handleTrySample = () => {
    const validIds = new Set(cards.map((c) => c.id));
    const sample = SAMPLE_OWNED_CARD_IDS.filter((id) => validIds.has(id));
    setOwnedIds((prev) => {
      const next = new Set(prev);
      sample.forEach((id) => next.add(id));
      return next;
    });
    track('sample_cards_used', { count: sample.length });
  };

  const handleEvaluate = () => {
    const num = parseFloat(amount);
    if (!num || num <= 0 || !category) return;
    setResult(evaluate(num, category, ownedIds, cards, merchantId || undefined, preferences));
  };

  // Re-run evaluation automatically when preferences change while a result is visible.
  useEffect(() => {
    if (!result) return;
    const num = parseFloat(amount);
    if (!num || num <= 0 || !category) return;
    setResult(evaluate(num, category, ownedIds, cards, merchantId || undefined, preferences));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preferences]);

  const isValid = parseFloat(amount) > 0 && category !== '';
  const amountNum = parseFloat(amount) || 0;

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
            The right card, every time.
          </h1>
          <p className="text-muted-foreground mt-2 text-sm sm:text-base leading-relaxed max-w-lg">
            Compare the cards you already hold and instantly see which one gives you the best return on this purchase.
          </p>
        </motion.div>

        <ol className="flex items-center gap-4 mb-8" aria-label="Spend Optimizer steps">
          {(['cards', 'evaluate'] as const).map((s, i) => (
            <li key={s}>
              <button
                onClick={() => setStep(s)}
                aria-current={step === s ? 'step' : undefined}
                aria-label={`Step ${i + 1}: ${s === 'cards' ? 'Select cards' : 'Evaluate'}`}
                className="flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 rounded-lg"
              >
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-mono font-semibold transition-all duration-200 ${
                  step === s
                    ? 'bg-foreground text-background'
                    : 'bg-secondary text-muted-foreground group-hover:bg-accent'
                }`}>
                  {i + 1}
                </span>
                <span className={`text-sm font-medium transition-colors duration-200 hidden sm:inline ${
                  step === s ? 'text-foreground' : 'text-muted-foreground'
                }`}>
                  {s === 'cards' ? 'Select Cards' : 'Evaluate'}
                </span>
              </button>
            </li>
          ))}
          {cardsLoading && (
            <li className="flex items-center gap-1.5 text-[11px] text-muted-foreground ml-1" role="status" aria-live="polite">
              <Loader2 aria-hidden className="w-3 h-3 animate-spin" />
              Syncing latest card data…
            </li>
          )}
          {step === 'evaluate' && (
            <li className="ml-auto">
              <button
                onClick={() => setStep('cards')}
                className="premium-btn-outline px-3 py-1.5 text-xs"
              >
                <ArrowLeftRight aria-hidden className="w-3.5 h-3.5" />
                Change selected cards
              </button>
            </li>
          )}
        </ol>

        <AnimatePresence mode="wait">
          {step === 'cards' ? (
            <motion.div
              key="cards"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="max-w-2xl"
            >
              {/* Onboarding hint — explains why owned-card selection matters */}
              {ownedIds.size === 0 && !cardsLoading && (
                <div className="mb-4 rounded-xl border border-border bg-secondary/40 p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <Lightbulb className="w-4 h-4 mt-0.5 flex-shrink-0 text-foreground" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground mb-1">
                        Why pick the cards you own?
                      </p>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        SpendSmart only ranks cards in your wallet — so the winner is something you can actually swipe. Your selection stays in this browser; no sign-up needed.
                      </p>
                      <button
                        onClick={handleTrySample}
                        className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-foreground hover:gap-2 transition-all"
                      >
                        <Wand2 className="w-3.5 h-3.5" />
                        Try with sample cards
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="premium-card-elevated p-5 sm:p-7">
                <SpendCardSelector selectedIds={ownedIds} onToggle={handleToggleCard} onClearAll={handleClearAll} />
                <button
                  onClick={() => setStep('evaluate')}
                  disabled={ownedIds.size === 0}
                  className="premium-btn w-full mt-6 py-3.5"
                >
                  Continue with {ownedIds.size} card{ownedIds.size !== 1 ? 's' : ''}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="evaluate"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {/* Desktop: split layout. Mobile: stacked */}
              <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 lg:items-start">
                {/* Input panel */}
                <div className="w-full lg:w-[420px] lg:flex-shrink-0">
                  <div className="premium-card-elevated p-5 sm:p-7">
                    {/* Amount */}
                    <div className="mb-6">
                      <label htmlFor="spend-amount" className="section-label mb-3 block">Amount</label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-mono text-lg z-10 pointer-events-none" aria-hidden>₹</span>
                        <input
                          id="spend-amount"
                          type="text"
                          inputMode="numeric"
                          aria-label="Spend amount in rupees"
                          value={amount ? Number(amount).toLocaleString('en-IN') : ''}
                          onChange={(e) => {
                            const raw = e.target.value.replace(/[^0-9]/g, '');
                            setAmount(raw);
                            setResult(null);
                          }}
                          placeholder="0"
                          className="w-full bg-secondary/40 border border-border rounded-xl pl-10 pr-4 py-3.5 text-foreground text-2xl font-mono font-semibold placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring/30 transition-all duration-200"
                        />
                      </div>
                      {/* Presets */}
                      <div className="flex flex-wrap gap-2 mt-3">
                        {amountPresets.map(preset => (
                          <button
                            key={preset}
                            onClick={() => { setAmount(String(preset)); setResult(null); }}
                            className={`px-3.5 py-2 rounded-lg text-xs font-mono font-medium transition-all duration-150 ${
                              amount === String(preset)
                                ? 'bg-foreground text-background'
                                : 'bg-secondary text-muted-foreground hover:text-foreground hover:bg-accent'
                            }`}
                          >
                            ₹{preset.toLocaleString('en-IN')}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Category */}
                    <fieldset className="mb-6">
                      <legend className="section-label mb-3 block">Category</legend>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" role="radiogroup" aria-label="Spend category">
                        {categories.map((cat) => (
                          <button
                            key={cat}
                            onClick={() => { setCategory(cat); setMerchantId(''); setResult(null); }}
                            role="radio"
                            aria-checked={category === cat}
                            className={`px-3 py-3.5 sm:py-2.5 rounded-xl text-sm sm:text-xs font-medium transition-all duration-150 text-left min-h-[48px] sm:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 ${
                              category === cat
                                ? 'bg-foreground text-background'
                                : 'bg-secondary text-muted-foreground hover:text-foreground hover:bg-accent'
                            }`}
                          >
                            {categoryLabels[cat]}
                          </button>
                        ))}
                      </div>
                    </fieldset>

                    {/* Merchant / App (optional) */}
                    {category && (
                      <div className="mb-6">
                        <label htmlFor="spend-merchant" className="section-label mb-3 block">
                          Merchant / App <span className="text-muted-foreground font-normal normal-case tracking-normal">— optional</span>
                        </label>
                        <select
                          id="spend-merchant"
                          value={merchantId}
                          onChange={(e) => { setMerchantId(e.target.value); setResult(null); }}
                          className="w-full bg-secondary/40 border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring/30 transition-all duration-200"
                        >
                          <option value="">No specific merchant</option>
                          {eligibleMerchants.map((m) => (
                            <option key={m.merchantId} value={m.merchantId}>
                              {m.displayName}
                            </option>
                          ))}
                        </select>
                        <p className="mt-2 text-[11px] text-muted-foreground leading-relaxed flex items-start gap-1.5">
                          <Info aria-hidden className="w-3 h-3 mt-0.5 flex-shrink-0" />
                          <span>Merchant rewards can vary by MCC, payment path, wallet/voucher use, issuer exclusions, and caps. SpendSmart applies merchant-specific rules only when verified.</span>
                        </p>
                      </div>
                    )}


                    <button
                      onClick={handleEvaluate}
                      disabled={!isValid}
                      aria-disabled={!isValid}
                      className="premium-btn w-full py-3.5 hidden md:inline-flex disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Sparkles aria-hidden className="w-4 h-4" />
                      Reveal best card
                    </button>
                    {!isValid && (
                      <p className="mt-2 text-xs text-muted-foreground hidden md:block" aria-live="polite">
                        Enter an amount and pick a category to continue.
                      </p>
                    )}
                  </div>
                </div>

                {/* Results panel */}
                <div className="flex-1 min-w-0" aria-live="polite" aria-atomic="false">
                  <AnimatePresence mode="wait">
                    {result ? (
                      <motion.div
                        key={`${amount}-${category}`}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.3, delay: 0.05 }}
                        className="lg:sticky lg:top-20"
                      >
                        <SpendResultPanel result={result} amount={amountNum} category={category || undefined} />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="empty"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="premium-card p-8 sm:p-12 text-center hidden md:block"
                      >
                        <p className="text-muted-foreground text-sm">
                          Enter a transaction amount and category, then click "Reveal best card" to see your results.
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Mobile sticky CTA */}
              <div
                className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)] bg-background/90 backdrop-blur border-t border-border"
                role="region"
                aria-label="Reveal best card"
              >
                <button
                  onClick={handleEvaluate}
                  disabled={!isValid}
                  aria-disabled={!isValid}
                  className="premium-btn w-full py-3.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Sparkles aria-hidden className="w-4 h-4" />
                  {isValid ? 'Reveal best card' : 'Enter amount & category'}
                </button>
              </div>
              {/* Spacer to prevent the sticky CTA from covering the last result row */}
              <div className="h-24 md:hidden" aria-hidden />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <FeedbackButton variant="floating" surface="spend_flow" />
    </div>
  );
};

export default SpendFlow;
