-- ── Guest users (post-scan signup, no auth required) ────────────────────────
-- Stores visitors who signed up as guest users after a free scan and asked to
-- have results sent to their inbox. Only service_role (Netlify function) can
-- read/write — no public/anonymous access.

CREATE TABLE IF NOT EXISTS public.guest_users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT NOT NULL UNIQUE,
  brand_name    TEXT NOT NULL,
  ip            TEXT,
  subscribed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  unsubscribed_at TIMESTAMPTZ
);

ALTER TABLE public.guest_users ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.guest_users FROM anon, authenticated;
GRANT ALL ON TABLE public.guest_users TO service_role;

DROP POLICY IF EXISTS "Service role manages guest users" ON public.guest_users;
CREATE POLICY "Service role manages guest users"
  ON public.guest_users FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_guest_users_email ON public.guest_users(email);
CREATE INDEX IF NOT EXISTS idx_guest_users_subscribed_at ON public.guest_users(subscribed_at DESC);