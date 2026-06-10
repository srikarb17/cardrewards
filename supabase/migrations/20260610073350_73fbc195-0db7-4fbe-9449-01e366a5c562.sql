
-- 1. Attach BEFORE INSERT triggers using existing validation functions
DROP TRIGGER IF EXISTS validate_request_card_submission_trg ON public.request_card_submissions;
CREATE TRIGGER validate_request_card_submission_trg
  BEFORE INSERT OR UPDATE ON public.request_card_submissions
  FOR EACH ROW EXECUTE FUNCTION public.validate_request_card_submission();

DROP TRIGGER IF EXISTS validate_reward_report_trg ON public.reward_reports;
CREATE TRIGGER validate_reward_report_trg
  BEFORE INSERT OR UPDATE ON public.reward_reports
  FOR EACH ROW EXECUTE FUNCTION public.validate_reward_report();

DROP TRIGGER IF EXISTS validate_reward_feedback_trg ON public.reward_feedback;
CREATE TRIGGER validate_reward_feedback_trg
  BEFORE INSERT OR UPDATE ON public.reward_feedback
  FOR EACH ROW EXECUTE FUNCTION public.validate_reward_feedback();

DROP TRIGGER IF EXISTS validate_client_event_trg ON public.client_events;
CREATE TRIGGER validate_client_event_trg
  BEFORE INSERT OR UPDATE ON public.client_events
  FOR EACH ROW EXECUTE FUNCTION public.validate_client_event();

DROP TRIGGER IF EXISTS validate_user_card_preference_trg ON public.user_card_preferences;
CREATE TRIGGER validate_user_card_preference_trg
  BEFORE INSERT OR UPDATE ON public.user_card_preferences
  FOR EACH ROW EXECUTE FUNCTION public.validate_user_card_preference();

-- 2. Scope user_card_preferences UPDATE/DELETE to owner (session_id or auth.uid())
DROP POLICY IF EXISTS "Anyone can delete preferences" ON public.user_card_preferences;
DROP POLICY IF EXISTS "Anyone can update preferences" ON public.user_card_preferences;

CREATE POLICY "Owners can update preferences"
  ON public.user_card_preferences
  FOR UPDATE
  TO anon, authenticated
  USING (
    (auth.uid() IS NOT NULL AND user_id = auth.uid())
    OR (auth.uid() IS NULL AND session_id IS NOT NULL
        AND session_id = current_setting('request.headers', true)::json->>'x-session-id')
  )
  WITH CHECK (
    (auth.uid() IS NOT NULL AND user_id = auth.uid())
    OR (auth.uid() IS NULL AND session_id IS NOT NULL
        AND session_id = current_setting('request.headers', true)::json->>'x-session-id')
  );

CREATE POLICY "Owners can delete preferences"
  ON public.user_card_preferences
  FOR DELETE
  TO anon, authenticated
  USING (
    (auth.uid() IS NOT NULL AND user_id = auth.uid())
    OR (auth.uid() IS NULL AND session_id IS NOT NULL
        AND session_id = current_setting('request.headers', true)::json->>'x-session-id')
  );

-- 3. Revoke public EXECUTE on SECURITY DEFINER admin-only helper
REVOKE EXECUTE ON FUNCTION public.clear_test_override_hdfc_swiggy() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.clear_test_override_hdfc_swiggy() TO authenticated;
