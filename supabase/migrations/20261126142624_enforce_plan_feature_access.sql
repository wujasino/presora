-- Enforce plan entitlements at the database boundary as well as in the UI.
-- The browser cannot grant itself access by calling Supabase directly.

CREATE OR REPLACE FUNCTION public.enforce_profile_plan_features()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  current_plan text;
BEGIN
  IF coalesce(auth.role(), '') <> 'service_role' THEN
    IF TG_OP = 'INSERT' THEN
      current_plan := lower(coalesce(NEW.plan, 'free'));
      IF current_plan <> 'free' THEN
        RAISE EXCEPTION 'Plan changes must be made through billing';
      END IF;
      IF NEW.avatar_url IS NOT NULL THEN
        RAISE EXCEPTION 'Profile photo changes require a paid plan';
      END IF;
      IF NEW.agency_name IS NOT NULL
         OR NEW.agency_logo_url IS NOT NULL
         OR NEW.agency_contact_email IS NOT NULL
         OR NEW.agency_website IS NOT NULL THEN
        RAISE EXCEPTION 'Client branding is available on the Agency plan';
      END IF;
      RETURN NEW;
    END IF;

    current_plan := lower(coalesce(OLD.plan, 'free'));
    IF NEW.avatar_url IS DISTINCT FROM OLD.avatar_url
       AND current_plan NOT IN ('starter', 'solo', 'growth', 'business', 'enterprise', 'agency') THEN
      RAISE EXCEPTION 'Profile photo changes require a paid plan';
    END IF;

    IF (
      NEW.agency_name IS DISTINCT FROM OLD.agency_name
      OR NEW.agency_logo_url IS DISTINCT FROM OLD.agency_logo_url
      OR NEW.agency_contact_email IS DISTINCT FROM OLD.agency_contact_email
      OR NEW.agency_website IS DISTINCT FROM OLD.agency_website
    ) AND current_plan NOT IN ('enterprise', 'agency') THEN
      RAISE EXCEPTION 'Client branding is available on the Agency plan';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_profile_plan_features() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS enforce_profile_plan_features ON public.profiles;
CREATE TRIGGER enforce_profile_plan_features
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.enforce_profile_plan_features();

-- A single public bucket serves both profile photos and agency logos. Keep
-- profile photos on paid plans and reserve agency-logo objects for Agency.
DROP POLICY IF EXISTS "Users manage own avatar" ON storage.objects;
CREATE POLICY "Paid plans manage their own branding assets"
  ON storage.objects FOR ALL TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = (SELECT auth.uid())
        AND (
          (
            split_part(name, '/', 2) LIKE 'avatar.%'
            AND lower(coalesce(p.plan, 'free')) IN ('starter', 'solo', 'growth', 'business', 'enterprise', 'agency')
          )
          OR
          (
            split_part(name, '/', 2) LIKE 'agency-logo.%'
            AND lower(coalesce(p.plan, 'free')) IN ('enterprise', 'agency')
          )
        )
    )
  )
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = (SELECT auth.uid())
        AND (
          (
            split_part(name, '/', 2) LIKE 'avatar.%'
            AND lower(coalesce(p.plan, 'free')) IN ('starter', 'solo', 'growth', 'business', 'enterprise', 'agency')
          )
          OR
          (
            split_part(name, '/', 2) LIKE 'agency-logo.%'
            AND lower(coalesce(p.plan, 'free')) IN ('enterprise', 'agency')
          )
        )
    )
  );

-- RAG content remains readable and deletable by its owner after downgrade,
-- but only Solo and higher can add or modify it.
DROP POLICY IF EXISTS "own brand knowledge" ON public.brand_knowledge;
DROP POLICY IF EXISTS "Users manage own brand knowledge" ON public.brand_knowledge;
DROP POLICY IF EXISTS "brand_knowledge: select own" ON public.brand_knowledge;
DROP POLICY IF EXISTS "brand_knowledge: insert own" ON public.brand_knowledge;
DROP POLICY IF EXISTS "brand_knowledge: update own" ON public.brand_knowledge;
DROP POLICY IF EXISTS "brand_knowledge: delete own" ON public.brand_knowledge;
CREATE POLICY "Users can view own brand knowledge"
  ON public.brand_knowledge FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Solo plans can add brand knowledge"
  ON public.brand_knowledge FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = (SELECT auth.uid())
        AND lower(coalesce(p.plan, 'free')) IN ('solo', 'growth', 'business', 'enterprise', 'agency')
    )
  );
CREATE POLICY "Solo plans can update brand knowledge"
  ON public.brand_knowledge FOR UPDATE TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = (SELECT auth.uid())
        AND lower(coalesce(p.plan, 'free')) IN ('solo', 'growth', 'business', 'enterprise', 'agency')
    )
  )
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = (SELECT auth.uid())
        AND lower(coalesce(p.plan, 'free')) IN ('solo', 'growth', 'business', 'enterprise', 'agency')
    )
  );
CREATE POLICY "Users can delete own brand knowledge"
  ON public.brand_knowledge FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Competitor comparison is a Business+ feature. Existing rows remain
-- removable after downgrade.
DROP POLICY IF EXISTS "Users manage their own tracked competitors" ON public.tracked_competitors;
CREATE POLICY "Users can view own tracked competitors"
  ON public.tracked_competitors FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Business plans can add tracked competitors"
  ON public.tracked_competitors FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = (SELECT auth.uid())
        AND lower(coalesce(p.plan, 'free')) IN ('growth', 'business', 'enterprise', 'agency')
    )
  );
CREATE POLICY "Business plans can update tracked competitors"
  ON public.tracked_competitors FOR UPDATE TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = (SELECT auth.uid())
        AND lower(coalesce(p.plan, 'free')) IN ('growth', 'business', 'enterprise', 'agency')
    )
  )
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = (SELECT auth.uid())
        AND lower(coalesce(p.plan, 'free')) IN ('growth', 'business', 'enterprise', 'agency')
    )
  );
CREATE POLICY "Users can delete own tracked competitors"
  ON public.tracked_competitors FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Scheduled monitoring and alerts are an Agency feature. Owners may still
-- inspect or remove their saved config if they downgrade.
DROP POLICY IF EXISTS "User owns brand monitor" ON public.brand_monitors;
CREATE POLICY "Users can view own brand monitor"
  ON public.brand_monitors FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Agency plans can create brand monitors"
  ON public.brand_monitors FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = (SELECT auth.uid())
        AND lower(coalesce(p.plan, 'free')) IN ('enterprise', 'agency')
    )
  );
CREATE POLICY "Agency plans can update brand monitors"
  ON public.brand_monitors FOR UPDATE TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = (SELECT auth.uid())
        AND lower(coalesce(p.plan, 'free')) IN ('enterprise', 'agency')
    )
  )
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = (SELECT auth.uid())
        AND lower(coalesce(p.plan, 'free')) IN ('enterprise', 'agency')
    )
  );
CREATE POLICY "Users can delete own brand monitors"
  ON public.brand_monitors FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Reputation Guard incident data is part of the same Agency monitoring
-- entitlement; service_role retains access for the scheduled processor.
DROP POLICY IF EXISTS "Users can view own reputation incidents" ON public.reputation_incidents;
CREATE POLICY "Agency plans can view own reputation incidents"
  ON public.reputation_incidents FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = (SELECT auth.uid())
        AND lower(coalesce(p.plan, 'free')) IN ('enterprise', 'agency')
    )
  );