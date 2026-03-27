import { useState, useMemo } from 'react';
import { allCards } from '@/data/cards';
import { Check, Search, X } from 'lucide-react';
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
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-[13px] font-medium text-muted-foreground">
          {selectedIds.size} selected
        </span>
        {selectedIds.size > 0 && (
          <button
            onClick={onClearAll}
            className="text-[13px] text-muted-foreground hover:text-foreground transition-colors"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Selected chips */}
      <AnimatePresence>
        {selectedCards.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden mb-4"
          >
            <div className="flex flex-wrap gap-1.5">
              {selectedCards.map(card => (
                <motion.button
                  key={card.id}
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  onClick={() => onToggle(card.id)}
                  className="flex items-center gap-1.5 pl-2.5 pr-2 py-1 rounded-full bg-foreground/8 text-[12px] font-medium text-foreground hover:bg-foreground/12 transition-colors group"
                >
                  <span className="truncate max-w-[100px]">{card.name}</span>
                  <X className="w-3 h-3 text-muted-foreground group-hover:text-foreground flex-shrink-0" />
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search */}
      <div className="relative mb-3">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search cards..."
          className="w-full apple-input pl-10 py-2.5 text-[14px]"
        />
      </div>

      {/* Issuer pills */}
      <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1 scrollbar-hide">
        <button
          onClick={() => setIssuerFilter(null)}
          className={`px-3 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-all duration-200 ${
            !issuerFilter
              ? 'bg-foreground text-background'
              : 'bg-secondary text-muted-foreground hover:text-foreground'
          }`}
        >
          All
        </button>
        {issuers.map(issuer => (
          <button
            key={issuer}
            onClick={() => setIssuerFilter(issuerFilter === issuer ? null : issuer)}
            className={`px-3 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-all duration-200 ${
              issuerFilter === issuer
                ? 'bg-foreground text-background'
                : 'bg-secondary text-muted-foreground hover:text-foreground'
            }`}
          >
            {issuer}
          </button>
        ))}
      </div>

      {/* Card list */}
      <div className="space-y-1 max-h-[320px] overflow-y-auto pr-1">
        {filtered.map((card) => {
          const selected = selectedIds.has(card.id);
          return (
            <button
              key={card.id}
              onClick={() => onToggle(card.id)}
              className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all duration-150 ${
                selected
                  ? 'bg-foreground/6'
                  : 'hover:bg-secondary'
              }`}
            >
              <div className={`w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
                selected ? 'bg-foreground' : 'border-2 border-border'
              }`}>
                {selected && <Check className="w-3 h-3 text-background" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-medium text-foreground truncate">{card.name}</p>
                <p className="text-[12px] text-muted-foreground truncate">
                  {card.issuer} · {card.type} · {card.annualFee === 0 ? 'Free' : `₹${card.annualFee.toLocaleString('en-IN')}`}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <p className="text-[14px] text-muted-foreground text-center py-8">No cards found.</p>
      )}
    </div>
  );
};

export default CardSelector;
