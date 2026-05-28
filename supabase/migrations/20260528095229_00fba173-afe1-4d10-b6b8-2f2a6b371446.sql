CREATE TABLE public.reward_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id text,
  card_name text,
  category text,
  amount numeric,
  shown_reward numeric,
  expected_reward text,
  comment text,
  email text,
  user_agent text,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT INSERT ON public.reward_reports TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.reward_reports TO authenticated;
GRANT ALL ON public.reward_reports TO service_role;

ALTER TABLE public.reward_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit reward reports"
  ON public.reward_reports FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Admins read reward reports"
  ON public.reward_reports FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins update reward reports"
  ON public.reward_reports FOR UPDATE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins delete reward reports"
  ON public.reward_reports FOR DELETE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE OR REPLACE FUNCTION public.validate_reward_report()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.card_id IS NOT NULL AND length(NEW.card_id) > 120 THEN
    RAISE EXCEPTION 'card_id too long';
  END IF;
  IF NEW.card_name IS NOT NULL AND length(NEW.card_name) > 200 THEN
    RAISE EXCEPTION 'card_name too long';
  END IF;
  IF NEW.category IS NOT NULL AND length(NEW.category) > 60 THEN
    RAISE EXCEPTION 'category too long';
  END IF;
  IF NEW.expected_reward IS NOT NULL AND length(NEW.expected_reward) > 200 THEN
    RAISE EXCEPTION 'expected_reward too long';
  END IF;
  IF NEW.comment IS NOT NULL AND length(NEW.comment) > 1000 THEN
    RAISE EXCEPTION 'comment too long';
  END IF;
  IF NEW.email IS NOT NULL THEN
    IF length(NEW.email) > 254 THEN
      RAISE EXCEPTION 'email too long';
    END IF;
    IF NEW.email !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' THEN
      RAISE EXCEPTION 'invalid email format';
    END IF;
  END IF;
  IF NEW.user_agent IS NOT NULL AND length(NEW.user_agent) > 500 THEN
    NEW.user_agent := substring(NEW.user_agent, 1, 500);
  END IF;
  IF NEW.status NOT IN ('new','reviewed','actioned','dismissed') THEN
    RAISE EXCEPTION 'invalid status';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER validate_reward_report_trg
  BEFORE INSERT OR UPDATE ON public.reward_reports
  FOR EACH ROW EXECUTE FUNCTION public.validate_reward_report();