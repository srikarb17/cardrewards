CREATE OR REPLACE FUNCTION public.validate_reward_report()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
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
  IF NEW.status NOT IN ('new','reviewed','actioned','dismissed',
      'awaiting_evidence','confirmed_corrected','not_confirmed','duplicate') THEN
    RAISE EXCEPTION 'invalid status';
  END IF;
  RETURN NEW;
END;
$function$;