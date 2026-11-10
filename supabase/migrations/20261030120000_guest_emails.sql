-- ── Guest email capture (post-scan, no auth required) ────────────────────────
-- Stores emails of visitors who completed a free guest scan and asked to have
-- the full report sent to their inbox. Only service_role (Netlify function)
-- can read/write — no public/anonymous access.

CREATE TABLE IF NOT EXISTS public.guest_emails (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email      TEXT NOT NULL,
  brand_name TEXT NOT NULL,
  ip         TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.guest_emails ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.guest_emails FROM anon, authenticated;
GRANT ALL ON TABLE public.guest_emails TO service_role;

DROP POLICY IF EXISTS "Service role manages guest emails" ON public.guest_emails;
CREATE POLICY "Service role manages guest emails"
  ON public.guest_emails FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_guest_emails_email ON public.guest_emails(email);
CREATE INDEX IF NOT EXISTS idx_guest_emails_created_at ON public.guest_emails(created_at DESC);
