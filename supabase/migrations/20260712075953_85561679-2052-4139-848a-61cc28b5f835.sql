-- Restrict SELECT on public.user_card_preferences to the row's owner,
-- mirroring the ownership check already enforced for UPDATE/DELETE.
DROP POLICY IF EXISTS "Anyone can read preferences" ON public.user_card_preferences;

CREATE POLICY "Owners can read preferences"
  ON public.user_card_preferences
  FOR SELECT
  TO anon, authenticated
  USING (
    ((auth.uid() IS NOT NULL) AND (user_id = auth.uid()))
    OR (
      (auth.uid() IS NULL)
      AND (session_id IS NOT NULL)
      AND (session_id = ((current_setting('request.headers'::text, true))::json ->> 'x-session-id'::text))
    )
  );