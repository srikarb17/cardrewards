import { useMemo } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  ShieldCheck,
  ExternalLink,
  Share2,
  Gift,
  Tag,
  Calendar,
  Coins,
  Plane,
} from "lucide-react";
import { toast } from "sonner";
import { useMergedCards } from "@/hooks/useCardOverrides";
import { useSeo } from "@/hooks/useSeo";
import { categoryLabels, type Category, allCards } from "@/data/cards";
import { cardRedemptions } from "@/data/redemptions";
import { getActiveRules } from "@/data/merchantRewardRules";
import { merchants } from "@/data/merchants";
import { describeVerification } from "@/lib/verification";
import { formatAnnualFee } from "@/lib/cardDiscovery";
import {
  buildEffectiveRateTable,
  formatEffectivePct,
} from "@/lib/cardEffectiveRates";
import {
  cardBreadcrumbJsonLd,
  cardDescription,
  cardDetailPath,
  cardFinancialProductJsonLd,
  cardTitle,
} from "@/lib/cardSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const OWNED_STORAGE_KEY = "spendsmart.ownedCards.v1";

function typeLabel(type: string) {
  if (type === "cashback") return "Cashback";
  if (type === "travel") return "Travel / miles";
  return "Rewards points";
}

export default function CardDetail() {
  const { cardId } = useParams<{ cardId: string }>();
  const { cards } = useMergedCards();

  // Look up in merged cards first, fall back to the seed dataset — the merged
  // hook can lag on the initial render, but every card the seed knows about is
  // a valid public URL.
  const card = useMemo(() => {
    return (
      cards.find((c) => c.id === cardId) ?? allCards.find((c) => c.id === cardId) ?? null
    );
  }, [cards, cardId]);

  const path = cardId ? cardDetailPath({ id: cardId }) : "/cards";

  useSeo({
    title: card ? cardTitle(card) : "Credit card details | SpendSmart",
    description: card
      ? cardDescription(card)
      : "Card details unavailable. Browse SpendSmart's full directory of Indian credit cards.",
    canonicalPath: path,
    noindex: !card || card.discontinued === true,
    jsonLd: card
      ? [cardFinancialProductJsonLd(card), cardBreadcrumbJsonLd(card)]
      : undefined,
  });

  if (!cardId) return <Navigate to="/cards" replace />;
  if (!card) {
    return (
      <div className="min-h-screen bg-background pt-14">
        <div className="max-w-3xl mx-auto px-5 sm:px-8 py-16 text-center">
          <p className="section-label mb-4">Card not found</p>
          <h1 className="font-display text-3xl sm:text-4xl text-foreground tracking-tight mb-4">
            We couldn't find that card.
          </h1>
          <p className="text-muted-foreground mb-8">
            It may have been renamed or removed. Browse the full directory to find what you're looking for.
          </p>
          <Button asChild>
            <Link to="/cards">Browse all cards</Link>
          </Button>
        </div>
      </div>
    );
  }

  const verification = describeVerification(card.lastVerified, {
    needsLiveMITCFetch: card.needsLiveMITCFetch,
    discontinued: card.discontinued,
  });
  const rateRows = buildEffectiveRateTable(card);
  const redemption = cardRedemptions.find((r) => r.cardId === card.id);
  const bestRedemption =
    redemption?.options.find((o) => o.isBest) ?? redemption?.options[0];

  const merchantRules = getActiveRules().filter((r) => r.cardId === card.id);
  const relatedCards = allCards
    .filter(
      (c) =>
        c.id !== card.id &&
        !c.discontinued &&
        (c.issuer === card.issuer || c.type === card.type),
    )
    .sort((a, b) => (a.issuer === card.issuer ? -1 : 1))
    .slice(0, 4);

  function handleUseInSpend() {
    try {
      const raw = localStorage.getItem(OWNED_STORAGE_KEY);
      const list: string[] = raw ? JSON.parse(raw) : [];
      if (!list.includes(card!.id)) list.push(card!.id);
      localStorage.setItem(OWNED_STORAGE_KEY, JSON.stringify(list));
    } catch {
      /* ignore */
    }
  }

  async function handleShare() {
    const url = `https://www.bsrikar.com${path}`;
    const shareData = {
      title: card!.name,
      text: `${card!.name} — rewards, fees & fine print on SpendSmart`,
      url,
    };
    try {
      if (typeof navigator !== "undefined" && "share" in navigator) {
        await (navigator as Navigator).share(shareData);
        return;
      }
    } catch {
      /* fall through to clipboard */
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Couldn't copy link");
    }
  }

  return (
    <div className="min-h-screen bg-background pt-14">
      <article className="max-w-4xl mx-auto px-5 sm:px-8 py-10 md:py-14">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-muted-foreground">
          <ol className="flex items-center gap-1.5 flex-wrap">
            <li>
              <Link to="/" className="hover:text-foreground">Home</Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link to="/cards" className="hover:text-foreground">Cards</Link>
            </li>
            <li aria-hidden>/</li>
            <li className="text-foreground truncate max-w-[220px]" aria-current="page">
              {card.name}
            </li>
          </ol>
        </nav>

        <motion.header
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-8"
        >
          <div className="flex flex-wrap items-center gap-2 mb-3">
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
                <AlertTriangle aria-hidden className="h-3 w-3" />
                Existing holders only
              </Badge>
            ) : card.needsLiveMITCFetch ? (
              <Badge variant="outline" className="text-[10px] inline-flex items-center gap-1 border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10">
                <AlertTriangle aria-hidden className="h-3 w-3" />
                Verification pending
              </Badge>
            ) : card.lastVerified ? (
              <Badge variant="outline" className="text-[10px] inline-flex items-center gap-1">
                <ShieldCheck aria-hidden className="h-3 w-3" />
                Verified
              </Badge>
            ) : null}
          </div>

          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl text-foreground tracking-tight leading-tight mb-3">
            {card.name}
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base leading-relaxed max-w-2xl">
            {typeLabel(card.type)} card from {card.issuer}. See published reward rates by category, caps, exclusions, and the best way to redeem — all verified against issuer terms.
          </p>

          {/* Trust strip */}
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Calendar aria-hidden className="h-3.5 w-3.5" />
              {verification.absolute
                ? `Data verified ${verification.absolute} · ${verification.relative}`
                : "Verification pending"}
            </span>
            {card.sourceUrl && (
              <a
                href={card.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-foreground"
              >
                Issuer source <ExternalLink aria-hidden className="h-3 w-3" />
              </a>
            )}
            <Link to="/methodology" className="underline underline-offset-2 hover:text-foreground">
              How we calculate rewards
            </Link>
          </div>

          {card.discontinued && (
            <div className="mt-5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
              <p className="font-medium">This card has been discontinued.</p>
              <p className="text-xs mt-1 opacity-80">
                Existing holders can still use it under the current terms; new applications are closed.
              </p>
            </div>
          )}
        </motion.header>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row gap-2 mb-10">
          <Button asChild className="flex-1" onClick={handleUseInSpend}>
            <Link to={`/spend?card=${encodeURIComponent(card.id)}`}>
              Calculate what you'd earn
              <ArrowRight aria-hidden className="ml-1 h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="flex-1">
            <Link to={`/compare?a=${encodeURIComponent(card.id)}`}>
              Compare this card
            </Link>
          </Button>
          <Button asChild variant="outline" className="flex-1">
            <Link to={`/cards?issuer=${encodeURIComponent(card.issuer)}`}>
              Browse all {card.issuer} cards
            </Link>
          </Button>
          <Button variant="ghost" size="icon" onClick={handleShare} aria-label="Share card">
            <Share2 aria-hidden className="h-4 w-4" />
          </Button>
        </div>

        <p className="mb-10 -mt-6 text-xs">
          <Link
            to={`/optimizer?own=${encodeURIComponent(card.id)}`}
            className="text-muted-foreground hover:text-foreground underline underline-offset-2"
          >
            See if this card fits your spends →
          </Link>
        </p>

        {/* Rewards at a glance */}
        <section className="mb-10" aria-labelledby="rates-heading">
          <p className="section-label mb-2">Rewards at a glance</p>
          <h2 id="rates-heading" className="font-display text-2xl sm:text-3xl text-foreground tracking-tight mb-4">
            Effective value-back by category
          </h2>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-sm min-w-[520px]" style={{ minHeight: rateRows.length * 44 }}>
              <thead className="bg-muted/40 text-left">
                <tr>
                  <th className="px-4 py-3 font-medium text-foreground">Category</th>
                  <th className="px-4 py-3 font-medium text-foreground">Earn</th>
                  <th className="px-4 py-3 font-medium text-foreground text-right">Effective %</th>
                  {card.type === "travel" && (
                    <th className="px-4 py-3 font-medium text-foreground text-right">Via travel</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {rateRows.map((r) => (
                  <tr key={r.key} className={`border-t border-border align-top ${r.isDefault ? "bg-secondary/20" : ""}`}>
                    <td className="px-4 py-3 text-foreground">{r.label}</td>
                    <td className="px-4 py-3 text-muted-foreground font-mono text-xs">
                      {card.type === "cashback"
                        ? `${r.rate}% cashback`
                        : r.earnRatio ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-foreground">
                      {formatEffectivePct(r.effectivePct)}
                    </td>
                    {card.type === "travel" && (
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-muted-foreground">
                        {r.travelPct !== undefined ? formatEffectivePct(r.travelPct) : "—"}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-muted-foreground/80 mt-2 leading-relaxed">
            Effective % assumes conservative point valuation
            {card.type !== "cashback" ? ` (₹${(card.pointConversion ?? 0.25).toFixed(2)}/pt)` : ""}
            . Actual value depends on redemption path, caps, and exclusions below.
          </p>
        </section>

        {/* Merchant-specific rules */}
        {merchantRules.length > 0 && (
          <section className="mb-10" aria-labelledby="merchants-heading">
            <p className="section-label mb-2">Merchant accelerators</p>
            <h2 id="merchants-heading" className="font-display text-2xl text-foreground tracking-tight mb-4">
              Verified merchant-specific rates
            </h2>
            <ul className="space-y-2">
              {merchantRules.map((rule) => {
                const merchant = rule.merchantId
                  ? merchants.find((m) => m.merchantId === rule.merchantId)
                  : null;
                const label = merchant?.displayName ?? rule.merchantId ?? "Merchant";
                const rateStr =
                  rule.rewardType === "cashback"
                    ? `${rule.cashbackPercent}% cashback`
                    : rule.pointsPerSpend
                    ? `${rule.pointsPerSpend.points} pts / ₹${rule.pointsPerSpend.spendAmount}`
                    : "Excluded";
                return (
                  <li
                    key={rule.ruleId}
                    className="rounded-lg border border-border bg-card px-4 py-3"
                  >
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <p className="text-sm font-medium text-foreground">
                        {rateStr} at {label}
                      </p>
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        {categoryLabels[rule.category as Category] ?? rule.category}
                      </span>
                    </div>
                    {rule.warningNote && (
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        {rule.warningNote}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Caps & milestones */}
        {(card.cashbackCap ||
          card.cashbackSubCaps?.length ||
          card.categoryCaps?.length ||
          card.milestone ||
          card.milestones?.length) && (
          <section className="mb-10" aria-labelledby="caps-heading">
            <p className="section-label mb-2">Caps &amp; milestones</p>
            <h2 id="caps-heading" className="font-display text-2xl text-foreground tracking-tight mb-4">
              What you can earn each cycle
            </h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {card.cashbackCap && (
                <li>
                  <Tag aria-hidden className="inline h-3.5 w-3.5 mr-1.5 -mt-0.5" />
                  Overall cashback capped at{" "}
                  <span className="text-foreground">₹{card.cashbackCap.toLocaleString("en-IN")}</span> per cycle.
                </li>
              )}
              {card.cashbackSubCaps?.map((sub, i) => (
                <li key={`sub-${i}`}>
                  <Tag aria-hidden className="inline h-3.5 w-3.5 mr-1.5 -mt-0.5" />
                  <span className="capitalize">{sub.bucket}</span> sub-cap:{" "}
                  <span className="text-foreground">₹{sub.cap.toLocaleString("en-IN")}</span> / {sub.period}.
                </li>
              ))}
              {card.categoryCaps?.map((c, i) => (
                <li key={`cap-${i}`}>
                  <Tag aria-hidden className="inline h-3.5 w-3.5 mr-1.5 -mt-0.5" />
                  {categoryLabels[c.category as Category] ?? c.category}:{" "}
                  <span className="text-foreground">
                    {c.unit === "rupees" ? "₹" : ""}
                    {c.cap.toLocaleString("en-IN")}
                    {c.unit === "points" ? " pts" : ""} / {c.period}
                  </span>
                  {c.note ? ` — ${c.note}` : ""}
                </li>
              ))}
              {[...(card.milestones ?? []), ...(card.milestone ? [card.milestone] : [])].map((m, i) => (
                <li key={`ms-${i}`}>
                  <Gift aria-hidden className="inline h-3.5 w-3.5 mr-1.5 -mt-0.5" />
                  Milestone: spend ₹{m.spendRequired.toLocaleString("en-IN")} / {m.period} → benefit worth ₹
                  {m.benefit.toLocaleString("en-IN")}
                  {m.note ? ` (${m.note})` : ""}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Exclusions */}
        {card.excludedCategories && card.excludedCategories.length > 0 && (
          <section className="mb-10" aria-labelledby="excl-heading">
            <p className="section-label mb-2">Exclusions</p>
            <h2 id="excl-heading" className="font-display text-2xl text-foreground tracking-tight mb-4">
              Categories that don't earn rewards
            </h2>
            <div className="flex flex-wrap gap-2">
              {card.excludedCategories.map((cat) => (
                <Badge key={cat} variant="outline" className="text-xs">
                  {categoryLabels[cat as Category] ?? cat}
                </Badge>
              ))}
            </div>
          </section>
        )}

        {/* Redemption */}
        {bestRedemption && (
          <section className="mb-10" aria-labelledby="redeem-heading">
            <p className="section-label mb-2">Redemption</p>
            <h2 id="redeem-heading" className="font-display text-2xl text-foreground tracking-tight mb-4">
              Best way to redeem
            </h2>
            <div className="rounded-xl border border-border bg-secondary/20 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  {card.type === "travel" ? (
                    <Plane aria-hidden className="h-3.5 w-3.5" />
                  ) : (
                    <Coins aria-hidden className="h-3.5 w-3.5" />
                  )}
                  {bestRedemption.method}
                </p>
                <Badge variant="outline" className="text-[10px] uppercase tracking-wider">
                  {bestRedemption.valueType}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {bestRedemption.description}
              </p>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Source:{" "}
                <a
                  href={bestRedemption.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-foreground inline-flex items-center gap-0.5"
                >
                  {bestRedemption.sourceLabel}
                  <ExternalLink aria-hidden className="h-3 w-3" />
                </a>
              </p>
              <Button asChild variant="link" className="px-0 mt-2 h-auto">
                <Link to="/redeem">
                  Compare all redemption paths <ArrowRight aria-hidden className="ml-1 h-3 w-3" />
                </Link>
              </Button>
            </div>
          </section>
        )}

        {/* Reward currency callout */}
        {card.rewardCurrencyNote && (
          <section className="mb-10">
            <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
              <p className="section-label mb-1">About this reward currency</p>
              <p className="text-sm text-foreground leading-relaxed">{card.rewardCurrencyNote}</p>
            </div>
          </section>
        )}

        {/* Fine print */}
        {card.warningNote && (
          <section className="mb-10" aria-labelledby="fineprint-heading">
            <p className="section-label mb-2">Fine print</p>
            <h2 id="fineprint-heading" className="font-display text-2xl text-foreground tracking-tight mb-4">
              What to watch
            </h2>
            <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                {card.warningNote}
              </p>
            </div>
          </section>
        )}

        <Separator className="my-10" />

        {/* Related cards */}
        {relatedCards.length > 0 && (
          <section className="mb-10" aria-labelledby="related-heading">
            <p className="section-label mb-2">Related cards</p>
            <h2 id="related-heading" className="font-display text-2xl text-foreground tracking-tight mb-4">
              You may also like
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {relatedCards.map((rc) => (
                <li key={rc.id}>
                  <Link
                    to={cardDetailPath(rc)}
                    className="block rounded-xl border border-border bg-card p-4 hover:border-foreground/40 transition-colors"
                  >
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {rc.issuer}
                    </p>
                    <p className="font-display text-lg text-foreground tracking-tight">
                      {rc.name}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {typeLabel(rc.type)} · {formatAnnualFee(rc.annualFee)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="border-t border-border pt-6">
          <Link
            to="/cards"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft aria-hidden className="h-3.5 w-3.5" />
            Back to all cards
          </Link>
          <p className="mt-4 text-[11px] text-muted-foreground/70 leading-relaxed">
            Reward rates and fees are estimates compiled from publicly available issuer terms. Always verify with the issuer's Most Important Terms &amp; Conditions (MITC) before applying.
          </p>
        </div>
      </article>
    </div>
  );
}
