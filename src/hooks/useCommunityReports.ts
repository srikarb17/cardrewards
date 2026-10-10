import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { CommunityReportFlag } from '@/lib/resultVerification';

let cache: CommunityReportFlag[] | null = null;
let inflight: Promise<CommunityReportFlag[]> | null = null;

function load(): Promise<CommunityReportFlag[]> {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = Promise.resolve(supabase.rpc('community_report_flags'))
      .then(({ data, error }) => {
        if (error || !Array.isArray(data)) return [];
        cache = data.map((r: { card_id: string; category: string | null; report_count: number }) => ({
          cardId: r.card_id, category: r.category, count: Number(r.report_count) || 0,
        }));
        return cache;
      })
      .catch(() => []);
  }
  return inflight;
}

/** Aggregate, read-only flags of unresolved user reports. Never changes calculations. */
export function useCommunityReports(): CommunityReportFlag[] {
  const [flags, setFlags] = useState<CommunityReportFlag[]>(cache ?? []);
  useEffect(() => {
    let alive = true;
    load().then((f) => { if (alive) setFlags(f); });
    return () => { alive = false; };
  }, []);
  return flags;
}

/** Drop the cached flags so the next mount reloads them (used after admin resolution). */
export function invalidateCommunityReports() {
  cache = null;
  inflight = null;
}
