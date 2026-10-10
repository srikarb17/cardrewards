import { useMemo } from 'react';
import { allCards } from '@/data/cards';
import { getCardVerification, STATUS_LABELS, fieldLabel } from '@/lib/resultVerification';
import { getCardProvenance, FRESHNESS_DAYS } from '@/data/provenance';
import { useCommunityReports } from '@/hooks/useCommunityReports';
import type { VerificationStatus } from '@/data/provenance';

const PRIORITY_RANK = { high: 0, medium: 1, standard: 2 } as const;

export default function VerificationSummary() {
  const reports = useCommunityReports();
  const rows = useMemo(() => allCards.map((card) => {
    const v = getCardVerification(card, { communityReports: reports });
    const prov = getCardProvenance(card.id);
    return { card, v, priority: prov?.priority ?? 'standard' };
  }), [reports]);

  const counts = rows.reduce<Record<VerificationStatus, number>>((acc, r) => {
    acc[r.v.status] = (acc[r.v.status] ?? 0) + 1;
    return acc;
  }, { verified: 0, partially_verified: 0, recheck_due: 0, community_reported: 0, unverified: 0 });
  const missingFieldCount = rows.reduce((n, r) => n + r.v.missingFields.length, 0);
  const staleFieldCount = rows.reduce((n, r) => n + r.v.staleFields.length, 0);

  const queue = rows
    .filter((r) => r.v.status !== 'verified')
    .sort((a, b) =>
      PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
      (a.v.checkedAt ?? '0000').localeCompare(b.v.checkedAt ?? '0000'))
    .slice(0, 25);

  return (
    <section className="rounded-lg border border-border p-4 space-y-3">
      <h3 className="text-sm font-semibold text-foreground">Source evidence (card-level base result)</h3>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <Stat k="Total cards" v={allCards.length} />
        {(Object.keys(counts) as VerificationStatus[]).map((s) => <Stat key={s} k={STATUS_LABELS[s]} v={counts[s]} />)}
        <Stat k="Missing source fields" v={missingFieldCount} />
        <Stat k="Stale critical fields" v={staleFieldCount} />
      </div>
      <p className="text-[11px] text-muted-foreground">
        Status is computed from field-level official sources (recheck after {FRESHNESS_DAYS.high}/{FRESHNESS_DAYS.medium}/{FRESHNESS_DAYS.standard} days for high/medium/standard priority). It cannot be set manually. Add sources in src/data/provenance.ts.
      </p>
      <div>
        <p className="text-xs font-medium text-foreground mb-1">Verification queue (priority, then oldest)</p>
        <ul className="text-[11px] space-y-1">
          {queue.map(({ card, v, priority }) => (
            <li key={card.id} className="flex justify-between gap-3 border-b border-border/50 pb-1">
              <span className="text-foreground">{card.name} <span className="text-muted-foreground">({priority})</span></span>
              <span className="text-muted-foreground text-right">
                {STATUS_LABELS[v.status]}{v.missingFields.length ? ` · missing ${v.missingFields.map(fieldLabel).join(', ')}` : ''}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Stat({ k, v }: { k: string; v: number }) {
  return (
    <div className="rounded-md bg-secondary/40 p-2">
      <p className="text-muted-foreground">{k}</p>
      <p className="font-mono text-foreground text-base">{v}</p>
    </div>
  );
}
