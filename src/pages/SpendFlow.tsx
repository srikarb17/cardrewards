import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { categories, categoryLabels, Category } from '@/data/cards';
import { merchants, merchantsForCategory } from '@/data/merchants';
import { evaluate, EngineOutput } from '@/lib/rewardEngine';
import SpendResultPanel from '@/components/SpendResultPanel';
import SpendCardSelector from '@/components/SpendCardSelector';
import { ArrowRight, Sparkles, ArrowLeft, Loader2, ArrowLeftRight, Lightbulb, Wand2, Info, Plus, Check, Search, AlertTriangle, ShieldCheck, TrendingUp } from 'lucide-react';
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
import { computeUpgradeSuggestions, type UpgradeSuggestion } from '@/lib/upgradeSuggestions';
import { currentCycleKey, getMonthlyTotal, loadSpendLog, setMonthlyTotal, type SpendLogEntry } from '@/lib/spendLog';
import { cardsWithMonthlyTier, monthlySpendByCard, tierProgress } from '@/lib/monthlyProgress';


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
  // Cards-first flow: users pick their cards, then evaluate a spend.
  const [step, setStep] = useState<'cards' | 'evaluate'>('cards');
  const [preferences, setPreferences] = useState<PreferencesMap>(() => loadPreferences());
  const { cards, loading: cardsLoading } = useMergedCards();
  const { ownedIds, toggle: toggleCard, clearAll, setOwnedIds } = useOwnedCards(cards, cardsLoading);

  // Optional monthly spend totals. Only cards with a progressive monthly threshold
  // (for example Axis Magnus above ₹1,50,000) need this, so we ask for nothing else.
  const [spendEntries, setSpendEntries] = useState<SpendLogEntry[]>(() => loadSpendLog());
  const cycleKey = useMemo(() => currentCycleKey(), []);
  const monthlySpend = useMemo(
    () => monthlySpendByCard(spendEntries, cycleKey),
    [spendEntries, cycleKey],
  );
  const tierCards = useMemo(
    () => cardsWithMonthlyTier(cards, ownedIds),
    [cards, ownedIds],
  );
  const [tierDrafts, setTierDrafts] = useState<Record<string, string>>({});
  const saveMonthlyTotal = (cardId: string, amount: number) => {
    setSpendEntries(setMonthlyTotal(cardId, amount, cycleKey));
    setTierDrafts((d) => ({ ...d, [cardId]: amount > 0 ? String(Math.round(amount)) : '' }));
    void track('monthly_total_set', {
      card_id: cardId,
      amount_bucket:
        amount <= 0 ? '0' : amount < 25000 ? '<25k' : amount < 100000 ? '25k-1L' : amount < 150000 ? '1L-1.5L' : '1.5L+',
    });
  };


  // Returning users with a saved wallet skip straight to the evaluate step.
  // Runs once, after cards finish loading and owned IDs have been pruned.
  const autoJumpedRef = useRef(false);
  useEffect(() => {
    if (cardsLoading || autoJumpedRef.current) return;
    autoJumpedRef.current = true;
    if (ownedIds.size > 0) setStep('evaluate');
  }, [cardsLoading, ownedIds]);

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
    description: 'Pick the cards in your wallet, then enter a spend. SpendSmart ranks your cards and suggests unowned cards that would earn more.',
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

  const runEvaluation = (num: number, cat: Category) => {
    setResult(
      evaluate(num, cat, ownedIds, cards, merchantId || undefined, preferences, monthlySpend),
    );
  };

  const handleEvaluate = () => {
    const num = parseFloat(amount);
    if (!num || num <= 0 || !category) return;
    runEvaluation(num, category);
  };

  // Re-run evaluation automatically when preferences change while a result is visible.
  useEffect(() => {
    if (!result) return;
    const num = parseFloat(amount);
    if (!num || num <= 0 || !category) return;
    runEvaluation(num, category);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preferences]);

  // Re-run when the user updates a monthly spend total while viewing a result.
  useEffect(() => {
    if (!result) return;
    const num = parseFloat(amount);
    if (!num || num <= 0 || !category) return;
    runEvaluation(num, category);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthlySpend]);

  // Re-run automatically when the owned set changes while viewing a result.
  useEffect(() => {
    if (!result) return;
    const num = parseFloat(amount);
    if (!num || num <= 0 || !category) return;
    runEvaluation(num, category);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownedIds]);

  const isValid = parseFloat(amount) > 0 && category !== '';
  const amountNum = parseFloat(amount) || 0;
  const hasOwned = ownedIds.size > 0;

  // Compute upgrade suggestions: unowned cards that beat the user's best owned reward.
  const bestOwnedReward = useMemo(() => {
    if (!result) return 0;
    const best = result.allOwned.find((r) => !r.excluded);
    return best?.rewardValue ?? 0;
  }, [result]);

  const suggestions = useMemo<UpgradeSuggestion[]>(() => {
    if (!result || !category || amountNum <= 0) return [];
    return computeUpgradeSuggestions(
      amountNum,
      category,
      ownedIds,
      cards,
      bestOwnedReward,
      merchantId || undefined,
      preferences,
      3,
    );
  }, [result, category, amountNum, ownedIds, cards, bestOwnedReward, merchantId, preferences]);

  // Fire analytics once per suggestion set render.
  const lastSuggestionKeyRef = useRef<string>('');
  useEffect(() => {
    if (!result || suggestions.length === 0 || !category) return;
    const key = `${category}|${amountNum}|${suggestions.map((s) => s.result.card.id).join(',')}`;
    if (lastSuggestionKeyRef.current === key) return;
    lastSuggestionKeyRef.current = key;
    track('upgrade_suggestion_shown', {
      category,
      count: suggestions.length,
      top_suggestion_id: suggestions[0].result.card.id,
    });
  }, [suggestions, result, category, amountNum]);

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
            Pick the cards in your wallet, then enter a spend. SpendSmart ranks your cards and flags upgrades you do not yet own.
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
                  {s === 'cards' ? (hasOwned ? 'Your cards' : 'Add cards') : 'Evaluate'}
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
                        Start with the cards you own.
                      </p>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Tell us which cards are in your wallet. SpendSmart then ranks them for every spend, so the winner is one you can actually swipe. Your selection stays in this browser, no sign-up needed.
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
                  aria-disabled={ownedIds.size === 0}
                  className="premium-btn w-full mt-6 py-3.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {ownedIds.size === 0
                    ? 'Select at least one card to continue'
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
                          No cards selected yet. Add at least one card so SpendSmart can rank your wallet for this spend.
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
                                    onClick={() => { setCategory(cat); setMerchantId(''); setResult(null); }}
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
                          <span>Merchant rewards can vary by MCC, payment path, wallet or voucher use, issuer exclusions, and caps. SpendSmart applies merchant-specific rules only when verified.</span>
                        </p>
                      </div>
                    )}


                    <button
                      onClick={handleEvaluate}
                      disabled={!isValid || !hasOwned}
                      aria-disabled={!isValid || !hasOwned}
                      className="premium-btn w-full py-3.5 hidden md:inline-flex disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Sparkles aria-hidden className="w-4 h-4" />
                      Reveal best card
                    </button>
                    {(!isValid || !hasOwned) && (
                      <p className="mt-2 text-xs text-muted-foreground hidden md:block" aria-live="polite">
                        {!hasOwned
                          ? 'Add at least one card to continue.'
                          : 'Enter an amount and pick a category to continue.'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Results panel */}
                <div className="flex-1 min-w-0 space-y-5" aria-live="polite" aria-atomic="false">
                  <AnimatePresence mode="wait">
                    {result ? (
                      <motion.div
                        key={`owned-${amount}-${category}`}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.3, delay: 0.05 }}
                      >
                        <SpendResultPanel result={result} amount={amountNum} category={category || undefined} />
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
                            : 'Add at least one card, then enter a spend to see your best pick.'}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Upgrade suggestions or positive confirmation */}
                  {result && result.allOwned.some((r) => !r.excluded) && (
                    suggestions.length > 0 ? (
                      <UpgradeSuggestionsPanel
                        suggestions={suggestions}
                        category={category || undefined}
                        onOwn={handleToggleCard}
                      />
                    ) : (
                      <div className="premium-card p-4 sm:p-5 flex items-start gap-3">
                        <ShieldCheck className="w-4 h-4 mt-0.5 text-emerald flex-shrink-0" />
                        <p className="text-xs text-foreground/80 leading-relaxed">
                          You're already using the best card in our database for this spend.
                        </p>
                      </div>
                    )
                  )}

                  {/* Monthly total, asked only for cards where it changes the answer. */}
                  {tierCards.length > 0 && (
                    <div className="premium-card p-4 sm:p-5 space-y-3">
                      <div className="flex items-start gap-3">
                        <TrendingUp className="w-4 h-4 mt-0.5 text-foreground flex-shrink-0" />
                        <p className="text-xs text-foreground/80 leading-relaxed">
                          {tierCards.length === 1
                            ? `${tierCards[0].name} pays a higher rate after a monthly spend threshold. Tell us your total spend this month on it and the result above adjusts.`
                            : 'Some of your cards pay a higher rate after a monthly spend threshold. Tell us your total spend this month and the result above adjusts.'}
                        </p>
                      </div>
                      {tierCards.map((card) => {
                        const saved = getMonthlyTotal(spendEntries, card.id, cycleKey);
                        const spent = monthlySpend[card.id] ?? 0;
                        const progress = tierProgress(card, spent);
                        const draft = tierDrafts[card.id] ?? (saved > 0 ? String(Math.round(saved)) : '');
                        return (
                          <div key={card.id} className="space-y-1.5">
                            <label htmlFor={`spend-total-${card.id}`} className="text-xs text-muted-foreground">
                              Spent this month on {card.name}
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                id={`spend-total-${card.id}`}
                                type="number"
                                inputMode="decimal"
                                min={0}
                                placeholder="₹ total"
                                value={draft}
                                onChange={(e) => setTierDrafts((d) => ({ ...d, [card.id]: e.target.value }))}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') saveMonthlyTotal(card.id, Number(draft) || 0);
                                }}
                                className="h-10 w-36 px-3 rounded-lg border border-border bg-background text-sm"
                              />
                              <button
                                type="button"
                                onClick={() => saveMonthlyTotal(card.id, Number(draft) || 0)}
                                disabled={Number(draft) === saved}
                                className="h-10 px-4 rounded-lg bg-foreground text-background text-sm font-medium disabled:opacity-40"
                              >
                                Save
                              </button>
                            </div>
                            {progress && (
                              <p className="text-[11px] text-muted-foreground">
                                {progress.crossed
                                  ? `Past ₹${progress.threshold.toLocaleString('en-IN')} this month, so this spend is valued at the accelerated rate.`
                                  : `₹${progress.remaining.toLocaleString('en-IN')} more this month before the accelerated rate above ₹${progress.threshold.toLocaleString('en-IN')} applies.`}
                              </p>
                            )}
                          </div>
                        );
                      })}
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        We cannot see your bank statement, so this is only the total you enter here. It is
                        saved on this device and reused on the Monthly Progress page.
                      </p>
                    </div>
                  )}

                  {result && result.allOwned.some((r) => !r.excluded) && (
                    <p className="text-xs text-muted-foreground">
                      See cap and milestone progress for these cards on{' '}
                      <Link to="/tracker" className="text-foreground underline underline-offset-2">
                        Monthly Progress
                      </Link>
                      . One total per card, no transaction logging needed.
                    </p>
                  )}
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
                  disabled={!isValid || !hasOwned}
                  aria-disabled={!isValid || !hasOwned}
                  className="premium-btn w-full py-3.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Sparkles aria-hidden className="w-4 h-4" />
                  {!hasOwned
                    ? 'Add a card first'
                    : isValid
                      ? 'Reveal best card'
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

// ─── Upgrade suggestions panel ─────────────────────────────────────────────
const UpgradeSuggestionsPanel = ({
  suggestions,
  category,
  onOwn,
}: {
  suggestions: UpgradeSuggestion[];
  category?: string;
  onOwn: (id: string) => void;
}) => {
  const isWholesale = category === 'wholesale';
  return (
    <section aria-label="Upgrade suggestions" className="space-y-3">
      <div className="flex items-baseline justify-between px-1">
        <div className="flex items-center gap-2">
          <TrendingUp aria-hidden className="w-3.5 h-3.5 text-emerald" />
          <h3 className="section-label">Cards you don't own that would earn more</h3>
        </div>
        <span className="text-[10px] text-muted-foreground/70">
          {suggestions.length} card{suggestions.length === 1 ? '' : 's'}
        </span>
      </div>
      <div className="space-y-2">
        {suggestions.map((s) => {
          const { card, rewardValue, breakdown } = s.result;
          const showVerified = isWholesale && card.wholesaleVerified;
          const showUnverified = isWholesale && !card.wholesaleVerified;
          return (
            <div key={card.id} className="premium-card p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-sm text-foreground truncate">{card.name}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{card.issuer} · {card.type}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className="block font-mono font-semibold text-base tabular-nums text-foreground">
                    ₹{rewardValue.toLocaleString('en-IN')}
                  </span>
                  <span className="block text-[10px] font-medium text-emerald mt-0.5 tabular-nums">
                    +₹{Math.round(s.delta).toLocaleString('en-IN')} vs your best
                  </span>
                </div>
              </div>
              {breakdown.baseExplanation && (
                <p className="mt-2 text-[11px] text-muted-foreground leading-relaxed">
                  {breakdown.baseExplanation}
                </p>
              )}
              {showVerified && (
                <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-emerald/10 text-emerald text-[10px] font-medium">
                  <ShieldCheck className="w-3 h-3" />
                  Verified: earns base rate on wholesale (MCC 5300)
                </div>
              )}
              {showUnverified && (
                <div className="mt-2 inline-flex items-start gap-1.5 px-2 py-1 rounded-md bg-[hsl(var(--reward-gold))]/10 text-[hsl(var(--reward-gold))] text-[10px] font-medium">
                  <AlertTriangle className="w-3 h-3 mt-0.5" />
                  <span>Wholesale (MCC 5300) treatment unverified. Confirm with the issuer.</span>
                </div>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <OwnToggle owned={false} onClick={() => onOwn(card.id)} />
                <Link
                  to={`/cards/${card.id}`}
                  className="text-[11px] text-muted-foreground hover:text-foreground underline underline-offset-2 self-center"
                >
                  View card details
                </Link>
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-[10px] text-muted-foreground/70 leading-relaxed px-1">
        Estimates use issuer-published rates. Actual reward varies by MCC, monthly cap, billing cycle, and exclusions. Confirm with the issuer before a large purchase.
      </p>
    </section>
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
