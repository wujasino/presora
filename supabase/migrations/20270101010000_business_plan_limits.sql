-- 'business' is the display name of the 'growth' plan. Checkout stores 'growth',
-- but admin_set_plan_by_email() accepts 'business', and such an account fell
-- through to the Free limits (3 analyses, 1 brand). Give it the 'growth' limits
-- (50 analyses, 5 brands), matching PLAN_ALIASES in shared/planEntitlements.js.
-- Both functions are otherwise unchanged from production; CREATE OR REPLACE
-- keeps their existing grants.

CREATE OR REPLACE FUNCTION public.enforce_analysis_limit()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  user_plan           TEXT;
  analysis_count      INT;
  plan_limit          INT;
  last_reset          TIMESTAMPTZ;
  max_brands          INT;
  new_brand_key       TEXT;
  is_new_brand        BOOLEAN;
  existing_brand_count INT;
BEGIN
  SELECT plan, analyses_this_month, analyses_reset_at
  INTO user_plan, analysis_count, last_reset
  FROM public.profiles WHERE id = NEW.user_id FOR UPDATE;

  PERFORM set_config('presora.internal_usage_write', 'on', true);

  IF last_reset IS NULL OR last_reset < date_trunc('month', now()) THEN
    UPDATE public.profiles
    SET analyses_this_month = 0, analyses_reset_at = now()
    WHERE id = NEW.user_id;
    analysis_count := 0;
  END IF;

  plan_limit := CASE user_plan
    WHEN 'free'         THEN 3
    WHEN 'starter'      THEN 5
    WHEN 'solo'         THEN 15
    WHEN 'growth'       THEN 50
    WHEN 'business'     THEN 50
    WHEN 'enterprise'   THEN 999999
    WHEN 'agency'       THEN 999999
    ELSE 3
  END;

  IF analysis_count >= plan_limit THEN
    RAISE EXCEPTION 'Analysis limit reached for plan: %', COALESCE(user_plan, 'free');
  END IF;

  max_brands := CASE user_plan
    WHEN 'free'         THEN 1
    WHEN 'starter'      THEN 1
    WHEN 'solo'         THEN 2
    WHEN 'growth'       THEN 5
    WHEN 'business'     THEN 5
    WHEN 'enterprise'   THEN 25
    WHEN 'agency'       THEN 25
    ELSE 1
  END;

  new_brand_key := public.brand_key(NEW.brand_name);

  SELECT NOT EXISTS (
    SELECT 1 FROM public.analyses
    WHERE user_id = NEW.user_id AND public.brand_key(brand_name) = new_brand_key
  ) INTO is_new_brand;

  IF is_new_brand THEN
    SELECT COUNT(DISTINCT public.brand_key(brand_name)) INTO existing_brand_count
    FROM public.analyses WHERE user_id = NEW.user_id;

    IF existing_brand_count >= max_brands THEN
      RAISE EXCEPTION 'Brand limit reached for plan: % (max % tracked brand(s))', COALESCE(user_plan, 'free'), max_brands;
    END IF;
  END IF;

  UPDATE public.profiles
  SET analyses_this_month = analyses_this_month + 1
  WHERE id = NEW.user_id;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.reserve_analysis_scan(p_user_id uuid, p_brand text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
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
 lim := CASE p.plan WHEN 'starter' THEN 5 WHEN 'solo' THEN 15 WHEN 'growth' THEN 50 WHEN 'business' THEN 50 WHEN 'enterprise' THEN 999999 WHEN 'agency' THEN 999999 ELSE 3 END;
 brand_lim := CASE p.plan WHEN 'solo' THEN 2 WHEN 'growth' THEN 5 WHEN 'business' THEN 5 WHEN 'enterprise' THEN 25 WHEN 'agency' THEN 25 ELSE 1 END;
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
$function$;
