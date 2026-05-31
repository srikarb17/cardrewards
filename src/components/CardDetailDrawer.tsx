import { Link } from "react-router-dom";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ArrowRight, Gift, ShieldCheck, Tag, AlertTriangle, Calendar, Coins, Plane, ExternalLink } from "lucide-react";
import type { CreditCard } from "@/data/cards";
import { categoryLabels } from "@/data/cards";
import { cardRedemptions } from "@/data/redemptions";
import { describeVerification } from "@/lib/verification";
import { formatAnnualFee, formatRate, topCategoriesFor } from "@/lib/cardDiscovery";

interface Props {
  card: CreditCard | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectForSpend?: (cardId: string) => void;
}

export default function CardDetailDrawer({ card, open, onOpenChange, onSelectForSpend }: Props) {
  if (!card) return null;
  const verification = describeVerification(card.lastVerified, {
    needsLiveMITCFetch: card.needsLiveMITCFetch,
    discontinued: card.discontinued,
  });
  const top = topCategoriesFor(card, 6);
  const redemption = cardRedemptions.find((r) => r.cardId === card.id);
  const bestRedemption = redemption?.options.find((o) => o.isBest) ?? redemption?.options[0];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader className="text-left">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Badge variant="outline" className="text-[10px] uppercase tracking-wider">{card.issuer}</Badge>
            <Badge variant="secondary" className="text-[10px] uppercase tracking-wider">{card.type}</Badge>
            {card.discontinued && (
              <Badge variant="destructive" className="text-[10px] uppercase tracking-wider">Discontinued</Badge>
            )}
          </div>
          <SheetTitle className="font-display text-2xl leading-tight">{card.name}</SheetTitle>
          <SheetDescription className="text-xs">
            Display-only summary. Always verify with the issuer before applying.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-5 space-y-5">
          {/* Quick facts */}
          <div className="grid grid-cols-2 gap-2">
            <Fact label="Annual fee" value={formatAnnualFee(card.annualFee)} icon={<Tag className="h-3.5 w-3.5" aria-hidden />} />
            <Fact label="Reward type" value={card.type === "cashback" ? "Cashback" : card.type === "travel" ? "Travel / miles" : "Rewards points"} icon={card.type === "travel" ? <Plane className="h-3.5 w-3.5" aria-hidden /> : <Coins className="h-3.5 w-3.5" aria-hidden />} />
            <Fact
              label="Last verified"
              value={verification.absolute ? `${verification.absolute} · ${verification.relative}` : "Pending"}
              icon={<Calendar className="h-3.5 w-3.5" aria-hidden />}
            />
            <Fact
              label="Verification"
              value={verification.label}
              icon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden />}
            />
          </div>

          {/* Best categories */}
          <section>
            <h3 className="section-label mb-2">Best categories</h3>
            {top.length === 0 ? (
              <p className="text-xs text-muted-foreground">No category-specific rates published.</p>
            ) : (
              <ul className="space-y-1.5">
                {top.map((t) => (
                  <li key={t.category} className="flex items-center justify-between text-sm">
                    <span className="text-foreground">{t.label}</span>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {formatRate(card, t.rate)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-[11px] text-muted-foreground">
              Default rate: <span className="text-foreground">{formatRate(card, card.defaultRate)}</span>
            </p>
          </section>

          {/* Caps & exclusions */}
          {(card.cashbackCap || card.categoryCaps?.length || card.excludedCategories?.length || card.warningNote) && (
            <section>
              <h3 className="section-label mb-2">Caps, exclusions & warnings</h3>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                {card.cashbackCap && (
                  <li>• Cashback capped at ₹{card.cashbackCap.toLocaleString("en-IN")} / cycle</li>
                )}
                {card.categoryCaps?.map((c, i) => (
                  <li key={i}>
                    • {categoryLabels[c.category as keyof typeof categoryLabels] ?? c.category}: cap{" "}
                    {c.unit === "rupees" ? "₹" : ""}{c.cap.toLocaleString("en-IN")}{" "}
                    {c.unit === "points" ? "pts" : ""} / {c.period}
                    {c.note ? ` — ${c.note}` : ""}
                  </li>
                ))}
                {card.excludedCategories && card.excludedCategories.length > 0 && (
                  <li>
                    • Excluded:{" "}
                    {card.excludedCategories
                      .map((e) => categoryLabels[e as keyof typeof categoryLabels] ?? e)
                      .join(", ")}
                  </li>
                )}
                {card.warningNote && (
                  <li className="flex items-start gap-1.5 text-destructive">
                    <AlertTriangle aria-hidden className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                    <span>{card.warningNote}</span>
                  </li>
                )}
              </ul>
            </section>
          )}

          {/* Redemption */}
          <section>
            <h3 className="section-label mb-2">Redemption</h3>
            {bestRedemption ? (
              <div className="rounded-lg border border-border bg-secondary/30 p-3">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <Gift aria-hidden className="h-3.5 w-3.5" />
                    {bestRedemption.method}
                  </p>
                  <Badge variant="outline" className="text-[10px] uppercase tracking-wider">
                    {bestRedemption.valueType}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{bestRedemption.description}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Source: <a href={bestRedemption.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground inline-flex items-center gap-0.5">
                    {bestRedemption.sourceLabel}<ExternalLink aria-hidden className="h-3 w-3" />
                  </a>
                </p>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No published redemption mapping yet.</p>
            )}
          </section>

          <Separator />

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              className="flex-1"
              onClick={() => {
                onSelectForSpend?.(card.id);
                onOpenChange(false);
              }}
            >
              Use this in Spend Optimizer
              <ArrowRight aria-hidden className="ml-1 h-4 w-4" />
            </Button>
            {redemption && (
              <Button asChild variant="outline" className="flex-1">
                <Link to="/redeem">Compare redemption value</Link>
              </Button>
            )}
          </div>
          <p className="text-[10px] text-muted-foreground/80 leading-relaxed">
            Reward rates and fees shown are estimates compiled from publicly available issuer terms. Always verify with the issuer's MITC before applying.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Fact({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="mt-0.5 text-sm text-foreground font-medium">{value}</div>
    </div>
  );
}
