CREATE TABLE public.request_card_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  card_name text NOT NULL,
  issuer text NOT NULL,
  comments text,
  user_agent text,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT INSERT ON public.request_card_submissions TO anon;
GRANT INSERT, SELECT, UPDATE, DELETE ON public.request_card_submissions TO authenticated;
GRANT ALL ON public.request_card_submissions TO service_role;

ALTER TABLE public.request_card_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit card requests"
ON public.request_card_submissions
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Admins read card requests"
ON public.request_card_submissions
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins update card requests"
ON public.request_card_submissions
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins delete card requests"
ON public.request_card_submissions
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE OR REPLACE FUNCTION public.validate_request_card_submission()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.card_name IS NULL OR length(btrim(NEW.card_name)) = 0 THEN
    RAISE EXCEPTION 'card_name is required';
  END IF;
  IF length(NEW.card_name) > 160 THEN
    RAISE EXCEPTION 'card_name too long';
  END IF;
  IF NEW.issuer IS NULL OR length(btrim(NEW.issuer)) = 0 THEN
    RAISE EXCEPTION 'issuer is required';
  END IF;
  IF length(NEW.issuer) > 120 THEN
    RAISE EXCEPTION 'issuer too long';
  END IF;
  IF NEW.comments IS NOT NULL AND length(NEW.comments) > 1000 THEN
    RAISE EXCEPTION 'comments too long';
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

CREATE TRIGGER trg_validate_request_card_submission
BEFORE INSERT OR UPDATE ON public.request_card_submissions
FOR EACH ROW EXECUTE FUNCTION public.validate_request_card_submission();

CREATE INDEX idx_request_card_submissions_created_at
ON public.request_card_submissions (created_at DESC);