CREATE TABLE public.user_spend_log (
  session_id text NOT NULL,
  entry_id text NOT NULL,
  card_id text NOT NULL,
  category text NOT NULL,
  amount numeric NOT NULL,
  logged_at timestamptz NOT NULL DEFAULT now(),
  cycle_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (session_id, entry_id)
);

CREATE INDEX user_spend_log_session_cycle_idx ON public.user_spend_log (session_id, cycle_key);

GRANT SELECT, INSERT, DELETE ON public.user_spend_log TO anon, authenticated;
GRANT ALL ON public.user_spend_log TO service_role;

ALTER TABLE public.user_spend_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert spend log entries"
  ON public.user_spend_log FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    session_id IS NOT NULL
    AND length(session_id) BETWEEN 8 AND 64
    AND length(entry_id) BETWEEN 8 AND 64
    AND length(card_id) <= 120
    AND length(category) <= 40
    AND amount >= 0
    AND amount <= 100000000
    AND length(cycle_key) <= 16
  );

CREATE POLICY "Anyone can read spend log entries"
  ON public.user_spend_log FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can delete spend log entries"
  ON public.user_spend_log FOR DELETE
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins manage all spend log entries"
  ON public.user_spend_log FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));