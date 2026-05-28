import { useState, useMemo } from 'react';
import { Check, Plus, Search, X, Trash2, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMergedCards } from '@/hooks/useCardOverrides';
import RequestCardDialog from './RequestCardDialog';

interface Props {
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  onClearAll: () => void;
}

const CardSelector = ({ selectedIds, onToggle, onClearAll }: Props) => {
  const [search, setSearch] = useState('');
  const [issuerFilter, setIssuerFilter] = useState<string | null>(null);
  const { cards, loading } = useMergedCards();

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
      <div className="flex items-center justify-between mb-4">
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
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
          >
            <Trash2 className="w-3 h-3" />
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
            className="overflow-hidden mb-3"
          >
            <div className="flex flex-wrap gap-1.5 p-2.5 bg-secondary/40 border border-border rounded-lg">
              {selectedCards.map(card => (
                <motion.button
                  key={card.id}
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  onClick={() => onToggle(card.id)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-card border border-border text-[11px] font-medium text-foreground hover:border-foreground/20 transition-all group"
                >
                  <span className="truncate max-w-[110px]">{card.name}</span>
                  <X className="w-2.5 h-2.5 text-muted-foreground group-hover:text-foreground flex-shrink-0 transition-colors" />
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search */}
      <div className="relative mb-3">
        <Search className="card-search-icon" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search cards..."
          className="card-search-input"
        />
      </div>

      {/* Issuer filter */}
      <div className="flex flex-wrap gap-1 mb-3">
        <button
          onClick={() => setIssuerFilter(null)}
          className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all duration-150 ${
            !issuerFilter ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
          }`}
        >
          All
        </button>
        {issuers.map(issuer => (
          <button
            key={issuer}
            onClick={() => setIssuerFilter(issuerFilter === issuer ? null : issuer)}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all duration-150 ${
              issuerFilter === issuer ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
            }`}
          >
            {issuer}
          </button>
        ))}
      </div>

      {/* Card list */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 max-h-[340px] overflow-y-auto custom-scroll pr-0.5">
        {filtered.map((card) => {
          const selected = selectedIds.has(card.id);
          return (
            <motion.button
              key={card.id}
              whileTap={{ scale: 0.98 }}
              onClick={() => onToggle(card.id)}
              className={`flex items-center gap-2.5 p-2.5 rounded-lg text-left transition-all duration-150 ${
                selected
                  ? 'bg-foreground/[0.04] border border-foreground/15'
                  : 'border border-transparent hover:bg-secondary/50 hover:border-border'
              }`}
            >
              <div className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 transition-all duration-150 ${
                selected ? 'bg-foreground' : 'bg-secondary border border-border'
              }`}>
                {selected ? (
                  <Check className="w-3 h-3 text-background" />
                ) : (
                  <Plus className="w-3 h-3 text-muted-foreground" />
                )}
              </div>
              <div className="min-w-0">
                <p className={`text-[13px] font-medium truncate ${selected ? 'text-foreground' : 'text-foreground/80'}`}>
                  {card.name}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {card.issuer} · {card.annualFee === 0 ? 'Free' : `₹${card.annualFee.toLocaleString('en-IN')}/yr`}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-8">No cards found</p>
      )}

      <div className="mt-3 pt-3 border-t border-border flex justify-center">
        <RequestCardDialog />
      </div>
    </div>
  );
};

export default CardSelector;
