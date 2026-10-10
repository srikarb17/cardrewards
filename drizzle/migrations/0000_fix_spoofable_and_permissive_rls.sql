
-- 1. user_card_preferences: drop session-header-based owner policies (spoofable),
--    recreate them scoped to the verified JWT identity only.
DROP POLICY IF EXISTS "Owners can read preferences" ON public.user_card_preferences;
DROP POLICY IF EXISTS "Owners can insert preferences" ON public.user_card_preferences;
DROP POLICY IF EXISTS "Owners can update preferences" ON public.user_card_preferences;
DROP POLICY IF EXISTS "Owners can delete preferences" ON public.user_card_preferences;

CREATE POLICY "Owners can read preferences" ON public.user_card_preferences
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "Owners can insert preferences" ON public.user_card_preferences
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "Owners can update preferences" ON public.user_card_preferences
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "Owners can delete preferences" ON public.user_card_preferences
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- No policy allows anon access anymore, so drop the anon grant.
REVOKE ALL ON public.user_card_preferences FROM anon;

-- 2. user_spend_log: has no user_id column, so verified-identity scoping is
--    impossible. Remove the spoofable session-header owner policies entirely;
--    the table becomes admin-only (the app treats localStorage as authoritative
--    and remote sync was best-effort only).
DROP POLICY IF EXISTS "Owners can read spend log entries" ON public.user_spend_log;
DROP POLICY IF EXISTS "Owners can insert spend log entries" ON public.user_spend_log;
DROP POLICY IF EXISTS "Owners can delete spend log entries" ON public.user_spend_log;

REVOKE ALL ON public.user_spend_log FROM anon;
REVOKE ALL ON public.user_spend_log FROM authenticated;
GRANT ALL ON public.user_spend_log TO service_role;

-- 3. Replace WITH CHECK (true) insert policies with real predicates that keep
--    open public submission but reject malformed rows (validation triggers
--    enforce the rest).
DROP POLICY IF EXISTS "Anyone can record events" ON public.client_events;
CREATE POLICY "Anyone can record events" ON public.client_events
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    event_name IS NOT NULL
    AND length(btrim(event_name)) > 0
    AND length(event_name) <= 80
    AND (session_id IS NULL OR length(session_id) <= 64)
  );

DROP POLICY IF EXISTS "Anyone can submit card requests" ON public.request_card_submissions;
CREATE POLICY "Anyone can submit card requests" ON public.request_card_submissions
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    card_name IS NOT NULL
    AND length(btrim(card_name)) > 0
    AND length(card_name) <= 160
    AND status = 'new'
  );

DROP POLICY IF EXISTS "Anyone can submit feedback" ON public.reward_feedback;
CREATE POLICY "Anyone can submit feedback" ON public.reward_feedback
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    message IS NOT NULL
    AND length(btrim(message)) > 0
    AND length(message) <= 2000
    AND status = 'new'
  );

DROP POLICY IF EXISTS "Anyone can submit reward reports" ON public.reward_reports;
CREATE POLICY "Anyone can submit reward reports" ON public.reward_reports
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'new'
    AND (comment IS NULL OR length(comment) <= 1000)
    AND (amount IS NULL OR (amount >= 0 AND amount <= 100000000))
  );
