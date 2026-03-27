import { allCards } from '@/data/cards';
import { CreditCard as CreditCardIcon, Check, Plus } from 'lucide-react';
import { motion } from 'framer-motion';

interface Props {
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
}

const CardSelector = ({ selectedIds, onToggle }: Props) => {
  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <CreditCardIcon className="w-4 h-4 text-primary" />
        <span className="text-xs uppercase tracking-widest text-muted-foreground">Your Cards</span>
        <span className="ml-auto text-xs text-muted-foreground font-mono">{selectedIds.size} selected</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {allCards.map((card) => {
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
                <p className="text-xs text-muted-foreground">
                  {card.issuer} • {card.type} • {card.annualFee === 0 ? 'Free' : `₹${card.annualFee}/yr`}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

export default CardSelector;
