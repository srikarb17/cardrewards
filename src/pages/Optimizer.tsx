import { CardVerificationBadge } from "@/components/CardDataVerification";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Sparkles, Share2, ArrowRight, TrendingUp, Trophy, Info, Loader2, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import { useSeo } from "@/hooks/useSeo";
import { useMergedCards } from "@/hooks/useCardOverrides";
import { useOwnedCards } from "@/hooks/useOwnedCards";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useOptimizerWorker } from "@/hooks/useOptimizerWorker";
import { categoryLabels, type Category, type CreditCard } from "@/data/cards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatAnnualFee } from "@/lib/cardDiscovery";
import { mergeOwnedIds } from "@/lib/mergeOwnedIds";
import { findComparePairSlug } from "@/lib/findComparePairSlug";
import {
  OPTIMIZER_CATEGORIES,
  type SpendMap,
  type ComboSize,
  type FeeFilter,
  type ComboScore,
} from "@/lib/portfolioOptimizer";

const PRESETS: { id: string; label: string; spends: SpendMap }[] = [
  {
    id: "yp",
    label: "Young professional",
    spends: { online: 15000, dining: 6000, groceries: 6000, fuel: 3000, utilities: 2000, upi: 5000, entertainment: 2000, other: 5000 },
  },
  {
    id: "family",
    label: "Family",
    spends: { groceries: 18000, online: 12000, utilities: 6000, fuel: 6000, dining: 5000, education: 8000, insurance: 4000, telecom: 2000, other: 8000 },
  },
  {
    id: "traveler",
    label: "Frequent traveler",
    spends: { travel: 25000, dining: 8000, online: 10000, fuel: 2000, utilities: 3000, other: 11000 },
  },
];

const CATEGORY_ORDER: Category[] = OPTIMIZER_CATEGORIES;

function fmtInr(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

// Static, non-computed sample rendered before any spend is entered. Values are
// illustrative (a plausible young-professional profile), NOT the output of the
// optimizer. Never fed to the worker. Watermarked as "Example" in the UI.
const EXAMPLE_COMBO: ComboScore = {
  cardIds: ["hdfc-millennia", "axis-ace"],
  routing: [
    { category: "online", monthlySpend: 15000, cardId: "hdfc-millennia", monthlyReward: 750 },
    { category: "dining", monthlySpend: 6000, cardId: "hdfc-millennia", monthlyReward: 300 },
    { category: "groceries", monthlySpend: 6000, cardId: "axis-ace", monthlyReward: 120 },
    { category: "utilities", monthlySpend: 2000, cardId: "axis-ace", monthlyReward: 100 },
    { category: "fuel", monthlySpend: 3000, cardId: "axis-ace", monthlyReward: 60 },
    { category: "other", monthlySpend: 5000, cardId: "axis-ace", monthlyReward: 75 },
  ],
  monthlyGross: 1405,
  annualGross: 16860,
  annualFees: 1000,
  feesWaived: 0,
  annualNet: 15860,
};

// Encode current state into query params.
function encodeQuery(spends: SpendMap, owned: string[], size: ComboSize, ltf: boolean): URLSearchParams {
  const p = new URLSearchParams();
  for (const cat of CATEGORY_ORDER) {
    const v = spends[cat];
    if (v && v > 0) p.set(cat, String(v));
  }
  if (owned.length) p.set("own", owned.join(","));
  p.set("size", String(size));
  if (ltf) p.set("ltf", "1");
  return p;
}

export default function Optimizer() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { cards, loading: cardsLoading } = useMergedCards();
  const { ownedIds, setOwnedIds } = useOwnedCards(cards, cardsLoading);

  const [spends, setSpends] = useState<SpendMap>(() => {
    const initial: SpendMap = {};
    for (const cat of CATEGORY_ORDER) {
      const v = searchParams.get(cat);
      if (v) {
        const n = Number(v);
        if (Number.isFinite(n) && n > 0) initial[cat] = n;
      }
    }
    return initial;
  });
  const [comboSize, setComboSize] = useState<ComboSize>(() => {
    const s = Number(searchParams.get("size"));
    return s === 1 || s === 2 || s === 3 ? (s as ComboSize) : 2;
  });
  const [feeFilter, setFeeFilter] = useState<FeeFilter>(() => (searchParams.get("ltf") === "1" ? "free" : "any"));

  // Hydrate owned from URL once cards load (?own=id1,id2)
  useEffect(() => {
    const own = searchParams.get("own");
    if (own && cards.length > 0) {
      const ids = own.split(",").map((s) => s.trim()).filter(Boolean);
      const valid = new Set(cards.map((c) => c.id));
      const filtered = ids.filter((id) => valid.has(id));
      if (filtered.length > 0) {
        setOwnedIds((prev) => mergeOwnedIds(prev, filtered));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards.length]);

  useSeo({
    title: "Best Credit Card Combo for Your Spends. Free Optimizer (2026) | SpendSmart",
    description:
      "Enter your monthly spends and SpendSmart finds the best 1-3 card combo for your profile. Net of fees, caps and exclusions. Free, unbiased.",
    canonicalPath: "/optimizer",
  });

  // Debounce spends: typing stays instant, computation lags by 150ms. The
  // worker coalesces bursts, so a short debounce no longer risks piling up
  // redundant compute passes.
  const [flushTick, setFlushTick] = useState(0);
  const debouncedSpends = useDebouncedValue(spends, 150, flushTick);

  const ownedIdsArr = useMemo(() => Array.from(ownedIds), [ownedIds]);

  // Debounced sync to URL. Keyed off debounced spends so history is calm.
  useEffect(() => {
    const t = setTimeout(() => {
      const p = encodeQuery(debouncedSpends, ownedIdsArr, comboSize, feeFilter === "free");
      setSearchParams(p, { replace: true });
    }, 300);
    return () => clearTimeout(t);
  }, [debouncedSpends, ownedIdsArr, comboSize, feeFilter, setSearchParams]);

  const totalMonthlySpend = useMemo(
    () => CATEGORY_ORDER.reduce((s, c) => s + (spends[c] ?? 0), 0),
    [spends],
  );
  const debouncedTotal = useMemo(
    () => CATEGORY_ORDER.reduce((s, c) => s + (debouncedSpends[c] ?? 0), 0),
    [debouncedSpends],
  );

  // Off-main-thread compute via Web Worker (sync fallback for SSR/prerender).
  const { result, isComputing, runOptimize } = useOptimizerWorker();

  useEffect(() => {
    if (debouncedTotal === 0 || cardsLoading) {
      runOptimize(null);
      return;
    }
    runOptimize({
      spends: debouncedSpends,
      ownedCardIds: ownedIdsArr,
      comboSize,
      feeFilter,
      cards,
    });
  }, [debouncedSpends, ownedIdsArr, comboSize, feeFilter, cards, cardsLoading, debouncedTotal, runOptimize]);

  // Pending = user typed newer values not yet fed to compute, or worker still running.
  const debouncePending = debouncedSpends !== spends;
  const showUpdating = (debouncePending || isComputing) && totalMonthlySpend > 0;

  const cardById = useMemo(() => new Map(cards.map((c) => [c.id, c] as const)), [cards]);


  const applyPreset = useCallback((id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    if (p) setSpends({ ...p.spends });
  }, []);

  const updateSpend = useCallback((cat: Category, raw: string) => {
    const clean = raw.replace(/[^\d]/g, "");
    const n = clean === "" ? 0 : Number(clean);
    setSpends((prev) => {
      const next = { ...prev };
      if (n <= 0) delete next[cat];
      else next[cat] = n;
      return next;
    });
  }, []);

  const flushNow = useCallback(() => setFlushTick((n) => n + 1), []);

  const toggleOwned = useCallback((id: string) => {
    setOwnedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, [setOwnedIds]);

  async function handleShare() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (typeof navigator !== "undefined" && "share" in navigator) {
        await (navigator as Navigator).share({ title: "My SpendSmart optimizer", url });
        return;
      }
    } catch { /* fall through */ }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Couldn't copy link");
    }
  }

  const currentNet = result?.currentPortfolio?.annualNet ?? 0;
  const bestNet = result?.bestCombo.annualNet ?? 0;

  // Sticky mobile summary: visible only while the verdict banner is scrolled
  // out of view. Uses IntersectionObserver rather than a scroll listener.
  const verdictRef = useRef<HTMLElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const [verdictVisible, setVerdictVisible] = useState(true);
  useEffect(() => {
    const el = verdictRef.current;
    if (!el || !result) {
      setVerdictVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => setVerdictVisible(entry.isIntersecting),
      { rootMargin: "-56px 0px 0px 0px", threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [result]);
  const showStickyBar = !!result && !verdictVisible && totalMonthlySpend > 0;
  const scrollToResults = useCallback(() => {
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  return (
    <div className="min-h-screen bg-background pt-14">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 md:py-14">
        <motion.header
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-8"
        >
          <p className="section-label mb-3 inline-flex items-center gap-2"><Sparkles className="w-3.5 h-3.5" /> Portfolio Optimizer</p>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl text-foreground tracking-tight leading-tight mb-3">
            The best credit card combo for <span className="italic text-muted-foreground">your</span> spends.
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base leading-relaxed max-w-2xl">
            Type in your monthly spends. We test every non-discontinued Indian credit card and every combination of 1-3 cards to find the highest net annual reward for you. Caps, exclusions and fees included.
          </p>
        </motion.header>

        <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6 lg:gap-8">
          {/* INPUT PANEL */}
          <div className="space-y-6">
            <section className="premium-card p-5">
              <p className="section-label mb-3">Quick fill</p>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p.id)}
                    className="text-xs px-3 py-1.5 rounded-full border border-border text-foreground/80 hover:text-foreground hover:border-foreground/40 transition"
                  >
                    {p.label}
                  </button>
                ))}
                {totalMonthlySpend > 0 && (
                  <button
                    type="button"
                    onClick={() => setSpends({})}
                    className="text-xs px-3 py-1.5 rounded-full border border-transparent text-muted-foreground hover:text-foreground transition"
                  >
                    Clear
                  </button>
                )}
              </div>
            </section>

            <section className="premium-card p-5">
              <p className="section-label mb-4">Monthly spend</p>
              <div className="grid grid-cols-2 gap-3">
                {CATEGORY_ORDER.map((cat) => (
                  <label key={cat} className="block">
                    <span className="text-xs text-muted-foreground">
                      {cat === "other" ? "Everything else" : categoryLabels[cat]}
                    </span>
                    <div className="mt-1 relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
                      <Input
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={spends[cat] ? String(spends[cat]) : ""}
                        onChange={(e) => updateSpend(cat, e.target.value)}
                        onBlur={flushNow}
                        placeholder="0"
                        className="pl-6 font-mono tabular-nums"
                      />
                    </div>
                  </label>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-muted-foreground">
                Total: <span className="font-mono text-foreground">{fmtInr(totalMonthlySpend)}</span>/mo
              </p>
            </section>

            <section className="premium-card p-5 space-y-4">
              <div>
                <p className="section-label mb-2">Combo size</p>
                <ToggleGroup
                  type="single"
                  value={String(comboSize)}
                  onValueChange={(v) => v && setComboSize(Number(v) as ComboSize)}
                  className="justify-start"
                >
                  <ToggleGroupItem value="1" className="text-xs">1 card</ToggleGroupItem>
                  <ToggleGroupItem value="2" className="text-xs">2 cards</ToggleGroupItem>
                  <ToggleGroupItem value="3" className="text-xs">3 cards</ToggleGroupItem>
                </ToggleGroup>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-foreground">Only lifetime-free cards</p>
                  <p className="text-[11px] text-muted-foreground">Excludes paid cards from the search.</p>
                </div>
                <Switch
                  checked={feeFilter === "free"}
                  onCheckedChange={(v) => setFeeFilter(v ? "free" : "any")}
                />
              </div>
            </section>

            <section className="premium-card p-5">
              <p className="section-label mb-3">Cards you own <span className="text-muted-foreground normal-case">({ownedIds.size})</span></p>
              <p className="text-[11px] text-muted-foreground mb-3">Optional. We compare your current setup to the best possible combo.</p>
              <OwnedCardsPicker cards={cards} ownedIds={ownedIds} onToggle={toggleOwned} />
            </section>
          </div>

          {/* RESULTS PANEL */}
          <div
            ref={resultsRef}
            className={`space-y-6 relative transition-opacity duration-200 ${showUpdating ? "opacity-60" : "opacity-100"}`}
            aria-busy={showUpdating || undefined}
          >
            {showUpdating && result && (
              <div className="absolute top-2 right-2 z-10 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground bg-card/90 backdrop-blur px-2.5 py-1 rounded-full border border-border shadow-sm">
                <Loader2 className="w-3 h-3 animate-spin" />
                Updating…
              </div>
            )}
            {!result ? (
              <div className="relative opacity-60 pointer-events-none select-none" aria-hidden>
                <div className="absolute top-3 right-3 z-10 pointer-events-auto">
                  <Badge variant="outline" className="bg-background/90 backdrop-blur text-[10px] uppercase tracking-wider">
                    Example
                  </Badge>
                </div>
                <section className="premium-card-elevated p-6 mb-6">
                  <p className="section-label mb-2 inline-flex items-center gap-2"><TrendingUp className="w-3.5 h-3.5" /> Verdict</p>
                  <h2 className="font-display text-2xl sm:text-3xl text-foreground tracking-tight">
                    You're leaving <span className="text-emerald">{fmtInr(8400)}</span>/year on the table
                  </h2>
                  <p className="mt-4 text-xs text-muted-foreground">
                    Enter your monthly spends to see your real numbers.
                  </p>
                </section>
                <ComboSection
                  title="Your best combo"
                  icon={<Trophy className="w-3.5 h-3.5" />}
                  combo={EXAMPLE_COMBO}
                  cardById={cardById}
                />
              </div>
            ) : (
              <>
                {/* Delta headline */}
                <section ref={verdictRef} className="premium-card-elevated p-6">
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                      <p className="section-label mb-2 inline-flex items-center gap-2"><TrendingUp className="w-3.5 h-3.5" /> Verdict</p>
                      {result.currentPortfolio && result.delta < 500 ? (
                        <h2 className="font-display text-2xl sm:text-3xl text-foreground tracking-tight">
                          Your current cards are already near-optimal for these spends <span aria-hidden>✓</span>
                        </h2>
                      ) : (
                        <h2 className="font-display text-2xl sm:text-3xl text-foreground tracking-tight">
                          You're leaving <span className="text-emerald">{fmtInr(result.delta)}</span>/year on the table
                        </h2>
                      )}
                    </div>
                    <Button variant="outline" size="sm" onClick={handleShare}>
                      <Share2 className="w-3.5 h-3.5 mr-1.5" /> Share
                    </Button>
                  </div>
                  {result.currentPortfolio && (
                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <StatCard label="Your current net / yr" value={fmtInr(currentNet)} />
                      <StatCard label="Best possible net / yr" value={fmtInr(bestNet)} accent />
                    </div>
                  )}
                  {result.currentPortfolio && (result.currentPortfolio.annualFees > 0 || result.currentPortfolio.feesWaived > 0) && (
                    <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
                      Your rewards work out to {fmtInr(result.currentPortfolio.annualGross)} gross per year
                      {result.currentPortfolio.annualFees > 0 && <>, minus {fmtInr(result.currentPortfolio.annualFees)} in annual fees</>}
                      {result.currentPortfolio.feesWaived > 0 && <>, with {fmtInr(result.currentPortfolio.feesWaived)} waived because your routed spends cross the issuer threshold</>}
                      . Waivers are counted only when your routed spends cross the threshold on that card.
                    </p>
                  )}
                  {!result.currentPortfolio && (
                    <p className="mt-4 text-xs text-muted-foreground">
                      Tell us which cards you already own to see how much you're missing today.
                    </p>
                  )}
                </section>

                {/* Best combo */}
                <ComboSection
                  title="Your best combo"
                  icon={<Trophy className="w-3.5 h-3.5" />}
                  combo={result.bestCombo}
                  cardById={cardById}
                />

                {/* Best addition */}
                {result.bestAddition && (
                  <section className="premium-card p-5">
                    <p className="section-label mb-2 inline-flex items-center gap-2"><Sparkles className="w-3.5 h-3.5" /> Best card to add next</p>
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                      <div>
                        <p className="font-display text-xl text-foreground tracking-tight">
                          {cardById.get(result.bestAddition.cardId)?.name ?? result.bestAddition.cardId}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Adds <span className="text-emerald font-mono">{fmtInr(result.bestAddition.incrementalAnnualNet)}</span>/yr net over your current setup.
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button asChild size="sm" variant="outline">
                          <Link to={`/cards/${encodeURIComponent(result.bestAddition.cardId)}`}>
                            See card <ArrowRight className="w-3.5 h-3.5 ml-1" />
                          </Link>
                        </Button>
                        {result.currentPortfolio && result.currentPortfolio.cardIds[0] && (
                          <Button asChild size="sm" variant="ghost">
                            <Link to={`/compare?a=${encodeURIComponent(result.currentPortfolio.cardIds[0])}&b=${encodeURIComponent(result.bestAddition.cardId)}`}>
                              vs your best
                            </Link>
                          </Button>
                        )}
                      </div>
                    </div>
                  </section>
                )}

                {/* Milestone upside */}
                {result.milestoneUpside.length > 0 && (
                  <section className="premium-card p-5">
                    <p className="section-label mb-2 inline-flex items-center gap-2"><Info className="w-3.5 h-3.5" /> Milestone upside (not counted above)</p>
                    <ul className="space-y-1.5 text-xs text-muted-foreground">
                      {result.milestoneUpside.map((m, i) => (
                        <li key={i}>
                          <span className="text-foreground">{m.cardName}:</span> {m.text}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {/* Footnote */}
                <p className="text-[11px] text-muted-foreground/80 leading-relaxed">
                  Estimates use conservative issuer point values, published monthly caps and exclusions.
                  Spend-based annual fee waivers are counted when your routed spends cross the issuer threshold.
                  Not included in the math: milestone bonuses, joining-fee vouchers, and premium
                  transfer-partner valuations. Always verify with issuer terms before applying.
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Sticky mobile summary. Visible only when verdict banner scrolled off. */}
      {showStickyBar && (
        <div
          className={`lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background/90 backdrop-blur transition-opacity duration-200 ${showUpdating ? "opacity-60" : "opacity-100"}`}
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          <div className="flex items-center justify-between gap-3 px-4 py-2 max-h-14">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground leading-tight">Best net / yr</p>
              <p className="font-mono tabular-nums text-sm text-foreground leading-tight truncate">
                {fmtInr(bestNet)}
                {result?.currentPortfolio && result.delta > 0 && (
                  <span className="ml-2 text-emerald text-xs">+{fmtInr(result.delta)} vs yours</span>
                )}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={scrollToResults} className="shrink-0">
              <ChevronUp className="w-3.5 h-3.5 mr-1" /> Results
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`rounded-xl border border-border p-4 ${accent ? "bg-emerald/5 border-emerald/30" : "bg-card"}`}>
      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={`mt-1 font-mono tabular-nums text-xl ${accent ? "text-emerald" : "text-foreground"}`}>{value}</p>
    </div>
  );
}

const ComboSection = memo(function ComboSection({
  title,
  icon,
  combo,
  cardById,
}: {
  title: string;
  icon: React.ReactNode;
  combo: ComboScore;
  cardById: Map<string, CreditCard>;
}) {
  const routedCategories = combo.routing.filter((r) => r.cardId);
  // Adjacent-pair compare links: only rendered when the pair is in the curated /compare list.
  const comparePairs = useMemo(() => {
    const out: { a: string; b: string; slug: string }[] = [];
    for (let i = 0; i < combo.cardIds.length - 1; i++) {
      for (let j = i + 1; j < combo.cardIds.length; j++) {
        const slug = findComparePairSlug(combo.cardIds[i], combo.cardIds[j]);
        if (slug) out.push({ a: combo.cardIds[i], b: combo.cardIds[j], slug });
      }
    }
    return out;
  }, [combo.cardIds]);
  return (
    <section className="premium-card p-5">
      <p className="section-label mb-3 inline-flex items-center gap-2">{icon} {title}</p>
      <div className="flex flex-wrap gap-2 mb-4">
        {combo.cardIds.map((id) => {
          const c = cardById.get(id);
          return (
            <div key={id} className="flex flex-col">
            <Link
              to={`/cards/${encodeURIComponent(id)}`}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 hover:border-foreground/40 transition"
            >
              <div>
                <p className="text-sm font-medium text-foreground">{c?.name ?? id}</p>
                <p className="text-[10px] text-muted-foreground">{c?.issuer} · {c ? formatAnnualFee(c.annualFee) : ""}</p>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-muted-foreground" />
            </Link>
            {c && <CardVerificationBadge card={c} className="px-1" />}
            </div>
          );
        })}
      </div>

      {routedCategories.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-xs">
            <thead className="bg-muted/40 text-left">
              <tr>
                <th className="px-3 py-2 font-medium text-foreground">Category</th>
                <th className="px-3 py-2 font-medium text-foreground text-right">Monthly spend</th>
                <th className="px-3 py-2 font-medium text-foreground">Use this card</th>
                <th className="px-3 py-2 font-medium text-foreground text-right">Monthly reward</th>
              </tr>
            </thead>
            <tbody>
              {routedCategories.map((r) => {
                const c = r.cardId ? cardById.get(r.cardId) : null;
                return (
                  <tr key={r.category} className="border-t border-border">
                    <td className="px-3 py-2 text-foreground">{categoryLabels[r.category]}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-muted-foreground">{fmtInr(r.monthlySpend)}</td>
                    <td className="px-3 py-2 text-foreground">{c?.name ?? "-"}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-emerald">{fmtInr(r.monthlyReward)}</td>
                  </tr>
                );
              })}
              <tr className="border-t border-border bg-muted/20 font-medium">
                <td className="px-3 py-2 text-foreground" colSpan={3}>Gross / year</td>
                <td className="px-3 py-2 text-right font-mono tabular-nums text-foreground">{fmtInr(combo.annualGross)}</td>
              </tr>
              {combo.annualFees > 0 && (
                <tr className="border-t border-border">
                  <td className="px-3 py-2 text-muted-foreground" colSpan={3}>− Annual fees</td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums text-muted-foreground">{fmtInr(combo.annualFees)}</td>
                </tr>
              )}
              {combo.feesWaived > 0 && (
                <tr className="border-t border-border">
                  <td className="px-3 py-2 text-emerald" colSpan={3}>+ Fees waived on your routed spends</td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums text-emerald">{fmtInr(combo.feesWaived)}</td>
                </tr>
              )}
              <tr className="border-t border-border bg-emerald/5">
                <td className="px-3 py-2 text-foreground font-semibold" colSpan={3}>Net / year</td>
                <td className="px-3 py-2 text-right font-mono tabular-nums text-emerald font-semibold">{fmtInr(combo.annualNet)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
      {comparePairs.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
          {comparePairs.map(({ a, b, slug }) => {
            const nameA = cardById.get(a)?.name ?? a;
            const nameB = cardById.get(b)?.name ?? b;
            const isPair = comparePairs.length === 1 && combo.cardIds.length === 2;
            return (
              <Link
                key={slug}
                to={`/compare/${slug}`}
                className="text-[11px] text-muted-foreground hover:text-foreground transition inline-flex items-center gap-1"
              >
                {isPair ? "Compare these two" : `Compare ${nameA} vs ${nameB}`}
                <ArrowRight className="w-3 h-3" />
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
});

const OwnedCardsPicker = memo(function OwnedCardsPicker({
  cards,
  ownedIds,
  onToggle,
}: {
  cards: CreditCard[];
  ownedIds: Set<string>;
  onToggle: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const active = cards.filter((c) => !c.discontinued);
    if (!q) {
      // Show owned first, then a short preview.
      const owned = active.filter((c) => ownedIds.has(c.id));
      const rest = active.filter((c) => !ownedIds.has(c.id)).slice(0, 8);
      return [...owned, ...rest];
    }
    return active
      .filter((c) => `${c.name} ${c.issuer}`.toLowerCase().includes(q))
      .slice(0, 20);
  }, [cards, ownedIds, query]);

  return (
    <div>
      <Input
        placeholder="Search cards..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="mb-3 text-sm"
      />
      <div className="flex flex-wrap gap-1.5 max-h-64 overflow-y-auto">
        {filtered.map((c) => {
          const on = ownedIds.has(c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onToggle(c.id)}
              className={`text-[11px] px-2.5 py-1 rounded-full border transition ${
                on
                  ? "bg-foreground text-background border-foreground"
                  : "border-border text-foreground/80 hover:border-foreground/40"
              }`}
            >
              {c.name}
            </button>
          );
        })}
        {filtered.length === 0 && (
          <p className="text-xs text-muted-foreground">No cards match "{query}".</p>
        )}
      </div>
      {ownedIds.size > 0 && (
        <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>{ownedIds.size} selected</span>
          <button
            type="button"
            onClick={() => Array.from(ownedIds).forEach(onToggle)}
            className="hover:text-foreground"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
});
