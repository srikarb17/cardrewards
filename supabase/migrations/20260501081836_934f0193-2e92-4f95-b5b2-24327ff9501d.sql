-- Strengthen reward_feedback validation
CREATE OR REPLACE FUNCTION public.validate_reward_feedback()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  combined text;
  recent_count int;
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
  IF NEW.source_url IS NOT NULL THEN
    IF length(NEW.source_url) > 500 THEN
      RAISE EXCEPTION 'source_url too long';
    END IF;
    IF NEW.source_url !~* '^https?://' THEN
      RAISE EXCEPTION 'source_url must start with http(s)://';
    END IF;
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

  -- Reject sensitive patterns in free-text fields
  combined := coalesce(NEW.message,'') || ' ' || coalesce(NEW.source_url,'') || ' ' || coalesce(NEW.card_name,'');
  -- 12+ consecutive digits (likely card number, with or without spaces/dashes)
  IF regexp_replace(combined, '[\s-]', '', 'g') ~ '\d{12,}' THEN
    RAISE EXCEPTION 'do not include card numbers in feedback';
  END IF;
  -- CVV/OTP/PIN/password mentions
  IF combined ~* '\y(cvv|cvc|otp|pin\s*number|password|net\s*banking|netbanking\s*password|secure\s*code)\y' THEN
    RAISE EXCEPTION 'do not include CVV, OTP, PIN, or banking credentials';
  END IF;

  -- Lightweight per-user-agent rate limit: max 5 inserts / 10 minutes
  IF NEW.user_agent IS NOT NULL THEN
    SELECT count(*) INTO recent_count
    FROM public.reward_feedback
    WHERE user_agent = NEW.user_agent
      AND created_at > now() - interval '10 minutes';
    IF recent_count >= 5 THEN
      RAISE EXCEPTION 'too many feedback submissions, please try again later';
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

-- Strengthen client_events validation
CREATE OR REPLACE FUNCTION public.validate_client_event()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  k text;
  forbidden_keys text[] := ARRAY['email','amount','spend','card_number','cardnumber','pan','cvv','cvc','otp','password','phone','mobile','message','note','notes'];
  props_text text;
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
  props_text := NEW.properties::text;
  IF length(props_text) > 2000 THEN
    RAISE EXCEPTION 'properties too large';
  END IF;
  -- Reject forbidden keys
  IF NEW.properties IS NOT NULL AND jsonb_typeof(NEW.properties) = 'object' THEN
    FOREACH k IN ARRAY ARRAY(SELECT jsonb_object_keys(NEW.properties)) LOOP
      IF lower(k) = ANY(forbidden_keys) THEN
        RAISE EXCEPTION 'property key % not allowed', k;
      END IF;
    END LOOP;
    -- Reject 12+ digit sequences anywhere in serialized properties
    IF regexp_replace(props_text, '[\s-]', '', 'g') ~ '\d{12,}' THEN
      RAISE EXCEPTION 'numeric sequence resembling a card number not allowed';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

-- Ensure triggers are attached (idempotent)
DROP TRIGGER IF EXISTS trg_validate_reward_feedback ON public.reward_feedback;
CREATE TRIGGER trg_validate_reward_feedback
  BEFORE INSERT OR UPDATE ON public.reward_feedback
  FOR EACH ROW EXECUTE FUNCTION public.validate_reward_feedback();

DROP TRIGGER IF EXISTS trg_validate_client_event ON public.client_events;
CREATE TRIGGER trg_validate_client_event
  BEFORE INSERT OR UPDATE ON public.client_events
  FOR EACH ROW EXECUTE FUNCTION public.validate_client_event();