import { useState, useMemo } from 'react';
import { allCards } from '@/data/cards';
import { CreditCard as CreditCardIcon, Check, Plus, Search, X, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Props {
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  onClearAll: () => void;
}

const issuers = [...new Set(allCards.map(c => c.issuer))].sort();

const CardSelector = ({ selectedIds, onToggle, onClearAll }: Props) => {
  const [search, setSearch] = useState('');
  const [issuerFilter, setIssuerFilter] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return allCards.filter(card => {
      const matchesSearch = !search ||
        card.name.toLowerCase().includes(search.toLowerCase()) ||
        card.issuer.toLowerCase().includes(search.toLowerCase());
      const matchesIssuer = !issuerFilter || card.issuer === issuerFilter;
      return matchesSearch && matchesIssuer;
    });
  }, [search, issuerFilter]);

  const selectedCards = useMemo(() => {
    return allCards.filter(c => selectedIds.has(c.id));
  }, [selectedIds]);

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <CreditCardIcon className="w-4 h-4 text-primary" />
        <span className="text-xs uppercase tracking-widest text-muted-foreground">Your Cards</span>
        <span className="ml-auto text-xs text-muted-foreground font-mono">{selectedIds.size} selected</span>
        {selectedIds.size > 0 && (
          <button
            onClick={onClearAll}
            className="flex items-center gap-1 text-xs text-loss hover:text-loss/80 transition-colors ml-2"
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
            className="overflow-hidden mb-3"
          >
            <div className="flex flex-wrap gap-1.5 p-3 bg-primary/5 border border-primary/20 rounded-lg">
              {selectedCards.map(card => (
                <motion.button
                  key={card.id}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  onClick={() => onToggle(card.id)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-primary/15 border border-primary/30 text-xs font-medium text-foreground hover:bg-primary/25 transition-all group"
                >
                  <span className="truncate max-w-[120px]">{card.name}</span>
                  <X className="w-3 h-3 text-muted-foreground group-hover:text-loss flex-shrink-0" />
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search */}
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search cards..."
          className="w-full bg-secondary rounded-lg pl-9 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
        />
      </div>

      {/* Issuer filter */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        <button
          onClick={() => setIssuerFilter(null)}
          className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
            !issuerFilter ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground hover:text-foreground'
          }`}
        >
          All
        </button>
        {issuers.map(issuer => (
          <button
            key={issuer}
            onClick={() => setIssuerFilter(issuerFilter === issuer ? null : issuer)}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
              issuerFilter === issuer ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground hover:text-foreground'
            }`}
          >
            {issuer}
          </button>
        ))}
      </div>

      {/* Card list */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[360px] overflow-y-auto pr-1">
        {filtered.map((card) => {
          const selected = selectedIds.has(card.id);
          return (
            <motion.button
              key={card.id}
              whileTap={{ scale: 0.97 }}
              onClick={() => onToggle(card.id)}
              className={`flex items-center gap-3 p-3 rounded-lg text-left transition-all ${
                selected
                  ? 'bg-primary/10 border border-primary/40'
                  : 'bg-secondary border border-transparent hover:border-border'
              }`}
            >
              <div className={`w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 transition-all ${
                selected ? 'bg-primary' : 'bg-muted'
              }`}>
                {selected ? (
                  <Check className="w-3.5 h-3.5 text-primary-foreground" />
                ) : (
                  <Plus className="w-3.5 h-3.5 text-muted-foreground" />
                )}
              </div>
              <div className="min-w-0">
                <p className={`text-sm font-medium truncate ${selected ? 'text-foreground' : 'text-secondary-foreground'}`}>
                  {card.name}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {card.issuer} • {card.type} • {card.annualFee === 0 ? 'Free' : `₹${card.annualFee}/yr`}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-8">No cards match your search.</p>
      )}
    </div>
  );
};

export default CardSelector;
