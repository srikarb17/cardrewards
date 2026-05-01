-- =========================================================
-- reward_feedback
-- =========================================================
CREATE TABLE public.reward_feedback (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  card_id text,
  card_name text,
  category text,
  issue_type text,
  message text NOT NULL,
  source_url text,
  email text,
  user_agent text,
  status text NOT NULL DEFAULT 'new',
  reviewer_note text,
  reviewed_at timestamptz,
  reviewed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.reward_feedback ENABLE ROW LEVEL SECURITY;

-- Validation: keep payload sizes sane and prevent abuse
CREATE OR REPLACE FUNCTION public.validate_reward_feedback()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.message IS NULL OR length(btrim(NEW.message)) = 0 THEN
    RAISE EXCEPTION 'message is required';
  END IF;
  IF length(NEW.message) > 2000 THEN
    RAISE EXCEPTION 'message too long';
  END IF;
  IF NEW.card_id IS NOT NULL AND length(NEW.card_id) > 120 THEN
    RAISE EXCEPTION 'card_id too long';
  END IF;
  IF NEW.card_name IS NOT NULL AND length(NEW.card_name) > 200 THEN
    RAISE EXCEPTION 'card_name too long';
  END IF;
  IF NEW.category IS NOT NULL AND length(NEW.category) > 60 THEN
    RAISE EXCEPTION 'category too long';
  END IF;
  IF NEW.issue_type IS NOT NULL AND length(NEW.issue_type) > 60 THEN
    RAISE EXCEPTION 'issue_type too long';
  END IF;
  IF NEW.source_url IS NOT NULL AND length(NEW.source_url) > 500 THEN
    RAISE EXCEPTION 'source_url too long';
  END IF;
  IF NEW.email IS NOT NULL AND length(NEW.email) > 254 THEN
    RAISE EXCEPTION 'email too long';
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

CREATE TRIGGER trg_validate_reward_feedback
BEFORE INSERT OR UPDATE ON public.reward_feedback
FOR EACH ROW EXECUTE FUNCTION public.validate_reward_feedback();

-- Anyone (signed in or anon) can submit
CREATE POLICY "Anyone can submit feedback"
ON public.reward_feedback
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

-- Only admins can read
CREATE POLICY "Admins read feedback"
ON public.reward_feedback
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Only admins can update / delete
CREATE POLICY "Admins update feedback"
ON public.reward_feedback
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins delete feedback"
ON public.reward_feedback
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX idx_reward_feedback_created_at ON public.reward_feedback (created_at DESC);
CREATE INDEX idx_reward_feedback_status ON public.reward_feedback (status);

-- =========================================================
-- client_events (anonymous, non-personal analytics)
-- =========================================================
CREATE TABLE public.client_events (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_name text NOT NULL,
  properties jsonb NOT NULL DEFAULT '{}'::jsonb,
  session_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.client_events ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.validate_client_event()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.event_name IS NULL OR length(btrim(NEW.event_name)) = 0 THEN
    RAISE EXCEPTION 'event_name required';
  END IF;
  IF length(NEW.event_name) > 80 THEN
    RAISE EXCEPTION 'event_name too long';
  END IF;
  IF NEW.session_id IS NOT NULL AND length(NEW.session_id) > 64 THEN
    RAISE EXCEPTION 'session_id too long';
  END IF;
  -- Cap properties size
  IF length(NEW.properties::text) > 2000 THEN
    RAISE EXCEPTION 'properties too large';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_client_event
BEFORE INSERT OR UPDATE ON public.client_events
FOR EACH ROW EXECUTE FUNCTION public.validate_client_event();

CREATE POLICY "Anyone can record events"
ON public.client_events
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Admins read events"
ON public.client_events
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX idx_client_events_created_at ON public.client_events (created_at DESC);
CREATE INDEX idx_client_events_name_created ON public.client_events (event_name, created_at DESC);