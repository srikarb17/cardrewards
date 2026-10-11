import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { categories, categoryLabels, Category } from '@/data/cards';
import { merchants, merchantsForCategory, isPreferredPartnerMerchant } from '@/data/merchants';
import { evaluate, EngineOutput } from '@/lib/rewardEngine';
import SpendResultPanel from '@/components/SpendResultPanel';
import SpendCardSelector from '@/components/SpendCardSelector';
import {
  Sparkles, Loader2, Lightbulb, Wand2, Info, Plus, Check, Search, AlertTriangle,
  ShieldCheck, TrendingUp, ChevronDown, X, Wallet,
} from 'lucide-react';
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
import { cardsWithMonthlyTier, tierProgress } from '@/lib/monthlyProgress';
import { effectiveOwnedIds, canEvaluate, parseMonthlyTotals, pruneContextDrafts } from '@/lib/spendFlow';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';


const amountPresets = [500, 2000, 5000, 10000];

// Grouped category layout for the browse fallback. Each category also has a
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
  // Cards like SBI Cashback pay a flat online rate regardless of purchase type,
  // so once a category is picked we ask whether the spend is online. Default is
  // in-store (the chosen category is used as-is); choosing Online evaluates the
  // spend under the 'online' category instead.
  const [spendOnline, setSpendOnline] = useState(false);
  const [partnerChannel, setPartnerChannel] = useState<'card_online' | 'upi' | 'other'>('card_online');
  // Session-only Flipkart Plus status for Flipkart Axis SuperElite. Never saved.
  const [flipkartPlus, setFlipkartPlus] = useState<'unknown' | 'plus' | 'non_plus'>('unknown');
  const [merchantId, setMerchantId] = useState<string>('');
  const [preferences, setPreferences] = useState<PreferencesMap>(() => loadPreferences());
  const { cards, loading: cardsLoading } = useMergedCards();
  const { ownedIds, toggle: toggleCard, clearAll, setOwnedIds } = useOwnedCards(cards, cardsLoading);

  // Answer-first: rank the full catalog by default. "Only show cards I own"
  // narrows the same result to the saved wallet. Nothing blocks the answer.
  const [walletOnly, setWalletOnly] = useState(() => ownedIds.size > 0);
  const [walletSheetOpen, setWalletSheetOpen] = useState(false);
  const isWalletScope = walletOnly && ownedIds.size > 0;

  // The category tile grid is a fallback behind "Browse categories".
  const [browseOpen, setBrowseOpen] = useState(false);

  // Instant evaluation: the answer appears as soon as an amount and a category
  // exist. The amount is debounced so typing stays smooth.
  const debouncedAmount = useDebouncedValue(amount, 250);
  const amountNum = parseFloat(debouncedAmount) || 0;

  const allCardIds = useMemo(() => cards.map((c) => c.id), [cards]);
  const scopeIds = useMemo(
    () => effectiveOwnedIds(ownedIds, allCardIds, walletOnly),
    [ownedIds, allCardIds, walletOnly],
  );

  // One-off, unsaved context input for cards with a progressive monthly
  // threshold (for example Axis Magnus above ₹1,50,000). Nothing here is
  // stored or tracked: it applies to the current calculation only.
  const tierCards = useMemo(() => cardsWithMonthlyTier(cards, scopeIds), [cards, scopeIds]);
  const [tierDrafts, setTierDrafts] = useState<Record<string, string>>({});
  const [tierOpen, setTierOpen] = useState(false);
  const monthlySpend = useMemo(() => parseMonthlyTotals(tierDrafts), [tierDrafts]);
  // Session-only: drop amounts for cards that left scope (removed / unrelated).
  useEffect(() => {
    const ids = new Set(tierCards.map((c) => c.id));
    setTierDrafts((d) => pruneContextDrafts(d, ids));
  }, [tierCards]);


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

  // Deep link ?card=<id> adds that card to the wallet and switches to wallet scope.
  useEffect(() => {
    const cardParam = searchParams.get('card');
    if (cardParam && cards.some((c) => c.id === cardParam)) {
      setOwnedIds((prev) => {
        if (prev.has(cardParam)) return prev;
        const next = new Set(prev);
        next.add(cardParam);
        return next;
      });
      setWalletOnly(true);
    }
  }, [searchParams, cards, setOwnedIds]);

  // Deep link ?category=<id> from category landing pages pre-fills the
  // category so results appear as soon as an amount is entered.
  useEffect(() => {
    const categoryParam = searchParams.get('category');
    if (categoryParam && (categories as readonly string[]).includes(categoryParam)) {
      setCategory(categoryParam as Category);
      setSearchQuery((prev) => (prev.trim() === '' ? categoryLabels[categoryParam as Category] : prev));
    }
  }, [searchParams]);

  const handleClearAll = () => {
    clearAll();
  };

  const handleTrySample = () => {
    const validIds = new Set(cards.map((c) => c.id));
    const sample = SAMPLE_OWNED_CARD_IDS.filter((id) => validIds.has(id));
    setOwnedIds((prev) => {
      const next = new Set(prev);
      sample.forEach((id) => next.add(id));
      return next;
    });
    setWalletOnly(true);
    track('sample_cards_used', { count: sample.length });
  };

  // Reset the online/in-store choice whenever the purchase type changes.
  useEffect(() => {
    setSpendOnline(false);
  }, [category]);

  // When the user says the spend is online, evaluate under the 'online'
  // category so flat-online-rate cards (e.g. SBI Cashback 5%) rank correctly.
  // Preferred-partner merchants (District, Zomato, Blinkit) are app/website only:
  // the choice that matters is card vs UPI, not online vs in-store.
  const isPartner = isPreferredPartnerMerchant(merchantId);
  const effectiveCategory: Category | '' =
    category !== '' && category !== 'online' && spendOnline && !isPartner ? 'online' : category;
  // Session-only, never saved: feeds the payment channel for this calculation.
  const isFlipkart = merchantId === 'flipkart';
  const evalPreferences = useMemo<PreferencesMap>(() => {
    let out = preferences;
    if (isPartner) {
      const channel = partnerChannel === 'card_online' ? 'online' : partnerChannel === 'upi' ? 'upi' : 'pos';
      out = { ...out, 'axis-airtel': { ...(out['axis-airtel'] ?? {}), payment_channel: channel } };
    }
    if (isFlipkart && flipkartPlus !== 'unknown') {
      const id = 'axis-flipkart-super-elite';
      out = { ...out, [id]: { ...(out[id] ?? {}), flipkart_plus_member: flipkartPlus === 'plus' } };
    }
    return out;
  }, [isPartner, partnerChannel, isFlipkart, flipkartPlus, preferences]);
  // Starting a new calculation (different or cleared category) clears session-only amounts.
  useEffect(() => {
    setTierDrafts({});
  }, [effectiveCategory]);

  // The single evaluation: re-runs automatically whenever any input changes.
  const result = useMemo<EngineOutput | null>(() => {
    if (effectiveCategory === '' || !canEvaluate(amountNum, effectiveCategory)) return null;
    return evaluate(
      amountNum,
      effectiveCategory,
      scopeIds,
      cards,
      merchantId || undefined,
      evalPreferences,
      monthlySpend,
    );
  }, [amountNum, effectiveCategory, scopeIds, cards, merchantId, evalPreferences, monthlySpend]);
  useEffect(() => { setPartnerChannel('card_online'); setFlipkartPlus('unknown'); }, [merchantId]);

  // The Magnus-style note is only relevant when a tier card actually appears
  // in the current result.
  const relevantTiers = useMemo(() => {
    if (!tierCards.length) return [] as typeof tierCards;
    // Only cards whose answer for this category actually depends on the input.
    const dependsOnContext = (c: (typeof tierCards)[number]) => {
      if (c.monthlySpendTier) return true;
      if (c.onlineCashbackSlabs?.length) return effectiveCategory === 'online';
      if (c.contextInput?.kind === 'base_cashback') {
        return !!c.categoryCaps?.some((cc) => cc.dynamicMultipleOfBaseCashback !== undefined && cc.category === effectiveCategory);
      }
      return false;
    };
    const relevant = tierCards.filter(dependsOnContext);
    if (!relevant.length) return [] as typeof tierCards;
    const best = result?.allOwned.find((r) => !r.excluded);
    if (best && relevant.some((c) => c.id === best.card.id)) return relevant;
    return isWalletScope ? relevant : [];
  }, [tierCards, isWalletScope, result, effectiveCategory]);


  // Compute upgrade suggestions only in wallet scope: unowned cards that beat
  // the user's best owned reward. In catalog scope the answer is already the
  // best card we know of.
  const bestOwnedReward = useMemo(() => {
    if (!result) return 0;
    const best = result.allOwned.find((r) => !r.excluded);
    return best?.rewardValue ?? 0;
  }, [result]);

  const suggestions = useMemo<UpgradeSuggestion[]>(() => {
    if (!isWalletScope || !result || !effectiveCategory || amountNum <= 0) return [];
    return computeUpgradeSuggestions(
      amountNum,
      effectiveCategory,
      ownedIds,
      cards,
      bestOwnedReward,
      merchantId || undefined,
      evalPreferences,
      3,
    );
  }, [isWalletScope, result, effectiveCategory, amountNum, ownedIds, cards, bestOwnedReward, merchantId, evalPreferences]);

  // Fire analytics once per suggestion set render.
  const lastSuggestionKeyRef = useRef<string>('');
  useEffect(() => {
    if (!result || suggestions.length === 0 || !effectiveCategory) return;
    const key = `${effectiveCategory}|${amountNum}|${suggestions.map((s) => s.result.card.id).join(',')}`;
    if (lastSuggestionKeyRef.current === key) return;
    lastSuggestionKeyRef.current = key;
    track('upgrade_suggestion_shown', {
      category: effectiveCategory,
      count: suggestions.length,
      top_suggestion_id: suggestions[0].result.card.id,
    });
  }, [suggestions, result, effectiveCategory, amountNum]);

  const hasResult = !!result;
  const hasOwned = ownedIds.size > 0;

  // Merchant picker only appears when the search has not already resolved one.
  const selectedMerchant = merchantId ? merchants.find((m) => m.merchantId === merchantId) : null;
  const eligibleMerchants = useMemo(() => {
    if (!category) return [] as typeof merchants;
    const filtered = merchantsForCategory(category);
    return filtered.length > 0 ? filtered : merchants.filter((m) => m.active);
  }, [category]);
  const showMerchantPicker = !!category && !merchantId && eligibleMerchants.length > 0;

  useSeo({
    title: 'Spend Optimizer. Best card for this purchase | SpendSmart',
    description: 'Enter an amount and what you are buying. SpendSmart instantly shows the best card by real estimated reward value, across 160+ Indian credit cards.',
    canonicalPath: '/spend',
  });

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
          <h1 className="font-display text-3xl sm:text-4xl text-foreground tracking-tight leading-tight">
            The right card, every time.
          </h1>
          <p className="text-muted-foreground mt-2 text-sm sm:text-base leading-relaxed max-w-lg">
            Enter an amount and what you are buying. SpendSmart instantly shows which card pays the most, in rupees.
          </p>
        </motion.div>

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
                    onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="0"
                    className="w-full bg-secondary/40 border border-border rounded-xl pl-10 pr-4 py-3.5 text-foreground text-2xl font-mono font-semibold placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring/30 transition-all duration-200"
                  />
                </div>
                {/* Presets */}
                <div className="flex flex-wrap gap-2 mt-3">
                  {amountPresets.map(preset => (
                    <button
                      key={preset}
                      onClick={() => setAmount(String(preset))}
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

              {/* Search: "What are you buying?" The primary input. */}
              <div className="mb-4" ref={searchBoxRef}>
                <label htmlFor="spend-search" className="section-label mb-3 block">What are you buying?</label>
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
                    placeholder="Try Swiggy, Amazon, Metro, fuel, rent..."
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
                {!category && (
                  <button
                    onClick={() => setBrowseOpen((o) => !o)}
                    aria-expanded={browseOpen}
                    className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <ChevronDown aria-hidden className={`w-3.5 h-3.5 transition-transform duration-200 ${browseOpen ? 'rotate-180' : ''}`} />
                    Browse categories
                  </button>
                )}
              </div>

              {/* Browse fallback: grouped category grid, hidden once a category is picked */}
              <AnimatePresence initial={false}>
                {browseOpen && !category && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <fieldset className="mb-6">
                      <legend className="sr-only">Spend category</legend>
                      <div className="space-y-4" role="radiogroup" aria-label="Spend category">
                        {categoryGroups.map((group) => (
                          <div key={group.heading}>
                            <div className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground/80 font-semibold mb-2">
                              {group.heading}
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                              {group.items.map((cat) => (
                                <button
                                  key={cat}
                                  onClick={() => { setCategory(cat); setMerchantId(''); setBrowseOpen(false); }}
                                  role="radio"
                                  aria-checked={false}
                                  className="px-3 py-2.5 rounded-xl transition-all duration-150 text-left min-h-[52px] sm:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 bg-secondary text-muted-foreground hover:text-foreground hover:bg-accent"
                                >
                                  <div className="text-sm sm:text-xs font-medium leading-tight">{categoryLabels[cat]}</div>
                                  <div className="hidden sm:block mt-0.5 text-[10px] leading-tight truncate text-muted-foreground/70">
                                    {categoryExamples[cat]}
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </fieldset>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Picked category, shown as a clearable chip */}
              {category && (
                <div className="mb-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground text-background text-xs font-medium">
                  {searchQuery || categoryLabels[category]}
                  <button
                    onClick={() => { setCategory(''); setMerchantId(''); setSearchQuery(''); }}
                    aria-label="Clear category"
                    className="ml-0.5 rounded p-0.5 hover:bg-background/20"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              {/* Online or in-store? Flat-online-rate cards (e.g. SBI Cashback)
                  only rank correctly when we know this. */}
              {isPartner && (
                <div className="mb-4">
                  <p className="section-label mb-2">How are you paying?</p>
                  <div className="inline-flex rounded-lg border border-border overflow-hidden" role="group" aria-label="Payment method">
                    {([
                      { value: 'card_online', label: 'Card online' },
                      { value: 'upi', label: 'UPI' },
                      { value: 'other', label: 'Outside the app' },
                    ] as const).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPartnerChannel(opt.value)}
                        aria-pressed={partnerChannel === opt.value}
                        className={`px-4 py-2 text-xs font-medium transition-colors ${
                          partnerChannel === opt.value
                            ? 'bg-foreground text-background'
                            : 'bg-secondary/40 text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {partnerChannel === 'card_online' && (
                    <p className="text-[11px] text-muted-foreground mt-1.5">
                      Assumed: card payment in the app or website. Change this if you are paying by UPI.
                    </p>
                  )}
                </div>
              )}

              {isFlipkart && (
                <div className="mb-4">
                  <p className="section-label mb-2">Flipkart Plus member?</p>
                  <div className="inline-flex rounded-lg border border-border overflow-hidden" role="group" aria-label="Flipkart Plus status">
                    {([
                      { value: 'plus', label: 'Plus' },
                      { value: 'non_plus', label: 'Non-Plus' },
                      { value: 'unknown', label: 'Not sure' },
                    ] as const).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setFlipkartPlus(opt.value)}
                        aria-pressed={flipkartPlus === opt.value}
                        className={`px-4 py-2 text-xs font-medium transition-colors ${
                          flipkartPlus === opt.value
                            ? 'bg-foreground text-background'
                            : 'bg-secondary/40 text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1.5">
                    Changes the Flipkart SuperElite reward. Not saved.
                  </p>
                </div>
              )}

              {category && category !== 'online' && !isPartner && (
                <div className="mb-4">
                  <p className="section-label mb-2">Buying online or in-store?</p>
                  <div className="inline-flex rounded-lg border border-border overflow-hidden" role="group" aria-label="Online or in-store">
                    {([
                      { value: false, label: 'In-store' },
                      { value: true, label: 'Online' },
                    ] as const).map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setSpendOnline(opt.value)}
                        aria-pressed={spendOnline === opt.value}
                        className={`px-4 py-2 text-xs font-medium transition-colors ${
                          spendOnline === opt.value
                            ? 'bg-foreground text-background'
                            : 'bg-secondary/40 text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {category === 'wholesale' && (
                <div className="mb-4 rounded-xl border border-[hsl(var(--reward-gold))]/30 bg-[hsl(var(--reward-gold))]/5 p-3.5 flex items-start gap-2.5">
                  <AlertTriangle aria-hidden className="w-4 h-4 mt-0.5 text-[hsl(var(--reward-gold))] flex-shrink-0" />
                  <p className="text-[11px] text-foreground/80 leading-relaxed">
                    Many issuers exclude or cap wholesale (MCC 5300) spends, while some earn only the base rate. SpendSmart marks verified cards with a badge in the results.
                  </p>
                </div>
              )}

              {/* Merchant chip when search already identified one */}
              {selectedMerchant && (
                <div className="mb-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary text-foreground text-xs font-medium">
                  <Sparkles aria-hidden className="w-3 h-3 text-emerald" />
                  {selectedMerchant.displayName}
                  <button
                    onClick={() => setMerchantId('')}
                    aria-label="Clear merchant"
                    className="ml-0.5 rounded p-0.5 hover:bg-accent"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              {/* Merchant picker only when the search has not resolved a merchant */}
              {showMerchantPicker && (
                <div className="mb-4">
                  <label htmlFor="spend-merchant" className="section-label mb-3 block">
                    Merchant / App <span className="text-muted-foreground font-normal normal-case tracking-normal">(optional)</span>
                  </label>
                  <select
                    id="spend-merchant"
                    value={merchantId}
                    onChange={(e) => setMerchantId(e.target.value)}
                    className="w-full bg-secondary/40 border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring/30 transition-all duration-200"
                  >
                    <option value="">No specific merchant</option>
                    {eligibleMerchants.map((m) => (
                      <option key={m.merchantId} value={m.merchantId}>
                        {m.displayName}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Wallet filter. Compact, optional, never blocks the answer. */}
              <div className="border-t border-border pt-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                      <Wallet aria-hidden className="w-3.5 h-3.5" />
                      Only show cards I own
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                      {isWalletScope
                        ? `Ranking your ${ownedIds.size} saved card${ownedIds.size === 1 ? '' : 's'}.`
                        : walletOnly && !hasOwned
                          ? 'No cards saved yet, so all cards are ranked for now.'
                          : 'Showing the best card across all supported cards.'}
                    </p>
                  </div>
                  <Switch
                    checked={walletOnly}
                    onCheckedChange={(v) => {
                      setWalletOnly(v);
                      track('spend_wallet_filter', { enabled: v });
                    }}
                    aria-label="Only show cards I own"
                  />
                </div>
                {walletOnly && (
                  <button
                    onClick={() => setWalletSheetOpen(true)}
                    className="premium-btn-outline w-full mt-3 py-2.5 text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    {hasOwned ? `Edit your ${ownedIds.size} card${ownedIds.size === 1 ? '' : 's'}` : 'Add your cards'}
                  </button>
                )}
                {walletOnly && !hasOwned && !cardsLoading && (
                  <p className="mt-2 text-[11px] text-muted-foreground leading-relaxed flex items-start gap-1.5">
                    <Info aria-hidden className="w-3 h-3 mt-0.5 flex-shrink-0" />
                    <span>No cards saved yet, so all cards are ranked. Add yours to see your wallet.</span>
                  </p>
                )}
                <p className="mt-3 text-[10px] text-muted-foreground/70 leading-relaxed">
                  Estimates only. SpendSmart never connects to your bank or statement.
                </p>
              </div>
            </div>
          </div>

          {/* Results panel */}
          <div className="flex-1 min-w-0 space-y-5" aria-live="polite" aria-atomic="false">
            <AnimatePresence mode="wait">
              {result ? (
                <motion.div
                  key={`result-${amountNum}-${effectiveCategory}-${isWalletScope}`}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3, delay: 0.05 }}
                >
                  <SpendResultPanel
                    result={result}
                    amount={amountNum}
                    category={effectiveCategory || undefined}
                    scope={isWalletScope ? 'wallet' : 'catalog'}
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
                    Enter an amount and what you are buying to see the best card, ranked by real rupee reward.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Wallet-scope only: better cards the user does not own */}
            {result && isWalletScope && result.allOwned.some((r) => !r.excluded) && (
              suggestions.length > 0 ? (
                <UpgradeSuggestionsPanel
                  suggestions={suggestions}
                  category={effectiveCategory || undefined}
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

            {/* Ephemeral monthly-threshold context. Shown only when relevant, saved nowhere. */}
            {result && relevantTiers.length > 0 && (
              <div className="premium-card p-4 sm:p-5 space-y-2.5">
                <div className="flex items-start gap-3">
                  <TrendingUp className="w-4 h-4 mt-0.5 text-foreground flex-shrink-0" />
                  <p className="text-xs text-foreground/80 leading-relaxed">
                    {relevantTiers.map((c) =>
                      c.monthlySpendTier
                        ? `${c.name} pays a higher rate after ₹${c.monthlySpendTier.thresholdSpend.toLocaleString('en-IN')} of monthly spend.`
                        : `${c.name}'s reward depends on what you have already earned or spent this period.`,
                    ).join(' ')}{' '}
                    We cannot see your statement, so tell us only if you want it included.
                  </p>
                </div>
                <button
                  onClick={() => setTierOpen((o) => !o)}
                  aria-expanded={tierOpen}
                  className="inline-flex items-center gap-1 text-xs font-medium text-foreground hover:gap-1.5 transition-all"
                >
                  <ChevronDown aria-hidden className={`w-3.5 h-3.5 transition-transform duration-200 ${tierOpen ? 'rotate-180' : ''}`} />
                  Add this period's context for {relevantTiers.length === 1 ? relevantTiers[0].name : 'these cards'} (optional)
                </button>
                {tierOpen && (
                  <div className="space-y-3 pt-1">
                    {relevantTiers.map((card) => {
                      const spent = monthlySpend[card.id] ?? 0;
                      const progress = tierProgress(card, spent);
                      const draft = tierDrafts[card.id] ?? '';
                      return (
                        <div key={card.id} className="space-y-1.5">
                          <label htmlFor={`spend-total-${card.id}`} className="text-xs text-muted-foreground">
                            {card.contextInput ? `${card.contextInput.label} on ${card.name}` : `Already spent this month on ${card.name} (optional)`}
                          </label>
                          {card.contextInput && (
                            <p className="text-[11px] text-muted-foreground">{card.contextInput.helper}</p>
                          )}
                          <input
                            id={`spend-total-${card.id}`}
                            type="number"
                            inputMode="decimal"
                            min={0}
                            placeholder="₹ total"
                            value={draft}
                            onChange={(e) => setTierDrafts((d) => ({ ...d, [card.id]: e.target.value }))}
                            className="h-10 w-36 px-3 rounded-lg border border-border bg-background text-sm"
                          />
                          {progress && spent > 0 && (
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
                      Used only for this calculation. This amount is not saved or sent to SpendSmart.
                    </p>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      Enter this only if you want a more precise estimate. Leaving it blank will show an estimate with the applicable assumption.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Wallet sheet. Optional refinement, never a gate. */}
      <Sheet open={walletSheetOpen} onOpenChange={setWalletSheetOpen}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="font-display text-xl">Your cards</SheetTitle>
          </SheetHeader>
          {ownedIds.size === 0 && !cardsLoading && (
            <div className="mb-4 rounded-xl border border-border bg-secondary/40 p-4 flex items-start gap-3">
              <Lightbulb className="w-4 h-4 mt-0.5 flex-shrink-0 text-foreground" />
              <div>
                <p className="text-sm font-medium text-foreground mb-1">Pick the cards in your wallet.</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  SpendSmart then ranks them for every spend, so the winner is one you can actually swipe. Your selection stays in this browser, no sign-up needed.
                </p>
              </div>
            </div>
          )}
          <SpendCardSelector selectedIds={ownedIds} onToggle={handleToggleCard} onClearAll={handleClearAll} />
          <div className="flex items-center justify-between gap-3 mt-4 pb-2">
            <button
              onClick={handleTrySample}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground hover:gap-2 transition-all"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Try with sample cards
            </button>
            <button onClick={() => setWalletSheetOpen(false)} className="premium-btn px-5 py-2.5 text-xs">
              Done
            </button>
          </div>
        </SheetContent>
      </Sheet>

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
