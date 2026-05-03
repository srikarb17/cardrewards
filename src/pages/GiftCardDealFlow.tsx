import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Gift, ExternalLink, ShieldCheck, AlertTriangle, ChevronRight } from 'lucide-react';
import { useSeo } from '@/hooks/useSeo';
import { useMergedCards } from '@/hooks/useCardOverrides';
import { useOwnedCards } from '@/hooks/useOwnedCards';
import SpendCardSelector from '@/components/SpendCardSelector';
import {
  evaluateGiftCardDeals,
  type GiftCardCombination,
} from '@/lib/giftCardDealOptimizer';
import { giftCardPlatforms } from '@/data/giftCardPlatforms';
import { listVerifiedBrands } from '@/data/giftCardDeals';

const GiftCardDealFlow = () => {
  useSeo({
    title: 'Gift Card Deal Optimizer — SpendSmart',
    description:
      'Compare every Indian gift-card platform and the best credit card to pay with. Real net benefit after platform discount, processing fees, GST and verified card rewards.',
    canonicalPath: '/gift-cards',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'How do you calculate net benefit on a gift card purchase?',
          acceptedAnswer: {
            '@type': 'Answer',
            text:
              'Net benefit = platform discount + verified card reward − processing fee − GST on processing fee. Effective benefit % = net benefit / face value × 100.',
          },
        },
        {
          '@type': 'Question',
          name: 'Why don’t you show a deal for every platform?',
          acceptedAnswer: {
            '@type': 'Answer',
            text:
              'Gift-card platform discounts and card-side reward rules change frequently. We only show a ranked deal when it is verified against an official platform/app source, and we tag platforms whose deal is pending verification.',
          },
        },
      ],
    },
  });

  const { cards, loading } = useMergedCards();
  const { ownedIds, toggle, clearAll } = useOwnedCards(cards, loading);

  const verifiedBrands = useMemo(() => listVerifiedBrands(), []);
  const [brand, setBrand] = useState<string>('');
  const [valueStr, setValueStr] = useState<string>('1000');

  const value = Math.max(0, Number(valueStr) || 0);
  const result = useMemo(
    () =>
      evaluateGiftCardDeals(
        {
          giftCardBrand: brand,
          giftCardValue: value,
          ownedCardIds: Array.from(ownedIds),
        },
        cards,
      ),
    [brand, value, ownedIds, cards],
  );

  return (
    <div className="min-h-screen bg-background pt-14">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 md:py-14">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-10"
        >
          <p className="section-label mb-3">Gift Card Deal Optimizer</p>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl text-foreground tracking-tight leading-tight mb-3">
            Where to buy a gift card,<br />
            <span className="italic text-muted-foreground">and what to pay with.</span>
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base max-w-2xl">
            We compare verified platform discounts with verified credit-card rewards — net of
            processing fees and GST — so you know the real benefit before you buy.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          {/* Left: inputs */}
          <section className="space-y-6">
            <div className="premium-card p-5 sm:p-6">
              <h2 className="font-display text-lg text-foreground mb-4">1. Choose a gift card</h2>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-2">
                Brand
              </label>
              <input
                list="gc-brands"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g. Amazon, Flipkart, Myntra"
                className="w-full px-4 py-2.5 rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 transition"
              />
              <datalist id="gc-brands">
                {verifiedBrands.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>

              <label className="block text-xs uppercase tracking-wider text-muted-foreground mt-5 mb-2">
                Voucher value (₹)
              </label>
              <input
                type="number"
                min={1}
                value={valueStr}
                onChange={(e) => setValueStr(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg bg-background border border-border text-foreground font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-ring/20 transition"
              />
            </div>

            <div className="premium-card p-5 sm:p-6">
              <h2 className="font-display text-lg text-foreground mb-4">2. Your cards</h2>
              <SpendCardSelector
                selectedIds={ownedIds}
                onToggle={toggle}
                onClearAll={clearAll}
              />
            </div>
          </section>

          {/* Right: results */}
          <section className="space-y-6">
            <div className="premium-card p-5 sm:p-6">
              <h2 className="font-display text-lg text-foreground mb-4">3. Best combinations</h2>
              {result.noVerifiedDeals ? (
                <EmptyState message={result.emptyMessage ?? 'No verified deal available.'} />
              ) : (
                <ol className="space-y-3">
                  {result.combinations.slice(0, 12).map((c, i) => (
                    <li key={`${c.deal.dealId}-${c.card?.id ?? 'no-card'}`}>
                      <ResultRow combo={c} rank={i + 1} />
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <SourceDirectory />
          </section>
        </div>

        <p className="mt-10 text-[11px] text-muted-foreground/70 leading-relaxed max-w-3xl">
          Estimates only. Platform discounts, processing fees and credit-card reward rules on
          gift cards / wallets / vouchers change frequently and vary by issuer MITC. Always verify
          on the platform and your card terms before purchasing.
        </p>
      </div>
    </div>
  );
};

const EmptyState = ({ message }: { message: string }) => (
  <div className="rounded-lg border border-dashed border-border p-6 text-center">
    <Gift className="w-6 h-6 text-muted-foreground mx-auto mb-3" />
    <p className="text-sm text-muted-foreground leading-relaxed max-w-md mx-auto">{message}</p>
  </div>
);

const ResultRow = ({ combo, rank }: { combo: GiftCardCombination; rank: number }) => {
  const positive = combo.netBenefit > 0;
  return (
    <div className="rounded-lg border border-border p-4 hover:border-foreground/30 transition-colors">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-7 h-7 rounded-md bg-secondary text-foreground flex items-center justify-center text-xs font-mono font-semibold shrink-0">
            {rank}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-sm text-foreground truncate">
              {combo.platform.platformName}
            </p>
            <p className="text-[11px] text-muted-foreground truncate">
              Pay with {combo.card?.name ?? 'any card'}
              {combo.card ? ` · ${combo.card.issuer}` : ''}
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p
            className={`font-mono font-semibold text-base tabular-nums ${
              positive ? 'text-emerald' : 'text-foreground'
            }`}
          >
            {positive ? '+' : ''}₹{combo.netBenefit.toLocaleString('en-IN')}
          </p>
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
            {combo.effectiveBenefitPercent}% effective
          </p>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] mt-3 pt-3 border-t border-border">
        <Row label="Face value" value={`₹${combo.giftCardValue.toLocaleString('en-IN')}`} />
        <Row
          label="Platform discount"
          value={`−₹${combo.platformDiscountValue.toLocaleString('en-IN')}`}
        />
        <Row label="Processing fee" value={`₹${combo.processingFee.toLocaleString('en-IN')}`} />
        <Row label="GST on fee" value={`₹${combo.gstOnProcessingFee.toLocaleString('en-IN')}`} />
        <Row
          label="Amount payable"
          value={`₹${combo.amountPayable.toLocaleString('en-IN')}`}
        />
        <Row
          label="Card reward"
          value={
            combo.cardRewardVerified
              ? `+₹${combo.cardRewardValue.toLocaleString('en-IN')}`
              : 'Not verified'
          }
        />
      </dl>
      {combo.warnings.length > 0 && (
        <ul className="mt-3 space-y-1">
          {combo.warnings.map((w, i) => (
            <li
              key={i}
              className="text-[11px] text-muted-foreground flex items-start gap-1.5"
            >
              <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" />
              <span>{w}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center justify-between gap-3 mt-3 text-[10px] text-muted-foreground">
        <span>Last verified {combo.lastVerified}</span>
        <a
          href={combo.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
        >
          Source <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
};

const Row = ({ label, value }: { label: string; value: string }) => (
  <>
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="text-right font-mono tabular-nums text-foreground">{value}</dd>
  </>
);

const SourceDirectory = () => (
  <div className="premium-card p-5 sm:p-6">
    <div className="flex items-center justify-between mb-4">
      <h2 className="font-display text-lg text-foreground">Known platforms</h2>
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
        {giftCardPlatforms.length} sources
      </span>
    </div>
    <ul className="space-y-2">
      {giftCardPlatforms.map((p) => (
        <li
          key={p.platformId}
          className="flex items-center justify-between gap-3 py-2 border-b border-border/60 last:border-0"
        >
          <div className="min-w-0">
            <a
              href={p.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-foreground hover:underline inline-flex items-center gap-1.5"
            >
              {p.platformName}
              <ChevronRight className="w-3 h-3 text-muted-foreground" />
            </a>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
              {p.platformType.replace('_', ' ')}
            </p>
          </div>
          <StatusPill status={p.verificationStatus} />
        </li>
      ))}
    </ul>
  </div>
);

const StatusPill = ({ status }: { status: 'verified_source' | 'needs_deal_verification' }) => {
  if (status === 'verified_source') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald/10 text-emerald border border-emerald/30">
        <ShieldCheck className="w-3 h-3" /> Verified live deal
      </span>
    );
  }
  return (
    <span className="inline-flex items-center text-[10px] px-2 py-0.5 rounded-full bg-secondary text-muted-foreground border border-border">
      Source listed · deal pending
    </span>
  );
};

export default GiftCardDealFlow;
