// Community report resolution rules. Resolving a report records a decision and
// an audit row; it never edits card data or reward calculations.
import type { CommunityReportFlag } from './resultVerification';

export type ReportStatus =
  | 'new'
  | 'awaiting_evidence'
  | 'confirmed_corrected'
  | 'not_confirmed'
  | 'duplicate';

export type ResolutionChoice = Exclude<ReportStatus, 'new'>;

/** Statuses that keep the public "Community report" badge active. */
export const OPEN_STATUSES: ReadonlySet<ReportStatus> = new Set(['new', 'awaiting_evidence']);

export const RESOLUTION_LABELS: Record<ResolutionChoice, string> = {
  confirmed_corrected: 'Confirmed, data corrected',
  not_confirmed: 'Not confirmed',
  duplicate: 'Duplicate',
  awaiting_evidence: 'Awaiting issuer evidence',
};

export function isOpenReport(status: string | null | undefined): boolean {
  return OPEN_STATUSES.has((status ?? '') as ReportStatus);
}

export interface ReportRow {
  id: string;
  card_id: string | null;
  category: string | null;
  status: string;
}

/** Mirrors community_report_flags(): counts only open reports, grouped by card and category. */
export function flagsFromReports(rows: ReportRow[]): CommunityReportFlag[] {
  const map = new Map<string, CommunityReportFlag>();
  for (const r of rows) {
    if (!r.card_id || !isOpenReport(r.status)) continue;
    const key = `${r.card_id}|${r.category ?? ''}`;
    const cur = map.get(key) ?? { cardId: r.card_id, category: r.category, count: 0 };
    cur.count += 1;
    map.set(key, cur);
  }
  return Array.from(map.values());
}

export interface ResolutionArgs {
  p_report_id: string;
  p_status: ResolutionChoice;
  p_note: string | null;
  p_conflicting_url: string | null;
}

export type ResolutionCheck = { ok: true; args: ResolutionArgs } | { ok: false; error: string };

/**
 * Validates an admin decision and builds the only payload sent to the backend.
 * The payload carries no amounts, optional inputs or owned-card data.
 */
export function buildResolution(input: {
  reportId: string;
  status: ResolutionChoice;
  note?: string;
  conflictingUrl?: string;
  cardDataUpdated?: boolean;
}): ResolutionCheck {
  const note = input.note?.trim() || null;
  const url = input.conflictingUrl?.trim() || null;
  if (input.status === 'confirmed_corrected') {
    if (!input.cardDataUpdated) {
      return { ok: false, error: 'Update the card data in the project files first, then confirm here.' };
    }
    if (!note) return { ok: false, error: 'Describe the card-data correction in the reviewer note.' };
  }
  if (note && note.length > 2000) return { ok: false, error: 'Reviewer note is too long.' };
  if (url && !/^https:\/\/\S+$/.test(url)) return { ok: false, error: 'Source link must start with https://' };
  return { ok: true, args: { p_report_id: input.reportId, p_status: input.status, p_note: note, p_conflicting_url: url } };
}
