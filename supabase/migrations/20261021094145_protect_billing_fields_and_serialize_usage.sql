CREATE FUNCTION public.protect_billing_fields()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
 IF coalesce(auth.role(), '') <> 'service_role' AND
 (NEW.stripe_customer_id IS DISTINCT FROM OLD.stripe_customer_id
 OR NEW.stripe_subscription_id IS DISTINCT FROM OLD.stripe_subscription_id
 OR NEW.stripe_price_id IS DISTINCT FROM OLD.stripe_price_id
 OR NEW.subscription_status IS DISTINCT FROM OLD.subscription_status
 OR NEW.cancel_at_period_end IS DISTINCT FROM OLD.cancel_at_period_end
 OR NEW.current_period_end IS DISTINCT FROM OLD.current_period_end) THEN
  RAISE EXCEPTION 'Cannot change billing fields directly';
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.protect_billing_fields() FROM public, anon, authenticated;
CREATE TRIGGER protect_billing_fields BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_billing_fields();

-- Serialize monthly and tracked-brand checks with profile updates.
DO $$
DECLARE definition text;
BEGIN
 definition := pg_get_functiondef('public.enforce_analysis_limit()'::regprocedure);
 IF position('FOR UPDATE' in definition) = 0 THEN
  definition := replace(definition, 'FROM public.profiles WHERE id = NEW.user_id;',
   'FROM public.profiles WHERE id = NEW.user_id FOR UPDATE;');
  IF position('FOR UPDATE' in definition) = 0 THEN RAISE EXCEPTION 'Usage trigger anchor missing'; END IF;
  EXECUTE definition;
 END IF;
END;
$$;
