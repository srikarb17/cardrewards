import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUp, ChevronDown, Loader2, MessageCircle } from 'lucide-react';
import { useMergedCards } from '@/hooks/useCardOverrides';
import { useSeo } from '@/hooks/useSeo';
import { track } from '@/lib/analytics';
import { parseAdvisorQuestion } from '@/lib/advisorParse';
import { buildAdvisorAnswer, type AdvisorAnswer } from '@/lib/advisorAnswer';
import { categoryLabels } from '@/data/cards';

const EXAMPLES = [
  'I have HDFC Infinia and spend ₹50k on Amazon. What should I use?',
  'I am spending ₹2,00,000 at DMart. Which card should I use?',
  'I have Axis Atlas and HDFC Infinia, spending ₹1 lakh on flights. Which should I use?',
  'I have 80,000 Axis Atlas points. What can I do with them?',
];

const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

interface Turn {
  id: number;
  question: string;
  answer: AdvisorAnswer;
}

const Advisor = () => {
  const { cards, loading } = useMergedCards();
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [priorSpend, setPriorSpend] = useState<Record<string, string>>({});
  const nextId = useRef(1);

  useSeo({
    title: 'Card Advisor. Ask which card to use | SpendSmart',
    description:
      'Ask in plain English which credit card to use for a purchase, or what to do with your reward points. Answers come from verified card data.',
    canonicalPath: '/advisor',
  });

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

  return (
    <div className="min-h-[calc(100vh-3.5rem)] pt-20 pb-28 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto">
        <header className="mb-6">
          <h1 className="font-display text-3xl sm:text-4xl text-foreground tracking-tight flex items-center gap-2">
            <MessageCircle className="w-6 h-6 text-muted-foreground" />
            Card Advisor
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Ask in plain English. Every answer is worked out from the same verified card data as
            the Spend and Redeem pages.
          </p>
        </header>

        {turns.length === 0 && (
          <div className="mb-6 space-y-2">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Try asking</p>
            {EXAMPLES.map((e) => (
              <button
                key={e}
                onClick={() => askQuestion(e)}
                className="block w-full text-left text-sm px-4 py-3 rounded-xl border border-border hover:bg-secondary transition-colors"
              >
                {e}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-6">
          {turns.map((turn) => (
            <motion.div
              key={turn.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              <p className="text-sm text-foreground bg-secondary rounded-2xl rounded-br-sm px-4 py-2.5 ml-auto w-fit max-w-[85%]">
                {turn.question}
              </p>
              <AnswerCard
                answer={turn.answer}
                priorSpend={priorSpend}
                onPriorSpend={rebuildLast}
              />
            </motion.div>
          ))}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-background/90 backdrop-blur-md border-t border-border px-4 sm:px-6 py-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion(input);
          }}
          className="max-w-2xl mx-auto flex items-end gap-2"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                askQuestion(input);
              }
            }}
            rows={1}
            autoFocus
            placeholder="Ask about a purchase or your points"
            aria-label="Ask the Card Advisor"
            className="flex-1 resize-none rounded-xl border border-border bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring/20"
          />
          <button
            type="submit"
            aria-label="Send question"
            disabled={loading || input.trim() === ''}
            className="h-11 w-11 shrink-0 rounded-xl bg-foreground text-background flex items-center justify-center disabled:opacity-40"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUp className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
};

const AnswerCard = ({
  answer,
  priorSpend,
  onPriorSpend,
}: {
  answer: AdvisorAnswer;
  priorSpend: Record<string, string>;
  onPriorSpend: (cardId: string, value: string) => void;
}) => {
  const [open, setOpen] = useState(false);

  if (answer.kind === 'clarify') {
    return (
      <div className="rounded-2xl border border-border p-4">
        <p className="text-sm text-foreground">{answer.question}</p>
      </div>
    );
  }

  if (answer.kind === 'empty') {
    return (
      <div className="rounded-2xl border border-border p-4">
        <p className="text-sm text-foreground">{answer.message}</p>
      </div>
    );
  }

  if (answer.kind === 'redeem') {
    const { card, points, best, options, transferQuotes, redemption } = answer;
    return (
      <div className="rounded-2xl border border-border p-4 space-y-3">
        <p className="font-display text-xl text-foreground">{best.method}</p>
        <p className="text-sm text-foreground">
          {points.toLocaleString('en-IN')} {card.name} points, about{' '}
          <strong>{rupees(answer.bestValue)}</strong> this way.
        </p>
        <p className="text-sm text-muted-foreground">
          {best.valueType === 'verified'
            ? 'This value is confirmed by the bank.'
            : 'This rupee value is an estimate and depends on how you redeem.'}
        </p>

        <button
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          How I calculated this
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>

        {open && (
          <div className="space-y-3 text-sm border-t border-border pt-3">
            <ul className="space-y-1.5">
              {options.slice(0, 5).map((o) => (
                <li key={o.method} className="flex justify-between gap-3">
                  <span className="text-muted-foreground">
                    {o.method}
                    {o.valueType !== 'verified' && ' (estimate)'}
                  </span>
                  <span>{rupees(o.valuePerPoint * points)}</span>
                </li>
              ))}
            </ul>
            {transferQuotes.length > 0 && (
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">
                  Transfer to miles and points
                </p>
                <ul className="space-y-1">
                  {transferQuotes.slice(0, 6).map((q) => (
                    <li key={q.partner.program} className="text-muted-foreground">
                      {q.partner.program}:{' '}
                      {q.units != null
                        ? `${Math.round(q.units).toLocaleString('en-IN')} ${q.partner.currency}`
                        : 'ratio not confirmed, so no conversion shown'}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {best.sourceUrl && (
              <p className="text-xs text-muted-foreground">
                Source:{' '}
                <a href={best.sourceUrl} target="_blank" rel="noreferrer" className="underline">
                  {best.sourceLabel}
                </a>
                {redemption.lastVerified ? `, checked ${redemption.lastVerified}` : ''}
              </p>
            )}
          </div>
        )}

        <div className="flex gap-3 pt-1 text-sm">
          <Link to="/redeem" className="underline">Open Redeem</Link>
          <Link to={`/cards/${card.id}`} className="underline">{card.name} details</Link>
        </div>
      </div>
    );
  }

  const { best, others, reason, scope, amount, categoryLabel, merchantLabel, tierCards } = answer;
  const b = best.breakdown;

  return (
    <div className="rounded-2xl border border-border p-4 space-y-3">
      <p className="font-display text-xl text-foreground">Use {best.card.name}</p>
      <p className="text-sm text-foreground">
        Estimated reward: <strong>{rupees(best.rewardValue)}</strong> on {rupees(amount)} at{' '}
        {merchantLabel ?? categoryLabel}
      </p>
      <p className="text-sm text-muted-foreground">Why: {reason}</p>
      {scope === 'owned' ? (
        <p className="text-xs text-muted-foreground">
          Looking only at the cards you said you hold.
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          Looking across every supported card. Tell me which cards you hold to narrow this down.
        </p>
      )}

      {tierCards.length > 0 && (
        <div className="rounded-xl bg-secondary/60 p-3 space-y-2">
          {tierCards.map((c) => (
            <label key={c.id} className="block text-xs text-muted-foreground">
              {c.name} earns a different rate past{' '}
              {rupees(c.monthlySpendTier!.thresholdSpend)} in a calendar month. Already spent this
              month?
              <input
                inputMode="numeric"
                value={priorSpend[c.id] ?? ''}
                onChange={(e) => onPriorSpend(c.id, e.target.value)}
                placeholder="e.g. 140000"
                className="mt-1 block w-40 rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm text-foreground"
              />
            </label>
          ))}
          <p className="text-xs text-muted-foreground">
            This number is used for this answer only. Nothing is saved and we have no access to
            your bank statements.
          </p>
        </div>
      )}

      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        How I calculated this
        <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="space-y-2 text-sm border-t border-border pt-3">
          <p className="text-muted-foreground">{b.baseExplanation}</p>
          {b.travelExplanation && <p className="text-muted-foreground">{b.travelExplanation}</p>}
          {b.milestoneExplanation && (
            <p className="text-muted-foreground">{b.milestoneExplanation}</p>
          )}
          {b.capApplied && <p className="text-muted-foreground">{b.capApplied}</p>}
          {b.merchantNote && <p className="text-muted-foreground">{b.merchantNote}</p>}
          {b.cardNote && <p className="text-muted-foreground">{b.cardNote}</p>}
          {b.warning && <p className="text-muted-foreground">{b.warning}</p>}
          {best.card.excludedCategories?.length ? (
            <p className="text-muted-foreground">
              Not eligible on:{' '}
              {best.card.excludedCategories
                .map((c) => categoryLabels[c as keyof typeof categoryLabels] ?? c)
                .join(', ')}
            </p>
          ) : null}
          {best.card.lastVerified && (
            <p className="text-xs text-muted-foreground">
              Card data checked {best.card.lastVerified}
              {best.card.sourceUrl && (
                <>
                  {', '}
                  <a href={best.card.sourceUrl} target="_blank" rel="noreferrer" className="underline">
                    source
                  </a>
                </>
              )}
            </p>
          )}
          {others.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground mt-2 mb-1">
                Other cards considered
              </p>
              <ul className="space-y-1">
                {others.slice(0, 5).map((o) => (
                  <li key={o.card.id} className="flex justify-between gap-3 text-muted-foreground">
                    <span>{o.card.name}</span>
                    <span>{o.excluded ? 'Not eligible' : rupees(o.rewardValue)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-3 pt-1 text-sm">
        <Link to={`/spend?category=${answer.category}`} className="underline">Open Spend</Link>
        {others.length > 0 && (
          <Link to={`/compare/${best.card.id}-vs-${others[0].card.id}`} className="underline">
            Compare with {others[0].card.name}
          </Link>
        )}
        <Link to={`/cards/${best.card.id}`} className="underline">{best.card.name} details</Link>
      </div>
    </div>
  );
};

export default Advisor;
