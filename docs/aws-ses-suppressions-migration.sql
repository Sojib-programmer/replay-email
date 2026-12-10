-- Replay suppressions table — PREPARED, NOT APPLIED (10 Dec 2026).
-- Apply via Lovable (schema owner) before relying on suppression records.
-- Until applied, /api/public/ses-events still updates emails.status and
-- logs the failed suppression insert; nothing else breaks.
-- Do not move this into drizzle/ or supabase/migrations/ by hand (AGENTS.md).

CREATE TABLE public.suppressions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  address text NOT NULL,
  reason text NOT NULL CHECK (reason IN ('permanent_bounce', 'complaint', 'manual')),
  detail text,
  email_id uuid REFERENCES public.emails(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, address)
);
CREATE INDEX suppressions_user_id_idx ON public.suppressions (user_id);
GRANT SELECT, DELETE ON public.suppressions TO authenticated;
GRANT ALL ON public.suppressions TO service_role;
ALTER TABLE public.suppressions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners can view their suppressions" ON public.suppressions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Owners can delete their suppressions" ON public.suppressions
  FOR DELETE TO authenticated USING (auth.uid() = user_id);
