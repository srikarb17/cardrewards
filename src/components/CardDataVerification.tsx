import { useCommunityReports } from '@/hooks/useCommunityReports';
import { getCardVerification, getResultVerification } from '@/lib/resultVerification';
import { getCardProvenance } from '@/data/provenance';
import { capPeriodLabel, type CardResult } from '@/lib/rewardEngine';
import { useId, useState } from 'react';
import { ShieldCheck, ShieldAlert, ShieldQuestion, Clock, MessageSquareWarning, ChevronDown, ExternalLink } from 'lucide-react';
import type { CreditCard } from '@/data/cards';
import type { VerificationStatus } from '@/data/provenance';
import { STATUS_LABELS, UNVERIFIED_ADVICE, fieldLabel, type ResultVerification } from '@/lib/resultVerification';
import ReportRewardDialog from '@/components/ReportRewardDialog';

const ICONS: Record<VerificationStatus, typeof ShieldCheck> = {
  verified: ShieldCheck,
  partially_verified: ShieldAlert,
  recheck_due: Clock,
  community_reported: MessageSquareWarning,
  unverified: ShieldQuestion,
};

function fmtDate(iso?: string) {
  if (!iso) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

export interface EvidenceDetails {
  rateUsed?: string;
  formula?: string;
  capApplied?: string;
  capPeriod?: string;
  exclusions?: string;
  conditions?: string;
}

interface Props {
  card: CreditCard;
  verification: ResultVerification;
  category?: string;
  merchant?: string;
  details?: EvidenceDetails;
  rewardDestination?: string;
  className?: string;
}

export default function CardDataVerification({ card, verification, category, merchant, details, rewardDestination, className = '' }: Props) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const Icon = ICONS[verification.status];
  const label = STATUS_LABELS[verification.status];

  return (
    <div className={`min-w-0 max-w-full ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Data status: ${label}. ${open ? 'Hide' : 'Show'} evidence`}
        className="inline-flex items-center gap-1.5 min-h-[44px] min-w-[44px] px-2 -mx-2 rounded-md text-[11px] font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      >
        <Icon aria-hidden className="w-3.5 h-3.5" />
        <span>{label}</span>
        <ChevronDown aria-hidden className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {verification.status === 'unverified' && (
        <p className="text-[11px] text-muted-foreground -mt-2 mb-1">{UNVERIFIED_ADVICE}</p>
      )}
      <div id={panelId} hidden={!open} className="mt-1 rounded-lg border border-border bg-secondary/30 p-3 text-[12px] space-y-1.5 text-left break-words [overflow-wrap:anywhere]">
        <Row k="Data status" v={label} />
        {details?.rateUsed && <Row k="Rate used" v={details.rateUsed} />}
        {details?.formula && <Row k="Formula" v={details.formula} />}
        {details?.capApplied && <Row k="Cap" v={details.capApplied} />}
        {details?.capPeriod && <Row k="Cap period" v={details.capPeriod} />}
        {(rewardDestination ?? '') && <Row k="Reward destination" v={rewardDestination!} />}
        {details?.exclusions && <Row k="Exclusions" v={details.exclusions} />}
        {details?.conditions && <Row k="Conditions" v={details.conditions} />}
        {verification.effectiveFrom && <Row k="Effective from" v={fmtDate(verification.effectiveFrom)!} />}
        <Row k="Last checked" v={fmtDate(verification.checkedAt) ?? 'Not recorded'} />
        <div>
          <span className="text-muted-foreground">Official sources: </span>
          {verification.sources.length === 0 ? (
            <span className="text-foreground">None recorded for this result</span>
          ) : (
            <ul className="mt-0.5 space-y-0.5">
              {verification.sources.map((s) => (
                <li key={s.id}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-foreground underline underline-offset-2">
                    {s.title}
                    <ExternalLink aria-hidden className="w-3 h-3" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        {verification.missingFields.length > 0 && (
          <Row k="Missing evidence" v={verification.missingFields.map(fieldLabel).join(', ')} />
        )}
        {verification.staleFields.length > 0 && (
          <Row k="Needs recheck" v={verification.staleFields.map(fieldLabel).join(', ')} />
        )}
        <p className="text-muted-foreground">{verification.confidenceExplanation}</p>
        <ReportRewardDialog
          cardId={card.id}
          cardName={card.name}
          category={category}
          merchant={merchant}
          displayedStatus={label}
          questionedField={verification.missingFields[0]}
          sourceUrl={verification.sources[0]?.url ?? card.sourceUrl}
          trigger={
            <button type="button" className="min-h-[44px] text-[12px] font-medium text-foreground underline underline-offset-2">
              Report incorrect data
            </button>
          }
        />
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-muted-foreground flex-shrink-0">{k}</span>
      <span className="text-foreground text-right">{v}</span>
    </div>
  );
}

// ── Convenience wrappers ──────────────────────────────────────────────

export function CardVerificationBadge({ card, className }: { card: CreditCard; className?: string }) {
  const reports = useCommunityReports();
  const verification = getCardVerification(card, { communityReports: reports });
  return (
    <CardDataVerification
      card={card}
      verification={verification}
      rewardDestination={getCardProvenance(card.id)?.rewardDestination}
      details={{
        exclusions: card.excludedCategories?.length ? card.excludedCategories.join(', ').replace(/_/g, ' ') : undefined,
        capPeriod: card.cashbackCap || card.cashbackSubCaps?.length ? capPeriodLabel(card.capPeriodBasis) : undefined,
      }}
      className={className}
    />
  );
}

/** Static, non-interactive status text for places inside links (card directory tiles). */
export function CardVerificationLabel({ card }: { card: CreditCard }) {
  const reports = useCommunityReports();
  const v = getCardVerification(card, { communityReports: reports });
  const Icon = ICONS[v.status];
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground" aria-label={`Data status: ${STATUS_LABELS[v.status]}`}>
      <Icon aria-hidden className="h-3 w-3" /> {STATUS_LABELS[v.status]}
    </span>
  );
}

export function ResultVerificationBadge({ result, category, merchant }: { result: CardResult; category: string; merchant?: string }) {
  const reports = useCommunityReports();
  const { card, breakdown } = result;
  const verification = getResultVerification({ card, category, merchant, result, communityReports: reports });
  const catCap = card.categoryCaps?.find((c) => c.category === category);
  const usesCap = verification.fieldsUsed.includes('cap');
  return (
    <CardDataVerification
      card={card}
      verification={verification}
      category={category}
      merchant={merchant}
      rewardDestination={getCardProvenance(card.id)?.rewardDestination}
      details={{
        rateUsed: result.excluded ? 'Not eligible (excluded category)' : undefined,
        formula: breakdown.baseExplanation.split(' · ')[0],
        capApplied: breakdown.capApplied ?? (usesCap && card.cashbackCap ? `₹${card.cashbackCap.toLocaleString('en-IN')} overall` : undefined),
        capPeriod: usesCap ? (catCap ? capPeriodLabel(catCap.periodBasis, catCap.period) : capPeriodLabel(card.capPeriodBasis)) : undefined,
        exclusions: card.excludedCategories?.length ? card.excludedCategories.join(', ').replace(/_/g, ' ') : undefined,
        conditions: breakdown.merchantNote,
      }}
    />
  );
}
