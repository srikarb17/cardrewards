import { useState, useMemo, useEffect } from 'react';
import { Check, Plus, Search, X, Trash2, ShieldCheck, Loader2, AlertTriangle, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { useMergedCards } from '@/hooks/useCardOverrides';
import RequestCardDialog from './RequestCardDialog';
import {
  CARD_PREFERENCES,
  getPreferencesForCard,
  loadPreferences,
  setPreference,
  type PreferencesMap,
  type PreferenceKey,
} from '@/lib/userPreferences';

const CARDS_WITH_PREFS = new Set(CARD_PREFERENCES.map((p) => p.cardId));

interface Props {
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  onClearAll: () => void;
}

const SpendCardSelector = ({ selectedIds, onToggle, onClearAll }: Props) => {
  const [search, setSearch] = useState('');
  const [issuerFilter, setIssuerFilter] = useState<string | null>(null);
  const [expandedPrefs, setExpandedPrefs] = useState<Set<string>>(new Set());
  const [preferences, setPreferencesState] = useState<PreferencesMap>(() => loadPreferences());
  const { cards, loading } = useMergedCards();

  useEffect(() => {
    const onChange = () => setPreferencesState(loadPreferences());
    window.addEventListener('ss:preferences-changed', onChange);
    return () => window.removeEventListener('ss:preferences-changed', onChange);
  }, []);

  const togglePrefPanel = (cardId: string) => {
    setExpandedPrefs((prev) => {
      const next = new Set(prev);
      next.has(cardId) ? next.delete(cardId) : next.add(cardId);
      return next;
    });
  };

  const handlePrefChange = (cardId: string, key: PreferenceKey, value: boolean) => {
    const next = setPreference(preferences, cardId, key, value);
    setPreferencesState(next);
    window.dispatchEvent(new Event('ss:preferences-changed'));
    toast.success('Preference saved — your rates updated.');
  };

  const issuers = useMemo(
    () => [...new Set(cards.map(c => c.issuer))].sort(),
    [cards]
  );

  const filtered = useMemo(() => {
    return cards.filter(card => {
      const matchesSearch = !search ||
        card.name.toLowerCase().includes(search.toLowerCase()) ||
        card.issuer.toLowerCase().includes(search.toLowerCase());
      const matchesIssuer = !issuerFilter || card.issuer === issuerFilter;
      return matchesSearch && matchesIssuer;
    });
  }, [search, issuerFilter, cards]);

  const selectedCards = useMemo(() => {
    return cards.filter(c => selectedIds.has(c.id));
  }, [selectedIds, cards]);

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="font-display text-lg text-foreground">Your Cards</h2>
          <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
            {selectedIds.size === 0 ? 'Select the cards you own' : `${selectedIds.size} card${selectedIds.size !== 1 ? 's' : ''} selected`}
            {loading && <Loader2 className="w-3 h-3 animate-spin" />}
          </p>
        </div>
        {selectedIds.size > 0 && (
          <button
            onClick={onClearAll}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        )}
      </div>

      {/* Selected cards strip */}
      <AnimatePresence>
        {selectedCards.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden mb-4"
          >
            <div className="flex flex-wrap gap-2 p-3 bg-secondary/30 border border-border rounded-xl">
              {selectedCards.map(card => (
                <motion.button
                  key={card.id}
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  onClick={() => onToggle(card.id)}
                  aria-label={`Remove ${card.name} from your cards`}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border border-border text-xs font-medium text-foreground hover:border-foreground/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 transition-all group"
                >
                  <span className="truncate max-w-[120px]">{card.name}</span>
                  <X aria-hidden className="w-3 h-3 text-muted-foreground group-hover:text-foreground flex-shrink-0 transition-colors" />
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sticky search + issuer chips */}
      <div className="sticky top-0 z-10 -mx-1 px-1 pt-1 pb-2 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <div className="relative mb-3">
          <Search aria-hidden className="card-search-icon" />
          <label htmlFor="card-search" className="sr-only">Search cards by name or issuer</label>
          <input
            id="card-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cards..."
            className="card-search-input"
          />
        </div>

        {/* Issuer filter */}
        <div className="flex flex-nowrap gap-1.5 overflow-x-auto custom-scroll pb-1 -mx-1 px-1">
          <button
            onClick={() => setIssuerFilter(null)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 ${
              !issuerFilter ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
            }`}
          >
            All
          </button>
          {issuers.map(issuer => (
            <button
              key={issuer}
              onClick={() => setIssuerFilter(issuerFilter === issuer ? null : issuer)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 ${
                issuerFilter === issuer ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              }`}
            >
              {issuer}
            </button>
          ))}
        </div>
      </div>

      {/* Card list */}
      <div
        role="listbox"
        aria-label="Available credit cards"
        aria-multiselectable="true"
        className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[60vh] sm:max-h-[400px] overflow-y-auto custom-scroll pr-0.5 mt-3"
      >
        {filtered.map((card) => {
          const selected = selectedIds.has(card.id);
          const hasPrefs = CARDS_WITH_PREFS.has(card.id);
          const prefsExpanded = expandedPrefs.has(card.id);
          const cardPrefs = hasPrefs ? getPreferencesForCard(card.id) : [];
          return (
            <div key={card.id} className="contents">
              <div
                className={`flex items-stretch rounded-xl text-left transition-all duration-150 min-h-[52px] ${
                  selected
                    ? 'bg-foreground/[0.04] border border-foreground/15'
                    : 'border border-transparent hover:bg-secondary/50 hover:border-border'
                }`}
              >
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onToggle(card.id)}
                  role="option"
                  aria-selected={selected}
                  aria-label={`${selected ? 'Remove' : 'Add'} ${card.name} from ${card.issuer}`}
                  className="flex flex-1 min-w-0 items-center gap-3 p-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  <div className={`w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 transition-all duration-150 ${
                    selected ? 'bg-foreground' : 'bg-secondary border border-border'
                  }`}>
                    {selected ? (
                      <Check aria-hidden className="w-3 h-3 text-background" />
                    ) : (
                      <Plus aria-hidden className="w-3 h-3 text-muted-foreground" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-medium truncate ${selected ? 'text-foreground' : 'text-foreground/80'}`}>
                      {card.name}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-[11px] text-muted-foreground truncate">
                        {card.issuer} · {card.annualFee === 0 ? 'Free' : `₹${card.annualFee.toLocaleString('en-IN')}/yr`}
                      </p>
                      {card.discontinued ? (
                        <span className="flex items-center gap-0.5 text-[10px] text-amber-700 dark:text-amber-300 flex-shrink-0" title="Card discontinued for new applicants — existing holders only">
                          <AlertTriangle aria-hidden className="w-3 h-3" />
                          <span className="hidden sm:inline">Existing holders only</span>
                        </span>
                      ) : card.needsLiveMITCFetch ? (
                        <span className="flex items-center gap-0.5 text-[10px] text-amber-700 dark:text-amber-300 flex-shrink-0" title="Verification pending — confirm current rate with issuer">
                          <AlertTriangle aria-hidden className="w-3 h-3" />
                          <span className="hidden sm:inline">Verification pending</span>
                        </span>
                      ) : card.lastVerified && (
                        <span className="flex items-center gap-0.5 text-[10px] text-emerald/80 flex-shrink-0" title={`Data verified ${new Date(card.lastVerified).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`}>
                          <ShieldCheck aria-hidden className="w-3 h-3" />
                          <span className="hidden sm:inline">{new Date(card.lastVerified).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </motion.button>
                {hasPrefs && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); togglePrefPanel(card.id); }}
                    aria-expanded={prefsExpanded}
                    aria-label={`${prefsExpanded ? 'Hide' : 'Show'} preferences for ${card.name}`}
                    className="flex items-center justify-center px-3 min-w-[44px] text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 rounded-r-xl"
                  >
                    <ChevronDown
                      aria-hidden
                      className={`w-4 h-4 transition-transform duration-200 ${prefsExpanded ? 'rotate-180' : ''}`}
                    />
                  </button>
                )}
              </div>
              <AnimatePresence initial={false}>
                {hasPrefs && prefsExpanded && (
                  <motion.div
                    key={`prefs-${card.id}`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden sm:col-span-2"
                  >
                    <div className="mt-1 mb-2 mx-1 p-4 rounded-xl bg-secondary/40 border border-border space-y-3">
                      {cardPrefs.map((pref) => {
                        const checked = preferences[card.id]?.[pref.key] === true;
                        const inputId = `pref-${card.id}-${pref.key}`;
                        return (
                          <div key={pref.key} className="flex items-start justify-between gap-3 min-h-[44px]">
                            <div className="flex-1 min-w-0">
                              <label htmlFor={inputId} className="text-sm font-medium text-foreground cursor-pointer">
                                {pref.label}
                              </label>
                              <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                                {pref.helper}
                              </p>
                            </div>
                            <Switch
                              id={inputId}
                              checked={checked}
                              onCheckedChange={(v) => handlePrefChange(card.id, pref.key, v)}
                              aria-label={pref.label}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>


      {filtered.length === 0 && !loading && (
        <div className="text-center py-10 space-y-2" role="status">
          <p className="text-sm text-foreground">No cards match your search</p>
          <p className="text-xs text-muted-foreground">
            Try a different name or issuer{issuerFilter ? ', or ' : '.'}
            {issuerFilter && (
              <button
                onClick={() => setIssuerFilter(null)}
                className="underline underline-offset-2 hover:text-foreground transition-colors"
              >
                clear the {issuerFilter} filter
              </button>
            )}
          </p>
        </div>
      )}
      {filtered.length === 0 && loading && (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground" role="status" aria-live="polite">
          <Loader2 aria-hidden className="w-4 h-4 animate-spin" />
          Loading cards…
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-border flex justify-center">
        <RequestCardDialog />
      </div>
    </div>
  );
};

export default SpendCardSelector;
