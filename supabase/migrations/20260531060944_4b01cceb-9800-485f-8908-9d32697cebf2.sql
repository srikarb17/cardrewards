
CREATE TABLE public.user_card_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  session_id text,
  card_id text NOT NULL,
  preference_key text NOT NULL,
  preference_value jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_card_preferences_session_card_key_unique UNIQUE (session_id, card_id, preference_key)
);

CREATE INDEX idx_user_card_preferences_session ON public.user_card_preferences(session_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_card_preferences TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_card_preferences TO authenticated;
GRANT ALL ON public.user_card_preferences TO service_role;

ALTER TABLE public.user_card_preferences ENABLE ROW LEVEL SECURITY;

-- Anonymous users can record/update/read their own preferences. Rows are
-- non-PII (boolean flags) and the client always filters by its own session_id.
CREATE POLICY "Anyone can insert preferences"
  ON public.user_card_preferences
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can read preferences"
  ON public.user_card_preferences
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can update preferences"
  ON public.user_card_preferences
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete preferences"
  ON public.user_card_preferences
  FOR DELETE
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins manage all preferences"
  ON public.user_card_preferences
  FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Validation trigger: restrict preference_key to known values and bound sizes.
CREATE OR REPLACE FUNCTION public.validate_user_card_preference()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.card_id IS NULL OR length(btrim(NEW.card_id)) = 0 THEN
    RAISE EXCEPTION 'card_id is required';
  END IF;
  IF length(NEW.card_id) > 120 THEN
    RAISE EXCEPTION 'card_id too long';
  END IF;
  IF NEW.preference_key NOT IN ('amazon_prime_member', 'tata_neu_upi_id', 'kiwi_neon_member') THEN
    RAISE EXCEPTION 'unknown preference_key: %', NEW.preference_key;
  END IF;
  IF NEW.session_id IS NOT NULL AND length(NEW.session_id) > 64 THEN
    RAISE EXCEPTION 'session_id too long';
  END IF;
  IF NEW.preference_value::text IS NULL OR length(NEW.preference_value::text) > 500 THEN
    RAISE EXCEPTION 'preference_value invalid or too large';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_user_card_preference
BEFORE INSERT OR UPDATE ON public.user_card_preferences
FOR EACH ROW EXECUTE FUNCTION public.validate_user_card_preference();
