ALTER TABLE public.reward_reports
  ADD COLUMN IF NOT EXISTS merchant text,
  ADD COLUMN IF NOT EXISTS questioned_field text,
  ADD COLUMN IF NOT EXISTS displayed_status text,
  ADD COLUMN IF NOT EXISTS source_url text,
  ADD COLUMN IF NOT EXISTS calculated_at timestamptz;

COMMENT ON COLUMN public.reward_reports.amount IS 'DEPRECATED: spend amounts are no longer collected in correction reports';
COMMENT ON COLUMN public.reward_reports.shown_reward IS 'DEPRECATED: no longer collected in correction reports';

-- Public, aggregate-only view of unresolved community reports (no PII, no free text).
CREATE OR REPLACE FUNCTION public.community_report_flags()
RETURNS TABLE(card_id text, category text, report_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.card_id, r.category, count(*)::bigint
  FROM public.reward_reports r
  WHERE r.status = 'new' AND r.card_id IS NOT NULL
  GROUP BY r.card_id, r.category
$$;

REVOKE ALL ON FUNCTION public.community_report_flags() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.community_report_flags() TO anon, authenticated, service_role;