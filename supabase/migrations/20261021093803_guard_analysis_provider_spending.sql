CREATE TABLE public.analysis_scan_guards (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 month_start date NOT NULL,
 attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
 lease_token uuid,
 lease_until timestamptz
);
ALTER TABLE public.analysis_scan_guards ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.analysis_scan_guards FROM public, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.analysis_scan_guards TO service_role;
CREATE POLICY service_only ON public.analysis_scan_guards TO service_role USING (true) WITH CHECK (true);

CREATE FUNCTION public.reserve_analysis_scan(p_user_id uuid, p_brand text)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
 p public.profiles%ROWTYPE;
 g public.analysis_scan_guards%ROWTYPE;
 lim integer;
 brand_lim integer;
 period date := date_trunc('month', now() AT TIME ZONE 'UTC')::date;
 token uuid := gen_random_uuid();
BEGIN
 SELECT * INTO p FROM public.profiles WHERE id = p_user_id FOR UPDATE;
 IF NOT FOUND THEN RETURN jsonb_build_object('status','missing_profile'); END IF;
 lim := CASE p.plan WHEN 'starter' THEN 5 WHEN 'solo' THEN 15 WHEN 'growth' THEN 50 WHEN 'enterprise' THEN 999999 WHEN 'agency' THEN 999999 ELSE 3 END;
 brand_lim := CASE p.plan WHEN 'solo' THEN 2 WHEN 'growth' THEN 5 WHEN 'enterprise' THEN 25 WHEN 'agency' THEN 25 ELSE 1 END;
 IF p.analyses_reset_at >= period::timestamp AT TIME ZONE 'UTC' AND coalesce(p.analyses_this_month,0) >= lim THEN
  RETURN jsonb_build_object('status','limit');
 END IF;
 IF NOT EXISTS (SELECT 1 FROM public.analyses WHERE user_id=p_user_id AND public.brand_key(brand_name)=public.brand_key(p_brand))
 AND (SELECT count(DISTINCT public.brand_key(brand_name)) FROM public.analyses WHERE user_id=p_user_id) >= brand_lim THEN
  RETURN jsonb_build_object('status','brand_limit');
 END IF;
 INSERT INTO public.analysis_scan_guards(user_id, month_start) VALUES(p_user_id,period) ON CONFLICT DO NOTHING;
 SELECT * INTO g FROM public.analysis_scan_guards WHERE user_id=p_user_id FOR UPDATE;
 IF g.lease_until > now() THEN RETURN jsonb_build_object('status','busy'); END IF;
 IF g.month_start <> period THEN g.attempts := 0; END IF;
 -- Includes failed provider calls: allow retries, but bound actual AI spending.
 IF g.attempts >= least(lim * 3, 10000) THEN RETURN jsonb_build_object('status','attempt_limit'); END IF;
 UPDATE public.analysis_scan_guards SET month_start=period, attempts=g.attempts+1,
 lease_token=token, lease_until=now()+interval '2 minutes' WHERE user_id=p_user_id;
 RETURN jsonb_build_object('status','reserved','token',token);
END;
$$;
REVOKE ALL ON FUNCTION public.reserve_analysis_scan(uuid,text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_analysis_scan(uuid,text) TO service_role;
