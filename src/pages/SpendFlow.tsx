import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { categories, categoryLabels, Category } from '@/data/cards';
import { merchants, merchantsForCategory } from '@/data/merchants';
import { evaluate, EngineOutput, CardResult } from '@/lib/rewardEngine';
import SpendResultPanel from '@/components/SpendResultPanel';
import SpendCardSelector from '@/components/SpendCardSelector';
import { ArrowRight, Sparkles, ArrowLeft, Loader2, ArrowLeftRight, Lightbulb, Wand2, Info, Trophy, Plus, Check, Search, AlertTriangle } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMergedCards } from '@/hooks/useCardOverrides';
import CardDataBanner from '@/components/CardDataBanner';
import { useOwnedCards } from '@/hooks/useOwnedCards';
import { useSeo } from '@/hooks/useSeo';
import { SAMPLE_OWNED_CARD_IDS } from '@/data/sampleCards';
import { track } from '@/lib/analytics';
import FeedbackButton from '@/components/FeedbackButton';
import { loadPreferences, hydratePreferencesFromRemote, type PreferencesMap } from '@/lib/userPreferences';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { searchSpend, type SpendSearchMatch } from '@/lib/spendSearch';


const amountPresets = [500, 2000, 5000, 10000];

// Grouped category layout for the picker. Each category also has a
// short example line to make the grid scannable at a glance.
const categoryGroups: { heading: string; items: Category[] }[] = [
  { heading: 'Shopping', items: ['online', 'fashion', 'electronics', 'departmental_stores'] },
  { heading: 'Food & Grocery', items: ['groceries', 'dining'] },
  { heading: 'Travel', items: ['travel', 'fuel'] },
  { heading: 'Bills & Payments', items: ['utilities', 'telecom', 'rent', 'insurance', 'upi', 'government', 'education'] },
  { heading: 'Other', items: ['entertainment', 'pharmacy', 'wholesale', 'international', 'other'] },
];

const categoryExamples: Record<Category, string> = {
  online: 'Amazon, Flipkart',
  fashion: 'Myntra, Ajio, Nykaa',
  electronics: 'Croma, Reliance Digital',
  departmental_stores: 'DMart, Reliance Smart',
  groceries: 'BigBasket, DMart, Zepto',
  dining: 'Swiggy, Zomato, restaurants',
  travel: 'Flights, hotels, Uber',
  fuel: 'HP, IOCL, BPCL pumps',
  utilities: 'Electricity, water, gas',
  telecom: 'Airtel, Jio recharge',
  rent: 'House rent, NoBroker',
  insurance: 'Policy premiums',
  upi: 'QR scan and pay',
  government: 'Taxes, passport',
  education: 'School and college fees',
  entertainment: 'BookMyShow, OTT',
  pharmacy: 'Apollo, Netmeds',
  wholesale: 'Metro, Udaan (MCC 5300)',
  international: 'Overseas swipes, forex',
  other: 'Anything offline',
};



const SpendFlow = () => {
  const [searchParams] = useSearchParams();
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<Category | ''>('');
  const [merchantId, setMerchantId] = useState<string>('');
  const [result, setResult] = useState<EngineOutput | null>(null);
  const [marketTop, setMarketTop] = useState<CardResult[] | null>(null);
  // Value-first flow: evaluate step is first. Users may switch to card selection at any time.
  const [step, setStep] = useState<'evaluate' | 'cards'>('evaluate');
  const [preferences, setPreferences] = useState<PreferencesMap>(() => loadPreferences());
  const { cards, loading: cardsLoading } = useMergedCards();
  const { ownedIds, toggle: toggleCard, clearAll, setOwnedIds } = useOwnedCards(cards, cardsLoading);

  // Search box state: fuzzy match merchants + categories.
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const debouncedQuery = useDebouncedValue(searchQuery, 120);
  const searchMatches = useMemo<SpendSearchMatch[]>(
    () => searchSpend(debouncedQuery, 6),
    [debouncedQuery],
  );
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!searchOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [searchOpen]);

  useEffect(() => {
    setHighlightIdx(0);
  }, [debouncedQuery]);

  const applyMatch = (m: SpendSearchMatch) => {
    setCategory(m.category);
    if (m.kind === 'merchant') {
      setMerchantId(m.merchant.merchantId);
      setSearchQuery(m.merchant.displayName);
    } else {
      setMerchantId('');
      setSearchQuery(categoryLabels[m.category]);
    }
    setResult(null);
    setMarketTop(null);
    setSearchOpen(false);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!searchMatches.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIdx((i) => (i + 1) % searchMatches.length);
      setSearchOpen(true);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx((i) => (i - 1 + searchMatches.length) % searchMatches.length);
      setSearchOpen(true);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      applyMatch(searchMatches[highlightIdx] ?? searchMatches[0]);
    } else if (e.key === 'Escape') {
      setSearchOpen(false);
    }
  };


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

  // Wrap toggle so we can emit card_selected on additions (count only. No card id needed).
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
    title: 'Spend Optimizer. Best card for this purchase | SpendSmart',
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
    setMarketTop(null);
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

  const runEvaluation = (num: number, cat: Category) => {
    if (ownedIds.size === 0) {
      // Value-first: rank ALL cards in India so new users see something useful.
      // Trick: pass every card id as "owned" so the engine returns them all in allOwned.
      const allIds = new Set(cards.filter(c => !c.discontinued && !c.needsLiveMITCFetch).map(c => c.id));
      const out = evaluate(num, cat, allIds, cards, merchantId || undefined, preferences);
      const top = out.allOwned.filter(r => !r.excluded).slice(0, 5);
      setMarketTop(top);
      setResult(null);
      track('market_result_shown', {
        category: cat,
        top_count: top.length,
        top_card_id: top[0]?.card.id ?? null,
      });
    } else {
      setResult(evaluate(num, cat, ownedIds, cards, merchantId || undefined, preferences));
      setMarketTop(null);
    }
  };

  const handleEvaluate = () => {
    const num = parseFloat(amount);
    if (!num || num <= 0 || !category) return;
    runEvaluation(num, category);
  };

  // Re-run evaluation automatically when preferences change while a result is visible.
  useEffect(() => {
    if (!result && !marketTop) return;
    const num = parseFloat(amount);
    if (!num || num <= 0 || !category) return;
    runEvaluation(num, category);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preferences]);

  // When user adds their first card while looking at market top, upgrade the view to owned ranking.
  useEffect(() => {
    if (ownedIds.size > 0 && marketTop) {
      const num = parseFloat(amount);
      if (num > 0 && category) {
        setResult(evaluate(num, category, ownedIds, cards, merchantId || undefined, preferences));
        setMarketTop(null);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownedIds]);

  const isValid = parseFloat(amount) > 0 && category !== '';
  const amountNum = parseFloat(amount) || 0;
  const hasOwned = ownedIds.size > 0;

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
            Enter what you are about to spend. We rank the best cards for it, from your wallet if you have one, or from all cards in India if you do not.
          </p>
        </motion.div>

        <ol className="flex items-center gap-4 mb-8" aria-label="Spend Optimizer steps">
          {(['evaluate', 'cards'] as const).map((s, i) => (
            <li key={s}>
              <button
                onClick={() => setStep(s)}
                aria-current={step === s ? 'step' : undefined}
                aria-label={`Step ${i + 1}: ${s === 'evaluate' ? 'Evaluate' : 'Select cards'}`}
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
                  {s === 'evaluate' ? 'Evaluate' : (hasOwned ? 'Your cards' : 'Add cards')}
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
                {hasOwned ? `Change selected cards (${ownedIds.size})` : 'Add your cards'}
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
              {/* Onboarding hint. Explains why owned-card selection matters */}
              {ownedIds.size === 0 && !cardsLoading && (
                <div className="mb-4 rounded-xl border border-border bg-secondary/40 p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <Lightbulb className="w-4 h-4 mt-0.5 flex-shrink-0 text-foreground" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground mb-1">
                        Why pick the cards you own?
                      </p>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Once you tell us which cards are in your wallet, SpendSmart ranks them for every spend, so the winner is one you can actually swipe. Your selection stays in this browser, no sign-up needed.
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
                  className="premium-btn w-full mt-6 py-3.5"
                >
                  {ownedIds.size === 0
                    ? 'Skip and evaluate a spend'
                    : `Continue with ${ownedIds.size} card${ownedIds.size !== 1 ? 's' : ''}`}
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
                    {!hasOwned && (
                      <div className="mb-5 rounded-xl border border-border bg-secondary/40 p-3.5 flex items-start gap-2.5">
                        <Info className="w-3.5 h-3.5 mt-0.5 text-foreground flex-shrink-0" />
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          No cards selected yet, so we rank the top cards in India for this spend. Tap "I own this" on any result to add it to your wallet.
                        </p>
                      </div>
                    )}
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
                            setMarketTop(null);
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
                            onClick={() => { setAmount(String(preset)); setResult(null); setMarketTop(null); }}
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

                    {/* Search: "What are you spending on?" */}
                    <div className="mb-6" ref={searchBoxRef}>
                      <label htmlFor="spend-search" className="section-label mb-3 block">What are you spending on?</label>
                      <div className="relative">
                        <Search aria-hidden className="card-search-icon" />
                        <input
                          id="spend-search"
                          type="text"
                          role="combobox"
                          aria-expanded={searchOpen && searchMatches.length > 0}
                          aria-controls="spend-search-listbox"
                          aria-autocomplete="list"
                          value={searchQuery}
                          onChange={(e) => { setSearchQuery(e.target.value); setSearchOpen(true); }}
                          onFocus={() => setSearchOpen(true)}
                          onKeyDown={handleSearchKeyDown}
                          placeholder="Try Metro, Swiggy, Amazon, fuel, rent..."
                          className="card-search-input"
                          autoComplete="off"
                        />
                        {searchOpen && searchMatches.length > 0 && (
                          <ul
                            id="spend-search-listbox"
                            role="listbox"
                            className="absolute z-20 mt-1.5 w-full max-h-72 overflow-auto rounded-xl border border-border bg-popover shadow-lg custom-scroll"
                          >
                            {searchMatches.map((m, i) => {
                              const key = m.kind === 'merchant' ? `m:${m.merchant.merchantId}` : `c:${m.category}`;
                              return (
                                <li
                                  key={key}
                                  role="option"
                                  aria-selected={i === highlightIdx}
                                  onMouseDown={(e) => { e.preventDefault(); applyMatch(m); }}
                                  onMouseEnter={() => setHighlightIdx(i)}
                                  className={`px-3.5 py-2.5 cursor-pointer text-sm flex items-center justify-between gap-3 ${
                                    i === highlightIdx ? 'bg-accent text-foreground' : 'text-foreground'
                                  }`}
                                >
                                  <span className="truncate">{m.label}</span>
                                  <span className="text-[11px] text-muted-foreground shrink-0">{m.sublabel}</span>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    </div>

                    {/* Category */}
                    <fieldset className="mb-6">
                      <legend className="section-label mb-3 block">Category</legend>
                      <div className="space-y-4" role="radiogroup" aria-label="Spend category">
                        {categoryGroups.map((group) => (
                          <div key={group.heading}>
                            <div className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground/80 font-semibold mb-2">
                              {group.heading}
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                              {group.items.map((cat) => {
                                const selected = category === cat;
                                return (
                                  <button
                                    key={cat}
                                    onClick={() => { setCategory(cat); setMerchantId(''); setResult(null); setMarketTop(null); }}
                                    role="radio"
                                    aria-checked={selected}
                                    className={`px-3 py-2.5 rounded-xl transition-all duration-150 text-left min-h-[52px] sm:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 ${
                                      selected
                                        ? 'bg-foreground text-background'
                                        : 'bg-secondary text-muted-foreground hover:text-foreground hover:bg-accent'
                                    }`}
                                  >
                                    <div className="text-sm sm:text-xs font-medium leading-tight">{categoryLabels[cat]}</div>
                                    <div className={`hidden sm:block mt-0.5 text-[10px] leading-tight truncate ${
                                      selected ? 'text-background/70' : 'text-muted-foreground/70'
                                    }`}>
                                      {categoryExamples[cat]}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </fieldset>

                    {category === 'wholesale' && (
                      <div className="mb-6 rounded-xl border border-[hsl(var(--reward-gold))]/30 bg-[hsl(var(--reward-gold))]/5 p-3.5 flex items-start gap-2.5">
                        <AlertTriangle aria-hidden className="w-4 h-4 mt-0.5 text-[hsl(var(--reward-gold))] flex-shrink-0" />
                        <p className="text-[11px] text-foreground/80 leading-relaxed">
                          Many issuers exclude or cap wholesale (MCC 5300) spends, while some earn only the base rate. SpendSmart marks verified cards with a badge in the results.
                        </p>
                      </div>
                    )}



                    {/* Merchant / App (optional) */}
                    {category && (
                      <div className="mb-6">
                        <label htmlFor="spend-merchant" className="section-label mb-3 block">
                          Merchant / App <span className="text-muted-foreground font-normal normal-case tracking-normal">(optional)</span>
                        </label>
                        <select
                          id="spend-merchant"
                          value={merchantId}
                          onChange={(e) => { setMerchantId(e.target.value); setResult(null); setMarketTop(null); }}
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
                          <span>Merchant rewards can vary by MCC, payment path, wallet or voucher use, issuer exclusions, and caps. SpendSmart applies merchant-specific rules only when verified.</span>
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
                      {hasOwned ? 'Reveal best card' : 'Show top cards in India'}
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
                        key={`owned-${amount}-${category}`}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.3, delay: 0.05 }}
                        className="lg:sticky lg:top-20"
                      >
                        <SpendResultPanel result={result} amount={amountNum} category={category || undefined} />
                      </motion.div>
                    ) : marketTop ? (
                      <motion.div
                        key={`market-${amount}-${category}`}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.3, delay: 0.05 }}
                        className="lg:sticky lg:top-20"
                      >
                        <MarketTopPanel
                          results={marketTop}
                          amount={amountNum}
                          category={category || undefined}
                          ownedIds={ownedIds}
                          onOwn={handleToggleCard}
                        />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="empty"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="premium-card p-5 sm:p-12 text-center"
                      >
                        <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">
                          {hasOwned
                            ? 'Enter a transaction amount and category, then tap the button to see the best card from your wallet.'
                            : 'Enter a transaction amount and category to see the top cards in India for this spend.'}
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
                  {isValid
                    ? (hasOwned ? 'Reveal best card' : 'Show top cards in India')
                    : 'Enter amount & category'}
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

// ─── Market top 5 panel (shown when user has zero owned cards) ─────────────
const MarketTopPanel = ({
  results,
  amount,
  category,
  ownedIds,
  onOwn,
}: {
  results: CardResult[];
  amount: number;
  category?: string;
  ownedIds: Set<string>;
  onOwn: (id: string) => void;
}) => {
  const best = results[0];
  const rest = results.slice(1);
  return (
    <div className="space-y-5">
      <div className="premium-card-elevated p-5 sm:p-7 space-y-4">
        <div>
          <p className="section-label mb-2">Top cards in India for this spend</p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Ranked across all Indian credit cards in our database for {category ? `a ${category} spend` : 'this spend'} of ₹{amount.toLocaleString('en-IN')}. Tap "I own this" on any card to add it to your wallet and switch to a personal ranking.
          </p>
        </div>

        {best && (
          <div className="pt-2 border-t border-border">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wide text-emerald font-medium mb-1 inline-flex items-center gap-1.5">
                  <Trophy className="w-3 h-3" /> Best in India
                </p>
                <h2 className="font-display text-xl sm:text-2xl text-foreground tracking-tight truncate">
                  {best.card.name}
                </h2>
                <p className="text-xs text-muted-foreground mt-1">{best.card.issuer} · {best.card.type}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <span className="block font-mono font-bold text-2xl sm:text-3xl text-emerald tabular-nums">
                  ₹{best.rewardValue.toLocaleString('en-IN')}
                </span>
                <p className="text-[11px] text-muted-foreground mt-0.5">estimated reward</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-foreground/80 leading-relaxed bg-secondary/40 rounded-xl p-3">
              {best.breakdown.baseExplanation}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <OwnToggle owned={ownedIds.has(best.card.id)} onClick={() => onOwn(best.card.id)} />
              <Link
                to={`/cards/${best.card.id}`}
                className="premium-btn-outline px-3 py-2 text-xs"
              >
                View card details
              </Link>
            </div>
          </div>
        )}
      </div>

      {rest.length > 0 && (
        <div>
          <div className="flex items-baseline justify-between mb-3 px-1">
            <p className="section-label">Next best cards in India</p>
            <span className="text-[10px] text-muted-foreground/70">{rest.length} card{rest.length === 1 ? '' : 's'}</span>
          </div>
          <div className="space-y-2">
            {rest.map((r, i) => (
              <div key={r.card.id} className="premium-card p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-secondary text-muted-foreground flex items-center justify-center text-xs font-bold font-mono flex-shrink-0">
                    {i + 2}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="font-medium text-sm text-foreground truncate">{r.card.name}</p>
                      <span className="font-mono font-semibold text-base tabular-nums text-foreground flex-shrink-0">
                        ₹{r.rewardValue.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{r.card.issuer} · {r.card.type}</p>
                    <p className="mt-2 text-[11px] text-muted-foreground leading-relaxed">{r.breakdown.baseExplanation}</p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <OwnToggle owned={ownedIds.has(r.card.id)} onClick={() => onOwn(r.card.id)} />
                      <Link to={`/cards/${r.card.id}`} className="text-[11px] text-muted-foreground hover:text-foreground underline underline-offset-2 self-center">
                        Details
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-[10px] text-muted-foreground/70 leading-relaxed px-1">
        Estimates use issuer-published rates. Actual reward varies by MCC, monthly cap, billing cycle, and exclusions. Confirm with the issuer before a large purchase.
      </p>
    </div>
  );
};

const OwnToggle = ({ owned, onClick }: { owned: boolean; onClick: () => void }) => (
  <button
    onClick={onClick}
    aria-pressed={owned}
    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all duration-150 ${
      owned
        ? 'bg-emerald/10 text-emerald hover:bg-emerald/15'
        : 'bg-foreground text-background hover:opacity-90'
    }`}
  >
    {owned ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
    {owned ? 'In your wallet' : 'I own this'}
  </button>
);

export default SpendFlow;
