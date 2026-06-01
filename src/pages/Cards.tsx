import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { Search, X, ChevronRight, ShieldCheck, ArrowRight, AlertTriangle } from "lucide-react";
import { allCards, categories, categoryLabels, type Category } from "@/data/cards";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSeo } from "@/hooks/useSeo";
import {
  filterCards,
  uniqueIssuers,
  formatAnnualFee,
  topCategoriesFor,
  FEE_BUCKETS,
  DEFAULT_FILTERS,
  type CardFilters,
} from "@/lib/cardDiscovery";
import CardDetailDrawer from "@/components/CardDetailDrawer";
import FeedbackButton from "@/components/FeedbackButton";
import type { CreditCard } from "@/data/cards";

const STORAGE_KEY = "spendsmart.ownedCards.v1";

const FEATURED_CATEGORIES: { id: Category; label: string; blurb: string }[] = [
  { id: "online", label: "Online shopping", blurb: "Top picks for Amazon, Flipkart, and ecommerce" },
  { id: "groceries", label: "Groceries", blurb: "Best rewards on supermarket and quick-commerce spend" },
  { id: "fuel", label: "Fuel", blurb: "Surcharge-waiver cards and fuel-focused rewards" },
  { id: "travel", label: "Travel", blurb: "Miles, lounge access, and travel-redemption cards" },
  { id: "dining", label: "Dining", blurb: "Accelerated rewards on restaurants and food delivery" },
];

const FAQS = [
  {
    q: "How does SpendSmart estimate rewards?",
    a: "We compute rewards using each card's published category rate, monthly caps, exclusions, and the most efficient redemption path (cashback value, transfer-partner value, or statement credit). We do not factor in welcome bonuses, milestone benefits beyond stated thresholds, or one-off promotional offers.",
  },
  {
    q: "Why do last-verified dates matter?",
    a: "Issuer terms change frequently — fee waivers, capped categories, and exclusions are revised every few months. The 'Verified' badge on each card shows when our team last reconciled the card data with the issuer's MITC document. Older entries are still useful but should be re-checked before a large purchase.",
  },
  {
    q: "Should I still check the issuer's terms?",
    a: "Yes. SpendSmart is a research aid, not a substitute for the official Most Important Terms & Conditions (MITC). Reward rates can vary by MCC code, billing cycle, regional offers, and individual card variants. Always confirm with your bank before relying on a specific rate.",
  },
  {
    q: "Are these affiliate or application links?",
    a: "No. The Cards directory is display-only. We do not embed application links, affiliate tags, or bank recommendations. The goal is unbiased comparison.",
  },
];

export default function Cards() {
  const [searchParams, setSearchParams] = useSearchParams();

  useSeo({
    title: "All Indian Credit Cards — Compare Rewards | SpendSmart",
    description:
      "Browse 80+ Indian credit cards. Filter by issuer, fee, reward type, and best categories. See caps, exclusions, and best redemption paths.",
    canonicalPath: "/cards",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "All Indian Credit Cards",
        url: "https://www.bsrikar.com/cards",
        description:
          "Searchable directory of Indian credit cards with reward rates, caps, fees, and best categories.",
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://www.bsrikar.com/" },
          { "@type": "ListItem", position: 2, name: "Cards", item: "https://www.bsrikar.com/cards" },
        ],
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: FAQS.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  });

  const navigate = useNavigate();
  const initialFilters: CardFilters = useMemo(() => {
    const cat = searchParams.get("category");
    const issuer = searchParams.get("issuer");
    const reward = searchParams.get("reward") as CardFilters["reward"] | null;
    const fee = searchParams.get("fee") as CardFilters["fee"] | null;
    const search = searchParams.get("q") ?? "";
    return {
      ...DEFAULT_FILTERS,
      ...(cat && (categories as readonly string[]).includes(cat) ? { category: cat } : {}),
      ...(issuer ? { issuer } : {}),
      ...(reward && ["cashback", "rewards", "travel"].includes(reward) ? { reward } : {}),
      ...(fee && ["free", "low", "mid", "premium"].includes(fee) ? { fee } : {}),
      search: search.slice(0, 80),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [filters, setFilters] = useState<CardFilters>(initialFilters);
  const [active, setActive] = useState<CreditCard | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Reflect filters to URL (shareable, SEO-friendly)
  useEffect(() => {
    const next = new URLSearchParams();
    if (filters.category !== "all") next.set("category", filters.category);
    if (filters.issuer !== "all") next.set("issuer", filters.issuer);
    if (filters.reward !== "all") next.set("reward", filters.reward);
    if (filters.fee !== "all") next.set("fee", filters.fee);
    if (filters.search) next.set("q", filters.search);
    setSearchParams(next, { replace: true });
  }, [filters, setSearchParams]);

  const issuers = useMemo(() => uniqueIssuers(allCards), []);
  const filtered = useMemo(() => filterCards(allCards, filters), [filters]);

  function update<K extends keyof CardFilters>(key: K, value: CardFilters[K]) {
    setFilters((f) => ({ ...f, [key]: value }));
  }

  function reset() {
    setFilters(DEFAULT_FILTERS);
  }

  function selectForSpend(cardId: string) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const list: string[] = raw ? JSON.parse(raw) : [];
      if (!list.includes(cardId)) list.push(cardId);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      /* ignore */
    }
    navigate("/spend");
  }

  const activeFilterCount =
    (filters.issuer !== "all" ? 1 : 0) +
    (filters.reward !== "all" ? 1 : 0) +
    (filters.fee !== "all" ? 1 : 0) +
    (filters.category !== "all" ? 1 : 0) +
    (filters.search ? 1 : 0);

  return (
    <div className="min-h-screen bg-background pt-14">
      <header className="px-5 sm:px-8 pt-10 pb-6 max-w-6xl mx-auto">
        <p className="section-label mb-3">Card directory</p>
        <h1 className="font-display text-3xl sm:text-4xl text-foreground tracking-tight mb-3">
          All supported Indian credit cards
        </h1>
        <p className="text-muted-foreground max-w-2xl text-sm sm:text-base leading-relaxed">
          Browse {allCards.length}+ cards across HDFC, ICICI, Axis, SBI, Amex and more. Filter by issuer, fee, reward style, and best categories. This is a display-only directory — no application or affiliate links.
        </p>
      </header>

      {/* Filters */}
      <section className="px-5 sm:px-8 max-w-6xl mx-auto" aria-label="Card filters">
        <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <div className="lg:col-span-2 relative">
              <label htmlFor="card-search" className="sr-only">Search cards</label>
              <Search aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="card-search"
                value={filters.search}
                onChange={(e) => update("search", e.target.value.slice(0, 80))}
                placeholder="Search by card name or issuer…"
                className="pl-9"
              />
            </div>
            <Select value={filters.issuer} onValueChange={(v) => update("issuer", v)}>
              <SelectTrigger aria-label="Filter by issuer"><SelectValue placeholder="Issuer" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All issuers</SelectItem>
                {issuers.map((i) => (
                  <SelectItem key={i} value={i}>{i}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filters.reward} onValueChange={(v) => update("reward", v as CardFilters["reward"])}>
              <SelectTrigger aria-label="Filter by reward style"><SelectValue placeholder="Reward style" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All reward styles</SelectItem>
                <SelectItem value="cashback">Cashback</SelectItem>
                <SelectItem value="rewards">Rewards points</SelectItem>
                <SelectItem value="travel">Travel / miles</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.fee} onValueChange={(v) => update("fee", v as CardFilters["fee"])}>
              <SelectTrigger aria-label="Filter by annual fee"><SelectValue placeholder="Annual fee" /></SelectTrigger>
              <SelectContent>
                {FEE_BUCKETS.map((b) => (
                  <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select value={filters.category} onValueChange={(v) => update("category", v)}>
              <SelectTrigger className="w-auto min-w-[180px]" aria-label="Filter by best category">
                <SelectValue placeholder="Best for category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any best category</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>Best for {categoryLabels[c]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="ml-auto flex items-center gap-2">
              {activeFilterCount > 0 && (
                <Button size="sm" variant="ghost" onClick={reset}>
                  <X aria-hidden className="h-3.5 w-3.5 mr-1" />
                  Clear filters
                </Button>
              )}
              <span className="text-xs text-muted-foreground" aria-live="polite">
                {filtered.length} of {allCards.length} cards
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Results */}
      <section className="px-5 sm:px-8 max-w-6xl mx-auto py-6 sm:py-8">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
            <p className="text-sm">No cards match these filters.</p>
            <Button size="sm" variant="outline" className="mt-3" onClick={reset}>Clear filters</Button>
          </div>
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4" role="list">
            {filtered.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => { setActive(c); setDrawerOpen(true); }}
                  className="group w-full text-left premium-card-interactive p-4 sm:p-5 h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 rounded-xl"
                  aria-label={`View details for ${c.name}`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{c.issuer}</p>
                      <h2 className="font-display text-lg text-foreground tracking-tight truncate">{c.name}</h2>
                    </div>
                    <ChevronRight aria-hidden className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0 mt-1" />
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    <Badge variant="secondary" className="text-[10px] uppercase tracking-wider">{c.type}</Badge>
                    <Badge variant="outline" className="text-[10px]">{formatAnnualFee(c.annualFee)}</Badge>
                    {c.discontinued ? (
                      <Badge variant="outline" className="text-[10px] inline-flex items-center gap-1 border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10">
                        <AlertTriangle aria-hidden className="h-3 w-3" /> Existing holders only
                      </Badge>
                    ) : c.needsLiveMITCFetch ? (
                      <Badge variant="outline" className="text-[10px] inline-flex items-center gap-1 border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10">
                        <AlertTriangle aria-hidden className="h-3 w-3" /> Verification pending
                      </Badge>
                    ) : c.lastVerified && (
                      <Badge variant="outline" className="text-[10px] inline-flex items-center gap-1">
                        <ShieldCheck aria-hidden className="h-3 w-3" /> Verified
                      </Badge>
                    )}
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Best for</p>
                    <p className="text-xs text-foreground line-clamp-2">
                      {topCategoriesFor(c, 3).map((t) => t.label).join(" · ") || "General spends"}
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <CardDetailDrawer
        card={active}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onSelectForSpend={selectForSpend}
      />

      {/* Explore by category */}
      <section className="px-5 sm:px-8 max-w-6xl mx-auto py-10 border-t border-border" aria-labelledby="explore-heading">
        <p className="section-label mb-3">Explore by category</p>
        <h2 id="explore-heading" className="font-display text-2xl sm:text-3xl text-foreground tracking-tight mb-6">
          Find the right card for how you spend
        </h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" role="list">
          {FEATURED_CATEGORIES.map((cat) => (
            <li key={cat.id}>
              <Link
                to={`/cards?category=${cat.id}`}
                className="block rounded-xl border border-border bg-card p-4 hover:border-foreground/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-display text-lg text-foreground tracking-tight">{cat.label}</h3>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{cat.blurb}</p>
                  </div>
                  <ArrowRight aria-hidden className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <Link to="/best-credit-card-for-online-shopping" className="underline underline-offset-2 hover:text-foreground">Online shopping guide</Link>
          <Link to="/best-credit-card-for-groceries" className="underline underline-offset-2 hover:text-foreground">Groceries guide</Link>
          <Link to="/best-credit-card-for-fuel" className="underline underline-offset-2 hover:text-foreground">Fuel guide</Link>
          <Link to="/best-credit-card-for-travel" className="underline underline-offset-2 hover:text-foreground">Travel guide</Link>
          <Link to="/best-credit-card-for-dining" className="underline underline-offset-2 hover:text-foreground">Dining guide</Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="px-5 sm:px-8 max-w-3xl mx-auto py-10 border-t border-border" aria-labelledby="faq-heading">
        <p className="section-label mb-3">Frequently asked</p>
        <h2 id="faq-heading" className="font-display text-2xl sm:text-3xl text-foreground tracking-tight mb-6">
          About SpendSmart's card data
        </h2>
        <div className="space-y-5">
          {FAQS.map((f) => (
            <div key={f.q}>
              <h3 className="font-medium text-foreground mb-1.5">{f.q}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Cross-links */}
      <section className="px-5 sm:px-8 max-w-3xl mx-auto py-8 border-t border-border">
        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            to="/spend"
            className="flex-1 rounded-xl border border-border bg-card p-4 hover:border-foreground/40 transition-colors"
          >
            <p className="section-label mb-1">Spend Optimizer</p>
            <p className="text-sm text-foreground">Find the best card for your next purchase</p>
          </Link>
          <Link
            to="/redeem"
            className="flex-1 rounded-xl border border-border bg-card p-4 hover:border-foreground/40 transition-colors"
          >
            <p className="section-label mb-1">Redeem Optimizer</p>
            <p className="text-sm text-foreground">Get the most value from your reward balances</p>
          </Link>
        </div>
      </section>

      <footer className="px-5 sm:px-8 py-8 text-center">
        <p className="text-[11px] text-muted-foreground/70 max-w-md mx-auto leading-relaxed">
          Reward rates are estimates compiled from publicly available issuer terms. Always verify with the issuer before applying.
        </p>
      </footer>
      <FeedbackButton variant="floating" surface="cards_directory" />
    </div>
  );
}
