import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp, Loader2, MessageCircle, X } from 'lucide-react';
import { useMergedCards } from '@/hooks/useCardOverrides';
import { track } from '@/lib/analytics';
import { parseAdvisorQuestion } from '@/lib/advisorParse';
import { buildAdvisorAnswer, type AdvisorAnswer } from '@/lib/advisorAnswer';
import AnswerCard from '@/components/advisor/AnswerCard';
import logo from '@/assets/logo.png';

const EXAMPLES = [
  'I have HDFC Infinia and spend ₹50k on Amazon. What should I use?',
  'I am spending ₹2,00,000 at DMart. Which card should I use?',
  'I have Axis Atlas and HDFC Infinia, spending ₹1 lakh on flights. Which should I use?',
  'I have 80,000 Axis Atlas points. What can I do with them?',
  'I have 50,000 points on Regalia Gold. What is the best way to redeem?',
];

interface Turn {
  id: number;
  question: string;
  answer: AdvisorAnswer;
}

const AdvisorChat = () => {
  const { cards, loading } = useMergedCards();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [priorSpend, setPriorSpend] = useState<Record<string, string>>({});
  const nextId = useRef(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const priorMonthlySpend = useMemo(() => {
    const out: Record<string, number> = {};
    for (const [id, raw] of Object.entries(priorSpend)) {
      const n = Number(raw.replace(/[^\d.]/g, ''));
      if (Number.isFinite(n) && n > 0) out[id] = n;
    }
    return out;
  }, [priorSpend]);

  const askQuestion = (text: string) => {
    const question = text.trim();
    if (!question || loading) return;
    const intent = parseAdvisorQuestion(question, cards);
    const answer = buildAdvisorAnswer(intent, cards, { priorMonthlySpend });
    track('advisor_question_asked', {
      kind: intent.kind,
      answer: answer.kind,
      owned_cards: intent.ownedCardIds.length,
    });
    setTurns((prev) => [...prev, { id: nextId.current++, question, answer }]);
    setInput('');
  };

  // Recomputes the latest answer when an ephemeral monthly figure is given.
  // The figure is never saved anywhere.
  const rebuildLast = (cardId: string, value: string) => {
    const next = { ...priorSpend, [cardId]: value };
    setPriorSpend(next);
    setTurns((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      const prior: Record<string, number> = {};
      for (const [id, raw] of Object.entries(next)) {
        const n = Number(raw.replace(/[^\d.]/g, ''));
        if (Number.isFinite(n) && n > 0) prior[id] = n;
      }
      const answer = buildAdvisorAnswer(
        parseAdvisorQuestion(last.question, cards),
        cards,
        { priorMonthlySpend: prior },
      );
      return [...prev.slice(0, -1), { ...last, answer }];
    });
  };

  useEffect(() => {
    if (open) {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
      inputRef.current?.focus();
    }
  }, [open, turns]);

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-20 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-96 flex flex-col rounded-2xl border border-border bg-background shadow-lg overflow-hidden"
            role="dialog"
            aria-label="Card Advisor chat"
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border shrink-0">
              <img src={logo} alt="" width={24} height={24} className="w-5 h-5 dark:invert" />
              <div className="flex-1 min-w-0">
                <p className="font-display text-sm text-foreground leading-tight">Card Advisor</p>
                <p className="text-[11px] text-muted-foreground leading-tight">
                  Answers from verified card data. Nothing is saved.
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close Card Advisor"
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-3 min-h-0">
              {turns.length === 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground px-1">
                    Try asking
                  </p>
                  {EXAMPLES.map((e) => (
                    <button
                      key={e}
                      onClick={() => askQuestion(e)}
                      className="block w-full text-left text-xs px-3 py-2.5 rounded-xl border border-border hover:bg-secondary transition-colors text-foreground"
                    >
                      {e}
                    </button>
                  ))}
                </div>
              )}

              {turns.map((turn) => (
                <div key={turn.id} className="space-y-2">
                  <p className="text-xs text-foreground bg-secondary rounded-2xl rounded-br-sm px-3 py-2 ml-auto w-fit max-w-[85%]">
                    {turn.question}
                  </p>
                  <AnswerCard
                    answer={turn.answer}
                    priorSpend={priorSpend}
                    onPriorSpend={rebuildLast}
                  />
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                askQuestion(input);
              }}
              className="shrink-0 border-t border-border p-2.5 flex items-end gap-2"
            >
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    askQuestion(input);
                  }
                }}
                rows={1}
                placeholder="Ask about a purchase or your points"
                aria-label="Ask the Card Advisor"
                className="flex-1 resize-none rounded-xl border border-border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring/20 min-h-[2.25rem] max-h-24"
              />
              <button
                type="submit"
                aria-label="Send question"
                disabled={loading || input.trim() === ''}
                className="h-9 w-9 shrink-0 rounded-xl bg-foreground text-background flex items-center justify-center disabled:opacity-40"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUp className="w-4 h-4" />}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close Card Advisor' : 'Open Card Advisor'}
        aria-expanded={open}
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 h-12 w-12 rounded-full bg-foreground text-background shadow-lg flex items-center justify-center hover:opacity-90 transition-opacity"
      >
        {open ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
      </button>
    </>
  );
};

export default AdvisorChat;
