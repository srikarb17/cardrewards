import { useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Share2,
  Tag,
  Gift,
} from "lucide-react";
import { toast } from "sonner";
import { useSeo } from "@/hooks/useSeo";
import { allCards, categoryLabels, type Category, type CreditCard } from "@/data/cards";
import { describeVerification } from "@/lib/verification";
import { formatAnnualFee } from "@/lib/cardDiscovery";
import { formatEffectivePct } from "@/lib/cardEffectiveRates";
import {
  buildComparisonRows,
  canonicalComparePath,
  isCanonicalOrder,
  parseComparePair,
  summarizeComparison,
  type ComparisonSide,
} from "@/lib/comparison";
import { popularComparisons } from "@/data/comparisons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import ComparePicker from "./ComparePicker";

function typeLabel(type: string) {
  if (type === "cashback") return "Cashback";
  if (type === "travel") return "Travel / miles";
  return "Rewards points";
}

function CellPct({ side, isWinner }: { side: ComparisonSide; isWinner: boolean }) {
  if (side.excluded) {
    return <span className="text-xs text-muted-foreground italic">Excluded</span>;
  }
  return (
    <span
      className={`font-mono tabular-nums ${
        isWinner ? "font-semibold text-foreground" : "text-muted-foreground"
      }`}
    >
      {formatEffectivePct(side.pct)}
    </span>
  );
}

function CardHead({ card }: { card: CreditCard }) {
  const v = describeVerification(card.lastVerified, {
    needsLiveMITCFetch: card.needsLiveMITCFetch,
    discontinued: card.discontinued,
  });
  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5 mb-2">
        <Badge variant="outline" className="text-[10px] uppercase tracking-wider">
          {card.issuer}
        </Badge>
        <Badge variant="secondary" className="text-[10px] uppercase tracking-wider">
          {typeLabel(card.type)}
        </Badge>
        <Badge variant="outline" className="text-[10px]">
          {formatAnnualFee(card.annualFee)}
        </Badge>
        {card.discontinued ? (
          <Badge variant="outline" className="text-[10px] inline-flex items-center gap-1 border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10">
            <AlertTriangle aria-hidden className="h-3 w-3" /> Discontinued
          </Badge>
        ) : card.lastVerified ? (
          <Badge variant="outline" className="text-[10px] inline-flex items-center gap-1">
            <ShieldCheck aria-hidden className="h-3 w-3" /> Verified
          </Badge>
        ) : null}
      </div>
      <h2 className="font-display text-xl sm:text-2xl text-foreground tracking-tight leading-tight">
        <Link to={`/cards/${card.id}`} className="hover:underline underline-offset-4">
          {card.name}
        </Link>
      </h2>
      <p className="text-[11px] text-muted-foreground mt-1">
        {v.absolute ? `Verified ${v.absolute}` : "Verification pending"}
      </p>
    </div>
  );
}

function CapsAndMilestones({ card }: { card: CreditCard }) {
  const items: React.ReactNode[] = [];
  if (card.cashbackCap) {
    items.push(
      <li key="cap">
        <Tag aria-hidden className="inline h-3.5 w-3.5 mr-1.5 -mt-0.5" />
        Overall cashback capped at ₹{card.cashbackCap.toLocaleString("en-IN")} / cycle.
      </li>,
    );
  }
  card.cashbackSubCaps?.forEach((sub, i) =>
    items.push(
      <li key={`sub-${i}`}>
        <Tag aria-hidden className="inline h-3.5 w-3.5 mr-1.5 -mt-0.5" />
        <span className="capitalize">{sub.bucket}</span> sub-cap: ₹
        {sub.cap.toLocaleString("en-IN")} / {sub.period}.
      </li>,
    ),
  );
  card.categoryCaps?.forEach((c, i) =>
    items.push(
      <li key={`cc-${i}`}>
        <Tag aria-hidden className="inline h-3.5 w-3.5 mr-1.5 -mt-0.5" />
        {categoryLabels[c.category as Category] ?? c.category}:{" "}
        {c.unit === "rupees" ? "₹" : ""}
        {c.cap.toLocaleString("en-IN")}
        {c.unit === "points" ? " pts" : ""} / {c.period}
        {c.note ? ` — ${c.note}` : ""}
      </li>,
    ),
  );
  [...(card.milestones ?? []), ...(card.milestone ? [card.milestone] : [])].forEach((m, i) =>
    items.push(
      <li key={`ms-${i}`}>
        <Gift aria-hidden className="inline h-3.5 w-3.5 mr-1.5 -mt-0.5" />
        Spend ₹{m.spendRequired.toLocaleString("en-IN")} / {m.period} → ₹
        {m.benefit.toLocaleString("en-IN")} benefit
        {m.note ? ` (${m.note})` : ""}
      </li>,
    ),
  );
  if (items.length === 0) {
    return <p className="text-xs text-muted-foreground">No published caps or milestones.</p>;
  }
  return <ul className="space-y-1.5 text-xs text-muted-foreground leading-relaxed">{items}</ul>;
}

export default function CardCompare() {
  const { pair } = useParams<{ pair: string }>();
  const parsed = parseComparePair(pair);
  const [openA, setOpenA] = useState(false);
  const [openB, setOpenB] = useState(false);

  const cards = useMemo(() => {
    if (!parsed) return null;
    const a = allCards.find((c) => c.id === parsed.a);
    const b = allCards.find((c) => c.id === parsed.b);
    if (!a || !b) return null;
    return { a, b };
  }, [parsed]);

  const rows = useMemo(
    () => (cards ? buildComparisonRows(cards.a, cards.b) : []),
    [cards],
  );
  const summary = useMemo(() => summarizeComparison(rows), [rows]);

  const canonPath = parsed ? canonicalComparePath(parsed.a, parsed.b) : "/compare";
  const inCanonicalOrder = parsed ? isCanonicalOrder(parsed.a, parsed.b) : true;

  useSeo({
    title: cards
      ? `${cards.a.name} vs ${cards.b.name} (2026): Rewards, Fees & Which Wins — SpendSmart`
      : "Compare credit cards — SpendSmart",
    description: cards
      ? `${cards.a.name} vs ${cards.b.name}: side-by-side rewards, caps, fees and category winners for Indian shoppers. Verified against issuer terms.`.slice(0, 158)
      : "Pick two Indian credit cards to compare rewards, caps and fees.",
    canonicalPath: canonPath,
    noindex: !cards,
  });

  if (!parsed || !cards) return <ComparePicker />;
  if (!inCanonicalOrder) return <Navigate replace to={canonPath} />;

  const { a, b } = cards;
  const verdict =
    summary.aWins === summary.bWins
      ? `${a.name} and ${b.name} are neck and neck — ${summary.aWins} categories each, ${summary.ties} tied.`
      : summary.aWins > summary.bWins
      ? `${a.name} leads in ${summary.aWins} categories · ${b.name} leads in ${summary.bWins} · ${summary.ties} tied.`
      : `${b.name} leads in ${summary.bWins} categories · ${a.name} leads in ${summary.aWins} · ${summary.ties} tied.`;

  async function handleShare() {
    const url = `https://www.bsrikar.com${canonPath}`;
    const shareData = { title: `${a.name} vs ${b.name}`, text: verdict, url };
    try {
      if (typeof navigator !== "undefined" && "share" in navigator) {
        await (navigator as Navigator).share(shareData);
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

  const relatedPairs = popularComparisons
    .filter(([x, y]) => (x === a.id || y === a.id || x === b.id || y === b.id) && !(x === a.id && y === b.id) && !(x === b.id && y === a.id))
    .slice(0, 6);

  return (
    <div className="min-h-screen bg-background pt-14">
      <article className="max-w-5xl mx-auto px-5 sm:px-8 py-10 md:py-14">
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-muted-foreground">
          <ol className="flex items-center gap-1.5 flex-wrap">
            <li><Link to="/" className="hover:text-foreground">Home</Link></li>
            <li aria-hidden>/</li>
            <li><Link to="/compare" className="hover:text-foreground">Compare</Link></li>
            <li aria-hidden>/</li>
            <li className="text-foreground truncate max-w-[280px]" aria-current="page">
              {a.name} vs {b.name}
            </li>
          </ol>
        </nav>

        <motion.header
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-8"
        >
          <p className="section-label mb-2">Head-to-head</p>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl text-foreground tracking-tight leading-tight mb-4">
            {a.name} <span className="text-muted-foreground">vs</span> {b.name}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-3xl">
            {verdict}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button asChild size="sm">
              <Link to={`/spend?card=${encodeURIComponent(a.id)}`}>
                Calculate with {a.name}
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to={`/spend?card=${encodeURIComponent(b.id)}`}>
                Calculate with {b.name}
              </Link>
            </Button>
            <Button size="sm" variant="ghost" onClick={handleShare}>
              <Share2 aria-hidden className="h-4 w-4 mr-1" /> Share
            </Button>
          </div>
        </motion.header>

        {/* Side-by-side header cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-10">
          <div className="rounded-xl border border-border bg-card p-4">
            <CardHead card={a} />
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <CardHead card={b} />
          </div>
        </section>

        {/* Category-by-category table */}
        <section className="mb-10" aria-labelledby="cats-heading">
          <p className="section-label mb-2">Category-by-category</p>
          <h2 id="cats-heading" className="font-display text-2xl sm:text-3xl text-foreground tracking-tight mb-4">
            Which card wins each spend category
          </h2>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-sm min-w-[520px]">
              <thead className="bg-muted/40 text-left">
                <tr>
                  <th className="px-4 py-3 font-medium text-foreground">Category</th>
                  <th className="px-4 py-3 font-medium text-foreground text-right">{a.name}</th>
                  <th className="px-4 py-3 font-medium text-foreground text-right">{b.name}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.key}
                    className={`border-t border-border align-top ${r.isDefault ? "bg-secondary/20" : ""}`}
                  >
                    <td className="px-4 py-3 text-foreground">{r.label}</td>
                    <td className={`px-4 py-3 text-right ${r.winner === "a" ? "bg-primary/5" : ""}`}>
                      <CellPct side={r.a} isWinner={r.winner === "a"} />
                    </td>
                    <td className={`px-4 py-3 text-right ${r.winner === "b" ? "bg-primary/5" : ""}`}>
                      <CellPct side={r.b} isWinner={r.winner === "b"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-muted-foreground/80 mt-2 leading-relaxed">
            Effective % uses conservative point valuation (₹pointConversion per point). Travel cards may realize more when redeemed via miles/partner transfers — see each card's detail page.
          </p>
        </section>

        {/* Caps & milestones */}
        <section className="mb-10" aria-labelledby="caps-heading">
          <p className="section-label mb-2">Caps &amp; milestones</p>
          <h2 id="caps-heading" className="font-display text-2xl text-foreground tracking-tight mb-4">
            What each card lets you earn per cycle
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border p-4">
              <p className="text-sm font-medium text-foreground mb-2">{a.name}</p>
              <CapsAndMilestones card={a} />
            </div>
            <div className="rounded-xl border border-border p-4">
              <p className="text-sm font-medium text-foreground mb-2">{b.name}</p>
              <CapsAndMilestones card={b} />
            </div>
          </div>
        </section>

        {/* Fine print — collapsible per card */}
        <section className="mb-10" aria-labelledby="fine-heading">
          <p className="section-label mb-2">Fine print</p>
          <h2 id="fine-heading" className="font-display text-2xl text-foreground tracking-tight mb-4">
            The gotchas issuers hide in MITC
          </h2>
          <div className="space-y-3">
            {[
              { card: a, open: openA, setOpen: setOpenA },
              { card: b, open: openB, setOpen: setOpenB },
            ].map(({ card, open, setOpen }) => (
              <div key={card.id} className="rounded-xl border border-border overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpen(!open)}
                  className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left hover:bg-secondary/40 transition-colors"
                >
                  <span className="text-sm font-medium text-foreground">{card.name} — fine print</span>
                  {open ? (
                    <ChevronUp aria-hidden className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronDown aria-hidden className="h-4 w-4 text-muted-foreground" />
                  )}
                </button>
                {open && (
                  <div className="px-4 pb-4 space-y-3">
                    {card.rewardCurrencyNote && (
                      <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-100 leading-relaxed">
                        {card.rewardCurrencyNote}
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
                      {card.warningNote ?? "No specific warnings on file — always confirm with the issuer's latest MITC."}
                    </p>
                    {card.excludedCategories && card.excludedCategories.length > 0 && (
                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1">Excluded</p>
                        <div className="flex flex-wrap gap-1.5">
                          {card.excludedCategories.map((c) => (
                            <Badge key={c} variant="outline" className="text-[10px]">
                              {categoryLabels[c as Category] ?? c}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    <Link
                      to={`/cards/${card.id}`}
                      className="inline-flex items-center gap-1 text-xs underline underline-offset-2 hover:text-foreground"
                    >
                      Full details for {card.name} <ArrowRight aria-hidden className="h-3 w-3" />
                    </Link>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* More comparisons */}
        {relatedPairs.length > 0 && (
          <section className="mb-10" aria-labelledby="more-heading">
            <p className="section-label mb-2">More comparisons</p>
            <h2 id="more-heading" className="font-display text-2xl text-foreground tracking-tight mb-4">
              Compare against other popular cards
            </h2>
            <div className="flex flex-wrap gap-2">
              {relatedPairs.map(([x, y]) => {
                const cx = allCards.find((c) => c.id === x);
                const cy = allCards.find((c) => c.id === y);
                if (!cx || !cy) return null;
                return (
                  <Link key={`${x}-${y}`} to={canonicalComparePath(x, y)}>
                    <Badge variant="outline" className="text-xs cursor-pointer hover:bg-secondary py-1.5 px-3">
                      <ArrowLeftRight aria-hidden className="h-3 w-3 mr-1" />
                      {cx.name} vs {cy.name}
                    </Badge>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        <div className="pt-6 border-t border-border text-center">
          <Button asChild variant="outline">
            <Link to="/compare">Compare different cards</Link>
          </Button>
        </div>
      </article>
    </div>
  );
}
