import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { categories, categoryLabels, Category } from '@/data/cards';
import { evaluate, EngineOutput } from '@/lib/rewardEngine';
import ResultPanel from '@/components/ResultPanel';

const Index = () => {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<Category | ''>('');
  const [result, setResult] = useState<EngineOutput | null>(null);

  const handleEvaluate = () => {
    const num = parseFloat(amount);
    if (!num || num <= 0 || !category) return;
    setResult(evaluate(num, category));
  };

  const isValid = parseFloat(amount) > 0 && category !== '';

  return (
    <div className="min-h-screen bg-background flex flex-col items-center px-4 py-12 md:py-20">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-12"
      >
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight font-display">
          <span className="text-gradient-primary">CardStack</span>
        </h1>
        <p className="text-muted-foreground mt-2 text-sm md:text-base max-w-md">
          Find the best card for every transaction. Stop leaving rewards on the table.
        </p>
      </motion.div>

      {/* Input Section */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="w-full max-w-lg glass-card p-6 md:p-8 glow-accent"
      >
        {/* Amount */}
        <div className="mb-6">
          <label className="text-xs uppercase tracking-widest text-muted-foreground mb-2 block">
            Amount
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-mono text-lg">₹</span>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="w-full bg-secondary border-none rounded-lg pl-10 pr-4 py-4 text-2xl font-mono font-semibold text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            />
          </div>
        </div>

        {/* Category */}
        <div className="mb-6">
          <label className="text-xs uppercase tracking-widest text-muted-foreground mb-3 block">
            Category
          </label>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  category === cat
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                }`}
              >
                {categoryLabels[cat]}
              </button>
            ))}
          </div>
        </div>

        {/* CTA */}
        <button
          onClick={handleEvaluate}
          disabled={!isValid}
          className="w-full py-3.5 rounded-lg font-semibold text-sm transition-all bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          Find Best Card
        </button>
      </motion.div>

      {/* Results */}
      <AnimatePresence mode="wait">
        {result && (
          <motion.div
            key={`${amount}-${category}`}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35 }}
            className="w-full max-w-lg mt-6"
          >
            <ResultPanel result={result} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Index;
