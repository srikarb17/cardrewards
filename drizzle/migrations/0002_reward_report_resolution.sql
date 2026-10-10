ALTER TABLE public.reward_reports
  ADD COLUMN IF NOT EXISTS reviewer_note text,
  ADD COLUMN IF NOT EXISTS conflicting_source_url text,
  ADD COLUMN IF NOT EXISTS resolved_at timestamptz,
  ADD COLUMN IF NOT EXISTS resolved_by uuid;

CREATE TABLE public.reward_report_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reward_reports(id) ON DELETE CASCADE,
  from_status text,
  to_status text NOT NULL,
  reviewer_note text,
  conflicting_source_url text,
  actor uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.reward_report_events TO authenticated;
GRANT ALL ON public.reward_report_events TO service_role;
ALTER TABLE public.reward_report_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read report events" ON public.reward_report_events
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Resolution happens only through this function so every change writes an audit row.
-- It never touches card data or calculations.
CREATE OR REPLACE FUNCTION public.resolve_reward_report(
  p_report_id uuid, p_status text, p_note text, p_conflicting_url text
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_from text;
  v_closed boolean;
BEGIN
  IF v_actor IS NULL OR NOT public.has_role(v_actor, 'admin'::app_role) THEN
    RAISE EXCEPTION 'not authorised';
  END IF;
  IF p_status NOT IN ('awaiting_evidence', 'confirmed_corrected', 'not_confirmed', 'duplicate') THEN
    RAISE EXCEPTION 'invalid status';
  END IF;
  IF p_status = 'confirmed_corrected' AND coalesce(length(trim(p_note)), 0) = 0 THEN
    RAISE EXCEPTION 'describe the separate card-data correction in the reviewer note';
  END IF;
  IF p_note IS NOT NULL AND length(p_note) > 2000 THEN RAISE EXCEPTION 'note too long'; END IF;
  IF p_conflicting_url IS NOT NULL AND (length(p_conflicting_url) > 500 OR p_conflicting_url !~ '^https://') THEN
    RAISE EXCEPTION 'invalid source url';
  END IF;
  SELECT status INTO v_from FROM public.reward_reports WHERE id = p_report_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'report not found'; END IF;
  v_closed := p_status IN ('confirmed_corrected', 'not_confirmed', 'duplicate');
  UPDATE public.reward_reports SET
    status = p_status,
    reviewer_note = p_note,
    conflicting_source_url = p_conflicting_url,
    resolved_at = CASE WHEN v_closed THEN now() ELSE NULL END,
    resolved_by = CASE WHEN v_closed THEN v_actor ELSE NULL END
  WHERE id = p_report_id;
  INSERT INTO public.reward_report_events (report_id, from_status, to_status, reviewer_note, conflicting_source_url, actor)
  VALUES (p_report_id, v_from, p_status, p_note, p_conflicting_url, v_actor);
END;
$$;
REVOKE ALL ON FUNCTION public.resolve_reward_report(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.resolve_reward_report(uuid, text, text, text) TO authenticated;

-- Public badge feed: open reports only (new or awaiting issuer evidence). No notes, no identities.
CREATE OR REPLACE FUNCTION public.community_report_flags()
 RETURNS TABLE(card_id text, category text, report_count bigint)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT r.card_id, r.category, count(*)::bigint
  FROM public.reward_reports r
  WHERE r.status IN ('new', 'awaiting_evidence') AND r.card_id IS NOT NULL
  GROUP BY r.card_id, r.category
$function$;