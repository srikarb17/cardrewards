import { useMemo, useState } from 'react';
import { Plane, Hotel, ChevronDown, ExternalLink } from 'lucide-react';
import type { RedemptionOption } from '@/data/redemptions';
import { buildTransferQuotes, findTransferOption } from '@/lib/transferMiles';

interface TransferMilesPanelProps {
  options: RedemptionOption[];
  points: number;
}

const fmt = (n: number) => Math.round(n).toLocaleString('en-IN');

const TransferMilesPanel = ({ options, points }: TransferMilesPanelProps) => {
  const option = useMemo(() => findTransferOption(options), [options]);
  const quotes = useMemo(() => (option ? buildTransferQuotes(option, points) : []), [option, points]);
  const [openRow, setOpenRow] = useState<string | null>(null);

  if (!option || quotes.length === 0) return null;

  const currency = option.pointCurrency ?? 'points';

  return (
    <section className="premium-card mt-5 p-5 sm:p-6" aria-labelledby="transfer-miles-heading">
      <div className="flex items-start justify-between gap-3 mb-1">
        <h2 id="transfer-miles-heading" className="font-display text-lg text-foreground">
          Transfer to miles &amp; points
        </h2>
        <span className="text-[10px] uppercase tracking-wide text-muted-foreground mt-1">
          Separate from cashback and vouchers
        </span>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed mb-4">
        {fmt(points)} {currency} moved into an airline or hotel programme. Transfer ratios come from the issuer.
        Rupee figures are estimates and depend on what you finally book.
      </p>

      <ul className="divide-y divide-border">
        {quotes.map(q => {
          const id = q.partner.program;
          const isOpen = openRow === id;
          const Icon = q.partner.type === 'hotel' ? Hotel : Plane;
          const hasDetail = Boolean(
            q.partner.note || q.partner.minTransferPoints || q.partner.capPoints || q.partner.fee ||
            q.partner.transferMultiple || q.partner.maxTransferPointsPerRequest || q.partner.maxTransferRequestsPerMonth
          );

          return (
            <li key={id} className="py-3 first:pt-0">
              <button
                type="button"
                onClick={() => setOpenRow(isOpen ? null : id)}
                aria-expanded={isOpen}
                className="w-full text-left flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 rounded-lg"
              >
                <Icon aria-hidden className="w-4 h-4 mt-0.5 flex-shrink-0 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm text-foreground font-medium">{q.partner.program}</span>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded-md font-medium ${
                        q.partner.ratioVerified
                          ? 'bg-emerald/10 text-emerald'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {q.partner.ratioVerified ? 'Verified ratio' : 'Ratio not verified'}
                    </span>
                  </div>

                  {q.units != null ? (
                    <p className="text-sm text-foreground mt-1 font-mono tabular-nums">
                      {fmt(q.pointsUsed)} → {fmt(q.units)}{' '}
                      <span className="font-sans text-muted-foreground">{q.partner.currency}</span>
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground mt-1">
                      Transfer route exists, but we have not verified the current ratio, so no conversion is shown.
                    </p>
                  )}

                  {q.valueLow != null && q.valueHigh != null && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Approx ₹{fmt(q.valueLow)}
                      {q.valueHigh > q.valueLow ? ` to ₹${fmt(q.valueHigh)}` : ''} estimated value
                    </p>
                  )}

                  <p className="text-[11px] text-muted-foreground/80 mt-0.5">{q.partner.ratioLabel}</p>

                  {q.capped && (
                    <p className="text-[11px] text-reward mt-1">
                      Capped at {fmt(q.partner.capPoints ?? option.transferCapPoints ?? 0)} {currency} per{' '}
                      {q.partner.capPeriod ?? option.transferCapPeriod ?? 'year'}.
                    </p>
                  )}
                  {q.requestLimited && (
                    <p className="text-[11px] text-reward mt-1">
                      Limited to {fmt(q.partner.maxTransferPointsPerRequest ?? option.maxTransferPointsPerRequest ?? 0)} {currency} per request.
                    </p>
                  )}
                  {q.roundedDown && (
                    <p className="text-[11px] text-reward mt-1">
                      Rounded down to a multiple of {q.partner.transferMultiple ?? option.transferMultiple} {currency}.
                    </p>
                  )}
                  {q.belowMinimum && (
                    <p className="text-[11px] text-reward mt-1">
                      Below the {fmt(q.partner.minTransferPoints ?? option.minTransferPoints ?? 0)} {currency}{' '}
                      minimum for this partner.
                    </p>
                  )}
                </div>
                {hasDetail && (
                  <ChevronDown
                    aria-hidden
                    className={`w-4 h-4 text-muted-foreground flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                )}
              </button>

              {isOpen && hasDetail && (
                <div className="mt-2 ml-7 space-y-1 text-[11px] text-muted-foreground leading-relaxed">
                  {q.partner.minTransferPoints != null && (
                    <p>Minimum transfer: {fmt(q.partner.minTransferPoints)} {currency}.</p>
                  )}
                  {q.partner.transferMultiple != null && (
                    <p>Transfer increment: multiples of {fmt(q.partner.transferMultiple)} {currency}. No separate minimum applies.</p>
                  )}
                  {q.partner.maxTransferPointsPerRequest != null && (
                    <p>Per-request limit: {fmt(q.partner.maxTransferPointsPerRequest)} {currency}.</p>
                  )}
                  {q.partner.maxTransferRequestsPerMonth != null && (
                    <p>Monthly request limit: {q.partner.maxTransferRequestsPerMonth} per cardholder.</p>
                  )}
                  {q.partner.capPoints != null && (
                    <p>
                      Cap: {fmt(q.partner.capPoints)} {currency} per {q.partner.capPeriod ?? 'year'}.
                    </p>
                  )}
                  {q.partner.fee && <p>Fee: {q.partner.fee}</p>}
                  {q.partner.note && <p>{q.partner.note}</p>}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex items-center justify-between gap-3 flex-wrap text-[11px] text-muted-foreground">
        <span>
          Ratios from {option.sourceLabel}
          {option.lastVerified ? `, checked ${option.lastVerified}` : ''}.
        </span>
        {option.sourceUrl && (
          <a
            href={option.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-foreground hover:underline"
          >
            Source <ExternalLink aria-hidden className="w-3 h-3" />
          </a>
        )}
      </div>
    </section>
  );
};

export default TransferMilesPanel;
