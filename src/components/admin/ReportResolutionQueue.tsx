import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { getCardProvenance, SOURCES } from '@/data/provenance';
import { fieldLabel } from '@/lib/resultVerification';
import { buildResolution, RESOLUTION_LABELS, type ResolutionChoice } from '@/lib/reportResolution';
import { invalidateCommunityReports } from '@/hooks/useCommunityReports';
import { toast } from 'sonner';

// Only non-financial columns are read. Amount fields are never selected.
const COLUMNS = 'id, card_id, card_name, category, merchant, questioned_field, displayed_status, source_url, comment, status, created_at, reviewer_note, conflicting_source_url, resolved_at';

interface Row {
  id: string; card_id: string | null; card_name: string | null; category: string | null; merchant: string | null;
  questioned_field: string | null; displayed_status: string | null; source_url: string | null; comment: string | null;
  status: string; created_at: string; reviewer_note: string | null; conflicting_source_url: string | null; resolved_at: string | null;
}

function linkedSources(cardId: string | null, field: string | null) {
  if (!cardId) return [];
  const prov = getCardProvenance(cardId);
  const ids = new Set<string>();
  prov?.fields.filter((f) => !field || f.field === field).forEach((f) => f.sourceIds.forEach((id) => ids.add(id)));
  if (ids.size === 0) prov?.fields.forEach((f) => f.sourceIds.forEach((id) => ids.add(id)));
  return Array.from(ids).map((id) => SOURCES[id]).filter(Boolean);
}

export default function ReportResolutionQueue() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('reward_reports').select(COLUMNS)
      .in('status', ['new', 'awaiting_evidence']).not('questioned_field', 'is', null)
      .order('created_at', { ascending: true }).limit(50);
    setRows((data as Row[] | null) ?? []);
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <section className="rounded-lg border border-border p-4 space-y-3">
      <h3 className="text-sm font-semibold text-foreground">Open data reports</h3>
      <p className="text-[11px] text-muted-foreground">
        Resolving a report never changes card data or calculations. Correct the card data and add official sources in the project files first (src/data/cards.ts and src/data/provenance.ts); this screen cannot add sources. Notes and reviewer identity stay internal.
      </p>
      {loading ? <p className="text-xs text-muted-foreground">Loading…</p> : rows.length === 0 ? (
        <p className="text-xs text-muted-foreground">No open reports.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => <ReportItem key={r.id} row={r} onDone={() => { invalidateCommunityReports(); load(); }} />)}
        </ul>
      )}
    </section>
  );
}

function ReportItem({ row, onDone }: { row: Row; onDone: () => void }) {
  const [status, setStatus] = useState<ResolutionChoice>('awaiting_evidence');
  const [note, setNote] = useState(row.reviewer_note ?? '');
  const [url, setUrl] = useState(row.conflicting_source_url ?? '');
  const [dataUpdated, setDataUpdated] = useState(false);
  const [busy, setBusy] = useState(false);
  const sources = linkedSources(row.card_id, row.questioned_field);
  const idp = `rep-${row.id}`;

  const submit = async () => {
    const check = buildResolution({ reportId: row.id, status, note, conflictingUrl: url, cardDataUpdated: dataUpdated });
    if (check.ok === false) { toast.error(check.error); return; }
    setBusy(true);
    const { error } = await supabase.rpc('resolve_reward_report', check.args);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`Marked ${RESOLUTION_LABELS[status]}`);
    onDone();
  };

  return (
    <li className="rounded-md border border-border/60 p-3 text-xs space-y-2">
      <div className="flex flex-wrap justify-between gap-2">
        <span className="font-medium text-foreground">{row.card_name ?? row.card_id}</span>
        <span className="text-muted-foreground">{row.status === 'awaiting_evidence' ? 'Awaiting issuer evidence' : 'Open'} · {new Date(row.created_at).toLocaleDateString('en-IN')}</span>
      </div>
      <dl className="grid grid-cols-[auto,1fr] gap-x-3 gap-y-0.5 text-muted-foreground">
        <dt>Field</dt><dd className="text-foreground">{row.questioned_field ? fieldLabel(row.questioned_field) : 'Not given'}</dd>
        <dt>Category</dt><dd className="text-foreground">{row.category ?? 'Not given'}</dd>
        <dt>Merchant</dt><dd className="text-foreground">{row.merchant ?? 'Not given'}</dd>
        <dt>Status shown</dt><dd className="text-foreground">{row.displayed_status ?? 'Not given'}</dd>
        {row.comment && (<><dt>Comment</dt><dd className="text-foreground break-words">{row.comment}</dd></>)}
      </dl>
      <div>
        <span className="text-muted-foreground">Linked official sources: </span>
        {sources.length === 0 ? <span className="text-foreground">None recorded</span> : (
          <ul className="mt-0.5 space-y-0.5">
            {sources.map((s) => (
              <li key={s.id}><a className="underline underline-offset-2 text-foreground" href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a></li>
            ))}
          </ul>
        )}
      </div>
      <fieldset className="space-y-1">
        <legend className="text-muted-foreground">Decision</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {(Object.keys(RESOLUTION_LABELS) as ResolutionChoice[]).map((k) => (
            <label key={k} className="inline-flex items-center gap-1.5 min-h-[32px]">
              <input type="radio" name={`${idp}-status`} value={k} checked={status === k} onChange={() => setStatus(k)} />
              {RESOLUTION_LABELS[k]}
            </label>
          ))}
        </div>
      </fieldset>
      {status === 'confirmed_corrected' && (
        <label className="flex items-start gap-1.5">
          <input type="checkbox" checked={dataUpdated} onChange={(e) => setDataUpdated(e.target.checked)} className="mt-0.5" />
          <span>The card data has already been corrected in the project files.</span>
        </label>
      )}
      <label className="block">
        <span className="text-muted-foreground">Internal reviewer note</span>
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} rows={2} className="mt-1 text-xs" />
      </label>
      <label className="block">
        <span className="text-muted-foreground">Conflicting official source link (optional)</span>
        <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://"
          className="mt-1 w-full rounded-md border border-input bg-background px-2 py-1.5 text-xs" />
      </label>
      <Button size="sm" onClick={submit} disabled={busy}>Save decision</Button>
    </li>
  );
}
