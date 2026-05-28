
ALTER TABLE public.request_card_submissions
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'card_picker',
  ADD COLUMN IF NOT EXISTS email text,
  ALTER COLUMN issuer DROP NOT NULL;

-- Backfill rows that used the comment marker
UPDATE public.request_card_submissions
SET source = 'redemption_guide',
    comments = NULLIF(btrim(regexp_replace(comments, '\[redemption_guide\]', '', 'g')), '')
WHERE comments ILIKE '%[redemption_guide]%';

CREATE OR REPLACE FUNCTION public.validate_request_card_submission()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.card_name IS NULL OR length(btrim(NEW.card_name)) = 0 THEN
    RAISE EXCEPTION 'card_name is required';
  END IF;
  IF length(NEW.card_name) > 160 THEN
    RAISE EXCEPTION 'card_name too long';
  END IF;
  IF NEW.issuer IS NOT NULL AND length(NEW.issuer) > 120 THEN
    RAISE EXCEPTION 'issuer too long';
  END IF;
  IF NEW.comments IS NOT NULL AND length(NEW.comments) > 1000 THEN
    RAISE EXCEPTION 'comments too long';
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
  IF NEW.source NOT IN ('card_picker','redemption_guide','other') THEN
    RAISE EXCEPTION 'invalid source';
  END IF;
  RETURN NEW;
END;
$function$;
