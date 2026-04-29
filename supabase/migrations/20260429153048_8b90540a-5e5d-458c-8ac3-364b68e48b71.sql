-- Roles enum + table
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "Admins read all roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users read their own role" ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Devaluation reports inbox
CREATE TABLE public.devaluation_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_url TEXT NOT NULL,
  source_name TEXT NOT NULL,
  headline TEXT NOT NULL,
  published_at TIMESTAMPTZ,
  summary TEXT,
  card_id TEXT,
  card_name_raw TEXT,
  issuer TEXT,
  change_type TEXT,
  suggested_changes JSONB,
  confidence NUMERIC(3,2),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','applied','dismissed')),
  reviewer_note TEXT,
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (source_url, card_id)
);

CREATE INDEX idx_devaluation_reports_status ON public.devaluation_reports(status, created_at DESC);

ALTER TABLE public.devaluation_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage reports" ON public.devaluation_reports
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Card overrides (merged over seed cards on frontend)
CREATE TABLE public.card_overrides (
  card_id TEXT PRIMARY KEY,
  category_rates JSONB,
  default_rate NUMERIC,
  cashback_cap NUMERIC,
  point_conversion NUMERIC,
  travel_conversion NUMERIC,
  excluded_categories TEXT[],
  milestone JSONB,
  annual_fee NUMERIC,
  last_verified DATE,
  notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID
);

ALTER TABLE public.card_overrides ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone reads overrides" ON public.card_overrides
  FOR SELECT USING (true);

CREATE POLICY "Admins write overrides" ON public.card_overrides
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Audit log
CREATE TABLE public.rate_change_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id TEXT NOT NULL,
  changed_fields JSONB NOT NULL,
  source_report_id UUID REFERENCES public.devaluation_reports(id) ON DELETE SET NULL,
  applied_by UUID,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_rate_change_log_card ON public.rate_change_log(card_id, applied_at DESC);

ALTER TABLE public.rate_change_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins read audit log" ON public.rate_change_log
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins insert audit log" ON public.rate_change_log
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Auto-grant admin to your email on signup
CREATE OR REPLACE FUNCTION public.handle_new_user_admin()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email = 'srikarbns@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin')
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created_admin
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_admin();