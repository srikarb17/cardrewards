import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { categories, categoryLabels, Category } from '@/data/cards';
import { evaluate, EngineOutput } from '@/lib/rewardEngine';
import ResultPanel from '@/components/ResultPanel';
import CardSelector from '@/components/CardSelector';
import { ArrowRight, Sparkles } from 'lucide-react';

const categoryIcons: Record<string, string> = {
  online: '🛒', groceries: '🥬', dining: '🍽️', travel: '✈️',
  utilities: '💡', insurance: '🛡️', rent: '🏠', upi: '📱',
  fuel: '⛽', entertainment: '🎬', fashion: '👗', electronics: '💻',
  pharmacy: '💊', education: '🎓', government: '🏛️', telecom: '📞',
  departmental_stores: '🏬', international: '🌍',
};

const Index = () => {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<Category | ''>('');
  const [result, setResult] = useState<EngineOutput | null>(null);
  const [ownedIds, setOwnedIds] = useState<Set<string>>(new Set());
  const [showCards, setShowCards] = useState(false);

  const toggleCard = (id: string) => {
    setOwnedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const clearAll = () => {
    setOwnedIds(new Set());
    setResult(null);
  };

  const handleEvaluate = () => {
    const num = parseFloat(amount);
    if (!num || num <= 0 || !category) return;
    setResult(evaluate(num, category, ownedIds));
  };

  const isValid = parseFloat(amount) > 0 && category !== '' && ownedIds.size > 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-xl mx-auto px-5 py-10 md:py-16">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-10"
        >
          <h1 className="text-[28px] md:text-[34px] font-bold tracking-tight text-foreground leading-tight">
            CardStack
          </h1>
          <p className="text-muted-foreground text-[15px] mt-1.5 leading-relaxed">
            Find the best card for every transaction.
          </p>
        </motion.header>

        {/* Card Selection */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="mb-8"
        >
          <button
            onClick={() => setShowCards(!showCards)}
            className="w-full glass-card apple-shadow p-5 flex items-center justify-between group hover:border-foreground/10 transition-colors duration-200"
          >
            <div className="text-left">
              <p className="text-[13px] font-medium text-muted-foreground uppercase tracking-wide">
                Your Cards
              </p>
              <p className="text-foreground text-[17px] font-semibold mt-0.5">
                {ownedIds.size === 0 ? 'Select your credit cards' : `${ownedIds.size} card${ownedIds.size !== 1 ? 's' : ''} selected`}
              </p>
            </div>
            <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center group-hover:bg-foreground/10 transition-colors">
              <ArrowRight className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${showCards ? 'rotate-90' : ''}`} />
            </div>
          </button>

          <AnimatePresence>
            {showCards && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
                className="overflow-hidden"
              >
                <div className="glass-card apple-shadow mt-3 p-5">
                  <CardSelector selectedIds={ownedIds} onToggle={toggleCard} onClearAll={clearAll} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>

        {/* Amount Input */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="mb-6"
        >
          <label className="text-[13px] font-medium text-muted-foreground uppercase tracking-wide mb-2.5 block">
            Transaction Amount
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-mono text-xl">₹</span>
            <input
              type="number"
              value={amount}
              onChange={(e) => { setAmount(e.target.value); setResult(null); }}
              placeholder="0"
              className="w-full apple-input pl-10 pr-4 py-4 text-[28px] font-mono font-semibold tracking-tight"
            />
          </div>
        </motion.section>

        {/* Category Selection */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="mb-8"
        >
          <label className="text-[13px] font-medium text-muted-foreground uppercase tracking-wide mb-3 block">
            Category
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => { setCategory(cat); setResult(null); }}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-xl text-center transition-all duration-200 ${
                  category === cat
                    ? 'bg-foreground text-background shadow-sm'
                    : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                }`}
              >
                <span className="text-lg">{categoryIcons[cat] ?? '📦'}</span>
                <span className="text-[11px] font-medium leading-tight">{categoryLabels[cat]}</span>
              </button>
            ))}
          </div>
        </motion.section>

        {/* Evaluate Button */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.5 }}
        >
          <button
            onClick={handleEvaluate}
            disabled={!isValid}
            className="w-full py-4 rounded-2xl font-semibold text-[15px] transition-all duration-200 flex items-center justify-center gap-2 bg-foreground text-background hover:opacity-90 disabled:opacity-20 disabled:cursor-not-allowed active:scale-[0.98]"
          >
            <Sparkles className="w-4 h-4" />
            Find Best Card
          </button>
        </motion.section>

        {/* Results */}
        <AnimatePresence mode="wait">
          {result && (
            <motion.section
              key={`${amount}-${category}`}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="mt-8"
            >
              <ResultPanel result={result} />
            </motion.section>
          )}
        </AnimatePresence>

        {/* Footer */}
        <p className="text-[11px] text-muted-foreground/50 text-center mt-12 leading-relaxed">
          Reward rates are indicative. Verify with your card issuer.
        </p>
      </div>
    </div>
  );
};

export default Index;
