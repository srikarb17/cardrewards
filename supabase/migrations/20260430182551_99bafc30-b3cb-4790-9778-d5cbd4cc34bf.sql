DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'card_overrides_pkey'
      AND conrelid = 'public.card_overrides'::regclass
  ) THEN
    ALTER TABLE public.card_overrides
      ADD CONSTRAINT card_overrides_pkey PRIMARY KEY (card_id);
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.clear_test_override_hdfc_swiggy()
RETURNS TABLE(success boolean, error_message text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN QUERY SELECT false, 'Not signed in';
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = 'admin'::public.app_role
  ) THEN
    RETURN QUERY SELECT false, 'Admin role required';
    RETURN;
  END IF;

  DELETE FROM public.card_overrides
  WHERE card_id = 'hdfc-swiggy';

  RETURN QUERY SELECT true, null::text;
EXCEPTION WHEN OTHERS THEN
  RETURN QUERY SELECT false, SQLSTATE || ': ' || SQLERRM;
END;
$$;

REVOKE ALL ON FUNCTION public.clear_test_override_hdfc_swiggy() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.clear_test_override_hdfc_swiggy() TO authenticated;

NOTIFY pgrst, 'reload schema';