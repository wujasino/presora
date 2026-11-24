-- Product follow-up measurement:
-- 1) action-plan steps are durable per account and analysis;
-- 2) scan runs retain operational evidence without exposing provider errors
--    to end users.

CREATE TABLE IF NOT EXISTS public.action_plan_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id uuid NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  step_index smallint NOT NULL CHECK (step_index >= 0),
  title text NOT NULL,
  description text NOT NULL,
  priority text NOT NULL CHECK (priority IN ('high', 'medium', 'low')),
  category text,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (analysis_id, step_index)
);

CREATE INDEX IF NOT EXISTS action_plan_steps_user_analysis_idx
  ON public.action_plan_steps (user_id, analysis_id);

ALTER TABLE public.action_plan_steps ENABLE ROW LEVEL SECURITY;

CREATE POLICY action_plan_steps_select_own
  ON public.action_plan_steps FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY action_plan_steps_insert_own
  ON public.action_plan_steps FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY action_plan_steps_update_own
  ON public.action_plan_steps FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY action_plan_steps_delete_own
  ON public.action_plan_steps FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.action_plan_steps TO authenticated;
GRANT ALL ON public.action_plan_steps TO service_role;

CREATE TABLE IF NOT EXISTS public.scan_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  analysis_id uuid REFERENCES public.analyses(id) ON DELETE SET NULL,
  question_set_version text NOT NULL,
  status text NOT NULL CHECK (status IN ('completed', 'partial', 'provider_failed')),
  duration_ms integer CHECK (duration_ms >= 0),
  requested_model_count smallint NOT NULL DEFAULT 0 CHECK (requested_model_count >= 0),
  answered_model_count smallint NOT NULL DEFAULT 0 CHECK (answered_model_count >= 0),
  failed_model_count smallint NOT NULL DEFAULT 0 CHECK (failed_model_count >= 0),
  provider_failure_rate numeric(5, 4),
  partial_result boolean NOT NULL DEFAULT false,
  cost_usd numeric(12, 6),
  failure_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS scan_runs_created_at_idx ON public.scan_runs (created_at DESC);
CREATE INDEX IF NOT EXISTS scan_runs_user_created_at_idx ON public.scan_runs (user_id, created_at DESC);

ALTER TABLE public.scan_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY scan_runs_select_own
  ON public.scan_runs FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);
GRANT SELECT ON public.scan_runs TO authenticated;
GRANT ALL ON public.scan_runs TO service_role;
