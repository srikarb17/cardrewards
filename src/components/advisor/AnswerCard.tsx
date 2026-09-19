import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { categoryLabels } from '@/data/cards';
import type { AdvisorAnswer } from '@/lib/advisorAnswer';

const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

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
      <div className="rounded-2xl border border-border p-3">
        <p className="text-sm text-foreground">{answer.question}</p>
      </div>
    );
  }

  if (answer.kind === 'empty') {
    return (
      <div className="rounded-2xl border border-border p-3">
        <p className="text-sm text-foreground">{answer.message}</p>
      </div>
    );
  }

  if (answer.kind === 'redeem') {
    const { card, points, best, options, transferQuotes, redemption } = answer;
    return (
      <div className="rounded-2xl border border-border p-3 space-y-2.5">
        <p className="font-display text-lg text-foreground">{best.method}</p>
        <p className="text-sm text-foreground">
          {points.toLocaleString('en-IN')} {card.name} points, about{' '}
          <strong>{rupees(answer.bestValue)}</strong> this way.
        </p>
        <p className="text-xs text-muted-foreground">
          {best.valueType === 'verified'
            ? 'This value is confirmed by the bank.'
            : 'This rupee value is an estimate and depends on how you redeem.'}
        </p>

        <button
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          How I calculated this
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>

        {open && (
          <div className="space-y-2.5 text-xs border-t border-border pt-2.5">
            <ul className="space-y-1">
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
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">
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
              <p className="text-[11px] text-muted-foreground">
                Source:{' '}
                <a href={best.sourceUrl} target="_blank" rel="noreferrer" className="underline">
                  {best.sourceLabel}
                </a>
                {redemption.lastVerified ? `, checked ${redemption.lastVerified}` : ''}
              </p>
            )}
          </div>
        )}

        <div className="flex gap-3 pt-0.5 text-xs">
          <Link to="/redeem" className="underline">Open Redeem</Link>
          <Link to={`/cards/${card.id}`} className="underline">{card.name} details</Link>
        </div>
      </div>
    );
  }

  const { best, others, reason, scope, amount, categoryLabel, merchantLabel, tierCards } = answer;
  const b = best.breakdown;

  return (
    <div className="rounded-2xl border border-border p-3 space-y-2.5">
      <p className="font-display text-lg text-foreground">Use {best.card.name}</p>
      <p className="text-sm text-foreground">
        Estimated reward: <strong>{rupees(best.rewardValue)}</strong> on {rupees(amount)} at{' '}
        {merchantLabel ?? categoryLabel}
      </p>
      <p className="text-xs text-muted-foreground">Why: {reason}</p>
      {scope === 'owned' ? (
        <p className="text-[11px] text-muted-foreground">
          Looking only at the cards you said you hold.
        </p>
      ) : (
        <p className="text-[11px] text-muted-foreground">
          Looking across every supported card. Tell me which cards you hold to narrow this down.
        </p>
      )}

      {tierCards.length > 0 && (
        <div className="rounded-xl bg-secondary/60 p-2.5 space-y-2">
          {tierCards.map((c) => (
            <label key={c.id} className="block text-[11px] text-muted-foreground">
              {c.name} earns a different rate past{' '}
              {rupees(c.monthlySpendTier!.thresholdSpend)} in a calendar month. Already spent this
              month?
              <input
                inputMode="numeric"
                value={priorSpend[c.id] ?? ''}
                onChange={(e) => onPriorSpend(c.id, e.target.value)}
                placeholder="e.g. 140000"
                className="mt-1 block w-32 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
              />
            </label>
          ))}
          <p className="text-[11px] text-muted-foreground">
            This number is used for this answer only. Nothing is saved and we have no access to
            your bank statements.
          </p>
        </div>
      )}

      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        How I calculated this
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="space-y-1.5 text-xs border-t border-border pt-2.5">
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
            <p className="text-[11px] text-muted-foreground">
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
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground mt-1.5 mb-1">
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

      <div className="flex flex-wrap gap-x-3 gap-y-1 pt-0.5 text-xs">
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

export default AnswerCard;
