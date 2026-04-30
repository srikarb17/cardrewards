CREATE OR REPLACE FUNCTION public.clear_test_override_hdfc_swiggy()
RETURNS TABLE(success boolean, error_message text)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  deleted_count integer := 0;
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

  GET DIAGNOSTICS deleted_count = ROW_COUNT;

  RETURN QUERY SELECT true, 'Deleted rows: ' || deleted_count::text;
EXCEPTION WHEN OTHERS THEN
  RETURN QUERY SELECT false, SQLSTATE || ': ' || SQLERRM;
END;
$$;

REVOKE ALL ON FUNCTION public.clear_test_override_hdfc_swiggy() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.clear_test_override_hdfc_swiggy() TO authenticated;

NOTIFY pgrst, 'reload schema';