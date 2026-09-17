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
  hydrateSpendLogFromRemote,
  loadSpendLog,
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

const Tracker = () => {
  useSeo({
    title: 'Spend Tracker - Track cap usage and milestones | SpendSmart',
    description:
      'Log your card swipes and track cashback caps and milestone progress by billing cycle. Free tool from SpendSmart.',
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

  // Add-row state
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
    const next = deleteEntry(id);
    setEntries(next);
  };

  const handleClearCard = (cardId: string) => {
    if (!confirm('Remove all logged swipes for this card in the current cycle?')) return;
    const next = clearCycle(cycleKey, cardId);
    setEntries(next);
  };

  // Compute summaries per owned card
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
          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Spend Tracker</p>
          <h1 className="font-display text-3xl sm:text-4xl text-foreground">Cycle: {cycleLabel}</h1>
          <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
            Caps reset on your statement date. This tracker uses the calendar month as an approximation,
            so verify against your statement.
          </p>
        </header>

        {/* Add row */}
        <section className="mb-8 p-4 sm:p-5 border border-border rounded-2xl bg-card">
          <h2 className="font-display text-lg text-foreground mb-3">Log a swipe</h2>
          {ownedCards.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              You have no cards selected yet.{' '}
              <Link to="/spend" className="text-foreground underline underline-offset-2">
                Pick your cards
              </Link>{' '}
              first, then come back to log swipes.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto]">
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
          )}
        </section>

        {/* Per-card panels */}
        {ownedCards.length > 0 && (
          <section className="space-y-5">
            {summaries.map(({ card, summary }) => {
              const cycleEntries = entriesForCardInCycle(entries, card.id, cycleKey);
              return (
                <article key={card.id} className="p-4 sm:p-5 border border-border rounded-2xl bg-card">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <h3 className="font-display text-lg text-foreground">{card.name}</h3>
                      <p className="text-xs text-muted-foreground">{card.issuer}</p>
                    </div>
                    {cycleEntries.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleClearCard(card.id)}
                        className="text-xs text-muted-foreground hover:text-destructive inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Clear this month
                      </button>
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

                  {cycleEntries.length > 0 && (
                    <details className="mt-4">
                      <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
                        {cycleEntries.length} swipe{cycleEntries.length === 1 ? '' : 's'} logged this cycle
                      </summary>
                      <ul className="mt-2 divide-y divide-border border-t border-border">
                        {cycleEntries.map((e) => (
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

        <p className="mt-8 text-xs text-muted-foreground">
          Reward and cap figures are estimates based on issuer-published rates. Actual caps, buckets, and
          cycle dates vary by card and billing date. Confirm on your statement.
        </p>
      </div>
    </div>
  );
};

export default Tracker;
