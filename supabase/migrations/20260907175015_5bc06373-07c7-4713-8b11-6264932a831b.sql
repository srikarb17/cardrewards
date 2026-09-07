-- Session-scoped access for user_spend_log
DROP POLICY IF EXISTS "Anyone can read spend log entries" ON public.user_spend_log;
DROP POLICY IF EXISTS "Anyone can delete spend log entries" ON public.user_spend_log;

CREATE POLICY "Owners can read spend log entries"
ON public.user_spend_log
FOR SELECT
TO anon, authenticated
USING (
  session_id IS NOT NULL
  AND session_id = ((current_setting('request.headers', true))::json ->> 'x-session-id')
);

CREATE POLICY "Owners can delete spend log entries"
ON public.user_spend_log
FOR DELETE
TO anon, authenticated
USING (
  session_id IS NOT NULL
  AND session_id = ((current_setting('request.headers', true))::json ->> 'x-session-id')
);

-- Harden inserts so a caller can only write rows for their own session
DROP POLICY IF EXISTS "Anyone can insert spend log entries" ON public.user_spend_log;
CREATE POLICY "Owners can insert spend log entries"
ON public.user_spend_log
FOR INSERT
TO anon, authenticated
WITH CHECK (
  session_id IS NOT NULL
  AND session_id = ((current_setting('request.headers', true))::json ->> 'x-session-id')
  AND length(session_id) BETWEEN 8 AND 64
  AND length(entry_id) BETWEEN 8 AND 64
  AND length(card_id) <= 120
  AND length(category) <= 40
  AND amount >= 0
  AND amount <= 100000000
  AND length(cycle_key) <= 16
);

-- Harden inserts on user_card_preferences to the caller's own session/user
DROP POLICY IF EXISTS "Anyone can insert preferences" ON public.user_card_preferences;
CREATE POLICY "Owners can insert preferences"
ON public.user_card_preferences
FOR INSERT
TO anon, authenticated
WITH CHECK (
  (auth.uid() IS NOT NULL AND user_id = auth.uid())
  OR (
    auth.uid() IS NULL
    AND session_id IS NOT NULL
    AND session_id = ((current_setting('request.headers', true))::json ->> 'x-session-id')
  )
);