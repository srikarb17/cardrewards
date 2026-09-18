import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Plus, Trash2, X } from 'lucide-react';
import { useMergedCards } from '@/hooks/useCardOverrides';
import { useOwnedCards } from '@/hooks/useOwnedCards';
import { categories, categoryLabels, type Category } from '@/data/cards';
import {
  addEntry,
  clearCycle,
  currentCycleKey,
  deleteEntry,
  entriesForCardInCycle,
  getMonthlyTotal,
  hydrateSpendLogFromRemote,
  isMonthlyTotalEntry,
  loadSpendLog,
  setMonthlyTotal,
  type SpendLogEntry,
} from '@/lib/spendLog';
import {
  computeCardTracker,
  type CapStatus,
  type CapUsage,
  type CardTrackerSummary,
} from '@/lib/capTracking';
import { loadPreferences } from '@/lib/userPreferences';
import { track } from '@/lib/analytics';
import { useSeo } from '@/hooks/useSeo';

const CYCLE_LABEL_FORMATTER = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' });

function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n));
}

function statusToClasses(s: CapStatus): { bar: string; text: string } {
  if (s === 'reached') return { bar: 'bg-destructive', text: 'text-destructive' };
  if (s === 'warn') return { bar: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400' };
  return { bar: 'bg-foreground/70', text: 'text-muted-foreground' };
}

function ProgressBar({ pct, status }: { pct: number; status: CapStatus }) {
  const { bar } = statusToClasses(status);
  const width = `${Math.max(2, Math.min(100, Math.round(pct * 100)))}%`;
  return (
    <div className="w-full h-2 rounded-full bg-secondary overflow-hidden">
      <div className={`h-full ${bar} transition-all`} style={{ width }} />
    </div>
  );
}

function CapRow({ cap }: { cap: CapUsage }) {
  const { text } = statusToClasses(cap.status);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-foreground">{cap.label}</span>
        <span className={text}>
          ₹{formatCurrency(cap.used)} of ₹{formatCurrency(cap.cap)} ({Math.round(cap.pct * 100)}%)
        </span>
      </div>
      <ProgressBar pct={cap.pct} status={cap.status} />
      {cap.status === 'reached' && (
        <p className="text-xs text-destructive">
          Cap reached. Extra spend in this category earns little or no additional reward this cycle.
        </p>
      )}
    </div>
  );
}

const QUICK_ADDS = [5000, 10000, 25000];

const Tracker = () => {
  useSeo({
    title: 'Monthly Progress - Caps, milestones and thresholds | SpendSmart',
    description:
      'Enter one monthly spend total per card and see cap usage, milestone progress and monthly spend thresholds. Free tool from SpendSmart.',
    canonicalPath: '/tracker',
  });

  const { cards, loading: cardsLoading } = useMergedCards();
  const { ownedIds } = useOwnedCards(cards, cardsLoading);

  const [entries, setEntries] = useState<SpendLogEntry[]>(() => loadSpendLog());
  const preferences = useMemo(() => loadPreferences(), []);
  const cycleKey = useMemo(() => currentCycleKey(), []);
  const cycleLabel = useMemo(() => {
    const [y, m] = cycleKey.split('-').map(Number);
    return CYCLE_LABEL_FORMATTER.format(new Date(y, (m ?? 1) - 1, 1));
  }, [cycleKey]);

  // Best-effort remote hydrate on mount.
  useEffect(() => {
    let mounted = true;
    void hydrateSpendLogFromRemote().then((next) => {
      if (mounted) setEntries(next);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const ownedCards = useMemo(
    () => cards.filter((c) => ownedIds.has(c.id)),
    [cards, ownedIds],
  );

  // Monthly total editing state, keyed by card id.
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const saveTotal = (cardId: string, amount: number) => {
    const next = setMonthlyTotal(cardId, amount, cycleKey);
    setEntries(next);
    setDrafts((d) => ({ ...d, [cardId]: amount > 0 ? String(Math.round(amount)) : '' }));
    void track('monthly_total_set', {
      card_id: cardId,
      amount_bucket:
        amount <= 0 ? '0' : amount < 25000 ? '<25k' : amount < 100000 ? '25k-1L' : amount < 150000 ? '1L-1.5L' : '1.5L+',
    });
  };

  // Optional detailed log (kept for anyone who already used it).
  const [formCardId, setFormCardId] = useState<string>('');
  const [formCategory, setFormCategory] = useState<Category>('other');
  const [formAmount, setFormAmount] = useState<string>('');

  useEffect(() => {
    if (!formCardId && ownedCards.length > 0) setFormCardId(ownedCards[0].id);
  }, [ownedCards, formCardId]);

  const handleAdd = () => {
    const amt = Number(formAmount);
    if (!formCardId || !Number.isFinite(amt) || amt <= 0) return;
    const created = addEntry(formCardId, formCategory, amt);
    setEntries((prev) => [...prev, created]);
    setFormAmount('');
    void track('swipe_logged', {
      card_id: formCardId,
      category: formCategory,
      amount_bucket:
        amt < 500 ? '<500' : amt < 2000 ? '500-2k' : amt < 5000 ? '2k-5k' : amt < 10000 ? '5k-10k' : '10k+',
    });
  };

  const handleDelete = (id: string) => {
    setEntries(deleteEntry(id));
  };

  const handleClearCard = (cardId: string) => {
    if (!confirm('Reset this card to zero for the current month?')) return;
    setEntries(clearCycle(cycleKey, cardId));
    setDrafts((d) => ({ ...d, [cardId]: '' }));
  };

  const summaries: Array<{ card: (typeof cards)[number]; summary: CardTrackerSummary }> = useMemo(() => {
    return ownedCards.map((card) => ({
      card,
      summary: computeCardTracker(card, entries, cycleKey, preferences),
    }));
  }, [ownedCards, entries, cycleKey, preferences]);

  // Analytics: fire warnings/milestones once per session render key
  const firedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    for (const { card, summary } of summaries) {
      for (const cap of summary.caps) {
        if (cap.status === 'warn' || cap.status === 'reached') {
          const key = `warn:${card.id}:${cap.key}:${cap.status}`;
          if (!firedRef.current.has(key)) {
            firedRef.current.add(key);
            void track('cap_warning_shown', { card_id: card.id, cap: cap.key, status: cap.status });
          }
        }
      }
      for (const m of summary.milestones) {
        if (m.unlocked) {
          const key = `ms:${card.id}:${m.required}`;
          if (!firedRef.current.has(key)) {
            firedRef.current.add(key);
            void track('milestone_unlocked', { card_id: card.id, required_bucket: String(m.required) });
          }
        }
      }
    }
  }, [summaries]);

  return (
    <div className="min-h-[calc(100vh-3.5rem)] pt-20 pb-16 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        <header className="mb-6">
          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Monthly Progress</p>
          <h1 className="font-display text-3xl sm:text-4xl text-foreground">{cycleLabel}</h1>
          <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
            Enter one running total per card for this month. That is enough to show cap usage, milestone
            progress and monthly spend thresholds. We cannot read your bank statement, so everything here
            is estimated from the totals you enter. Caps reset on your statement date, while this page uses
            the calendar month as an approximation.
          </p>
        </header>

        {ownedCards.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            You have no cards selected yet.{' '}
            <Link to="/spend" className="text-foreground underline underline-offset-2">
              Pick your cards
            </Link>{' '}
            first, then come back to set your monthly totals.
          </p>
        ) : (
          <section className="space-y-5">
            {summaries.map(({ card, summary }) => {
              const saved = getMonthlyTotal(entries, card.id, cycleKey);
              const cycleEntries = entriesForCardInCycle(entries, card.id, cycleKey);
              const loggedSwipes = cycleEntries.filter((e) => !isMonthlyTotalEntry(e));
              const draft = drafts[card.id] ?? (saved > 0 ? String(Math.round(saved)) : '');
              const draftNum = Number(draft);
              const tier = card.monthlySpendTier;
              const totalThisMonth = cycleEntries.reduce((s, e) => s + e.amount, 0);

              return (
                <article key={card.id} className="p-4 sm:p-5 border border-border rounded-2xl bg-card">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <h3 className="font-display text-lg text-foreground">{card.name}</h3>
                      <p className="text-xs text-muted-foreground">{card.issuer}</p>
                    </div>
                    {totalThisMonth > 0 && (
                      <button
                        type="button"
                        onClick={() => handleClearCard(card.id)}
                        className="text-xs text-muted-foreground hover:text-destructive inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Reset month
                      </button>
                    )}
                  </div>

                  {/* One number per card */}
                  <div className="mb-4 space-y-2">
                    <label
                      htmlFor={`total-${card.id}`}
                      className="text-xs uppercase tracking-wider text-muted-foreground"
                    >
                      Spent so far this month
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        id={`total-${card.id}`}
                        type="number"
                        inputMode="decimal"
                        min={0}
                        placeholder="₹ total"
                        value={draft}
                        onChange={(e) => setDrafts((d) => ({ ...d, [card.id]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveTotal(card.id, Number(draft) || 0);
                        }}
                        className="h-10 w-36 px-3 rounded-lg border border-border bg-background text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => saveTotal(card.id, Number(draft) || 0)}
                        disabled={!Number.isFinite(draftNum) || draftNum < 0 || draftNum === saved}
                        className="h-10 px-4 rounded-lg bg-foreground text-background text-sm font-medium disabled:opacity-40"
                      >
                        Save
                      </button>
                      {QUICK_ADDS.map((step) => (
                        <button
                          key={step}
                          type="button"
                          onClick={() => saveTotal(card.id, saved + step)}
                          className="h-10 px-3 rounded-lg border border-border text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" /> ₹{formatCurrency(step)}
                        </button>
                      ))}
                    </div>
                    {loggedSwipes.length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        Counting your monthly total plus {loggedSwipes.length} individually logged
                        swipe{loggedSwipes.length === 1 ? '' : 's'}: ₹{formatCurrency(totalThisMonth)} in all.
                      </p>
                    )}
                    {tier && (
                      <p className="text-xs text-muted-foreground">
                        {totalThisMonth >= tier.thresholdSpend
                          ? `You are past ₹${formatCurrency(tier.thresholdSpend)} this month, so further spend earns the accelerated rate.`
                          : `₹${formatCurrency(tier.thresholdSpend - totalThisMonth)} more this month before the accelerated rate above ₹${formatCurrency(tier.thresholdSpend)} kicks in.`}
                      </p>
                    )}
                  </div>

                  {summary.hasNothingToTrack ? (
                    <p className="text-sm text-muted-foreground">
                      No caps or milestones we track for this card.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {summary.milestones.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-xs uppercase tracking-wider text-muted-foreground">Milestones</p>
                          {summary.milestones.map((m, i) => (
                            <div key={i} className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-medium text-foreground inline-flex items-center gap-1.5">
                                  {m.unlocked && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                                  ₹{formatCurrency(m.spent)} of ₹{formatCurrency(m.required)}
                                  {m.remaining > 0 && (
                                    <span className="text-muted-foreground font-normal">
                                      (₹{formatCurrency(m.remaining)} more to unlock ₹{formatCurrency(m.benefit)}
                                      {m.note ? ` ${m.note}` : ''})
                                    </span>
                                  )}
                                  {m.unlocked && (
                                    <span className="text-emerald-600 dark:text-emerald-400 font-normal">
                                      Unlocked ₹{formatCurrency(m.benefit)}{m.note ? ` ${m.note}` : ''}
                                    </span>
                                  )}
                                </span>
                                <span className="text-muted-foreground capitalize">{m.period}</span>
                              </div>
                              <ProgressBar pct={m.pct} status={m.unlocked ? 'reached' : m.pct >= 0.8 ? 'warn' : 'ok'} />
                            </div>
                          ))}
                        </div>
                      )}

                      {summary.caps.length > 0 && (
                        <div className="space-y-3">
                          <p className="text-xs uppercase tracking-wider text-muted-foreground">Caps</p>
                          {summary.caps.map((cap) => (
                            <CapRow key={cap.key} cap={cap} />
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {loggedSwipes.length > 0 && (
                    <details className="mt-4">
                      <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
                        {loggedSwipes.length} individual swipe{loggedSwipes.length === 1 ? '' : 's'} logged this month
                      </summary>
                      <ul className="mt-2 divide-y divide-border border-t border-border">
                        {loggedSwipes.map((e) => (
                          <li key={e.id} className="flex items-center justify-between py-2 text-xs">
                            <span className="text-foreground">
                              {categoryLabels[e.category as Category] ?? e.category}
                              <span className="text-muted-foreground"> · ₹{formatCurrency(e.amount)}</span>
                            </span>
                            <span className="flex items-center gap-3">
                              <span className="text-muted-foreground">
                                {new Date(e.loggedAt).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                })}
                              </span>
                              <button
                                type="button"
                                aria-label="Remove entry"
                                onClick={() => handleDelete(e.id)}
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </article>
              );
            })}
          </section>
        )}

        {/* Optional per transaction logging, no longer the main journey. */}
        {ownedCards.length > 0 && (
          <details className="mt-8 p-4 sm:p-5 border border-border rounded-2xl bg-card">
            <summary className="cursor-pointer text-sm font-medium text-foreground">
              Log a single transaction instead (optional)
            </summary>
            <p className="mt-2 text-xs text-muted-foreground">
              Useful when you want a category to count towards a category cap. Most people only need the
              monthly total above.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto]">
              <select
                aria-label="Card"
                value={formCardId}
                onChange={(e) => setFormCardId(e.target.value)}
                className="h-10 px-3 rounded-lg border border-border bg-background text-sm"
              >
                {ownedCards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Category"
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value as Category)}
                className="h-10 px-3 rounded-lg border border-border bg-background text-sm"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {categoryLabels[c]}
                  </option>
                ))}
              </select>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                placeholder="Amount ₹"
                value={formAmount}
                onChange={(e) => setFormAmount(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAdd();
                }}
                className="h-10 w-full sm:w-32 px-3 rounded-lg border border-border bg-background text-sm"
              />
              <button
                type="button"
                onClick={handleAdd}
                disabled={!formCardId || !formAmount || Number(formAmount) <= 0}
                className="h-10 px-4 rounded-lg bg-foreground text-background text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                <Plus className="w-4 h-4" /> Add
              </button>
            </div>
          </details>
        )}

        <p className="mt-8 text-xs text-muted-foreground">
          Reward and cap figures are estimates based on issuer-published rates and the totals you enter.
          There is no bank or statement connection. Actual caps, buckets and cycle dates vary by card and
          billing date. Confirm on your statement.
        </p>
      </div>
    </div>
  );
};

export default Tracker;
