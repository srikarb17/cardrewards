import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { categories, categoryLabels, Category } from '@/data/cards';
import { evaluate, EngineOutput } from '@/lib/rewardEngine';
import ResultPanel from '@/components/ResultPanel';
import CardSelector from '@/components/CardSelector';
import { ArrowRight, Sparkles } from 'lucide-react';
import RedemptionInsightCard from '@/components/RedemptionInsightCard';

const Index = () => {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<Category | ''>('');
  const [result, setResult] = useState<EngineOutput | null>(null);
  const [ownedIds, setOwnedIds] = useState<Set<string>>(new Set());
  const [step, setStep] = useState<'cards' | 'evaluate'>('cards');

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

  const isValid = parseFloat(amount) > 0 && category !== '';

  return (
    <div className="min-h-screen bg-background flex flex-col items-center px-4 sm:px-6 py-10 md:py-16">
      {/* Header */}
      {/* Top-right Redeem link */}
      <Link
        to="/redeem"
        className="fixed top-4 right-4 z-50 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold bg-foreground text-background hover:opacity-90 transition-all shadow-md"
      >
        <Coins className="w-3.5 h-3.5" />
        Redeem Reward Points
      </Link>

      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center mb-8"
      >
        <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground">
          SpendSmart
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm max-w-sm mx-auto">
          Find the best card for every transaction
        </p>
      </motion.div>

      {/* Step Indicator */}
      <div className="flex items-center gap-3 mb-8">
        <button
          onClick={() => setStep('cards')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium transition-all duration-200 ${
            step === 'cards'
              ? 'bg-foreground text-background shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-semibold ${
            step === 'cards' ? 'bg-background/20' : 'bg-secondary'
          }`}>1</span>
          Select Cards
        </button>
        <div className="w-6 h-px bg-border" />
        <button
          onClick={() => setStep('evaluate')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium transition-all duration-200 ${
            step === 'evaluate'
              ? 'bg-foreground text-background shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-semibold ${
            step === 'evaluate' ? 'bg-background/20' : 'bg-secondary'
          }`}>2</span>
          Evaluate
        </button>
      </div>

      <AnimatePresence mode="wait">
        {step === 'cards' ? (
          <motion.div
            key="cards"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="w-full max-w-lg"
          >
            <div className="glass-card-elevated p-5 md:p-7">
              <CardSelector selectedIds={ownedIds} onToggle={toggleCard} onClearAll={clearAll} />
              <button
                onClick={() => setStep('evaluate')}
                disabled={ownedIds.size === 0}
                className="w-full mt-5 py-3 rounded-xl font-medium text-sm transition-all duration-200 bg-foreground text-background hover:opacity-90 disabled:opacity-20 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                Continue with {ownedIds.size} card{ownedIds.size !== 1 ? 's' : ''}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="evaluate"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="w-full max-w-lg"
          >
            <div className="glass-card-elevated p-5 md:p-7">
              {/* Amount */}
              <div className="mb-5">
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2 block font-medium">
                  Amount
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-mono text-base">₹</span>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => { setAmount(e.target.value); setResult(null); }}
                    placeholder="0"
                    className="w-full bg-secondary/60 border border-border rounded-xl pl-9 pr-4 py-3.5 text-xl font-mono font-semibold text-foreground placeholder:text-muted-foreground/30 focus:outline-none focus:ring-2 focus:ring-foreground/10 focus:border-foreground/20 transition-all"
                  />
                </div>
              </div>

              {/* Category */}
              <div className="mb-5">
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2.5 block font-medium">
                  Category
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => { setCategory(cat); setResult(null); }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 ${
                        category === cat
                          ? 'bg-foreground text-background'
                          : 'bg-secondary text-muted-foreground hover:text-foreground hover:bg-accent'
                      }`}
                    >
                      {categoryLabels[cat]}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleEvaluate}
                disabled={!isValid}
                className="w-full py-3 rounded-xl font-medium text-sm transition-all duration-200 bg-foreground text-background hover:opacity-90 disabled:opacity-20 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Find Best Card
              </button>
            </div>

            {/* Results */}
            <AnimatePresence mode="wait">
              {result && (
                <motion.div
                  key={`${amount}-${category}`}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3 }}
                  className="mt-4"
                >
                  <ResultPanel result={result} />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Index;
